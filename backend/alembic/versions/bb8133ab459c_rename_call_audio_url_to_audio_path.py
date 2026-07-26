"""rename calls.audio_url to calls.audio_path

Revision ID: bb8133ab459c
Revises: 87ae7ff9781a
Create Date: 2026-07-26 00:00:00.000000

The call-recordings bucket is private, so public URLs never worked and
signed URLs expire. Calls now store just the storage path and a fresh
signed URL is generated on demand (see supabase_service.get_call_audio_url).
"""

from typing import Sequence, Union

from alembic import op

revision: str = 'bb8133ab459c'
down_revision: Union[str, Sequence[str], None] = '87ae7ff9781a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column('calls', 'audio_url', new_column_name='audio_path')


def downgrade() -> None:
    op.alter_column('calls', 'audio_path', new_column_name='audio_url')
