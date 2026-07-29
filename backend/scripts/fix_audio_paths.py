"""One-off migration: clean up Call.audio_path rows that hold a full Supabase
Storage URL (from before upload_call_recording() was fixed to return just the
relative path) instead of a bare path like "<user_id>/<uuid>-<filename>".

Safe to run multiple times — rows that already hold a clean path (no "http")
are left untouched.

Usage:
    cd backend && python -m scripts.fix_audio_paths          # dry run, prints planned changes
    cd backend && python -m scripts.fix_audio_paths --apply  # actually writes the fix
"""

import argparse
import asyncio
import logging
import re
from urllib.parse import unquote, urlsplit

from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.core.config import settings
from app.models.call import Call

logger = logging.getLogger(__name__)

# Matches .../object/public/<bucket>/<path>  or  .../object/sign/<bucket>/<path>
_STORAGE_OBJECT_RE = re.compile(r"/object/(?:public|sign|authenticated)/(?P<bucket>[^/]+)/(?P<path>.+)$")


def extract_clean_path(raw_value: str, bucket: str) -> str | None:
    """Extracts the relative storage path from a full Supabase Storage URL.

    Returns None if raw_value doesn't look like a URL for the given bucket at all
    (so the caller can skip it rather than silently write garbage).
    """
    if "http" not in raw_value:
        return None

    parsed = urlsplit(raw_value)
    path = unquote(parsed.path)

    match = _STORAGE_OBJECT_RE.search(path)
    if match and match.group("bucket") == bucket:
        clean = match.group("path")
    else:
        # Fallback: take everything after the last occurrence of "<bucket>/"
        marker = f"{bucket}/"
        idx = path.rfind(marker)
        if idx == -1:
            return None
        clean = path[idx + len(marker) :]

    # Defend against double-nesting, e.g. "<bucket>/<bucket>/uuid-file.mp3"
    # or the path itself containing a second "object/public/<bucket>/" segment
    # (both observed in the wild from the pre-fix upload path).
    while True:
        nested = _STORAGE_OBJECT_RE.search(clean)
        if nested and nested.group("bucket") == bucket:
            clean = nested.group("path")
            continue
        marker = f"{bucket}/"
        if clean.startswith(marker):
            clean = clean[len(marker) :]
            continue
        break

    clean = clean.lstrip("/")
    return clean or None


async def main(apply: bool) -> None:
    bucket = settings.supabase_storage_bucket
    fixed = 0
    skipped = 0

    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Call).where(Call.audio_path.ilike("%http%")))
        calls = result.scalars().all()

        logger.info("Found %d Call row(s) with a URL-shaped audio_path", len(calls))

        for call in calls:
            clean_path = extract_clean_path(call.audio_path, bucket)
            if clean_path is None:
                logger.warning(
                    "Call %s: could not extract a clean path from %r — skipping",
                    call.id,
                    call.audio_path,
                )
                skipped += 1
                continue

            logger.info("Call %s: %r -> %r", call.id, call.audio_path, clean_path)
            if apply:
                call.audio_path = clean_path
            fixed += 1

        if apply:
            await db.commit()

    action = "Fixed" if apply else "Would fix"
    logger.info("%s %d row(s); skipped %d row(s) that couldn't be parsed", action, fixed, skipped)
    if not apply:
        logger.info("Dry run only — re-run with --apply to write changes")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--apply", action="store_true", help="Actually write the fix (default is dry run)"
    )
    args = parser.parse_args()

    asyncio.run(main(apply=args.apply))
