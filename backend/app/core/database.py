from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings

engine = create_async_engine(
    settings.database_url_async,
    # No pool_pre_ping: with the Supabase transaction pooler (PgBouncer) in
    # front of Postgres, pre_ping adds a full extra round-trip ("SELECT 1")
    # before every single query on every request, which was doubling latency
    # on every endpoint. pool_recycle already protects against stale
    # connections without paying that cost on the hot path.
    pool_recycle=300,
    pool_size=5,
    max_overflow=5,
    connect_args={
        "statement_cache_size": 0,
        "prepared_statement_cache_size": 0,
    },
)


AsyncSessionLocal = async_sessionmaker(bind=engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session
