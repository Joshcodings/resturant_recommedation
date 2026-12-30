#!/usr/bin/env python3
"""
scripts/check_data_sync.py
==========================
Asserts that copies of datasets across folders are byte-identical.
Exit code 0 on success, exit code 1 on mismatch.
"""

import hashlib
import json
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

REPO_ROOT = Path(__file__).parent.parent

SYNC_PAIRS = [
    (
        REPO_ROOT / "data" / "manifest.json",
        REPO_ROOT / "tastematch" / "public" / "data" / "manifest.json",
    ),
    (
        REPO_ROOT / "data" / "community" / "owners_ng.json",
        REPO_ROOT / "tastematch" / "public" / "data" / "community" / "owners_ng.json",
    ),
    (
        REPO_ROOT / "data" / "community" / "owners_ng.json",
        REPO_ROOT / "tastematch" / "src" / "data" / "owners_ng.json",
    ),
    (
        REPO_ROOT / "data" / "dataset_metrics.json",
        REPO_ROOT / "tastematch" / "public" / "data" / "dataset_metrics.json",
    ),
    (
        REPO_ROOT / "data" / "dataset_metrics.json",
        REPO_ROOT / "tastematch" / "src" / "data" / "datasetMetrics.json",
    ),
]

NG_FULL_SRC = REPO_ROOT / "data" / "processed" / "restaurants_ng_full.json"
NG_PUBLIC_DST = REPO_ROOT / "tastematch" / "public" / "data" / "restaurants_ng.json"


def sha256_file(p: Path) -> str:
    h = hashlib.sha256()
    with open(p, "rb") as f:
        while chunk := f.read(65536):
            h.update(chunk)
    return h.hexdigest()


def main() -> None:
    errors = []
    print("Checking dataset file synchronization...")

    for src, dst in SYNC_PAIRS:
        if not src.exists():
            errors.append(f"Source missing: {src}")
            continue
        if not dst.exists():
            errors.append(f"Target missing: {dst}")
            continue

        sha_src = sha256_file(src)
        sha_dst = sha256_file(dst)

        if sha_src != sha_dst:
            errors.append(
                f"Mismatch:\n  {src} ({sha_src})\n  {dst} ({sha_dst})"
            )
        else:
            print(f"  ✓ In sync: {src.name} -> {dst.relative_to(REPO_ROOT)} ({sha_src[:12]}...)")

    # Verify canonical public Nigeria dataset covers the exact UID set of restaurants_ng_full.json
    # (city names in public/data/restaurants_ng.json are normalized via CITY_ALIASES by build_shards.py)
    if not NG_FULL_SRC.exists():
        errors.append(f"Source missing: {NG_FULL_SRC}")
    elif not NG_PUBLIC_DST.exists():
        errors.append(f"Target missing: {NG_PUBLIC_DST}")
    else:
        with open(NG_FULL_SRC, "r", encoding="utf-8") as f:
            full_uids = {r.get("uid") for r in json.load(f)}
        with open(NG_PUBLIC_DST, "r", encoding="utf-8") as f:
            pub_records = json.load(f)
            pub_uids = {r.get("uid") for r in pub_records}
        if full_uids != pub_uids:
            errors.append(
                f"UID mismatch between {NG_FULL_SRC.name} ({len(full_uids)}) and {NG_PUBLIC_DST.relative_to(REPO_ROOT)} ({len(pub_uids)})"
            )
        else:
            print(f"  ✓ In sync: {NG_PUBLIC_DST.relative_to(REPO_ROOT)} ({len(pub_uids)} unique Nigeria UIDs match {NG_FULL_SRC.name})")

    if errors:
        print("\n❌ DATA SYNC ERRORS:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        sys.exit(1)

    print("\n✓ All dataset copies are synchronized.")
    sys.exit(0)


if __name__ == "__main__":
    main()
