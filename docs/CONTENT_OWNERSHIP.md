# Content ownership across the COSYlanguages ecosystem

This document is the boundary map for the ecosystem. It answers one question:
**which repository owns this content, and what does the gateway do with it?**

The short rule: every kind of content has exactly one owning repository.
COSYlanguages links to it, samples it, or describes it. COSYlanguages does not
keep a second live copy.

## The gateway is a front door, not a warehouse

COSYlanguages is the public front door and map: brand, discovery, course
catalogue, language landing pages, account-free placement, and the shared shell.
It is not the classroom, the club calendar, the newsroom, the textbook library or
the data archive.

This keeps three things true:

1. A learner can discover the whole ecosystem without signing in.
2. A product team can change its content without editing the gateway.
3. A page can be deleted from its owning repository without leaving a broken
   script, style, data file or image dependency in COSYlanguages.

## Product map

| Content | Owner | COSYlanguages' role |
|---|---|---|
| Brand, home, navigation, footer, about, privacy, 404, login entry | COSYlanguages | Owns it |
| Course catalogue, method, level framework, pricing calculator, enquiry | COSYlanguages | Owns the public discovery layer |
| Account-free placement quiz | COSYlanguages | Owns it; saved results belong to COSYplatform |
| Language landing hubs (`languages/<code>/index.html`) | COSYlanguages | Owns them |
| Grammar, vocabulary, curriculum and pronunciation pages under a language | COSYlanguages as link hubs | Link to the owning repository; never render a local data copy |
| Enrolled lessons, classroom, homework, progress, teacher dashboard, certificates | COSYplatform | Link, describe and send the learner there |
| Practice library, drills, spaced repetition, Daily Challenge | COSYpractice | Link; separate daily product, not fetched by the gateway strip |
| Daily strip speaking, writing, journaling and fun-fact cards | COSYlanguages | Owns `data/daily/<lang>/{speaking,writing,journal,facts}.json`; A2–C2 has 50 general + 50 exam speaking and 50 general + 50 exam writing per level in the eight exam languages; the six general-only languages carry 50 general speaking and writing cards per level; journaling has 50 cards per level, balanced as 30 writing-sourced + 20 speaking-sourced with `scripts/build-journal-writing.js` |
| Textbooks, grammar manuals, structured long-form courses | COSYmanuals | Link; may show a public sample |
| Vocabulary, verbs, examples, translations | COSYdictionary | Link; fetch at runtime, never store a second copy |
| Reference engines, conjugation, gender, case, comparative tools | COSYtools | Link; the Comparative Atlas may stay in the gateway for now |
| Speaking clubs, live events, schedules, hosts, signup, reviews, club safety | COSYevents | One teaser and a link |
| Articles, podcast, issues, zine, editorials, contributor bios | COSYmagazine | One teaser card and language-hub links |
| Print generators, cards, boardgames, boxes, zine templates | COSYstudio | Link; temporary home is `print-studio/` |
| Games | COSYgames | Link |
| Dialogue engine | COSYworld | Link |

## Teaser versus content

A **teaser** is navigation. It may carry a title, a one-sentence description, an
emoji or image, a level tag and a link. It may live in COSYlanguages.

**Content** is the thing the owning repository maintains. It must not be copied
into the gateway. Content includes:

- article bodies, issue PDFs, podcast audio and editorial columns;
- club schedules, host biographies, signup forms, recaps and reviews;
- lesson plans, exercises, answer keys, homework and teacher notes;
- vocabulary lists, verb tables, grammar explanations and drills;
- full exam theme banks and long-form course bodies.

One-line teasers are fine. A second live copy is not.

## COSYlanguages keeps these public teaching surfaces

- `courses/*.html` as **catalogue pages**: who the course is for, the level
  reached, how it works, what the learner can do at the end, format, price and a
  call to action.
- `placement-quiz.html` and `js/placement/` as the account-free public assessment.
- `languages/<code>/index.html` as immersion landing pages.
- `languages/<code>/{grammar,vocabulary,curriculum,pronunciation}.html` as link
  directories. These are not data pages.
- `comparative/` for now. It is reference content, but it is also a distinctive
  free gateway experience. A later move to COSYtools is allowed; it is not urgent.
- `js/daily-strip.js`, `js/daily-directory.js` and `data/daily/<lang>/facts.json`
  as the daily habit and ecosystem directory. The prompts, words, verbs, idioms
  and cultural spotlights stay in their owning repositories.

## Speaking clubs

Everything operational belongs to COSYevents:

- calendar, time zones, recurring sessions, themes and levels;
- host names, host notes and voice introductions;
- signup, waitlist, venue or meeting link;
- code of conduct, safeguarding, accessibility and inclusion notes;
- club formats and rituals;
- post-session notes, reviews and recaps;
- the adults-only policy.

COSYlanguages may keep the home teaser, a short "why clubs matter" paragraph and
a link. It must not keep a schedule, host biography, signup form or review.

## Magazine

Everything editorial belongs to COSYmagazine:

- articles, columns, interviews and language stories;
- podcast episodes and audio versions;
- issue archive and PDFs;
- reading levels, glossaries and read-while-listening versions;
- contributor bios, editor's letters and reader mail;
- submission guidelines and translated editions.

COSYlanguages may keep the home card, language-hub article links and one-line
teasers. It must not keep article bodies or an issue archive.

The print-zine **generator** (`print-studio/print-zine.html`) is a COSYstudio
tool because it turns vocabulary into a printable object. A finished editorial
**issue** is COSYmagazine content.

## Brand names

Public product names are identifiers, not translated phrases:

- `COSYlanguages`
- `COSYevents`
- `COSYmagazine`
- `COSYplatform`
- `COSYpractice`
- `COSYmanuals`
- `COSYdictionary`
- `COSYtools`
- `COSYgames`
- `COSYstudio`
- `COSYworld`

Do not translate a product name into phrases such as "Cosy Events" or
"Événements Cosy". "Cosy" may still be used as an ordinary adjective in prose
("a cosy club"), but it is not a product name.

Approved brand phrases carry the brand in uppercase and stand alone on
purpose: the magazine desk `Grammar Made COSY` (key `grammar_made_cosy`), the
homepage headline `COSY, personalised, one-to-one`, the A1 lesson
`Making It COSY`, the COSYworld shop `COSY Bakery`, the `COSY Speaking Club` session
label and the `COSY Immersion` design term. `tests/brand.test.js` allowlists them; do not add more without a
matching entry.

Code identifiers are separate and must stay: `window.COSY`, `COSY_*`,
`cosy_*`, DOM ids and classes, storage keys, `cosy-theme.js` and the
`cosy-hub-vN` cache name. Renaming one is a breaking cross-repository change.

## Human touch without faces

Human warmth is a content principle, not a photo library. Prefer:

- a short teacher voice note with a transcript;
- a first-person teacher letter or a favourite-word note;
- learner voices as initials, city and level, with consent;
- club host rituals and a "first five minutes" note;
- an editor's letter and contributor bylines;
- illustrated monograms or abstract avatars, never required portraits.

No stock portraits, no faces of minors, and no photo required for a profile.

## Boundary decisions and exceptions

These items are known exceptions. Items 1–3 and 6 are settled; items 4–5 are
deliberately parked. Do not expand any of them.

1. **`print-studio/monthly-zine-issue-1.html`** now redirects to the October
   2026 COSYmagazine issue catalog. The hardcoded article excerpt and event cards
   were removed; the route is a canonical, `noindex` redirect stub. A future
   printable edition belongs to COSYmagazine; COSYstudio owns only the generator
   and print template.
2. **The French pronunciation marathon moved to `COSYmanuals/marathons/pronunciation-bootcamp/`**.
   The gateway keeps seven canonical, `noindex` redirect stubs for old URLs, and
   links the manuals hub directly from `languages/fr/pronunciation.html`. The
   manuals repository is public (2026-11-16 decision), so this is not a gate; the
   interactive engine lives with the marathon and must not be recreated here.
3. **`courses/exam-preparation.html` stays a public landing page and theme catalogue.**
   It fetches the DELF/DALF themes and method notes from COSYpractice, but it does
   not contain lesson plans, answer keys or teacher notes. Keep the source
   catalogue and `js/exam-themes.js`; do not add model answers, marked scripts or
   teacher-only material here. A future full course belongs to COSYplatform or
   COSYmanuals and links back to this overview.
4. **`print-studio/` is parked in the gateway, not reassigned.** COSYstudio's
   public repository is a TypeScript content-OS specification and library, not a
   static print host. Moving these pages there now would make a package repo
   serve GitHub Pages. Keep the product here until COSYstudio publishes a real
   print surface; do not add content owned by COSYmagazine or COSYtools.
5. **`comparative/` stays a gateway identity asset.** COSYtools is a reference
   engine, not a host for the 3D atlas, and a move needs redirects, sitemap and
   navigation planning. Parked until that plan exists.
6. **`login.html` stays a thin shared entry point.** Authentication, sessions and
   account data belong to COSYplatform; the gateway keeps only the sign-in form,
   the Supabase handoff and the redirect. No account management lives here.

## Moving content safely

When a page or product moves:

1. Create and verify the destination in the owning repository first.
2. Add a canonical URL on the destination.
3. Replace the old page with a small redirect stub: meta refresh, canonical to
   the new URL, `noindex`, and a plain link for readers without JavaScript.
4. Update the sitemap, internal links, `products.json`, `sw.js` shell entries and
   any tests that name the old path.
5. Remove the old live copy. Keep the redirect stub for at least a year.
6. Never leave two live copies with different content.

Because GitHub Pages has no server-side redirects, a redirect stub is the only
portable answer. It is not a second page: it has no content, no navigation and no
data.

## Review rule

Before adding a page or section to COSYlanguages, ask:

- Is this the public front door, or is it the room behind it?
- Is this a teaser, or the owned content?
- Does an existing repository already own this content?
- Will deleting this page from the gateway leave a dependency pointing into it?

If the answer is "the room", "the owned content" or "another repository", link
to the owner instead.
