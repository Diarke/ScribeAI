"""add storage RLS policies for service_role on call-recordings and attachments buckets

Revision ID: 87ae7ff9781a
Revises: f46c6184444d
Create Date: 2026-07-26 00:00:00.000000

Supabase Storage keeps Row Level Security enabled on storage.objects by
default. Unlike plain Postgres tables, the service_role key does NOT bypass
this automatically for Storage API calls — without an explicit policy,
every upload/delete via the Storage API is rejected with "new row violates
row-level security policy", even though the request is authenticated as
service_role. These policies grant service_role full access scoped to the
two buckets the app writes to.
"""

from typing import Sequence, Union

from alembic import op

revision: str = '87ae7ff9781a'
down_revision: Union[str, Sequence[str], None] = 'f46c6184444d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

BUCKETS = ("call-recordings", "attachments")


def upgrade() -> None:
    for bucket in BUCKETS:
        op.execute(
            f"""
            CREATE POLICY "service_role_full_access_{bucket.replace('-', '_')}"
            ON storage.objects
            FOR ALL
            TO service_role
            USING (bucket_id = '{bucket}')
            WITH CHECK (bucket_id = '{bucket}')
            """
        )


def downgrade() -> None:
    for bucket in BUCKETS:
        op.execute(
            f'DROP POLICY IF EXISTS "service_role_full_access_{bucket.replace("-", "_")}" ON storage.objects'
        )
