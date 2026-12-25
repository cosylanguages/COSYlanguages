# AGENTS.md — COSYlanguages repository

Persistent notes for agents working in this repo and the wider COSYlanguages org.

## What this repo is

`COSYlanguages` is the public gateway site of the COSYlanguages ecosystem: a set of
**static GitHub Pages sites with no build step and no backend**. Pages are plain
HTML/CSS/JS served directly from `main`. There is no bundler, no framework, and no
server runtime — treat every change as "edit files, push, Pages redeploys".

- Deployed at `https://cosylanguages.github.io/COSYlanguages/`.
- Shared runtime data lives in the sibling `COSYdictionary` repo and is fetched at
  runtime, e.g. `https://cosylanguages.github.io/COSYdictionary/comparative/*`.
- Runtime URLs are absolute `cosylanguages.github.io` paths, so cross-repo links
  break if a repo is renamed.

## Ecosystem map (13 repos under the `cosylanguages` account)

Core: `COSYlanguages` (gateway), `COSYplatform` (app: auth, classroom, studio),
`COSYdictionary` (datasets + generators), `COSYworld` (dialogue engine game),
`COSYtools` (reference tools), `COSYevents`, `COSYmanuals`, `COSYmagazine`,
`COSYpractice`, `COSYgames`, `COSYstudio`.

Watch-outs:
- `COSYlanguagesss` and `COSYplatform-source` are extra repos not part of the
  documented set. `COSYlanguagesss` is a large (≈450 MB) near-duplicate of the
  gateway with its own GitHub Pages site and overlapping content — prefer
  `COSYlanguages` as the source of truth.
- `COSYlanguages` is a shallow clone in some workspaces; run
  `git fetch --unshallow` (or `--deepen=N`) before history-dependent operations.
- `git push` can fail with `403 ... denied to cosylanguages` even when the token has
  write access. The cause is credential plumbing, not permissions: `~/.gitconfig` sets a
  URL-scoped `credential.https://github.com.helper`, and that helper wins over a generic
  `-c credential.helper=...` override, so it feeds git a token without write scope.
  Push with an explicit URL instead, bypassing the helpers:

  ```bash
  GIT_TERMINAL_PROMPT=0 git -c credential.helper= -c 'credential.https://github.com.helper=' \
    push "https://x-access-token:${GH_PAT}@github.com/cosylanguages/COSYlanguages.git" main:main
  ```

  Before blaming the token, check it with the API (`POST /git/refs` on an existing SHA):
  a `201` means the token is fine and the problem is the helper. Never persist the PAT in
  the remote URL — pass it per command as above.

## Course types

The canonical list of course types lives in COSYplatform (`curriculums/_schema/course-types.json`, documented in its `docs/COURSE_TYPES.md`). Real courses with a page in `courses/`: `general`, `spoken`, `professional`, `travelling`, `relocation`, and `exam`. The exam page is `courses/exam-preparation.html`; `courses/exam.html` redirects to it so the platform's name for the course resolves. `discussion` (speaking clubs from COSYevents, platform only) and `pronunciation` (planned) have no page here.

## Upcoming languages (`languages/coming-soon.html`)

Nine languages have data in the ecosystem but no lessons yet: German, Spanish,
Portuguese, Armenian, Georgian, Tatar, Bashkir, Chuvash and Breton. They live in
`window.COSY_UPCOMING_LANGUAGES` in `js/data/languages.js`, deliberately *not* in
`COSY_LANGUAGES`: the `COSY_COMING_SOON_LANGUAGES` getter merges both lists, while
the nav, the language panel and `getAvailableLanguages()` keep reading only the
five languages we teach. Adding a language here never adds it to the picker.

The page renders one card per entry — code badge, native name, English name,
"Lessons in preparation", a free-vocabulary link to COSYpractice (all nine have
COSYdictionary vocabulary) and the notify form. Cards do not link to `languages/<code>/`
because those pages do not exist; only the free vocabulary is reachable. The line
"our teachers are already learning them" is a single hero paragraph
(`coming_hero_sub`), not a caption repeated on every card. Tests:
`tests/coming-soon.test.js`.

The five language hubs also carry `Course` JSON-LD with
`inLanguage`, guarded by `tests/language-hubs.test.js`.

The daily-life shop directory is a set of collapsed `<details class="shop-category">`
rows. Each summary carries the category heading and a count, and the shop cards
open only on demand; this is the main reason the Explore tab is no longer several
thousand pixels tall. Country tab labels and country names no longer carry flag
emoji in `data/ui/*.json` — the flags rendered as tofu on some systems, and the
labels remain perfectly clear without them.

On screens up to 640 px the Learn course cards, skill cards, practice entries and
resource cards are a two-column grid, and the daily strip keeps its seven tabs on
one horizontally scrollable row. The daily container is also tighter on mobile.
This is what keeps the default hub around 7.0-7.5k px instead of 9k; the desktop
layout is unchanged.

On phones the footer keeps its brand across the top and puts Courses/Explore and
Project/Contact two-up, with the long e-mail on one line; the review card and the
closing CTA also lose their desktop padding. Combined with the two-up cards and
the collapsed shop directory, the default hub is now roughly 6.1-7.2k px tall on
a 390 px viewport. Desktop heights are unchanged.

## Data ownership (do not copy between repositories)

Each kind of content has exactly one owning repository. This repo links to it or
fetches it at runtime; it never stores a second copy.

| Content | Owner | How this repo reaches it |
|---|---|---|
| Vocabulary, word lists, verbs, idioms, daily word/verb/idiom | COSYdictionary | `COSY.loadLanguageData()` → `COSYdictionary/vocabulary/<lang>/index.json` (no local fallback) |
| Curriculum units, lessons, level syllabi, course-type schema | COSYplatform | `COSY.loadCurriculum()` → `COSYplatform/curriculums/<lang>/general/<LEVEL>.json` |
| Grammar points, morphology, manuals | COSYmanuals | `shared/js/grammar-embed.js`, link-outs |
| French pronunciation marathon, A1–C2 | COSYmanuals | `marathons/pronunciation-bootcamp/`; gateway routes are redirect stubs |
| Practice library, drills, Daily Challenge | COSYpractice | Separate product data; the gateway does not fetch it for its daily strip |
| Daily strip speaking, writing, journaling and fun-fact cards | COSYlanguages | `data/daily/<lang>/{speaking,writing,journal,facts}.json` |
| Cultural spotlights, club reviews | COSYevents | `shared/js/daily-spotlights.js`, `shared/js/club-reviews.js` |
| Speaking clubs, schedules, hosts, signup, reviews, club safety | COSYevents | One teaser and a link; no operational copy |
| Articles, podcast, issues, zine and editorial archive | COSYmagazine | One teaser card and language-hub links |
| Print generators, cards, boardgames, boxes and zine templates | COSYstudio | `print-studio/` is the temporary home |

The full product boundary map is [docs/CONTENT_OWNERSHIP.md](docs/CONTENT_OWNERSHIP.md).
It defines the gateway as a front door: a **teaser** (title, one-line description,
link) may live here, but owned content may not. Schedules, host bios, article
bodies, lesson bodies, answer keys, vocabulary lists and full course bodies stay
with their owning repository.

The `languages/<code>/vocabulary.html` and `curriculum.html` pages are link hubs, not
data pages: they must point at the owning repository instead of rendering local lists.
A missing fetch means "no data yet", never "fall back to a local copy".

## About pages (`about/`)

`about/` is a product: `index.html` is the story. It shares `about/info.css` (product-owned,
token-only) and the standard shell. Body copy is English until translated; only
shared chrome and the footer carry `data-translate-key`.

The former `method.html`, `teachers.html` and `clubs.html` pages were removed. Use
the course pages and COSYevents instead; do not recreate them. The footer's
Project column links the story and privacy, so every page carries the route. The
coming-soon cards also carry a first taste (greeting, script, three phrases) from
`window.COSY_LANGUAGE_TASTERS` in `js/data/languages.js`; the card links the owning
manual, magazine, practice and world pages instead of stopping at a notify form.
Tests: `tests/coming-soon.test.js` and the shell/a11y/link suites.

## Placement quiz (`placement-quiz.html`, `js/placement/`)

Account-free CEFR check with five skill threads (grammar, vocabulary, reading,
writing, speaking). Docs: `docs/PLACEMENT.md`. Tests: `tests/placement.test.js`,
`tests/placement-loading.test.js`.

Invariants that were broken before and must not regress:

- **Banks load on demand, not on page load.** `js/placement/bank-loader.js` fetches
  `question-bank-en.js` (192 KB) for English and
  `question-banks-multilingual.js` (127 KB) for the other thirteen languages when
  the learner presses Start or Resume; the quiz page ships neither as a `<script>`.
  `startAssessment()` and `resumeSession()` are `async` and await
  `window.COSYPlacementBanks.load(lang)` before building the engine, and a failed
  fetch renders `bank.error` instead of a blank quiz. First load of the page is
  ~55 KB gzip instead of ~111 KB. Do not add the banks back as page scripts.

- **Prompts are localised, not reused English.** Task text lives in
  `prompts-multilingual.js` (six writing tasks A1–C2 + five speaking tasks per
  language). Read them through `getWritingPrompts(lang)` / `getSpeakingPrompts(lang)`
  in `prompts-and-rubrics.js`; never read `writingPrompts.en` directly.
- **Banks are 42 items per language** (7 bands × 3 receptive skills × 2). Two per
  cell is the floor — with one, the adaptive selector has nothing to choose at that
  difficulty. English has 252 (×12).
- **The evaluator is language-aware.** Connectors, formal markers and the long-word
  threshold come from a per-language profile in `writing-evaluator.js`; tokens are
  split on `\p{L}`, because an ASCII-only tokenizer scored every Greek or Cyrillic
  submission as A1. Called as `evaluateSubmission(text, prompt, { language })`.
- **Ability is estimated, not stepped.** `estimateAbility()` is a Rasch maximum
  likelihood over the answered items and also returns the standard error, which
  drives the reported range and confidence. The old +0.6/−0.6 walk ignored how
  informative each answer was.
- **Item budget is `min(3|8, items available)`.** A budget larger than the bank makes
  a thread run dry instead of ending on a count.
- **Skipping grants nothing.** A skipped task leaves `theta` untouched and is
  reported as `Insufficient Evidence`; speaking is self-assessed through a CEFR
  select because no audio is analysed.
- **Resume rebuilds the used-item index.** State is persisted as JSON, where
  `usedItemIds` (a `Set`) collapses to `{}`; `restoreState()` rebuilds it from the
  saved history, or the first `getNextItem()` after a reload dies on `.has()`.
- **Chrome follows the interface language, questions do not.** All quiz copy lives
  in `js/placement/strings.js` (en/fr/it/ru/el, flat dot keys, `{var}`
  interpolation, English fallback). It is a JS module rather than
  `data/ui/<lang>.json` because the quiz paints before the async dictionaries
  resolve and `t()` returns `''` for a missing key. Static page chrome is hooked
  with `data-placement-i18n="page.title"`; the report localises model output by
  `code` + `params` (`scoreCode`, `diag.*`, `rec.*`), keeping the English `text`
  fields for other consumers. Unknown language codes fall back to English.
  Tests: `tests/placement-i18n.test.js`.
- **The chrome is a friendly check, not an assessment.** "Adaptive" is internal;
  learners see a check that changes as they answer. "Rubric" becomes "What we
  looked at", "band estimate" becomes "level estimate", "lexical range" becomes
  "range of vocabulary", "productive writing ability" becomes "your writing".
  The English table and the fallbacks in `report.js` must say the same thing, or
  a missing string table reverts to the old voice.

## Hybrid section (retired)

`hybrid/` is gone: `bridge`, `magazine`, `radio` and `zine` repeated content owned by
COSYmagazine, `print-studio/` and COSYtools, and the hub itself was a second entry
point. Do not recreate it — link to the owning repository instead.

## Tests

This repo uses the Node built-in test runner. Word Explorer unit tests:

```bash
node --test tests/word-explorer.test.js
```

`tests/html-links.test.js` is the static guard for the published pages: every relative
`href`/`src` must resolve on disk, every `target="_blank"` anchor must carry
`rel="noopener noreferrer"`, every `sitemap.xml` `<loc>` must map to a real file, and
every internal `#fragment` must name an id on its target page.
`tests/metadata.test.js` guards indexable metadata: every page without `noindex`
has a non-empty `<title>` and meta description, and neither is shared with another
page. Redirect stubs and the Google verification token are skipped. The seven French
marathon stubs once shared one description, so a preview described every level.
`tests/architecture.test.js` is the guard for the shell contract (see "Shell
contract" below).
`tests/language-identity.test.js` guards the badge-not-flag rule.
`npm run audit:css` (`scripts/audit-css-usage.js`) reports CSS classes that no
page, script or data file mentions. Every remaining hit is deliberate: the print
stylesheet's hide list (`#cosy-nav`, `.mobile-nav`, the `.wa-fab` and the
manual/audio widgets that must vanish on paper) plus the reserved presentation
hooks listed in `docs/COMPONENTS.md`. The
`.text-center` / `.full-width` utilities and `.btn-tertiary` are also reserved in
`docs/COMPONENTS.md`, inside the skipped shared component layer. The old
`theme-paper` / `theme-contrast` blocks and five focus hooks for classes no page
defines were deleted, which is why the count fell from 34. Treat the
report as a question, not a verdict: classes built at runtime (`'we-g' + index`) or
used by a sibling repo through a shared stylesheet look dead. `css/portal.css` went
this way once `placement-quiz.html` turned out to link it without using a rule. `tests/a11y.test.js` is the static accessibility guard: every
page declares `<html lang>`, every image carries `alt`, every button and link has
an accessible name, every form field is labelled, ids are unique per page and
`aria-labelledby`/`describedby`/`controls`/`owns` references resolve. It cannot
see contrast, focus order or target size, so those still need a browser. There is
no build step, so these checks are the only thing
standing between an edit and a 404 or an off-palette page. Run the whole suite with
`node --test tests/*.test.js`.

Other repos in the org have their own runners (`npm test` in `COSYplatform`,
`COSYtools`, `COSYmagazine`, `COSYdictionary`; `node --test tests/*.test.mjs` in
`COSYworld`/`COSYmanuals`). Supabase/RLS tests require the Supabase CLI + Docker
and only run in CI.

## Voice

Learner-facing copy is calm, friendly and non-competitive. It is a journey, not a
test: prefer "learn", "practise", "build confidence" and "handle" over "master",
"mastery", "rigorous", "engineered" or "high stakes". "Mastery" survives only as the
CEFR C2 level label ("Mastery"), and "Master's" only in degree names. The footer
tagline and the home hero subtitle both read "learn new languages"; do not let one
drift back to "master".

## Brand rule

The project is **COSYlanguages** (or **CL** in tight UI labels). The bare word "COSY"
must not appear anywhere: not in prose, not in `<title>`/meta, not in the UI
dictionaries. Cases settled so far:

- Self-references use "COSYlanguages": `COSYlanguages Ecosystem`, `COSYlanguages
  Placement Assessment`. Editorial issues use "COSYmagazine"; the retired sample
  zine title is not reintroduced.
- Gamification labels use the short form: `CL Points`, "10 CL points for each
  correct answer".
- Sub-site names (`COSYdictionary`, `COSYtools`, `COSYmagazine`, `COSYevents`,
  `COSYplatform`, `COSYpractice`, `COSYmanuals`, `COSYgames`, `COSYstudio`,
  `COSYworld`) are identifiers, not the bare word, and stay. They are not
  translated: write `COSYevents`, not "Cosy Events" or "Événements Cosy".
  "Cosy" may still be an ordinary adjective in prose, never a product name.
- Code identifiers stay too: `window.COSY`, `COSY.*` calls in `onclick`
  attributes, `COSY_I18N`, DOM ids/classes (`cosy-nav`, `cosy-theme-btn`),
  storage keys (`cosy.theme`, `cosy_last_language`), the file names
  `cosy-theme.js` / `cosy*`, and the `cosy-hub-vN` cache name.

Renaming a code identifier is a separate, breaking change: sibling repositories
call `window.COSY` and read the `cosy.*` storage keys.

## Language identity: badges, not flags

A language is not a country. Language identity uses the shared `.lang-code`
badge (`EN`, `FR`, `РУ`, `ΕΛ`, `ՀՅ`, `ქარ`, `ТТ`, `БА`, `ЧӐ`, `BR`) or a script
letter, never a national flag. The rule covers the registry, nav, homepage tabs
and banner, language hubs, 404 buttons, exam headings, placement picker, UI
dictionaries, print selectors and the Comparative Atlas tree. Country references
may keep their flags: the UK broadcaster card, the country tabs and the country
names in `data/ui/<lang>.json`. `tests/language-identity.test.js` guards it.

## Colour tiers: paper, signal, level

`shared/css/tokens.css` is the only palette, and it is published cross-origin, so a
change there recolours every sibling repo at once. It has three tiers:

- **Paper** (unchanged, the default): `--cosy-color-cream` `#FAF7F2`,
  `--cosy-color-surface` white, `--cosy-color-ink` `#1C1917`, sage `#416B49`.
  Surfaces, body text, cards, nav. This is the calm ground the content sits on.
- **Signal** (teal): `--cosy-signal` `#0ABBB5`, `--cosy-signal-secondary` `#0CA2B0`,
  `--cosy-signal-deep` `#087A80`, `--cosy-signal-soft` `#DFFAF8`, gradient
  `--cosy-signal-gradient`. Used *only* where something is alive: active nav, nav
  hover, progress, selection (`::selection`), focus ring, badges, checkmarks.
  `#0ABBB5` is **2.39:1 on white**, so it is a fill and graphic colour, never body
  text or a link. For teal text use `--cosy-signal-ink`, which is
  `--cosy-signal-deep` in light mode and `#7FE7E1` in dark mode.
  `--focus-ring` is the signal colour (3px solid deep teal, teal on dark).
- **CEFR levels**: `--cosy-level-<a1|a2|b1|b2|c1|c2>-{fill,soft,ink}`, aliased
  from the existing palette (green, honey, coral, rose, navy, ink) so the accent
  budget does not grow. `*-fill` stays dark in both themes (white text sits on it);
  `*-soft` and `*-ink` flip with the theme.

Rule of thumb: a new accent may only be introduced by retiring one. The budget is
the signal tier, six course tracks, six levels and the semantic red/amber/green.

Footers are pinned dark in both themes with `--cosy-footer-bg` (`#233827` light,
`#1B2A20` dark). `--cosy-color-sage-deep` flips to a light ink under dark mode, so
using it as the footer background left white text on a cream bar.

### This repository's identity is the signal tier

Sage is the paper; teal is the brand. `--cosy-languages-accent`, `--btn-primary-*`,
the nav CTA (`#cosy-nav .nav-cta`), the home hero primary, active nav
(`.cosy-nav-link.active`, `.mobile-nav-item.active`), button focus, breadcrumb hover
and `::selection` all resolve to the signal tier. Fills use `--cosy-fill-signal`
(the #0ABBB5→#0CA2B0 gradient) with `--cosy-on-signal` (#06201F) — dark ink, because
#0ABBB5 is 2.39:1 on white. Teal text uses `--cosy-signal-ink`, never
`--cosy-signal`. `tests/design-system.test.js` holds the contract: brand accent
wired, fills readable, tier consumed, no page hardcodes the brand hexes. Do not
"fix" the dark ink to white.

## Product identity: form, not hue

`shared/css/tokens.css` also carries an opt-in identity layer, because siblings
link that file directly (COSYevents loads
`https://cosylanguages.github.io/COSYlanguages/shared/css/tokens.css`). A page
sets `data-product` on `<body>` and inherits the rhythm; without the attribute
nothing changes.

| Identity | Product | Form |
|---|---|---|
| `playful` | COSYgames | 22px cards, medium shadow, 700 display, loose tracking |
| `immersive` | COSYworld | 32px cards, deepest shadow, 700 display, tight leading |
| `professional` | COSYtools | 8px cards, flat shadow, sans display, no tracking |
| `social` | COSYevents | 18px cards, base shadow, 600 display |
| `editorial` | COSYmagazine | 4px cards, no shadow, serif display, tight leading |

An identity sets `--cosy-product-*` form tokens only: radius, shadow, display
face, weight, tracking and leading. It may not set a colour, so adopting one
cannot smuggle a new accent past the budget rule — every product keeps the
signal tier. The application block lives at the end of `tokens.css` (section 14)
so a sibling needs one attribute and no extra stylesheet; it targets `h1`,
`.sec-h2` and the shared card classes, and a product's own rules still win
where they are more specific.

`about/` adopts `editorial`; the rest of this repo keeps the defaults.
`tests/design-system.test.js` fails if an identity sets a hex or a palette
token, sets an undocumented product token, or if a page names an identity that
does not exist.

## Shell contract (`tests/architecture.test.js`)

There is no build step, so "each product is independent" is enforced by tests, not
by a bundler. A *product* is `about/`, `comparative/`, `courses/`, `print-studio/`
or `languages/<code>/`; everything else (`css/`, `js/`, `shared/`, `images/`,
`data/`, `fonts/`) is the *kernel*. Five rules:

1. Every real page loads the shell: a tokens stylesheet, `js/core/engine.js`, and
   exactly one `<footer>`. Redirect stubs and the Google verification token are
   exempt.
2. A `<footer>` tag carries no colour (`var()` fallbacks are tokens, so allowed).
3. No product references another product's `css/`, `js/` or `data/`; the kernel
   never references a product. Linking another product's *page* is fine — that is
   navigation.
4. Inline `style=` attributes carry no off-palette colour. The last exceptions are
   seven hexes in the Comparative Atlas HUD, which draws on a fixed dark canvas;
   convert those with dedicated HUD tokens before removing the allowlist.
5. Off-palette colour literals in `.html`/`.css` are budgeted at 399 and may only
   shrink. Add a token instead of raising the number. A literal inside
   `var(--token, #fallback)` is not counted: it is the token's own value spelled out
   for engines without custom properties, and `#fff` counts as `#FFFFFF` because the
   palette compares values, not spellings. Only literals that stand on their own are
   debt, which is why the count is 399 and not the ~790 a raw grep finds. The
   remaining debt is deliberately local: print artefacts (pure greys that must stay
   grey on paper), the login portal, per-language accents in `lang-accents.css` and
   the daily strip's dark theme. Tokenise those with a design decision, not
   mechanically.

Consequence worth knowing: a page that hardcodes a shade fails the suite, and a
page that forgets `engine.js` fails it too.

## Products manifest (`products.json`)

`products.json` is the delete checklist. Each entry is `{ id, dir, entry }` and
`tests/products.test.js` proves the rule the architecture rests on: deleting a
product's folder and its manifest entry may leave navigation links to fix, but it
can never leave a script, style, data or image dependency pointing into the deleted
folder.

- Every product folder on disk is listed, and every listed folder exists.
- `entry` is a real HTML page inside `dir` and is reachable from sitemap, home, nav
  or footer.
- No file outside a product may reference that product's non-HTML assets (`.js`,
  `.css`, `.json`, images, fonts, PDFs). Page links are navigation and are allowed;
  shared code must live in the kernel.
- No product may reference another product's non-HTML assets.

Adding a product means adding its folder and its manifest entry. Removing one means
deleting both.

## Component layer (`docs/COMPONENTS.md`)

`css/components.css` is the kernel's public component layer: buttons, nav, cards,
badges, inputs, floating buttons, toasts and the sticky-directory header. Every
page loads it, so it is the most expensive CSS in the repo.
Keep it for shared primitives only.

Product-owned styles live with the product and are loaded by the product's own
page, after the kernel:

| Product | Stylesheet | Owns |
|---|---|---|
| Comparative Atlas | `comparative/atlas.css` | `.comp-*`, `.family-badge*`, `.insight-card*`, `.observations-panel*`, `.transfer-tip*` |
| Comparative Atlas | `comparative/word-explorer.css` | `.we-*` |
| Coming Soon | `languages/coming-soon.css` | `.coming-soon-cta-*`, `.lang-card*` |
| Courses | `courses/course-roadmaps.css` | course roadmap layout |
| Print Studio | `print-studio/print.css` | print artefacts |

`print-studio/` is a product in this repository but its generator content is owned by
COSYstudio; the pages stay here only until COSYstudio publishes a real print surface
(see `docs/CONTENT_OWNERSHIP.md`). The stylesheet row above covers print layout only.
Print Studio chrome is translated with `print.*` keys in `js/i18n/<lang>.json`; labels
generated at render time (zine covers, page numbers, card footers, definition labels
and data-error cards) read flat `print_*` keys from `data/ui/<lang>.json` through
`window.t()` and re-render on `cosyI18nReady`. The five pages are in the `sw.js`
SHELL so the print tools work offline; bump `CACHE_NAME` when that shell changes.

`css/lang-pages.css` is the kernel stylesheet for the five language hubs and owns
their course cards (`.course-card-*`, `.cc-btn`, `.cc-level`). The card content
(`.cc-icon`, `.cc-title`, `.cc-desc`, `.cc-speak`, `.cc-footer`) lives in
`css/components.css` because the homepage uses the same markup; it used to sit in
`home.css`, which language pages never load, so those cards were partly unstyled.

`css/modern.css` is the global design layer: button and footer polish, the
language-page clean-up and the dark-mode fixes. The homepage's own design (hero,
sections, course rows, reviews, final call) lives in `css/home-modern.css`, which
only `index.html` loads, and it loads before `modern.css` so the later global
rules still win. It used to be the first 500 lines of `modern.css`, downloaded by
every page for no reason.

`docs/COMPONENTS.md` is the inventory: public API, cross-repo nav hooks, reserved
classes. `tests/components.test.js` fails when a documented class is not defined
in the kernel, when a public class is unused, or when a product selector
reappears in `css/components.css`.

The Atlas tabs and Word Explorer active chips use `--cosy-signal-deep` (white
text), not sage; selected language chips use `--cosy-signal-soft` /
`--cosy-signal-ink`. The heatmap mode chips use the same deep teal.

A bare file under `languages/` (for example `languages/coming-soon.html`) belongs
to the `languages` hub, not to a product named after the file. `product()` in
`tests/architecture.test.js` classifies it that way.

## Footer: one source, rendered at source time

`shared/partials/footer.html` is the standard footer. `scripts/sync-footer.js`
renders it into the 41 pages that carry it (`{{root}}` becomes the page's depth
prefix, `{{pin}}` is the home page's "Add to home screen" link), and
`tests/footer.test.js` fails when a page and the partial disagree — so the fix for
a drifting footer is `npm run sync:footer`, never a hand edit. `npm run check:footer`
reports drift without writing.

This is deliberately *not* a runtime footer. An earlier `injectCanonicalFooter`
replaced each page's footer at runtime and silently dropped the six course links;
the partial keeps the markup in the published HTML, so no-JS readers and crawlers
still get it, and a page can still be deleted without touching anything else.

Footer labels are sentence case and name the destination, not the machinery:
"Comparative Atlas", not "Grammar Atlas"; "Reference tools", not "Reference
engines"; "Our story", not "Our Story". They live in `shared/partials/footer.html`
and in all thirteen `data/ui/<lang>.json` files, so change both and rerun
`npm run sync:footer`. The same sentence-case rule covers `course_all` and
`course_name_*`, which appear in course breadcrumbs, the homepage course grid and
the price calculator.

The footer is the one place this repo accepts a source-time generator. Do not
extend the pattern to page bodies: there is no build step, and a partial that
grows into a template engine would be one.

## Why `js/core/engine.js` stays one file

1428 lines, 67 KB raw / 14.5 KB gzip. Splitting it into four classic scripts keeps
the same total gzip and adds three requests to all 49 pages that load the engine; splitting it into ES
modules would break the `window.COSY` global contract that sibling repos and the
`onclick="COSY.*"` attributes rely on. Its inner closures share state (the nav
render, the language panel, the mega-menu) that a file boundary would force into
an explicit interface for no measured gain. Shrink it by deleting dead branches,
not by moving code.

## Internationalisation (one engine, two dictionaries)

`js/core/i18n.js` is the only i18n engine. `js/i18n.js` was deleted: it was a
second engine that re-fetched and re-applied strings, and it existed for its
footer injection only, which now lives in `js/core/i18n.js`.

- Homepage copy is written twice: the static text inside a `data-translate-key`
  or `data-i18n` node is the no-JS fallback, and `data/ui/<lang>.json` or
  `js/i18n/<lang>.json` is what the runtime paints. Change both, or the rendered
  page reverts to the old wording. `js/i18n/en.json` is in the content-voice test
  for this reason.
- `data/ui/<lang>.json` — flat/nested keys, served to `window.t()` and to
  `[data-translate-key]` nodes (nav and footer templates in `engine.js`). Missing
  keys stay empty on purpose: target-language pages are not back-filled with
  English.
- `js/i18n/<lang>.json` — nested keys for `[data-i18n]` chrome in page markup,
  with an English fallback.
- Both files exist for el, en, fr, it, ru; other languages fall back to English
  chrome.
- A `/languages/<code>/` path decides the UI language for that page. Only an
  explicit switch is remembered in `cosy_last_language`, so reading a French page
  does not silently turn the rest of the site French.
- `[data-translate-key]` wins over `[data-i18n]` on the same node, and values that
  carry their own emoji alongside a `.nav-item-icon` are stripped, otherwise the
  nav rendered "🔐🔐 Connexion".
- The footer is per-page markup and is translated in place: every page carries its
  own `<footer>` whose labels use `data-translate-key` (`footer_*`, `course_*`). The
  engine no longer generates one. It used to replace every footer at runtime with a
  generic copy, which silently dropped the six course links, so `tests/footer.test.js`
  now holds the contract: one non-empty footer per page, the standard links present,
  and every label it asks for defined in all thirteen dictionaries.

## Conventions

- Keep changes additive and minimal; do not delete existing functionality.
- Privacy copy spells storage keys and domains as `<code>…</code>`, never as
  Markdown backticks: this site has no Markdown step, so a backtick renders
  literally. The same applies to any page copy that quotes an identifier.
- **Heading levels follow the outline.** A page has one `h1`; section headings are
  `h2`; card titles are `h3`; footer column titles are `h2`. `tests/a11y.test.js`
  fails on any skip, so when promoting a card title, move its CSS size rule with
  it (`.mc-body h3`, `.card-breakdown-box h3`, `.mp-cozy-callout h3`, …) instead
  of leaving an `h4` under an `h2`.
- **Course body copy is plain teacher speech.** `tests/content-voice.test.js` now
  scans the course index and all six course pages for the marketing phrases that
  used to run through them: `high-intensity`, `psychological speaking barrier`,
  `career confidence`, `conquer official`, `oral diagnostic`, `score optimization`,
  `idiomatic fluidity`, `Juridical`, `Demands, Rigor`, `psychological and
  chronological pressure`, `strategic execution`, `Diagnostic Writing Evaluation`,
  `intensive double sessions`, `lexical density` and `syntactic architecture`.
  Use "Legal", not "Juridical". The homepage Course catalog JSON-LD must point at
  `courses/*.html`, not COSYplatform; `tests/metadata.test.js` resolves every
  catalog URL on disk and every JSON-LD `url`/`@id` that points into this repo.
  The course-selection headings read "Is the … Course right for you?", not
  "Course Selection Compass", and the copy avoids "cohort", "coaching",
  "executive" and impossible CEFR promises ("flawless", "effortless", "perfect").
  The Spoken page makes no neuro-linguistic claims, and the Travelling page
  avoids "zero anxiety", "faux-pas" and "fast-track survival" framing. The
  Relocation page is about housing, appointments, health, school and neighbours,
  not "expats", "bureaucracy" or "social integration". The courses index describes
  CEFR levels by what a learner can do (not "pedagogical architecture"), and the
  chooser asks "Which course fits?", not "Course Selection Decision Matrix".
  English copy writes "one-to-one", never "1-to-1", and the hero says that
  speaking makes the language feel familiar rather than that it is the only way
  to become fluent. Lesson packs are named by size ("8-lesson pack"), not by
  "Maestro", and the games card describes the range without a fixed count or a
  list of COSYgames titles. The about pages say "people who moved abroad", not
  "expats", and describe the method as the lesson happening in the language
  rather than "monolingual immersion" or a "special method". The
  placement quiz calls itself a check in the visitor's language ("A friendly
  check, not an exam") and reports plain observations ("Your understanding is
  ahead of your speaking"), not diagnostics, screening or accelerators. The
  privacy page is "Privacy and your data", not data sovereignty: it says what
  stays in the browser, what leaves it and how to clear it. Sign-in is "Sign in", not an authentication
  entry point: most of the site needs no account, and the form says only who the
  account is for. The 404 page says the page is not here and suggests that the
  link may be old or the address may have a typo. The placement feature is
  called a check everywhere the visitor sees it: nav, footer, course buttons,
  page title and about-page links. "Quiz" and "assessment" stay in the file name
  `placement-quiz.html`, the storage key and code comments, not in public copy.
- **Course pages (`courses/*.html`) are half-translated by design.** Their identity
  (`<title>`, `<h1>`), shared chrome (skip link, breadcrumbs, `Main navigation`,
  pagination `aria-label`, FAQ heading, WhatsApp CTA), every call-to-action button and
  the section headings use `data-translate-key` / `data-translate-aria-label` with
  `course_*` keys in all five UI dictionaries. The body copy underneath — CEFR
  descriptors, grammar inventories, exam blurbs — is content and stays in English
  until a translator writes it; do not machine-translate it. When adding a hook, never
  touch `<footer>`: that block is generated by `scripts/sync-footer.js` from
  `shared/partials/footer.html`, and `tests/footer.test.js` fails on any drift. The
  logo `alt` lives in that footer, so it is deliberately not hooked. Course body
  copy uses the same voice: "grammar", "vocabulary", "what you can do", "common
  questions", not "inventory", "rubric drills", "operational proficiency" or
  "strategic remediation". Say "CEFR levels", not "the CEFR framework"; "course
  areas", not "tracks"; "what examiners look for", not "the rubric"; "real past
  papers", not "authentic papers". The exam page says "What examiners mark" and
  "What we practise", not "Examiner Rubric", "Key Demands" or "Strategy"; its part
  headings are `h3` inside the section, so they share one size and stay under the
  `h2`. Page titles and course names are sentence case ("General language course",
  "Exam preparation course"), including the WhatsApp message text. The static text
  inside a `data-translate-key` element must match the dictionary value, because
  that fallback is what a no-JS reader sees.
- The same rule covers the chrome pages — `privacy.html`, `about/index.html`,
  `login.html`, `placement-quiz.html`, `404.html`, `languages/coming-soon.html`: page
  titles, headings, labels, buttons and the storage-console controls are keyed
  (`privacy_*`, `about_*`, `login_*`, `quiz_*`, `notfound_*`, `coming_*`), while the
  legal and story prose underneath stays English until someone translates it.
- `comparative/` holds the Comparative Atlas; Word Explorer is a tab wired in
  `comparative/index.html` (`word-explorer-*.js/css`, docs in `WORD_EXPLORER.md`).
  Only the landing view's data loads up front (`language-meta`, `language-tree`,
  `daily-insights`); `ensureViewData(tabId)` in `comparative/index.html` fetches
  `grammar-inventory` (31 KB), `sound-shifts` and `transfer-notes` the first time
  their tab opens, and renders that panel then. Word Explorer has always loaded
  its own data on first tab activation. Deferring the three saves ~37 KB on a
  page most visitors use for the 3D tree. A new panel must register in
  `ensureViewData` and `ATLAS_DATA`, or it renders empty.
- Shared assets live in `shared/`; i18n strings in `shared/i18n/*.json`.

## Daily elements (ecosystem ownership)

Every daily element stays in the repository that owns it. Do not copy a sibling's
daily content into another repo — link out instead.

| Element | Owning repo | Where |
|---|---|---|
| Noun, verb, adjective and idiom of the day (plus the word, verb + preposition and phrasal verb slots other hosts use) | COSYdictionary | `daily/<lang>/calendar/<slot>/YYYY-MM.json`, `daily/<lang>/idioms.json` (prebuilt monthly by `scripts/build-daily-calendar.cjs`) |
| Practice library, Daily Challenge | COSYpractice | `data/daily/<lang>/speaking.json`, `writing.json`, `hub.js`; a separate daily product, not fetched by the gateway strip |
| Speaking, writing and journaling cards for the daily strip | COSYlanguages | `data/daily/<lang>/speaking.json`, `writing.json`, `journal.json`; A2–C2 has 50 general + 50 exam speaking and 50 general + 50 exam writing per level in the eight exam languages; the six general-only languages carry 50 general speaking and writing cards per level; journaling is 50 cards per level, rebuilt with `scripts/build-journal-writing.js` |

The gateway's local daily bank is intentionally independent of COSYpractice: the eight exam languages carry 50 general + 50 exam speaking and 50 general + 50 exam writing cards at A2–C2; Armenian, Georgian, Tatar, Bashkir, Chuvash and Breton have no exam track. All 14 carry 50 journaling cards per level. A1 stays general-only because the strip hides exam prep below A2.
| Fun fact + hub daily strip | COSYlanguages | `data/daily/<lang>/facts.json`, `js/daily-strip.js` |
| Cultural spotlights (holiday, science, music, film & TV) | COSYevents | `shared/js/daily-spotlights.js`, rotated by the `daily-spotlights` workflow |
| Daily drills (conjugation, prepositions) | COSYtools | `index.html#daily`, `shared/js/daily-feed.js` |

The shared directory that links all of these together is `js/daily-directory.js` +
`css/daily-directory.css` in this repo. Sibling repos load it cross-origin (like
`js/daily-strip.js`) and mount it with
`<div data-daily-directory data-self="data|practice|languages|events|tools">`.
`data-self` marks the host's own card "You are here"; `data-lang` localises the
heading. A standalone mount without `data-lang` reads `<html lang>`, which the i18n
engine sets to the interface language, and it re-renders on `cosyI18nReady` and
`cosyLanguageChanged`. When the daily strip mounts the directory it pins
`data-lang` to the language being practised, so the whole daily box switches
together. Card titles and descriptions live in `CARD_I18N` (en/fr/it/ru/el) and
win over the English titles the COSYtools registry sends. Keep its `DESTINATIONS`
list in step with COSYtools `shared/js/daily-feed.js` `DAILY_DESTINATIONS`, except
for COSYplatform: the gateway does not advertise a tongue-twister surface, so the
`platform` destination is absent and `HIDDEN_DESTINATIONS` drops it even when the
registry sends it. Tests: `tests/daily-directory.test.js`.

The homepage hero puts a compact language picker above the daily strip
(`js/daily-language-picker.js`). It calls the strip's public `setLang()` and
remembers the choice in `cosy.dailyLang`, so switching the daily language does not
change the interface language. It never mounts a second strip. The strip's chrome
(title, tabs, `Level:`, `Follow-up questions`, `Listen`, `Mark done`, reveal and
translation buttons, directory heading) follows the language being practised:
`js/daily-strip.js` fetches `data/ui/<lang>.json` for that language, caches it in
sessionStorage, and falls back to `data/daily/<lang>/strip-ui.json` (German uses
this), then to the band-guide `chrome` and the English literals when no dictionary
exists. There is no `Next` button; the tabs are the navigation.
Card relations come from the calendar JSON: `antonyms` at every level,
`synonyms` and `derivatives` from B1. The strip renders a compact facts row (CEFR,
part of speech, IPA, case, pattern), then labelled rows for derivatives, antonyms,
synonyms, literal meaning, common mistake, sounds and tips, and the example as its
own quote block. `item.meta` keeps the old flat bullet string for tests and other
consumers. A host can name its own directory card
with `data-directory-self`; the default is `languages`.

### Daily bank: no template scaffolding

The generated speaking, writing and journal cards once embedded the topic or task
in a fixed skeleton — `sobre el tema «la salud»`, `Zum Thema „…“`,
`Para a tarefa «…»: …`, `Che cosa cambieresti parlando della …?`. Those labels are
not content. `scripts/repair-daily-templates.py` removes them (idempotent, `--check`
reports without writing) and is the script to rerun after a bulk card import. It
keeps every id, count and level intact. The same pass also strips topic-derived
German compounds after `Welcher/Welches/Welche` (`Welches Internetopfer…` →
`Welches Opfer…`), collapses French `de de`, fixes `?.` and double spaces, and
aligns the Italian/Spanish closing question with the prompt's register
(`Presentati… Puoi dirmi di più?`).

`scripts/audit-daily-quality.js` now fails on a surviving label: a follow-up whose
colon prefix names the task, topic or exam; the Spanish/Portuguese `el tema «…»`
wrapper; the German `Thema „…“` wrapper; the Italian `parlando di…` tail; and a
quoted topic in Armenian, Georgian, Tatar, Bashkir, Chuvash or Breton. Russian and
Greek prompts keep the standard `на тему «…»` / `θέμα «…»` citation because removing
the quotes would need case declension, but their follow-ups use `этой теме` /
`αυτό το θέμα`. The same script normalises exam metadata: duplicate exam names are
collapsed (`C1 Advanced (CAE)` → `Cambridge C1 Advanced`), clearly wrong part
labels are corrected, and a small `CARD_OVERRIDES` map tags cards whose activity or
exam label must point at a COSYgames surface.

### Speaking tab (curated CEFR prompts + exam brief)

The Speaking tab reads COSYpractice `data/daily/<lang>/speaking.json`. Every one of
the 14 languages has curated prompts (`"curated": true`) for all six exact
levels — A1, A2, B1, B2, C1, C2 — modelled on the real speaking part of the exams each
language is taught for: IELTS, TOEFL iBT, Cambridge, Trinity and ECPE for English;
DELF/DALF and TCF; CILS and CELI; ТРКИ (ТЭУ/ТБУ/ТРКИ-1–4); Ελληνομάθεια; DELE and
SIELE; Goethe, ÖSD and telc; CAPLE and Celpe-Bras; the Armenian, Georgian, Tatar,
Bashkir and Chuvash state language exams; and the Breton Diplom war ar Brezhoneg
(DAB). Every curated entry carries the exam brief:
`exam`, `part`, `task`, `prep_seconds`, `speak_seconds`, `follow_ups` (one or two
questions). `exam` and `part` are required by the validator, and `part` names the
exam's own speaking part ("Part 2 · Long turn (cue card)", "Sprechen Teil 1 · Vortrag",
"Tarea 1 · Monólogo", "Задание 1 · Монолог по теме").
The strip paints only the speaking timer ("Speak 2 min") and the follow-up list; the
exam name, part label, task and preparation timer stay in the data but are no longer
rendered as chips, so the prompt itself carries the task. The CEFR band guide that
used to sit under the prompt (what the band expects,
the can-do descriptor, the certifying exams) was removed; only the localized control
labels from `data/daily/<lang>/band-guide.json` are still used (see "Band guide" below).
Fields stay optional at render time, so prompts
without them (including cached ones) still render; the brief is speaking-only. Validate
in COSYpractice with `node scripts/validate-daily-prompts.js`. Tests:
`tests/daily-strip.test.js`.

French cards also carry `theme`, the category id from
`COSYpractice/data/exam/fr/delf-dalf-themes.json`. It is optional metadata: only
cards already mapped to a catalogue category carry it. Do not fill it with keyword
guesses — a book review about food belongs to `alimentation`, not
`loisirs-culture`, and a simple matcher gets that wrong. The catalogue lists the DELF B1,
DELF B2, DALF C1 and DALF C2 themes supplied for exam preparation (55 categories,
545 themes) with the official task shapes, exam-format notes, method advice and
example subjects. The Exam Preparation course page (`courses/exam-preparation.html`)
renders all of it through `js/exam-themes.js`: format notes and parts are always
visible, while method and example subjects sit in a collapsed details block per level.
DALF C2 writing is a single structured text of 700 words minimum in 3 h 30, not a
250 + 300-word pair. COSYpractice's `node scripts/test-exam-themes.js` fails if a
category has no speaking or writing card at the matching exam, or if the C2 writing
format regresses.

Coverage floor, enforced by `node scripts/test-speaking-coverage.js` in COSYpractice:
**≥12 curated exam cards and ≥6 general cards per CEFR level group in the eight
exam languages**, and the general track must use all twelve activities in all
fourteen languages. Armenian, Georgian, Tatar, Bashkir, Chuvash and Breton teach the
general course only: their exam cards were deleted on 2026-12-11 (3,000 cards) and
the coverage scripts require zero exam cards for them. Add cards, never drop below
the floor. Every language clears it in every level group. The library now holds
13,801 curated cards, each filling one exact level-slot: English 1,201; French,
Russian, Italian, Greek, German, Spanish and Portuguese 1,200 each; the six
general-only languages 700 each. The six hold 200 cards at A1 and 100 at each of
A2–C2 (50 general speaking + 50 general writing); the eight exam languages target
200 at every level. New ids are `<lang>:speaking:x<n>` (exam), `gx<n>`/`gy<n>`
(general) and `p<n>` (richer-language exam gaps) to stay clear of the legacy
`1..10`, `c1..cN` and `g1..gN` ids. New exam cards continue the `c<n>` sequence at
the highest number already used unless a batch reserves `x<n>`.

## Daily speaking prompts: exam and general tracks

`data/daily/<lang>/speaking.json` in COSYpractice has two kinds of card.

- **Exam track** (default): `exam` + `part` + `task`, modelled on a real exam task.
- **General course** (`"track": "general"`): no exam; carries `activity` instead
  (brainstorm, analyse, describe, compare, discuss, narrate, role-play,
  problem-solving, interview, plan, present, identify).

`data-track="general"|"exam"` narrows to one track. Cards are ranked by level
distance only.

Every curated speaking **and writing** card carries exactly three `follow_ups`.
They are the self-practice conversation, not a literal examiner script. The first
ones are hand-written per card; the rest come from
`COSYpractice/data/daily/_question-bank.json` via
`scripts/apply-daily-followups.js`, which is idempotent. The validator rejects a
curated card with fewer or more than three. The bank is translated into all 14
languages.

**Six separate levels, for every language.** The daily filter exposes six exact
levels — A1, A2, B1, B2, C1, C2. `levelInBand()` compares exact values, so a B1
card never appears at B2 and a C1 card never appears at C2. COSYpractice tags
every curated card `A1`, `A2`, `B1`, `B2`, `C1` or `C2`; the 1,109 old paired
cards were split by their exam level, with general cards alternating to keep both
levels supplied. `window.COSY_DAILY_LEVELS` in `js/data/languages.js` gives every
language all six daily levels, because the daily library is complete at A1-C2.
`window.COSY_LANGUAGE_LEVELS` stays the separate lesson roadmap (`en`, `fr`, `ru`
all six; `it` and `el` A1-B2; the other nine A1-A2 until lessons start), so a
shorter lesson roadmap never hides daily cards that exist.

A host can override one mount with `data-levels="a1,a2,b1,b2"`; the old
`b1-b2`/`c1-c2` tokens still expand to both levels. When a mount is narrower than
the chosen level, the strip clamps to the nearest available band and prints
`strip_levels_limited` ("This language currently offers A1 · A2."). Stored
preferences and URL parameters that still carry a pair are migrated to the lower
level. The same daily map is copied into `js/daily-strip.js` because sibling repos
embed that file without the registry. Tests: `tests/daily-strip.test.js` (six-level
suite).

The COSYpractice files now carry no `B1-B2` or `C1-C2` tags. The 2026-12-10 split
assigned exam cards by their exam level (B1 Preliminary, ISE I, DELF B1, ТРКИ-1
and equivalent state exams to B1; B2 First, ISE II, IELTS, TOEFL, DELF B2,
ТРКИ-2 to B2; the advanced exams to C1 or C2). General cards had no exam label,
so they alternate within each old pair. `COSYpractice/docs/DAILY_PROMPTS_AUDIT.md`
records the exact count per level. `validate-daily-prompts.js` rejects a paired tag,
so a `B1-B2` or `C1-C2` card cannot return. Every level now clears its target
(200 cards in the exam languages, 100 in the six general-only languages); keep it
that way when adding cards.

The Speaking and Writing tabs now carry a small **Track** switch: General course
(default) or Exam prep. The two options are emoji-only (📖 and 📝) with their
localized names kept in `aria-label` and `title`; A1 hides the switch. The
buttons are 44 × 44 px, the inner emoji is `pointer-events: none`, and the click
handler reads `currentTarget`, never `event.target`. It writes `cosy.dailyTrack`, filters with the same
`data-track` contract a host can set on the mount, and keeps exam candidates away
from course material and vice versa. General, spoken, relocation, travelling and
professional courses share the general pool. A1 is general-only: 100 general
speaking + 100 general writing, because exams start at A2. A2–C2 target 50 exam
speaking + 50 exam writing + 50 general speaking + 50 general writing in the eight
exam languages. The six general-only languages hide the switch entirely,
force `general` even when `cosy.dailyTrack` is `exam`, and target 50 general
speaking + 50 general writing per A2–C2 level (100 + 100 at A1). That set lives in
`GENERAL_ONLY_DAILY` in `js/daily-strip.js` and as `GENERAL_ONLY` in the two
coverage scripts and `COSYpractice/scripts/audit-daily-library.js`.
`audit-daily-library.js` reports the gap (`--gaps` for every cell, `--strict` to
fail below target). The current library holds 13,801 exact-level cards, one slot
each: English 1,201; the other seven exam languages 1,200 each; the six
general-only languages 700 each. French A1 keeps the DELF A1 task shapes as
unlabelled general practice: speaking Parts 1–3,
writing Exercise 1 (form) or Exercise 2 (40 words minimum, 20 minutes). The
per-level target is a multi-batch authoring job. No A1 card may carry an exam
name or part; the validator rejects it, and the strip hides the track switch at A1
and forces general practice even when `cosy.dailyTrack` is `exam`.

**Prompts must be answerable alone.** The strip supplies no image, audio, chart,
reading passage, link, teacher or partner. A card may ask about the learner's own
room, photo, town or an imagined scene, but must not say "look at this photograph",
"read the passage", "listen to the lecture", "compare these two pictures", "refer to
the given texts" or "talk to your partner". More than a hundred such prompts were rewritten in
all 14 languages, IELTS Task 1 charts now state their figures in the prompt, and the
audit is in `COSYpractice/docs/DAILY_PROMPTS_AUDIT.md`.

Speaking cards show only the speaking timer; the preparation timer is no longer
rendered at any level. Validator: `node scripts/validate-daily-prompts.js`
in COSYpractice. Tests: `tests/daily-strip.test.js` here.

### Daily cards that lead into a game

A speaking card whose `activity` is `role-play` links to
`COSYgames/roleplay/?level=<level>&lang=<code>&card=<id>`, one whose activity is
`interview` links to
`COSYgames/100-questions/?deck=interview&level=<level>&lang=<code>&card=<id>`, and
one whose activity is `describe` links to
`COSYgames/scene-match/?mode=photo&track=general&level=<level>&lang=<code>&card=<id>`.
The `card` value is the original COSYpractice card id (`item.raw.id`). Roleplay
selects that exact card, 100 Questions renders a dedicated exact-card screen, and
Scene Match auto-starts with the exact prompt and follow-ups. If the id is missing
or the fetch fails, each game falls back to its normal level-based card.
`gamePracticeLink()` in `js/daily-strip.js` derives the URL from the card, so no
game URL is stored in the daily JSON. Exam role-play links add `&mode=exam`;
COSYgames Roleplay then opens two cards — an **Examiner** card with the exam
script, hints, follow-up questions and marking criteria, and a **Student** card
with the task and timing. The examiner briefs live in
`COSYgames/roleplay/exam-briefs.js` and cover IELTS, Cambridge, Trinity, TOEFL,
ECPE, DELF/DALF, TCF, CILS, CELI, ТБУ/ТРКИ and Ελληνομάθεια. The link is only shown where the game has
content: Roleplay covers en/fr/it/ru/el, and the interview deck covers en/fr/ru.
Both games have **General** and **Exam** controls: Roleplay filters general
`role-play` cards or exam speaking cards; 100 Questions offers a general
conversation path (A2-B1 stages) or the full exam interview. Photo Description
(the former Scene Match) also has general and exam task toggles and uses real
photographs. Labels are `strip_game_role_play` and `strip_game_interview` in the
five UI dictionaries, and the link opens in a new tab with
`rel="noopener noreferrer"`. Tests: `tests/daily-strip.test.js`.

Dialogue, role-play and picture-description practice is owned by COSYgames, so the
gateway does not author those cards. It tags the matching daily cards with the
activity the strip needs, and the exam page links the CILS `Dialogo con
l'esaminatore`, the Russian dialogue line and the Greek picture-description and
dialogue line to the same games. A missing CILS Parte 1 card at B2-C2 is therefore
intentional: the dialogue lives in COSYgames Roleplay, not in this bank. Greek oral
cards carry task labels from their leading verb (`Περιγραφή`, `Ανάλυση`, …), and
`Είστε σε …` prompts are tagged `role-play` so the strip opens COSYgames Roleplay.
English exam timers are per-card speaking times from `EN_SPEAK_SECONDS` in
`scripts/repair-daily-templates.py`, not whole exam-part durations.

## Daily writing prompts: exam and general tracks

`data/daily/<lang>/writing.json` mirrors the speaking files, with the same two
tracks. Writing cards carry their own scaffolding:

- `genre` – what the learner is producing ("Formal email", "Essay", "Review").
- `word_min` / `word_max` – the word target, shown as "140-190 words".
- `write_minutes` – the time limit, shown as "40 min".
- `checklist` – 2–3 self-check points, kept in the data but no longer rendered.
- `follow_ups` – exactly three questions shown after the draft.

Writing cards show only the word target and the time limit, plus the follow-up
questions after the draft. The exam name, part label, task, genre, activity and
checklist stay in the data but are not painted, because the prompt carries the
task. They never show the speaking-only fields (`prep_seconds`, `speak_seconds`).

Every level, including A1, shows the `write_minutes` chip. Tests:
`tests/daily-strip.test.js`.

Coverage floor, enforced by `node scripts/test-writing-coverage.js`: **≥6 curated
exam cards and ≥4 general cards per CEFR level group in the eight exam languages**,
complete scaffolding on every curated card, and all twelve writing activities used
per language. The six general-only languages must keep zero exam cards. New
ids are `<lang>:writing:x<n>` (exam) and `wx<n>`/`gx<n>` (general), clear of the
legacy `1..10`, `c1..cN` and `g1..gN` ids. Authoring rules of thumb: exams at each
level group follows IELTS, TOEFL, Cambridge, DELF/DALF, Goethe, DELE and ТРКИ task
shapes; general cards name a real-life writing situation, not an exam. The
`wy0`/`wy1` ids are the age-neutral A1 replacement and the B1
school-magazine review added in the 2026-11 audit.

### Writing draft

The writing tab keeps a draft in `localStorage` under
`cosy.dailyDraft.<lang>.<card-id>`, so a reload does not lose it. The draft is
local; nothing is uploaded. The former "Copy for teacher" and "Download" buttons
were removed, and their `strip_copy_*` / `strip_download*` labels are gone from
every daily dictionary. The remaining draft labels are `strip_draft_*`.

Speaking practice is recorded in COSYpractice's speaking widget
(`_engine/core.js`, `MediaRecorder`). The old "Submit Recording" button awarded
points without recording anything; it now downloads the real audio file and says
so. `scripts/audit-daily-quality.js`
in COSYpractice is the report-only guard for template prompts, grammar flags,
over-long timers and short C2 writing cards.

### Date-aware journal occasions

`data/daily/<lang>/journal-occasions.json` holds 49 occasion cards per language
(`level: "all"`, `occasion`, `occasionLabel`, three follow-ups). Monday, Friday,
Saturday, Sunday and the eight season boundaries have three variants each; the
month/year boundaries, holidays and civic days have one. The Journal tab picks a
variant by day of year, so a season does not repeat the same prompt
every time. The scheduled set is beginning/end of month;
beginning/end of year; beginning/end of spring, summer, autumn and winter;
Halloween, Christmas, Valentine's Day, New Year's Eve, Easter, Mother's Day,
Father's Day, Earth Day and International Women's Day. The banks still hold Monday,
Friday, Saturday and Sunday cards, but these are not scheduled: ordinary days show
the learner's level card. `js/journal-occasions.js`
owns the date rules and is loaded before `js/daily-strip.js`; it is in the service
worker shell. Priority: movable/civic days, then holidays, then season boundaries,
then month/year boundaries. Easter follows the Western calendar
except `el`, `ru` and `ka` (Orthodox). Mother's Day is the second Sunday of May
except `fr` (last Sunday of May), `es`/`pt` (first Sunday) and `ru` (last Sunday of
November). Father's Day is the third Sunday of June except `it`/`es`/`pt` (19
March), `de` (Ascension) and `ru` (third Sunday of October). Seasons are
meteorological and Northern Hemisphere; "beginning" is the first seven days and
"end" the last seven. The base bank stays 50 cards per level; the occasion bank is
separate. Bump `cosy_journal_v15_<lang>` when the base bank changes and
`cosy_journal_occasions_v4_<lang>` when the occasion bank changes. Tests:
`tests/journal-occasions.test.js`.

The English, French and Russian journals (300 cards each) and their occasion banks, and the
Spanish journal (300 cards), are hand-written with card-specific follow-ups.
`scripts/build-journal-writing.js` skips hand-written languages (`HAND_WRITTEN`), and
`scripts/repair-daily-templates.py` must not be run on these journals. The French journal
uses first-person diary openings (as do the Russian one, "Дорогой дневник, …", and the Spanish one, "Querido diario, …"); the English one uses second-person voice.

## Band guide file (localized control labels, `data/daily/<lang>/band-guide.json`)

One file per language, all 14, including `cv` (which has no `data/ui` file). The
strip no longer renders a CEFR band guide block, so only the `chrome` labels are
still consumed:

```json
{ "lang": "ru",
  "ui":     { "what": "…", "focus": "…", "canDo": "…", "length": "…", "exams": "…" },
  "chrome": { "level": "…", "prep": "…", "speak": "…", "words": "…",
              "followUps": "…", "checklist": "…" },
  "bands":  { "a1": { "label": "A1 · Уровень выживания",
                         "speaking": { "canDo": "…", "expects": "…", "focus": "…", "exams": "…" },
                         "writing":  { "canDo": "…", "expects": "…", "focus": "…", "exams": "…", "length": "…" } } } }
```

`chrome` carries the panel's own labels ("Level:", "Speak", "words",
"Follow-up questions") **in the language being practised**,
so it is a fallback only: the strip reads those labels from `data/ui/<lang>.json`
(`strip_level`, `strip_speak`, `strip_words`, `strip_follow_ups`)
first, because a French interface practising English must still
say "Niveau :" and "Questions de suivi". `prep`/`strip_prep` and
`checklist`/`strip_checklist` remain in the files but are no longer read: the
preparation-timer chip and the writing self-check list were removed.
`listen` and `practice` remain in
the files but are no longer read: the "🔊 Listen" button and the "🚀 Practice in Hub"
link were removed from every tab, so the only footer link left is the COSYtools one
on the verb tabs.
`ui` and `bands` are retained in the files but no longer rendered; the per-language
`exams` strings are the reference for which exam certifies which band. The `bands`
keys stay paired (`a1`, `a2`, `b1-b2`, `c1-c2`) because that content is dormant;
split them only if the guide is rendered again and someone writes B1 and B2 apart.
`fetchBandGuide()` loads the file once per language and caches it in
`sessionStorage`; a missing or broken file leaves the English defaults in
`js/daily-strip.js`, so a partial translation degrades to English rather than
blanking. The lookup order is: UI dictionary, then the guide's `chrome`, then English. Tests: `tests/daily-strip.test.js` (completeness, localized labels,
no-English-leak, fallback, language switch).

## Ecosystem strip (shared, top of every site)

`js/ecosystem-strip.js` + `css/ecosystem-strip.css` render the shared
"🌐 Ecosystem" surface for every COSYlanguages site except the hub. Sibling repos
load it cross-origin and mount it with `<div data-ecosystem-strip data-self="events">`;
`data-self` (the repo's key) drops the host's own link and `data-lang` localises
the chrome. The map has two visible tiers:

- **Free & open:** COSYlanguages · COSYdictionary · COSYtools · COSYpractice ·
  COSYmanuals · COSYevents · COSYgames · COSYmagazine · COSYworld.
- **Students & teachers:** COSYplatform (hub/workspace) and the COSYevents live
  classroom. Both stay visible to signed-out visitors as locked cards that lead to
  sign-in; they unlock from the shared Supabase key `cosy-auth`. Role checks remain
  on the destination pages, never in the strip.

A host with a top bar renders one `[data-ecosystem-links]` placeholder. The strip
fills it with a single Ecosystem trigger and hides the bottom-right dock on desktop;
on mobile the trigger is hidden and the dock becomes the bottom sheet. Do not add
four quick links beside the trigger: that recreates the old duplicate navigation.
Pages without a top bar keep the dock. COSYmanuals became public on 2026-11-16, so
do not re-gate it in the strip, the mega-menu, `config.js` or page copy. Do not
hand-write the bar in a sibling repo — mount this component instead. Tests:
`tests/ecosystem-strip.test.js`, `tests/manual-access.test.js`.

### Favicon contract

Every indexable page links one square brand icon: a 192 px PNG or an SVG. Keep
`rel="icon"` local to the repo; never point it at a 1500 px master logo, a raw
`raw.githubusercontent.com` URL, or a cross-repo file. Pages that already ship an
`apple-touch-icon` reuse the same asset. Templates that generate pages must carry
the same tag, otherwise the next build reintroduces the oversized icon. The shared
family mark lives at `images/logos/cosylanguages-192.png`; product-specific marks
use their own 192 px export.

### Chrome rendered by JavaScript

Anything the JS builds itself (nav and mega-menu in `js/core/engine.js`, the daily
strip in `js/daily-strip.js`) must resolve its labels through the dictionary, never
from a template literal alone:

- `js/core/engine.js` uses `tt(key, englishFallback)`; nav labels go through
  `getNavLabel`. `COSY_ECOSYSTEM_MENU` keys derive `eco_<key>_title` /
  `eco_<key>_promise`, groups derive `eco_group_<accentKey>`.
- `js/daily-strip.js` uses `t(key, englishFallback)`; tab labels carry `labelKey`,
  speaking activity chips derive `strip_activity_<key>`, parts of speech derive
  `pos_<value>`.
- Keys live in `data/ui/<lang>.json` for all five UI languages (`el`, `en`, `fr`,
  `it`, `ru`); a missing key would blank the label in that language.

Two timing traps, both already paid for:

- The constructor of a component runs before the dictionary lands, so a value read
  there stays English forever. Resolve labels per render (see the `title` getter).
- The daily strip's meta line is assembled in `buildMeta(item)` at render time, not
  once in `parseDailyItem`, otherwise "Example:", "Pattern:" and friends freeze in
  the language that was active while the data was fetched.

`tests/component-i18n.test.js` fails when a component asks for a key no dictionary
has, when a label is hardcoded again, when a page carries its own translation table
(`const UI_TEXT`), or when a page hardcodes `<base href="/COSYlanguages/">`.

### Language picker (5 + 9)

Hovering the `+ 9 languages` trigger opens the menu, and crossing the gap to the
menu must not close it: the menu's `pointerenter` cancels the close timer and the
trigger's `pointerleave` gives a 450 ms grace period.

`shared/js/language-menu.js` is the one language picker. It keeps the five teaching
languages visible and moves the nine upcoming ones into a `+ 9 languages` menu, so a
14-language surface never becomes a 14-row list. A host opts in with
`data-language-menu` on its `<select>`; the component hides the select, renders the
pills, dispatches `change`, and keeps the native element in the form flow.
`data-language-attr` copies the code onto the pills for page filters,
`data-language-main-group-id` names the primary group, and `data-language-dev-only`
lists codes that should reveal a host's development switch. A host that repopulates
its `<option>` list calls `COSYLanguageMenu.rebuild(select)`; `enhance()` is
idempotent and would keep the stale pills.

Sibling repositories vendor the file at `shared/vendor/language-menu.js`; their
independence checks reject a cross-origin script tag. The gateway copy is the source
of truth, so keep the vendored copies byte-identical. Tests:
`tests/language-menu.test.js`.

### 404 page

`404.html` answers unknown paths at any depth, so it derives `<base>` from the URL at
runtime (`/COSYlanguages/` on Pages, `/` locally or on a custom domain). A hardcoded
base made every stylesheet and script 404 outside Pages, which silently disabled the
whole i18n engine. The page has no translation table of its own: its text and links
carry `data-translate-key` (`notfound_title`, `notfound_desc`, `nav_*`,
`footer_placement_quiz`) and its language buttons call `setUILanguage`, so the nav,
the footer and the page text switch together.

### Shared theme engine (opt-in)

The same file carries the shared dark-mode engine. Add `data-theme-toggle` to the
mount to opt in: the saved or system theme is applied on load and, when the page
has no theme control of its own, a toggle is appended to the bar's trailing slot.
Pages without the attribute are not touched. The engine reads and writes the same
keys as the per-site `cosy-theme.js` (`cosy.theme` primary, `cosy_theme` /
`ce-theme` legacy), so the choice follows the visitor across the ecosystem.

A page that already ships its own control (`[data-cosy-theme-toggle]`,
`#cosy-theme-toggle`, `#bn-theme`, `.cg-theme-btn`, `.ev-theme-btn`,
`.dh-theme-btn`, `.theme-toggle-btn`, `.cosy-theme-btn`) is left alone — the bar
never adds a second toggle. Only opt in a page whose stylesheet chain reaches the
dark tokens (`tokens.css`, directly or via `style.css`); a page without them would
show a toggle that does nothing.

### Dark surfaces in page CSS

Text tokens flip with the theme, so a hard-coded cream or white surface leaves
light text on a light card. Surfaces must follow `var(--cosy-color-surface)` /
`var(--warm-white)`, or carry an `html[data-theme="dark"]` / `body.theme-dark`
override. This was the defect in `css/course-roadmaps.css` (the `.course-hero-modern`
gradient started at `#ffffff`, and the decision cards were white) and in the
Comparative Atlas hero (`comparative/index.html`, whose gradient fell back to
`#f4efe6`). Active Atlas tabs and Word Explorer chips also pin a dark accent under
dark theme, because `--sage-deep` / `--sage-dark` flip to light and would otherwise
leave a light chip on the dark panel. `tests/theme-consistency.test.js` guards the
general rule.

### Accessibility preferences

`shared/js/cosy-theme.js` runs in every page head before paint, so it also applies
`cosy_accessibility_text_scale` and `cosy_accessibility_reduced_motion` as
`<html data-text-scale>` / `data-reduced-motion`. The matching rules live in
`css/modern.css`, the global layer every page loads (the language hubs skip
`css/base.css`, so that file cannot own a site-wide rule). `tests/accessibility-boot.test.js`
covers the kernel path. There is still no site-wide control for these two settings.

### Contact chooser (WhatsApp or Telegram)

`js/core/ui.js` owns the one contact dialog (`css/contact-chooser.css`, loaded on
demand). The nav "Contact us" CTA and the mobile-menu CTA carry
`data-contact-chooser`; the floating `.wa-fab`, the homepage hero, the about hero
and the course hero WhatsApp CTAs opt in too. The homepage hero uses
`nav_contact` ("Contact us") rather than the WhatsApp-specific `hero_cta_wa`
label, because it opens a choice. The chooser offers WhatsApp and Telegram
(`https://t.me/jamesyork`). The WhatsApp link inherits the trigger's `href`, so a
course-specific prefilled message survives. Footer Telegram links use the same
direct contact URL. Tests: `tests/contact-chooser.test.js`,
`tests/footer.test.js` (link present) and `tests/component-i18n.test.js` (labels
exist in all five UI dictionaries).

## Embeddable content (stable IDs + cross-repo embeds)

Content that other repos quote gets a stable id and an embed component, so pages
link to the source of truth instead of copying it.

| Content | Owning repo | Id / data | Embed |
|---|---|---|---|
| Grammar point | COSYmanuals | `<main id="<lang>-<level>-<slug>" data-grammar-point="…">`; registry `data/grammar-points.json` + `.index.json` (built by `scripts/assign_grammar_ids.py`) | `shared/js/grammar-embed.js` → `<div data-grammar-embed="en-a1-adjectives"></div>` |
| Verb conjugation table | COSYdictionary | `conj:<lang>:<verb-slug>:<form>` (e.g. `conj:fr:etre:present`); `shared/conjugation-registry.json` + `shared/conjugation-index.json` (built by `scripts/build-conjugation-registry.mjs`) | `shared/conjugation-embed.js` → `<div data-conjugation-embed="conj:fr:etre:present"></div>` |
| Speaking-club review | COSYevents | hand-authored `data/club-reviews.json` | `shared/js/club-reviews.js` → `<div data-club-reviews></div>` (all) or `data-club-reviews="<club-slug>"` (one club) |

Both embeds render into an isolated shadow root and fetch cross-origin, so a host
page needs only the mount element plus the component script. A conjugation id may
name a single language (`conj:fr:etre:present`) or every language for one verb
(`conj:be:present`, limited with `data-conjugation-embed-langs="en,fr"`).
Grammar points also have an offline edition: `manuals/<lang>/print/full.html`
(booklet) and `full.pdf`, wired into each print hub. Tests:
`COSYmanuals/tests/grammar-embed.test.mjs`, `COSYdictionary/tests/conjugation-embed.test.mjs`,
`COSYevents/scripts/test_club_reviews.js`.


## Navigation internals worth knowing before refactoring

- Two mobile surfaces, both live: `#cosy-mobile-menu` (engine drawer, built by
  `js/core/engine.js`) and `.mobile-nav` (fixed bottom bar, created at runtime by
  `init()` in `js/core/ui.js` — no HTML page contains it, so a grep of `*.html` says
  it is dead when it is not). `CSS` for the bottom bar lives in `css/mobile.css` and
  `css/components.css`.
- At 360px and below the header compacts (`#cosy-nav` gap 4px, logo text 0.82rem,
  `.nav-right` gap 2px) so the menu button survives a 320px viewport. Language hubs
  also drop `.media-grid` to one column. The bottom bar uses `nav.events` ("Clubs"),
  deliberately shorter than the drawer's `nav_events` ("Clubs & events").
- The language panel (`.cosy-lang-panel`) is rendered once. Names come from
  `langDisplayName()`, which prefers `Intl.DisplayNames` in the interface language and
  falls back to the registry name; `refreshLanguagePanelNames()` patches them on
  `cosyLanguageChanged`. Re-rendering the whole nav instead would drop its context.
- One language list: `window.COSY_LANGUAGES` (`js/data/languages.js`). `engine.js`
  reads it through `getAvailableLanguages()`; do not re-inline the five languages.
- `#back-to-top` is built by `setupBackToTop()` in `js/core/ui.js`: a 48px
  signal-tier circle with an SVG chevron and a progress ring that fills with the
  page scroll, a label tooltip, and `.stacked` when `.wa-fab` is present so both
  share the right-hand column. It carries no text glyph — `↑` sat on a different
  weight and baseline on every platform. The label is `back_to_top` in the five UI
  dictionaries and is refreshed on `cosyI18nReady` / `cosyLanguageChanged`;
  `prefers-reduced-motion` makes the jump instant. It is hidden from 1025px up,
  where the section rail carries the back-to-top chevron instead.
- `setupSideSectionDots()` builds the section rail: one dot per `<section id>`
  (three or more, or there is no rail), a chevron on top that returns to the page
  start, and a tooltip carrying the section heading. The dot whose section has
  passed the upper quarter of the viewport is `aria-current`. The rail is fixed to
  the right edge and shown from 1025px up; below that it is hidden and
  `#back-to-top` is the only floating control. Above 1025px the rail's chevron
  replaces that button, so the two never share the corner — but only where a rail
  exists: `setupSideSectionDots()` sets `body.has-section-rail`, and the CSS hides
  the button off that class. Course pages have no `<section id>`, so they keep the
  button at every width. Styles live in
  `css/components.css` — `css/modern.css` used to hide the rail, and removing that
  rule is what turned it on.

## Naming rule: "COSYlanguages" or "CL"

The standalone word "COSY" must not appear in user-visible copy. Compounds
(`COSYlanguages`, `COSYdictionary`, `COSYtools`, `COSYpractice`, `COSYevents`, `COSYgames`,
`COSYmagazine`, `COSYplatform`, `COSYmanuals`, `COSYworld`) and code identifiers
(`window.COSY`, `COSY_LANGUAGES`, storage keys, CSS classes, repo and page paths) are
fine. Audit with:

```bash
grep -rnE '(^|[^A-Za-z0-9_])COSY([^A-Za-z0-9_]|$)' --include='*.html' --include='*.js' \
  --include='*.json' --include='*.css' . | grep -v '^./tests/'
```

Expect only code identifiers, URL templates and CSS class names to match. Language hubs
do not invent sub-brands: titles read "<local learning phrase> · COSYlanguages", the hero
eyebrow reads "Welcome to COSYlanguages · <Endonym>", and review attributions read
"COSYlanguages <Endonym>". The old `COSYfrançais` / `COSYitaliano` / `COSYEnglish` /
`COSYελληνικά` labels and the machine-translated `ТАКОЙрусский` are gone — do not
reintroduce that pattern when adding a language. The five hubs are
near-copies: keep the course cards, level ceilings and exam names in step. Greek
prepares for Ellinomatheia, not ΚΠΓ, and every hub addresses adults.
Hero lines describe the range (A1 to C2 or B2) without promising fluency,
mastery or "exact exam conditions"; card copy says what happens in lessons, not
what the learner is guaranteed to become.

## Reference pages under `languages/<code>/`

`languages/<lang>/grammar.html`, `vocabulary.html`, `pronunciation.html` and
`curriculum.html` are five near-copies that differ in hub name, language name and
outbound COSYtools/COSYplatform links. They share `css/lang-reference.css`: a
paper-first hero with the language badge and A1-C2 strip, a short rail (hub,
curriculum, grammar, vocabulary, pronunciation, practice), and large resource
cards. The old pages used 800-900 px inline-styled columns with three tiny cards
and most of the page empty; do not reintroduce inline styles or decorative emoji.
Keep their copy in the page's own language (the nav, strip and footer stay in the
visitor's UI language) and keep `<title>` unique per language. Back-links name the
language ("Back to English hub"), never the code ("Back to EN Hub"), and the
intro copy says "reference tools", not "reference engines". `?lang=` on outbound
sibling links may be upper or lower case — the siblings lowercase it before matching.

Language hub pages use the same paper-first treatment: a light hero with the
language accent only in the badge, motif and letter; decorative emoji are stripped
and empty icon nodes hidden (`.cc-icon:empty`, `.sc-badge:empty`, …); the floating
chat button carries an inline SVG. Keep future hub edits free of platform-dependent
emoji icons.

The hubs read as three acts: **Learn** (`#courses` plus `#skills`; the English hub
uses the `#learn` wrapper), **Use** (`#use`, one directory with four tabs for
`practice-free`, `explore`, `blog-guides` and `events`; French, Italian, Russian
and Greek put `interactive-tools` + `resources` in Practice and `media-culture` +
`daily-life` in Explore), and **Trust** (`#reviews` plus the CTA). `js/lang-hub.js`
turns the tab strip on, keeps arrow-key/Home/End navigation working and lets
`#explore`, `#blog-guides` or `#events` open the matching tab. Without JavaScript
the tab strip stays hidden and every panel is visible, so all links remain
reachable. Panel cards opt out of the scroll-reveal animation because a panel can
be shown after its cards were already off-screen. When adding a panel, add its
button `id`/`aria-controls`, its `role="tabpanel"` and extend
`tests/language-hubs.test.js`.

## Data ownership: no vocabulary in this repo

Vocabulary lives in COSYdictionary (`vocabulary/<lang>/…`); practice prompts live in
COSYpractice (`data/daily/<lang>/speaking.json`, `writing.json`); cultural spotlights in
COSYevents. This repo keeps only what it renders itself: `data/daily/<lang>/facts.json`
(fun fact + `band-guide.json` chrome labels) and `data/ui/<lang>.json` (interface
strings). `js/daily-strip.js` fetches everything else cross-origin; it has no local
fallback copy, by design.
