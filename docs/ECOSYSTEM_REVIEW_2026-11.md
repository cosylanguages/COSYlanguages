# Ecosystem review, November 2026

> **Status, 2026-11-30.** Several gateway gaps named below are now closed:
> `about/method.html`, `about/teachers.html`, `about/clubs.html`, `about/teens.html`
> exist, and the Coming Soon page carries a nine-language taster. COSYmanuals is public in the ecosystem
> strip, the mega-menu, `config.js`, the Comparative Atlas and the Greek hub. Language
> identity now uses script/code badges instead of national flags across the nav,
> language tabs, hubs, Atlas, 404 and print selectors. `about/community.html` now
> carries learner voices, a club note and a word of the week, and the five language
> hubs carry `Course` structured data with `inLanguage`. The remaining gateway gaps
> are the teen pricing/safeguarding detail and JSON-LD coverage for individual events.

A product, content and philosophy review of the COSYlanguages ecosystem. It is written
for the people who build and teach in it, not as a scorecard. The question behind every
section is the same: does this help a nervous adult or teenager open their mouth in a new
language, feel part of a community, and come back tomorrow?

The review is based on the repositories in this workspace, the public indexes of the
sibling sites, and the audits that already exist. Where a number is quoted, it comes from a
test, an audit or a public JSON file; the date is November 2026.

> **Implemented since this review:** the gateway now has `about/method.html`,
> `about/teachers.html`, `about/clubs.html` and `about/teens.html`; the nine
> coming-soon cards carry a first taste (greeting, script and three phrases) and
> link the owning manual, magazine, practice and world pages; the footer and the
> home hero link the new pages; the general, spoken and exam course pages now
> include teenagers and point to the teen pathway; and the six course pages carry
> `Course` structured data. The wider items below — the five A1 courses, the club
> calendar, the retrieval contract and the public/paid boundary — are still open.

---

## 1. Executive summary

The learning machine is in better shape than the human layer around it.

The ecosystem now has real depth: 4,763 manual pages, 3,157 lesson decks, 5,188 curriculum
lessons, roughly 1,000 curated speaking prompts, 126 magazine posts, 18 games, a placement
quiz, a comparative atlas and a print studio. The engineering discipline is unusually good
for a no-build static ecosystem: 380 tests in the gateway, zero monolingual defects, zero
manual-link defects, one data owner per content type, no tracking, self-hosted fonts.

What is thin is the part the philosophy depends on:

1. **The gateway sells five languages; the ecosystem contains fourteen.** Nine languages
   end at a "coming soon" card with an email box. The card does not teach a greeting, show
   the alphabet, or link to the manual, magazine, game or world content that already exists
   for that language.
2. **Speaking clubs are called a main product, but the public calendar contains one event,
   in English, with sessions dated May 2025.** A visitor who clicks "Speaking clubs & live
   events" finds a stale shelf, not a community.
3. **Teenagers were welcomed in the philosophy and excluded by the course copy.** The about
   page said adults and teenagers are welcome; the general and spoken course pages said
   "adult learners" and "designed for adults". The course copy has been corrected and
   `about/teens.html` now exists. The curriculum schema has an `ageAdaptation` field, but
   it still reaches 506 English lessons and zero decks.
4. **Monolingual immersion was a badge without an explained method.** The about page
   carried "Monolingual Immersion" at the top and did not explain how a lesson works when
   the learner does not understand a word. `about/method.html` now explains it.
5. **Teachers were invisible.** The homepage said "teachers who love what they teach", but
   there was no teacher page, no teacher voice note, no language-learning story.
   `about/teachers.html` now carries the founder story and the shared teaching standards;
   individual voice notes remain the next step.
6. **The magazine is strong but lopsided.** 78 of 126 posts are "Words" listicles; the
   "Learner Voices & Community" desk has zero posts.
7. **The platform has 36 written-but-unbuilt courses and 23 placeholder manifest entries.**
   The curricula for A1 Breton, Bashkir, Armenian, Georgian and Tatar already exist. The
   cheapest way to become a fourteen-language project is to build those five A1 courses,
   not to add another course type.
8. **Retention is the weakest pedagogical number.** 34.4% of the vocabulary that appears at all is met
   in exactly one deck and never returns (3,246 of 9,423 seen items; 15.4% of all 21,040
   curriculum items). 166 decks have no can-do. 53 can-dos name a
   grammar form instead of a communicative task. 454 legacy XML lessons are outside every
   audit.
9. **`COSYstudio` is two products with one name.** The gateway calls it "printable study
   tools"; the repository describes a 12-module content operating system with 21 AI actions
   and multiplayer editing. Only the small core library exists. The name conflict makes
   both products harder to explain.
10. **The public/paid boundary is undecided.** The platform repository is public and still
    carries 228 files with `teacher_notes` and an answer key. If the paid tier is real,
    that material cannot stay public; if the project is open, say so and sell live teaching
    and community instead of secret content.

None of these requires a rewrite. Most are content and naming decisions. The technical
foundation is good enough to carry them.

---

## 2. What is genuinely strong

It is worth naming what should not be disturbed.

| Area | Evidence | Why it matters |
|---|---|---|
| Static, fast, no build | 61 HTML files, no bundler, no server runtime, 380 tests pass | A teacher can edit a page and ship it; there is no deploy pipeline to rot |
| Data ownership | one owner per content type, runtime fetches, no local vocabulary copies | Content cannot drift between two repositories |
| Monolingual discipline | 0/5,188 lessons with fully foreign vocabulary; 0/3,096 decks flagged | The target language is actually the medium, not a translation exercise |
| Manual links | 3,088 grammar decks, 0 defects; 69 content-only decks classified | Every grammar deck points at a real page that agrees with its slides |
| Placement | account-free, five skill threads, on-demand banks, Rasch ability estimate | A rare example of a free, serious assessment |
| Daily habit | word, verb, idiom, speaking and writing prompts in 14 languages | The daily strip is the most repeatable community ritual the ecosystem has |
| Design system | paper, signal and level tiers; cross-repo tokens; a11y, brand and theme tests | The "cosy" identity is encoded, not just asserted |
| Editorial ambition | 126 magazine posts across 14 languages, stage and teleprompter modes | The magazine is a real product, not a brochure |
| Open manuals | 4,763 pages, 2,138 grammar topics, 604 vocabulary topics, public since 2026-11-16 | The reference layer is a genuine public good |

The point of the rest of this document is to make the human layer as strong as the
content layer.

---

## 3. Philosophy versus product

The project's philosophy can be summarised in six promises. The table checks each promise
against what a visitor actually meets.

| Promise | What the site says | What the product does | Gap |
|---|---|---|---|
| Human touch | "Teachers who love what they teach"; "teachers who are learners" | No teacher page, no voice notes, no language-learning stories; reviews all describe one teacher | The warmth is asserted, not shown |
| Community | "A community for language nerds"; speaking clubs | One stale English event; no learner voices desk; no member stories | Community is a link, not a place |
| Cosy and non-discriminative | "No gatekeeping, no shame about accents or mistakes" | Course copy says "mastery", "engineered for career excellence", "eliminate the fear of sounding foolish"; national flags stand for languages | The sales copy contradicts the welcome |
| Adults and teenagers | "Adults and teenagers are welcome exactly as they are" | Course pages say "adult learners"; no teen course, teen club, parent page or teen pricing | Teenagers are named but not served |
| Monolingual, child-like learning | "Monolingual Immersion" badge; "learn like children" in the brief | No method page; decks are text-heavy; no explanation of comprehensible input, gestures, pictures, stories or play | The method is a slogan, not a curriculum |
| Fun and interesting | "Learning works when it feels like a conversation, a game or a story" | Games are a separate site with no lesson links; magazine is 62% word lists; decks are instruction-heavy | Fun is optional, not built into the path |

The philosophy is not wrong. It is under-designed.

---

## 4. Product-by-product

### 4.1 COSYlanguages (the gateway)

**What it is today.** A clean public front door: home, six course pages, five language
hubs, a placement quiz, a comparative atlas, a print studio, about, privacy, login and 404.
It is fast, accessible and well tested.

**What is missing.**

- **Nine languages had no hub.** German, Spanish, Portuguese, Armenian, Georgian, Tatar,
  Bashkir, Chuvash and Breton exist only on `languages/coming-soon.html`. At review time
  the card showed a code badge, native name, "Lessons in preparation", a free-vocabulary
  link and an email box. It is still not a full hub, but the page now carries a taster.
- **The coming-soon card is now a taster.** The ecosystem already has, for every one of
  those nine languages, vocabulary in COSYdata, grammar and vocabulary pages in
  COSYmanuals, magazine posts, and usually a game and a COSYworld language. The card now
  shows a greeting, the script note and three phrases; the next step is to link each
  taster to the manual, magazine and practice. That would turn nine dead ends into nine
  doorways without building a course.
- **The homepage is a sales page, not a community page.** It leads with price, course
  types and "40% of every session is speaking". The philosophy, the teachers, the clubs,
  the learner stories and the free tools are below the fold or absent.
- **Teachers were invisible; a page now exists.** `about/teachers.html` explains who
  teaches, what they share and how to join the team. The next step is a short voice note
  or favourite word per teacher; the page is honest that additional profiles will be
  added as the team grows.
- **The method page now exists.** `about/method.html` answers: Why no translation? What
  happens when I am stuck? How do pictures, gestures, cognates, synonyms and
  circumlocution work? How is this like learning as a child, and how is it adapted for
  adults and teens? What does a first lesson look like?
- **The teen pathway now exists in part.** `about/teens.html` explains courses, separate
  teen clubs and what parents and guardians need to know, and the course pages now name
  adults and teens. There is still no teen-specific course page, teen rate or published
  safeguarding policy; the curriculum schema already has `ageAdaptation` with `teens`, so
  the content model is ready.
- **Flags are inconsistent and sometimes essentialist.** Five active languages have
  national flags; four upcoming languages have no icon; the code badge is the only
  consistent element. A language is not a country: English is not only the UK, Spanish is
  not only Spain, Portuguese is not only Portugal, Russian is a state flag, Breton is a
  regional flag. Use a script badge (`EN`, `FR`, `РУ`, `ΕΛ`, `ՀՅ`, `ქარ`, `ТТ`, `БА`, `ЧӐ`,
  `BR`) or a neutral letterform, and keep flags out of the identity.
- **Pricing has no community rate.** The calculator offers 1/8/16/32-lesson packs and
  5/10/15% discounts. There is no teen rate, scholarship or pay-what-you-can club pass.
  A trial session exists, but it is buried in an FAQ. For a non-discriminative project,
  access needs a visible low-friction door.
- **SEO is polite but incomplete.** Course pages have meta descriptions; language hubs and
  the home page could carry `Course`, `Organization`, `Event` and `Person` JSON-LD. The
  magazine has RSS; the gateway does not link it. There is no `hreflang` because the
  interface language is client-side, which is fine, but the language hubs should declare
  `inLanguage` in structured data.
- **One stale lock remains in history, now fixed.** The footer said "Manuals Hub 🔒 (for
  students)" on 39 pages and the Comparative Atlas breadcrumb said "Master Directory 🔒
  (for students)" long after the manuals became public. Both now read "Manuals &
  textbooks". This is the kind of small lie that erodes trust; audit for others.

**What to add, in order.**

1. `method.html` — the monolingual method, in plain language, with a first-lesson
   walkthrough and a "what if I don't understand" section.
2. `teachers.html` — profiles, voice notes, favourite words, language-learning stories,
   languages and levels, availability. No required portraits; initials and monograms are
   enough.
3. `clubs.html` — what a speaking club is, the first five minutes, levels, group size,
   camera-optional rules, teen/adult separation, accessibility, code of conduct, and a
   link to the live calendar. The operational data stays in COSYevents; the welcome lives
   here.
4. `teens.html` — courses, clubs, parent/guardian information, safeguarding, pricing,
   examples of teen projects.
5. Nine taster pages under `languages/<code>/` — greeting, script, three phrases, one
   sound, one grammar quirk, one magazine story, one manual page, one practice link.
6. ✅ `about/community.html` — learner voices from the published reviews, a composite
   club note, a word of the week and a language family of the month. Linked from the
   homepage, footer and clubs page.
7. JSON-LD on course, event, article and teacher pages. ✅ Course pages, the five
   language hubs (`Course` + `inLanguage`), the clubs page (`Service`) and the teachers
   page (`Person`). Individual dated `Event` records remain with COSYevents.

**What to delete or rename.**

- Delete the 23 placeholder manifest entries that have no curriculum, roadmap or lessons.
  They inflate every count of "courses".
- Archive the `COSYlanguagesss` and `COSYplatform-source` repositories. A 450 MB
  near-duplicate gateway with its own Pages site is a search and maintenance liability.
- Stop calling the gateway "COSYlanguages" in prose where the ecosystem is meant. Use
  "COSYlanguages Hub" or "the gateway" for the site, and "COSYlanguages ecosystem" for the
  whole. The repository name can stay; the copy can be precise.
- Retire the "mastery", "engineered", "rigorous", "high-stakes" and "eliminate fear" voice.
  Replace it with "find your voice", "be understood", "accent is identity", "we practise
  the situations you actually meet".

### 4.2 COSYplatform (courses and classroom)

**What is strong.** 3,157 decks, 123 curricula, 5,188 lessons; zero monolingual defects;
zero manual-link defects; a real lesson studio and classroom; a documented content
pipeline; 197 tests pass.

**The biggest content gap.** `docs/COURSE_COVERAGE.md` is unambiguous:

- 36 hidden entries have a curriculum and no roadmap or decks.
- 23 manifest entries are placeholders with no curriculum, roadmap or lessons.
- 454 roadmap entries point at legacy XML lessons that no audit can read.
- 235 announced English spoken slots are not built.

The 36 written courses include A1 for **Bashkir, Breton, Armenian, Georgian and Tatar**,
plus full German, Spanish and Portuguese ladders. That is the shortest path to a
fourteen-language project. Build the five A1 courses first; each one unlocks a language
hub, a club level, a magazine audience and a practice path. Do not add a new course type
before those five exist.

**Pedagogical quality.** The audits are honest and uncomfortable:

- 34.4% of the vocabulary that appears at all is met in exactly one deck (3,246 of 9,423
  seen items; 15.4% of all 21,040 curriculum items); only 9 decks have a structured
  retrieval set (`recycling.priorBlocks`); 121 decks use a generic prior line
  ("Lessons from the previous unit") that nothing can check.
- 166 decks have no can-do; 64 can-dos are empty; 53 can-dos name a grammar form rather
  than a communicative task.
- 454 XML lessons (mostly spoken and cinema English) are outside every audit.
- 47 decks are reused by more than one course; level mismatches are zero, which is good.

The fix is not more content. It is a **retrieval contract**: every deck names three items
from earlier decks, every curriculum item must appear in at least two decks, and the
recycling audit becomes a gate rather than a report. The user's phrase "actually retain
them" depends on this more than on another 65-lesson course.

**Teen support.** The schema has `ageAdaptation` with `children`, `teens`, `adults` and
`seniors`. 506 English lessons use it; no deck carries it. The deck builder drops it. Add
`ageAdaptation` to the deck metadata and render a "teen mode" note in the teacher panel.
Add a teen course track that reuses the general curriculum with age-appropriate themes,
projects and club prompts. Do not write a separate 65-lesson teen course from scratch.

**Teacher experience.** The platform is a classroom, not a teacher community. The
philosophy says "teachers who are learners". Give teachers a small professional space: a
profile, a favourite-language note, a shared error bank, a "what worked this week" note, a
peer-observation opt-in. This is cheaper than a social network and more aligned with the
project.

**Public/paid boundary.** `docs/known-limitations.md` says the repository is public and
still contains `teacher_notes` and an answer key. If the paid tier is real, move
`lessons/`, `roadmaps/`, `curriculums/` and teacher notes to a private content repository
before adding paid material. If the project is open, say so explicitly and sell live
teaching, clubs and feedback rather than secret PDFs. The current half-public, half-paid
position is the worst of both.

### 4.3 COSYmanuals

**What is strong.** 4,763 HTML pages, 2,138 grammar topics and 604 vocabulary topics across
14 language trees, public, printable, with a stable embed contract and a catalogue. The
recent audit closed every grammar-profile gap: 2,098/2,098 pages pass.

**What is missing for the philosophy.**

- The pages are reference pages, not stories. A child-like method needs dialogue, picture
  stories, rhymes, songs and physical tasks, not only tables and common mistakes. Add a
  `story` or `dialogue` page type for A1 and A2, with illustrations and audio, and link it
  from the language hub.
- Audio is thin. A pronunciation page without audio is a map without a road. Add a
  teacher-recorded or TTS audio strip to every A1/A2 topic, and a transcript.
- The manuals are public but the gateway only recently stopped calling them locked. Audit
  the rest of the ecosystem for the same stale gate.
- The catalogue is huge. A learner needs a "start here" path per language: alphabet,
  sounds, first 50 words, first 10 phrases, three grammar points. The manuals have the
  material; they need a curated front door.

### 4.4 COSYpractice

**What is strong.** Free, account-free, 14-language vocabulary, grammar and speaking
practice; ~1,000 curated speaking cards; a daily challenge; SRS; a progress dashboard;
five-language interface; no tracking.

**The journey break.** The interface and setup pills cover five languages. The data covers
fourteen. The gateway's coming-soon page sends a Breton learner to
`COSYpractice/?lang=br`, and the practice site can launch it from a URL, but the picker
does not show Breton. A learner who follows the one link offered for their language lands
in a UI that does not list it. Show all fourteen in the picker, mark the nine as "practice
only, no course yet", and fall back to English chrome with a clear note. This is a small
change with a large philosophical payoff.

**What to add.**

- A "five-minute daily path" that strings word, verb, idiom, one speaking prompt, one
  writing prompt and one magazine micro-read into a single ritual.
- A "club kit" export: take a speaking prompt, add warm-up, vocabulary, role-play,
  follow-ups and a grammar note, and hand it to COSYevents as a session. This is the
  cheapest way to make clubs weekly without writing new material.
- A "lesson link" in platform decks: "practise this deck in COSYpractice" with the deck's
  vocabulary and grammar ids. The data already exists.

### 4.5 COSYevents (speaking clubs)

**The problem.** `public-events.json` contains one event: English A2 Foundations, status
`current`, with sessions dated 10 and 17 May 2025. The homepage calls speaking clubs a main
product. The calendar is stale and monolingual.

**What a club product needs.**

- A recurring weekly or fortnightly calendar, at least five languages, two level rooms
  (A2/B1 and B2/C1), separate teen and adult rooms, and two time zones.
- A host rota with names, languages, a short voice note and a "first five minutes" ritual.
- A session kit: theme, warm-up, three prompt rounds, a role-play, five follow-up
  questions, three recycled words, a closing question. COSYpractice already owns the
  prompts; COSYmanuals owns the grammar; COSYdata owns the vocabulary.
- A safety and inclusion page: code of conduct, camera-optional, no recording without
  consent, accessibility, teen safeguarding, how to leave, how to report.
- A "first timer" page: what happens, how to join, what to prepare, what not to worry
  about.
- A recap/learner-voice loop: one short reflection after each session, with consent, for
  the magazine's community desk.

**What to delete.** The stale event index. Do not show a `current` event from 2025. If the
new season is not ready, say "new season starting soon" and collect a waitlist; do not
pretend the calendar is alive.

### 4.6 COSYmagazine

**What is strong.** 126 posts, 14 languages, 8 desks, stage and teleprompter modes, a
podcast feed, generated covers, a real editorial pipeline. The issue plan is ambitious and
coherent.

**What is lopsided.**

- 78 of 126 posts are "Words" listicles (62%).
- "Learner Voices & Community" has zero posts.
- "Front Page" has one post; "Culture & Quotes" has four; "Saturday Mistakes" has five.
- The 10 recurring desks are not equally recurring. The magazine reads like a vocabulary
  supplement, not a community magazine.

**What to rebalance.**

- Cut the Words desk to one strong piece per issue; use the space for learner voices,
  teacher interviews, club recaps, reader mail, "a word I cannot translate", language-family
  stories and mistakes.
- Make the learner-voices desk a first-class submission pipeline: a simple form, consent,
  initials/city/level, no photo required, an editor's note. This is the human touch the
  project says it wants.
- Add a "language family of the month" column that pairs with the Comparative Atlas and the
  coming-soon languages.
- Add a "club page" in each issue: the next three speaking-club themes, a warm-up, a
  follow-up question.

### 4.7 COSYtools

**What is strong.** 12 reference engines across five languages: conjugation, gender/case,
prepositional regimes, with deep links and a catalogue. It is the reference backbone.

**What to fix.** Be explicit about coverage. The ecosystem is fourteen languages; the tools
are five. A coverage matrix on the hub ("French: 3 tools; Breton: reference only") prevents
the quiet disappointment of a learner who expects a Breton conjugator. Add one
high-value tool for the underserved languages before adding a fourth tool for a core
language: a script/alphabet trainer, a number trainer, or a 100-word picture dictionary.

### 4.8 COSYgames

**What is strong.** 18 standalone games, a shared shell, a registry, language coverage for
13 languages, speaking and vocabulary categories, solo and group modes.

**What to fix.** The games are a separate destination with no lesson-level link. Add a
`game` field to platform decks, the way `links.grammar` works: "play this deck's vocabulary
in Fluency Flow". Curate five games that every A1/A2 deck can use, and mark the rest
experimental. Chuvash has no game; either add one or say so.

### 4.9 COSYworld

**What is strong.** A genuine immersive RPG with a town, NPCs, quests, a passport save and
14 languages in the data.

**What is wrong.** The README lists a completely different set of 14 languages: Dutch,
Polish, Turkish, Arabic, Chinese, Japanese, plus the five core. The data file
`data/languages/languages.json` correctly lists the ecosystem's 14, including Armenian,
Georgian, Tatar, Bashkir, Chuvash and Breton. The README is stale and actively misleading.
Fix it before anything else.

**What to decide.** Is COSYworld a flagship immersion product or a side experiment? If it
is a flagship, align its art, quests and language set with the ecosystem, add a
"learn like a child" quest line for A1, and link it from every language hub. If it is an
experiment, label it "experimental" and stop counting it in the main journey.

### 4.10 COSYstudio

**The naming conflict.** The gateway README calls COSYstudio "Printable study tools
(staged from `print-studio/`)". The COSYstudio repository calls itself a central Content
Operating System with 12 modules, 21 AI actions, 24 block types, multiplayer editing and
analytics. The architecture doc calls the same name a pedagogical print studio. Three
different products share one name.

**The reality.** The repository contains ULO types, JSON schemas, a validator, a content-ID
helper and a target transformer. The modules, the visual builder, the AI assistant and the
publishing pipelines are not built. The spec is larger than the ecosystem needs.

**Recommendation.** Choose one:

- **Option A (recommended):** keep `COSYstudio` as the small authoring toolkit (schemas,
  validator, transformer, print templates) and rename the print product `COSYprint` or
  keep it as `print-studio/` in the gateway. Delete the 12-module/21-action roadmap from
  the public README or move it to `docs/VISION.md` marked as unbuilt.
- **Option B:** make `COSYstudio` the content OS and rename the print product. But do not
  build the OS until the content pipeline actually hurts. The ecosystem already has JSON
  decks, a validator, audits and a print studio; the missing piece is a small preview and
  lint tool, not a Notion clone.

Either way, stop using one name for two products.

### 4.11 COSYdata

**What is strong.** The canonical vocabulary, themes, IPA, verbs, idioms and daily data for
14 languages. It is the quiet foundation of practice, magazine and manuals.

**What to improve.** Publish a coverage matrix per language and level: how many words, how
many verbs, how many examples, how many with audio. The platform's 34% single-use figure
is partly a data problem: if a word exists at only one level, it cannot return. Add a
"recycling candidate" report that names the words with one deck and proposes where they
should return.

---

## 5. Cross-cutting improvements

### 5.1 Human touch without a photo library

The project already has the right rule in `CONTENT_OWNERSHIP.md`: human warmth is a content
principle, not a photo library. Use it:

- a 30-second teacher voice note with a transcript on each teacher profile and each A1
  course page;
- a first-person "why I learn languages" note from each teacher;
- learner voices as initials, city and level, with consent;
- a club host's "first five minutes" ritual;
- an editor's letter and contributor bylines;
- illustrated monograms, never required portraits.

This is more powerful than stock photography and safer for minors.

### 5.2 Community rituals

A community needs repeated, low-effort rituals more than it needs a forum.

- **Word of the week** with a learner sentence challenge, featured in the magazine and the
  daily strip.
- **Saturday Mistakes** as a monthly live club segment and a magazine desk.
- **Language family of the month** with a Comparative Atlas tour.
- **Club recap** with one learner reflection and one teacher note.
- **First-timer welcome** at the start of every club.
- **A "language nerd" corner** in the magazine: a sound shift, a false friend, a word with
  no translation.

### 5.3 Monolingual method, made visible

A method page should explain, in plain language:

- Why the lesson is in the target language from day one.
- How the teacher makes input comprehensible: pictures, objects, gestures, mime, cognates,
  synonyms, examples, repetition, slower speech, checking understanding.
- What happens when the learner is stuck: the teacher rephrases, draws, acts, gives a
  choice, or moves on; the learner is never asked to perform beyond the moment.
- How child-like learning is adapted: play, stories, repetition, movement, curiosity,
  low-stakes mistakes; plus adult goals, metalinguistic awareness and choice.
- What progress looks like at A1, A2, B1: can-do statements, not grammar tables.
- How teens differ: shorter focus windows, peer interaction, projects, privacy, parent
  communication.

This page is the missing intellectual centre of the site.

### 5.4 Teens, seriously

Teenagers are not small adults and not children. A teen pathway needs:

- age-appropriate themes: school, friendships, music, games, identity, future plans,
  online life, travel, climate, culture;
- shorter tasks, more movement and peer interaction, project work;
- a parent/guardian page: safeguarding, consent, progress reports, what is discussed;
- separate teen speaking clubs, never mixed with adults;
- a teen rate or scholarship;
- teen learner voices in the magazine, with consent and no photos.

The curriculum schema already has `ageAdaptation.teens`. Use it, propagate it to decks, and
add a teen track that reuses the general curriculum.

### 5.5 Non-discriminative language

Small copy changes matter:

- Replace "mastery", "native-like", "authentic rhythm", "eliminate fear" with "be
  understood", "find your voice", "your accent is part of your story".
- Do not equate a language with a nation. Use script badges, not flags.
- Name the standard: "we teach the language as it is used, not a single prestige accent".
- Add a line to the code of conduct: no mocking accents, no native-speaker hierarchy, no
  language shaming.
- In course pages, say who the course is for, not who it excludes.

### 5.6 Fun, built in

- Link every deck to one game and one practice set.
- Add a "story" or "dialogue" page type to manuals, with pictures and audio.
- Add a "challenge" to each club: a 60-second speaking task, a role-play, a debate.
- Add a "learner project" to each level: a menu, a travel plan, a family tree, a podcast,
  a zine page.
- Use the magazine's stage mode for club warm-ups and learner presentations.

---

## 6. Delete, retire, rename, migrate

### Delete or archive

| Item | Why |
|---|---|
| 23 placeholder manifest entries | No curriculum, roadmap or lessons; they inflate counts |
| `COSYlanguagesss` repository | ~450 MB near-duplicate gateway with its own Pages site |
| `COSYplatform-source` repository | Extra repo outside the documented set |
| Stale `public-events.json` event | One English event dated May 2025, marked current |
| Orphan decks `english-b2/relaxation-and-hygge`, `english-c1/opposites-attract`, `introductory/introductory-b1` | Not referenced by any roadmap; either wire them or archive them |
| 454 legacy XML lessons | Unauditable; convert to JSON or retire |
| COSYstudio 12-module/21-action public roadmap | Unbuilt and distracting; move to `docs/VISION.md` or delete |
| Stale lock copy | Already fixed in the footer and atlas; audit the rest |

### Rename or clarify

| Current | Problem | Suggested |
|---|---|---|
| `COSYlanguages` (site) vs `COSYlanguages` (ecosystem) | Same name for part and whole | "COSYlanguages Hub" for the site, "COSYlanguages ecosystem" for the whole |
| `COSYstudio` (print) vs `COSYstudio` (CMS) | Two products, one name | `COSYprint` for print, `COSYstudio` for authoring; or keep print-studio and drop the CMS claim |
| "Manuals Hub 🔒 (for students)" | Stale gate | "Manuals & textbooks" (done) |
| "General Course" / "Spoken Course" | Fine, but teen variants need names | "General — Adults", "General — Teens", "Spoken — Teens" |
| "COSYworld 14 languages" README | Lists Dutch, Polish, Turkish, Arabic, Chinese, Japanese | List the ecosystem's 14; fix the README |

### Migrate later, not now

| Item | Destination | Condition |
|---|---|---|
| `comparative/` | COSYtools | When COSYtools can host the atlas without losing the free gateway experience |
| `print-studio/` | COSYprint/COSYstudio | When the print product has a name and a home |
| `courses/` | Stay in the gateway | The catalogue is discovery; do not split it without a clear product need |
| `data/daily/<lang>/band-guide.json` | COSYpractice | Only if the cache can be fetched reliably; it is currently a fallback, not a duplicate |

---

## 7. A 90-day plan

### Days 1–14: quick wins

1. Delete the 23 placeholder manifest entries; archive the three orphan decks; fix the
   COSYworld README; replace or hide the stale club index.
2. Add `method.html`, `teachers.html`, `clubs.html` and `teens.html`, even in a first,
   short version. Link them from the nav and the home page.
3. Change course copy from "adult learners" to "adults and teenagers", and add a teen note
   to each course page.
4. Turn the nine coming-soon cards into tasters: greeting, script, three phrases, one
   sound, one grammar quirk, links to manual, magazine, practice and game.
5. Show all fourteen languages in the COSYpractice picker, with an English chrome fallback
   and a "practice only" label for the nine.
6. Add a learner-voices submission form and one published learner story to the magazine.
7. Add JSON-LD to course, event, article and teacher pages.

### Days 15–45: content that matters

1. Build the five A1 courses: Bashkir, Breton, Armenian, Georgian, Tatar. Use the existing
   curricula and a language-agnostic deck builder. Each course unlocks a hub, a club level
   and a magazine audience.
2. Revive speaking clubs: two sessions a week, five languages, A2/B1 and B2/C1 rooms, teen
   and adult rooms, two time zones, a host rota and a first-timer page.
3. Add the retrieval contract: every deck names three earlier items; every curriculum item
   appears in at least two decks; the recycling audit becomes a gate.
4. Convert or retire the 454 XML lessons.
5. Add audio or a teacher voice note to every A1 manual topic and every A1 deck's
   pronunciation stage.

### Days 46–90: structure

1. Decide COSYstudio vs COSYprint; cut the CMS roadmap or rename the print product.
2. Decide the public/paid boundary; move teacher notes and answer keys to a private
   repository or declare the content open and sell live teaching.
3. Align COSYworld, COSYgames and COSYtools with the fourteen-language story; publish a
   coverage matrix.
4. Add cross-repository CI: fetch sibling Pages URLs and validate the JSON schemas the
   gateway consumes.
5. Measure the community: club attendance, returning learners, learner-voice submissions,
   teacher profiles viewed, taster-to-practice conversion.

---

## 8. Measures to watch

| Measure | Today | 90-day target |
|---|---|---|
| Language hubs with a real page | 5 | 14 (5 courses + 9 tasters) |
| Active speaking-club sessions per month | 1 stale event | 8–12 across 5 languages |
| Learner voices published per quarter | 0 | 12 |
| Teacher profiles with a voice note | 0 | 6 |
| Vocabulary seen once (of items seen) | 34.4% | under 20% |
| Decks with no can-do | 166 | 0 |
| Written-but-unbuilt courses | 36 | 31 (five A1 built) or fewer |
| Placeholder manifest entries | 23 | 0 |
| COSYpractice picker languages | 5 | 14 |
| Magazine Words share | 62% | under 40% |

---

## 9. The one-sentence version

The ecosystem has built a serious language school; it now needs to become the cosy,
fourteen-language community it says it is, by showing its teachers, welcoming teenagers,
explaining its monolingual method, reviving its clubs, finishing the five A1 courses that
already have curricula, and making every language — not only the five with courses — feel
like a door rather than a waiting room.
