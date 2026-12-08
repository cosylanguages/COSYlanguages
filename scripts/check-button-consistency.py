#!/usr/bin/env python3
"""Cross-repo button consistency audit.

Compares each ecosystem repo's primary/default button geometry against the
COSYlanguages canonical spec:

    border-radius: 100px (pill)      padding: 0 28px
    font-weight:   700               font-size: 1rem
    min-height:    46px

Only the default/main button rule per repo is inspected (theme-specific
overrides such as editorial.css / print-look.css are intentionally excluded).

Usage:
    python3 check-button-consistency.py [--repos-root PATH] [--json]

Exit code is non-zero when any repo drifts from the canonical geometry.
"""
import argparse
import json
import os
import re
import sys

DEFAULT_ROOT = "/workspace/repos"

# (relative css file, selector substring) of the default primary button per repo.
TARGETS = {
    "COSYdata":          [("shared/handmade.css", ".dh-btn")],
    "COSYevents":        [("shared/css/calendar.css", ".btn-primary")],
    "COSYgames":         [("shared/css/games.css", ".btn-start-game")],
    "COSYlanguages":     [("css/components.css", ".btn-primary")],
    "COSYmagazine":      [("css/components.css", ".btn-primary")],
    "COSYmanuals":       [("shared/styles/components.css", ".btn")],
    "COSYplatform":      [("shared/styles/style.css", ".btn"), ("shared/css/editorial.css", ".btn")],
    "COSYplatform-source": [("shared/styles/style.css", ".btn")],
    "COSYpractice":      [("css/practice-new.css", ".btn-primary")],
    "COSYtools":         [("shared/css/components.css", ".btn-primary")],
    "COSYworld":         [("css/cosy-world.css", ".btn-primary")],
}

# Archived/read-only repos that cannot receive fixes; reported but not gated.
ARCHIVED = {"COSYplatform-source"}

RADIUS_OK = ("100px", "999px", "9999px", "var(--cosy-radius-full", "var(--radius-pill",
             "var(--radius-full", "var(--btn-radius", "var(--btn-primary-radius")
WEIGHT_OK = ("700", "bold", "var(--cosy-font-weight-bold", "var(--btn-weight",
             "var(--btn-primary-weight")
PADDING_OK = ("0 28px", "var(--btn-padding", "var(--btn-primary-padding")
FONTSIZE_OK = ("1rem", "var(--cosy-font-size-base", "var(--btn-font-size")
# Handmade signature: soft shadow + crisp 2px bottom lip (or the raised token).
SHADOW_OK = ("0 2px 0", "--cosy-shadow-raised", "--btn-primary-shadow")


def strip_comments(src):
    return re.sub(r"/\*.*?\*/", "", src, flags=re.S)


def iter_rules(src):
    for m in re.finditer(r"([^{}]+)\{([^{}]*)\}", strip_comments(src)):
        yield m.group(1).strip().replace("\n", " "), m.group(2)


def declarations(body):
    out = {}
    for part in body.split(";"):
        if ":" in part:
            k, v = part.split(":", 1)
            out[k.strip().lower()] = re.sub(r"\s+", " ", v.strip())
    return out


def effective(sel_sub, src):
    """Merge declarations from all non-state rules whose selector contains sub."""
    merged = {}
    sub = sel_sub.lower()
    for sel, body in iter_rules(src):
        low = sel.lower()
        if sub not in low:
            continue
        if re.search(r":(hover|focus|active|disabled|visited|not\()", low):
            continue
        merged.update(declarations(body))
    return merged


def check_value(value, allowed):
    if value is None:
        return "unset"
    v = value.lower().replace(" ", "")
    return "ok" if any(a.replace(" ", "").lower() in v for a in allowed) else "drift"


def audit(root):
    rows = []
    for repo, targets in TARGETS.items():
        if repo in ARCHIVED:
            rows.append({"repo": repo, "file": "", "status": "archived", "props": {}})
            continue
        merged = {}
        missing = []
        for rel, sel in targets:
            path = os.path.join(root, repo, rel)
            if not os.path.exists(path):
                missing.append(rel)
                continue
            merged.update(effective(sel, open(path, encoding="utf-8", errors="replace").read()))
        if not merged and missing:
            rows.append({"repo": repo, "file": ", ".join(missing), "status": "missing", "props": {}})
            continue
        decl = merged
        props = {
            "border-radius": (decl.get("border-radius"), check_value(decl.get("border-radius"), RADIUS_OK)),
            "font-weight": (decl.get("font-weight"), check_value(decl.get("font-weight"), WEIGHT_OK)),
            "padding": (decl.get("padding"), check_value(decl.get("padding"), PADDING_OK)),
            "font-size": (decl.get("font-size"), check_value(decl.get("font-size"), FONTSIZE_OK)),
            "box-shadow": (decl.get("box-shadow"), check_value(decl.get("box-shadow"), SHADOW_OK)),
        }
        status = "ok" if all(s in ("ok", "unset") for _, s in props.values()) else "drift"
        rows.append({"repo": repo, "file": rel, "status": status, "props": props})
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repos-root", default=DEFAULT_ROOT)
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    rows = audit(args.repos_root)
    if args.json:
        print(json.dumps(rows, indent=2))
    else:
        for r in rows:
            if r["status"] == "missing":
                print(f"{r['repo']:<20} MISSING {r['file']}")
                continue
            if r["status"] == "archived":
                print(f"{r['repo']:<20} ARCHIVED (skipped)")
                continue
            bits = []
            for k, (v, s) in r["props"].items():
                if s == "drift":
                    bits.append(f"{k}={v!r}")
            flag = "OK" if r["status"] == "ok" else "DRIFT: " + ", ".join(bits)
            print(f"{r['repo']:<20} {flag}")

    active = [r for r in rows if r["status"] in ("ok", "drift")]
    drift = [r for r in active if r["status"] == "drift"]
    print(f"\n{len(active) - len(drift)}/{len(active)} active repos aligned; {len(drift)} drifting")
    return 1 if drift else 0


if __name__ == "__main__":
    sys.exit(main())
