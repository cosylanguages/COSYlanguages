#!/usr/bin/env python3
"""Cross-repo design consistency audit.

Verifies each ecosystem repo's visual layers against the COSYlanguages
canonical spec:

    button : pill 100px, padding 0 28px, weight 700, 1rem, raised shadow (lip)
    tag    : pill 100px, padding 4px 12px, weight 800, 0.72rem
    chip   : pill 100px, padding 8px 14px, weight 700, 0.875rem
    badge  : 6px, padding 3px 8px, weight 700, 0.6875rem
    card   : 14px, soft shadow (0 2px 8px / --cosy-shadow-sm), 1px solid border

Usage:
    python3 check-design-consistency.py [--repos-root PATH] [--json]

Exit code is non-zero when any active repo drifts.
"""
import argparse
import json
import os
import re
import sys

DEFAULT_ROOT = "/workspace/repos"

# Archived/read-only repos that cannot receive fixes; reported but not gated.
ARCHIVED = {"COSYplatform-source"}

BUTTON_TARGETS = {
    "COSYdata":            [("shared/handmade.css", ".dh-btn")],
    "COSYevents":          [("shared/css/calendar.css", ".btn-primary")],
    "COSYgames":           [("shared/css/games.css", ".btn-start-game")],
    "COSYlanguages":       [("css/components.css", ".btn-primary")],
    "COSYmagazine":        [("css/components.css", ".btn-primary")],
    "COSYmanuals":         [("shared/styles/components.css", ".btn")],
    "COSYplatform":        [("shared/styles/style.css", ".btn"),
                            ("shared/css/editorial.css", ".btn")],
    "COSYplatform-source": [("shared/styles/style.css", ".btn")],
    "COSYpractice":        [("css/practice-new.css", ".btn-primary")],
    "COSYtools":           [("shared/css/components.css", ".btn-primary")],
    "COSYworld":           [("css/cosy-world.css", ".btn-primary")],
}

TAG_TARGETS = {
    "COSYdata":       [("shared/handmade.css", ".pill-btn")],
    "COSYevents":     [("shared/css/calendar.css", ".pill-sm"),
                       ("shared/css/clubs/the-greatest-quotes.css", ".quotes-card .tag-a1")],
    "COSYgames":      [("this-or-that/this-or-that.css", ".tag-pill")],
    "COSYlanguages":  [("comparative/atlas.css", ".comp-feature-info .badge-level")],
    "COSYmagazine":   [("css/components.css", ".comp-feature-info .badge-level"),
                       ("css/components.css", ".badge-tag-uppercase")],
    "COSYplatform":   [("shared/css/editorial.css", ".badge-teacher"),
                       ("shared/css/editorial.css", ".badge-hub")],
    "COSYtools":      [("shared/css/components.css", ".badge-tag-uppercase"),
                       ("shared/css/components.css", ".cc-level")],
}

CHIP_TARGETS = {
    "COSYmagazine": [("css/article-visuals.css", ".chip")],
    "COSYmanuals":  [("shared/styles/style.css", ".chip")],
}

BADGE_TARGETS = {
    "COSYmanuals": [("shared/styles/style.css", ".badge")],
}

CARD_TARGETS = {
    "COSYevents":     [("shared/css/calendar.css", ".event-card-item")],
    "COSYlanguages":  [("about/info.css", ".info-card")],
    "COSYmanuals":    [("shared/styles/style.css", ".part-card")],
    "COSYplatform":   [("shared/css/editorial.css", ".notice-card")],
    "COSYtools":      [("shared/css/components.css", ".lang-card")],
}

CATEGORIES = [
    ("button", BUTTON_TARGETS, {
        "border-radius": ("100px", "999px", "9999px", "var(--cosy-radius-full",
                          "var(--radius-pill", "var(--radius-full)", "var(--btn-radius",
                          "var(--btn-primary-radius"),
        "font-weight": ("700", "bold", "var(--cosy-font-weight-bold", "var(--btn-weight",
                        "var(--btn-primary-weight"),
        "padding": ("0 28px", "var(--btn-padding", "var(--btn-primary-padding"),
        "font-size": ("1rem", "var(--cosy-font-size-base", "var(--btn-font-size"),
        "box-shadow": ("0 2px 0", "--cosy-shadow-raised", "--btn-primary-shadow"),
    }),
    ("tag", TAG_TARGETS, {
        "border-radius": ("100px", "999px"),
        "padding": ("4px 12px",),
        "font-weight": ("800",),
        "font-size": ("0.72rem",),
    }),
    ("chip", CHIP_TARGETS, {
        "border-radius": ("100px", "999px"),
        "padding": ("8px 14px",),
        "font-weight": ("700",),
        "font-size": ("0.875rem", "14px"),
    }),
    ("badge", BADGE_TARGETS, {
        "border-radius": ("6px",),
        "padding": ("3px 8px",),
        "font-weight": ("700",),
        "font-size": ("0.6875rem", "11px"),
    }),
    ("card", CARD_TARGETS, {
        "border-radius": ("14px", "var(--r-md)", "var(--cosy-radius-md)"),
        "box-shadow": ("0 2px 8px", "--cosy-shadow-sm", "--shadow-sm"),
        "border": ("1px solid",),
    }),
]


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
    for category, targets, checks in CATEGORIES:
        for repo, files in targets.items():
            if repo in ARCHIVED:
                rows.append({"category": category, "repo": repo, "file": "",
                             "status": "archived", "props": {}})
                continue
            merged = {}
            missing = []
            for rel, sel in files:
                path = os.path.join(root, repo, rel)
                if not os.path.exists(path):
                    missing.append(rel)
                    continue
                merged.update(effective(sel, open(path, encoding="utf-8", errors="replace").read()))
            if not merged and missing:
                rows.append({"category": category, "repo": repo,
                             "file": ", ".join(missing), "status": "missing", "props": {}})
                continue
            props = {k: (merged.get(k), check_value(merged.get(k), allowed))
                     for k, allowed in checks.items()}
            status = "ok" if all(s in ("ok", "unset") for _, s in props.values()) else "drift"
            rows.append({"category": category, "repo": repo, "file": "",
                         "status": status, "props": props})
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
        current = None
        for r in rows:
            if r["category"] != current:
                current = r["category"]
                print(f"\n[{current}]")
            if r["status"] == "missing":
                print(f"  {r['repo']:<20} MISSING {r['file']}")
                continue
            if r["status"] == "archived":
                print(f"  {r['repo']:<20} ARCHIVED (skipped)")
                continue
            bits = [f"{k}={v!r}" for k, (v, s) in r["props"].items() if s == "drift"]
            print(f"  {r['repo']:<20} " + ("OK" if not bits else "DRIFT: " + ", ".join(bits)))

    active = [r for r in rows if r["status"] in ("ok", "drift")]
    drift = [r for r in active if r["status"] == "drift"]
    print(f"\n{len(active) - len(drift)}/{len(active)} active checks aligned; {len(drift)} drifting")
    return 1 if drift else 0


if __name__ == "__main__":
    sys.exit(main())
