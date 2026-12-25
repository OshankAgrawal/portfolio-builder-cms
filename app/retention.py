import argparse
from datetime import UTC, datetime, timedelta

from .core import settings
from .repositories import expired_messages


def main()->None:
    parser=argparse.ArgumentParser(description="Count expired contact records. Use --apply to delete them.")
    parser.add_argument("--apply",action="store_true")
    args=parser.parse_args()
    cutoff=datetime.now(UTC)-timedelta(days=settings.retention_days)
    count=expired_messages(cutoff,apply=args.apply)
    print(f"{'Deleted' if args.apply else 'Eligible'}: {count} records older than {cutoff.isoformat()}")

if __name__=="__main__":
    main()
