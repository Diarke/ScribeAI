"""update subscription plans to starter/professional/enterprise, calls -> hours

Revision ID: f46c6184444d
Revises: 1357025f0927
Create Date: 2026-07-25 00:00:00.000000

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = 'f46c6184444d'
down_revision: Union[str, Sequence[str], None] = '1357025f0927'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TYPE subscription_plan RENAME TO subscription_plan_old")
    op.execute("CREATE TYPE subscription_plan AS ENUM ('starter', 'professional', 'enterprise')")
    op.execute(
        """
        ALTER TABLE subscriptions
        ALTER COLUMN plan TYPE subscription_plan
        USING (
            CASE plan::text
                WHEN 'start' THEN 'starter'
                WHEN 'team' THEN 'professional'
                WHEN 'business' THEN 'enterprise'
            END
        )::subscription_plan
        """
    )
    op.execute("DROP TYPE subscription_plan_old")

    op.alter_column(
        'subscriptions', 'calls_limit',
        new_column_name='hours_limit',
        type_=sa.Float(),
        postgresql_using='calls_limit::double precision',
    )
    op.alter_column(
        'subscriptions', 'calls_used',
        new_column_name='hours_used',
        type_=sa.Float(),
        server_default='0',
        postgresql_using='calls_used::double precision',
    )


def downgrade() -> None:
    op.alter_column(
        'subscriptions', 'hours_used',
        new_column_name='calls_used',
        type_=sa.Integer(),
        server_default='0',
        postgresql_using='round(hours_used)::integer',
    )
    op.alter_column(
        'subscriptions', 'hours_limit',
        new_column_name='calls_limit',
        type_=sa.Integer(),
        postgresql_using='round(hours_limit)::integer',
    )

    op.execute("ALTER TYPE subscription_plan RENAME TO subscription_plan_new")
    op.execute("CREATE TYPE subscription_plan AS ENUM ('start', 'team', 'business')")
    op.execute(
        """
        ALTER TABLE subscriptions
        ALTER COLUMN plan TYPE subscription_plan
        USING (
            CASE plan::text
                WHEN 'starter' THEN 'start'
                WHEN 'professional' THEN 'team'
                WHEN 'enterprise' THEN 'business'
            END
        )::subscription_plan
        """
    )
    op.execute("DROP TYPE subscription_plan_new")
