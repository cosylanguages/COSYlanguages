#!/usr/bin/env python3
"""Cross-repo design consistency audit.

Verifies each ecosystem repo's visual layers against the COSYlanguages
canonical spec:

    button : pill 100px, padding 0 28px, weight 700, 1rem, raised shadow (lip)
    tag    : pill 100px, padding 4px 12px, weight 800, 0.72rem
    chip   : pill 100px, padding 8px 14px, weight 700, 0.875rem
    badge  : 6px, padding 3px 8px, weight 700, 0.6875rem
    card   : 14px, soft shadow (0 2px 8px / --cosy-shadow-sm), 1px solid border

It also checks each repo's palette token file (the one defining
--cosy-color-surface) for the canonical light :root contract — cream, surface,
surface-raised, ink, ink-soft, ink-muted, accent and the Commissioner/Fraunces
font stacks. Pre-existing token drift is baselined in KNOWN_TOKEN_DRIFT so the
audit fails only on NEW drift (ratchet); remove a repo from that set once its
tokens are aligned.

Usage:
    python3 check-design-consistency.py [--repos-root PATH] [--json]

Exit code is non-zero when any active repo drifts (new drift only, for tokens).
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
    "COSYdictionary":            [("shared/handmade.css", ".dh-btn")],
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
    "COSYdictionary":       [("shared/handmade.css", ".pill-btn")],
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


# ── Token contract ───────────────────────────────────────────────────────────
# Each repo's palette file (the one defining --cosy-color-surface) must expose
# the canonical light :root tokens with the canonical values. The HTML layers
# can look aligned while a repo is still missing --cosy-color-accent or
# --cosy-color-surface-raised, or drifts the ink/font scale — this catches that.
PALETTE = {
    "COSYdictionary":            "shared/vendor/tokens.css",
    "COSYevents":          "shared/vendor/cosylanguages/shared/css/tokens.css",
    "COSYgames":           "shared/css/tokens.css",
    "COSYlanguages":       "shared/css/tokens.css",
    "COSYmagazine":        "css/shared-tokens.css",
    "COSYmanuals":         "shared/css/tokens.css",
    "COSYplatform":        "shared/css/tokens.css",
    "COSYplatform-source": "shared/css/tokens.css",
    "COSYpractice":        "css/vendor/tokens.css",
    "COSYtools":           "shared/css/cosy-tokens.css",
    "COSYworld":           "css/cosy-tokens.css",
}

CORE_TOKENS = [
    ("--cosy-color-cream",          ("#FAF7F2",)),
    ("--cosy-color-surface",        ("#FFFFFF",)),
    ("--cosy-color-surface-raised", ("#FFFFFF",)),
    ("--cosy-color-ink",            ("#1C1917",)),
    ("--cosy-color-ink-soft",       ("#4A4A4A",)),
    ("--cosy-color-ink-muted",      ("#5C5957",)),
    ("--cosy-color-accent",         ("#0CA2B0",)),
    ("--cosy-font-sans",            ("commissioner", "cosy sans")),
    ("--cosy-font-serif",           ("fraunces", "cosy serif")),
]

# Repos without a local palette file — reported for visibility, not gated.
NO_LOCAL_TOKENS = {
    "COSYstudio": "no CSS (TypeScript package)",
}

# Pre-existing token drift, baselined so the guard fails only on NEW drift
# (ratchet): zero-risk today, catches regressions. Remove a repo from this set
# once its tokens are aligned to the canonical contract.
KNOWN_TOKEN_DRIFT = set()


def _norm_token(v):
    v = v.strip()
    return re.sub(r"\s+", "", v).upper() if v.startswith("#") else v.lower()


def audit_tokens(root):
    rows = []
    for repo, rel in PALETTE.items():
        if repo in ARCHIVED:
            rows.append({"category": "token", "repo": repo, "file": rel,
                         "status": "archived", "props": {}})
            continue
        path = os.path.join(root, repo, rel)
        if not os.path.exists(path):
            rows.append({"category": "token", "repo": repo, "file": rel,
                         "status": "missing", "props": {}})
            continue
        decls = effective(":root", open(path, encoding="utf-8", errors="replace").read())
        props = {}
        for token, allowed in CORE_TOKENS:
            val = decls.get(token)
            if val is None:
                props[token] = (None, "missing")
                continue
            # resolve one level of var(--x) so indirection (e.g. an accent alias)
            # is compared by its actual value rather than its name
            m = re.fullmatch(r"var\(\s*(--[a-z0-9-]+)\s*\)", val.strip(), re.I)
            resolved = decls.get(m.group(1), val) if m else val
            ok = any(_norm_token(a) in _norm_token(resolved) for a in allowed)
            props[token] = (val, "ok" if ok else "drift")
        status = "ok" if all(s == "ok" for _, s in props.values()) else "drift"
        if status == "drift" and repo in KNOWN_TOKEN_DRIFT:
            status = "tracked"
        rows.append({"category": "token", "repo": repo, "file": rel,
                     "status": status, "props": props})
    for repo, note in NO_LOCAL_TOKENS.items():
        rows.append({"category": "token", "repo": repo, "file": "",
                     "status": "n/a", "props": {"note": (note, "n/a")}})
    return rows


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

    rows = audit(args.repos_root) + audit_tokens(args.repos_root)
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
            if r["status"] == "n/a":
                note = next(iter(r["props"].values()))[0] if r["props"] else ""
                print(f"  {r['repo']:<20} N/A ({note})")
                continue
            bits = [f"{k}={v!r}" for k, (v, s) in r["props"].items() if s in ("drift", "missing")]
            if r["status"] == "tracked":
                print(f"  {r['repo']:<20} TRACKED (baselined): " + ", ".join(bits))
                continue
            print(f"  {r['repo']:<20} " + ("OK" if not bits else "DRIFT: " + ", ".join(bits)))

    active = [r for r in rows if r["status"] in ("ok", "drift", "tracked")]
    drift = [r for r in active if r["status"] == "drift"]
    tracked = [r for r in active if r["status"] == "tracked"]
    print(f"\n{len(active) - len(drift) - len(tracked)}/{len(active)} aligned; "
          f"{len(drift)} drifting; {len(tracked)} tracked (baselined)")
    return 1 if drift else 0


if __name__ == "__main__":
    sys.exit(main())
