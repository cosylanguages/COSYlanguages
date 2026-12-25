# COSYlanguages Ecosystem Architecture & Modularization Roadmap

This document tracks the architecture for the **COSYlanguages** ecosystem. It is a living map of current companion repositories and proposed extractions; proposed destinations are not implemented until their repositories and replacement routes exist. The per-content boundary rules are in [CONTENT_OWNERSHIP.md](CONTENT_OWNERSHIP.md).

---

## 1. Existing Standalone Repositories

The project has already begun extracting specialized sub-products into standalone GitHub repositories under the `cosylanguages` organization:

1. **[COSYmanuals](https://github.com/cosylanguages/COSYmanuals):**
   - **Role:** Interactive HTML web textbooks, detailed curriculums, marathons, and structured linguistic datasets.
   - **Access:** Restricted access for contracted teachers and students via direct links.

2. **[COSYevents](https://github.com/cosylanguages/COSYevents):**
   - **Role:** Public speaking clubs, multimedia event nights, cinema club, karaoke, and session guides.
   - **Access:** Public free access.

3. **[COSYgames](https://github.com/cosylanguages/COSYgames):**
   - **Role:** Interactive practice minigames hub (22+ games) for online/offline classroom teaching and self-study.

4. **[COSYtools](https://github.com/cosylanguages/COSYtools):**
   - **Role:** Offline-first linguistic encyclopedia and reference tools (gender, case systems, verb conjugations, prepositions).
   - **Features:** 12 specialized tools across 5 languages:
     - *Verb Conjugators:* `fr-conjugeur`, `it-coniugatore`, `ru-spryazhenie`, `el-klisi-rimaton`
     - *Gender & Case Trainers:* `fr-genre`, `it-genere`, `ru-rod-padezhi`, `el-genos-ptoseis`
     - *Prepositional Regimes:* `en-verb-prep`, `fr-regime`, `it-reggenza`, `el-syntaxi`

---

## 2. Remaining Extraction Candidates

COSYevents and COSYgames already exist as companion repositories. The remaining proposals below are not repositories yet; paths describe the active local footprint to review before any move.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          COSYlanguages                                  │
│                 (Central Portal, Hub & Textbooks)                       │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
    ┌───────────────┬────────────────┼────────────────┬───────────────┐
    │               │                │                │               │
┌───▼───────────┐ ┌─▼─────────────┐ ┌▼──────────────┐ ┌▼─────────────┐ ┌▼─────────────┐
│   COSYevents  │ │   COSYgames   │ │   COSYstudio   │ │ COSYcourses │ │COSYclassroom│
│ (Clubs/Nights)│ │(Minigames App)│ │ (Content OS)  │ │(Course Path)│ │(Teacher Sync)│
└───────────────┘ └───────────────┘ └───────────────┘ └─────────────┘ └─────────────┘
```

### 1. `COSYevents` (`github.com/cosylanguages/COSYevents`)
* **Migration Status:** Companion repository exists. There is no `COSYevents/` staging directory in this checkout; `apps/premium-events/` remains a local entry surface whose ownership and overlap should be reviewed before removal.

### 2. `COSYgames` (`github.com/cosylanguages/COSYgames`)
* **Migration Status:** Companion repository exists and is linked from the public hub. No `COSYgames/` source or `games/` page tree is present in this checkout; retain only intentional shared integrations.

### 3. `COSYstudio` (exists; print surface not extracted)
* **What it is today:** A public TypeScript content-OS specification and library. It is not a static print host.
* **Print tools:** The pedagogical print studio and physical resource builder remain in `print-studio/` (`print-boardgame.html`, `print-cards.html`, `print-zine.html`, `print-box.html`). The old `monthly-zine-issue-1.html` route redirects to the October 2026 COSYmagazine issue catalog. The previously proposed `apps/print-studio/` and root-level `print-*.html` paths do not exist.
* **Why not move the pages yet:** Moving `print-studio/` into a package repository would make it serve GitHub Pages. Keep the product here until COSYstudio publishes a real print surface; see `docs/CONTENT_OWNERSHIP.md`.

### Candidate 4: Proposed `COSYcourses`
* **What it is:** A possible future home for the course entry pages currently under `courses/`. The proposed `apps/premium-courses/` and root `curriculum/` paths are absent, so this checkout does not currently demonstrate a separate syllabus application to move.
* **Why extract to a separate repo:** Reassess after the course product boundary, curriculum source, and live destinations are agreed; do not bulk-move the current public course pages on this proposal alone.

### Candidate 5: `COSYclassroom` (not present)
* **What it is:** A proposed classroom presentation and screen-sync tool. This checkout has no `apps/classroom-sync/index.html` and no root `classroom-sync.html`, so there is no local footprint to migrate.
* **Why extract to a separate repo:** A dedicated presentation utility for teachers projecting interactive lessons onto smartboards or sharing screens during live classes, once that tool exists.

---

## 3. How to Improve the Main Hub (`COSYlanguages`)

Once standalone sub-products are extracted into their own repositories, **`COSYlanguages`** (`cosylanguages.github.io/COSYlanguages`) evolves into a cleaner, focused **Master Gateway, Textbook Library & Ecosystem Hub**:

### 1. Unified Multi-Product Ecosystem Gateway
* **Central Directory & Hub:** Serves as the landing portal introducing the COSYlanguages philosophy ("Slow-Tech", privacy-first, zero translation fallback).
* **Ecosystem Navigator:** One destination map, two visible tiers, and one entry surface per page:
  - **Free & open:** COSYlanguages, COSYdictionary, COSYtools, COSYpractice, COSYmanuals, COSYevents, COSYgames, COSYmagazine and COSYworld. Every visitor can open these without an account.
  - **Students & teachers:** COSYplatform (hub/workspace) and the COSYevents live classroom. These cards stay visible to signed-out visitors with a lock and a sign-in link, and unlock from the shared `cosy-auth` session. The destination pages still enforce role and RLS; the strip is a signpost, not an authorisation boundary.
  - **Top-bar trigger:** Pages with a header render one `[data-ecosystem-links]` placeholder. The strip fills it with a single **🌐 Ecosystem** button and hides the fixed dock on desktop. On mobile the button is hidden and the dock becomes the bottom sheet. Pages without a header keep the dock. This removes the old duplicate four-link quick bar without removing access to the map.
  - **Hub mega-menu:** Hover or focus the COSYlanguages wordmark to open the grouped map (Learn & explore, Live & play, Your space). It is the hub's primary ecosystem surface.
  - **Sibling dock:** Every companion site without a top-bar trigger mounts a small fixed bottom-right **🌐 Ecosystem** launcher. It stays out of the page flow, opens on hover, focus, click or tap, and includes the shared theme toggle when the page opts in with `data-theme-toggle`. The host's own site is removed from its own list.
  - 🌐 **COSYlanguages:** Core hub, courses and CEFR textbooks
  - 🎉 **COSYevents:** Speaking clubs and multimedia nights
  - 📊 **COSYdictionary:** Vocabulary and machine-readable data
  - 🔎 **COSYtools:** Dictionaries, conjugation, gender and case
  - 🗣️ **COSYpractice:** Daily speaking and writing practice
  - 🎮 **COSYgames:** Practice minigames hub
  - 📰 **COSYmagazine:** Articles, guides and podcast
  - 📖 **COSYmanuals:** Grammar manuals and textbooks (public)
  - 🧭 **COSYworld:** Open-world language adventures
  - 🧑‍🏫 **COSYplatform:** Courses, classroom and student accounts (members)
  - 🖨️ **Print Studio:** Printable zines and flashcards, parked in this gateway

### 2. Companion Textbooks Entry
* Interactive textbooks are hosted by the separate COSYmanuals repository, not in a local `manuals/` directory here. COSYlanguages should maintain clear links to the manuals available for the ecosystem's 14 registered languages.

### 3. Universal Diagnostic Placement & Language Portals
* **Placement Quiz (`placement-quiz.html`):** Fast, account-free CEFR level assessment.
* **Language Portal Hubs (`languages/{iso}/index.html`):** Dedicated entry points for each language featuring daily word/verb cards, speaking and writing prompts, a fun fact, and topic roadmaps.

### 4. Open Language Data Standard & Cross-Reference Index
* Cross-references grammar topics, vocabulary and exercises through the owning repositories (`COSYmanuals`, `COSYdictionary`, `COSYpractice`); this repo keeps no local search index.

---

## 4. Implementation Roadmap

1. **Phase 1 (Done):** Extracted `COSYtools` into a standalone repository.
2. **Phase 2 (Done):** Formulated the ecosystem modularization roadmap in `docs/ECOSYSTEM_ARCHITECTURE.md`.
3. **Phase 3 (Remaining Decisions):**
   - `COSYevents` and `COSYgames` already exist; verify each local bridge before retiring or relocating it.
   - Decide whether to create `COSYstudio`, `COSYcourses`, and `COSYclassroom` after confirming active routes, data ownership, and replacement URLs.
   - Keep `COSYlanguages` as the public gateway and update migration records only after each extraction is deployed and its inbound links are checked.
