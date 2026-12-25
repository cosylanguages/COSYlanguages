#!/usr/bin/env python3
"""Keep vendored design-token copies byte-identical to the canonical source.

COSYlanguages/shared/css/tokens.css is the single source of truth. A few repos
vendor a faithful copy of it so they stay self-contained (no runtime CDN for the
token contract) and so check-design-consistency.py has a local palette file to
read. This tool regenerates those copies from the canonical file and, in --check
mode, fails when any copy has drifted.

Usage:
  python3 scripts/sync-tokens.py                    # check (default)
  python3 scripts/sync-tokens.py --write            # regenerate copies
  python3 scripts/sync-tokens.py --repos-root repos # CI layout
"""
import argparse
import os
import shutil
import sys

DEFAULT_ROOT = "/workspace/repos"
CANON = os.path.join("COSYlanguages", "shared", "css", "tokens.css")

# Repos that carry a byte-for-byte copy of the canonical tokens file.
# (Repos with their own palette — COSYgames, COSYmagazine, COSYmanuals,
#  COSYplatform, COSYworld — are intentionally not listed; they extend the
#  canonical contract and are covered by the token-drift check instead.)
COPIES = [
    "COSYdictionary/shared/vendor/tokens.css",
    "COSYevents/shared/vendor/cosylanguages/shared/css/tokens.css",
    "COSYpractice/css/vendor/tokens.css",
    "COSYtools/shared/css/cosy-tokens.css",
]


def main():
    ap = argparse.ArgumentParser(description="Sync vendored token copies.")
    ap.add_argument("--repos-root", default=DEFAULT_ROOT)
    ap.add_argument("--write", action="store_true",
                    help="regenerate copies from the canonical file")
    args = ap.parse_args()

    canon_path = os.path.join(args.repos_root, CANON)
    if not os.path.exists(canon_path):
        sys.exit(f"canonical tokens not found: {canon_path}")
    canon = open(canon_path, "rb").read()

    drift = []
    for rel in COPIES:
        path = os.path.join(args.repos_root, rel)
        if not os.path.exists(path):
            drift.append(rel)
            print(f"{'wrote  ' if args.write else 'MISSING'} {rel}")
            if args.write:
                os.makedirs(os.path.dirname(path), exist_ok=True)
                shutil.copyfile(canon_path, path)
            continue
        same = open(path, "rb").read() == canon
        if args.write:
            if not same:
                shutil.copyfile(canon_path, path)
            print(f"synced  {rel}")
        else:
            print(f"{'ok      ' if same else 'DRIFT   '} {rel}")
            if not same:
                drift.append(rel)

    if args.write:
        print(f"\nRegenerated {len(COPIES)} vendored token copies from {CANON}.")
        return
    if drift:
        print(f"\n{len(drift)} vendored token file(s) out of sync with {CANON}:")
        for rel in drift:
            print(f"  - {rel}")
        print("Run: python3 scripts/sync-tokens.py --write")
        sys.exit(1)
    print(f"\nAll {len(COPIES)} vendored token copies match the canonical source.")


if __name__ == "__main__":
    main()
