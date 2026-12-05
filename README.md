# COSYlanguages 🌿

The cosy public front door to the COSYlanguages ecosystem: language hubs (English, French, Italian, Russian, Greek and more), the course catalogue, a placement quiz, a price calculator, the comparative Atlas and the printable Print Studio.

Static site, no backend, no visitor-facing build step. Serve the folder with any static server (for example `python3 -m http.server`); opening `index.html` directly limits fetch-based data and the service worker.

**Live:** https://cosylanguages.github.io/COSYlanguages/

## The ecosystem
| Repo | What lives there |
|---|---|
| [COSYpractice](https://github.com/cosylanguages/COSYpractice) | Free daily practice exercises |
| [COSYmagazine](https://github.com/cosylanguages/COSYmagazine) | COSYmagazine: articles, guides, podcast |
| [COSYtools](https://github.com/cosylanguages/COSYtools) | Reference engines: dictionaries, conjugation, gender and case; the Comparative Atlas still lives here |
| [COSYgames](https://github.com/cosylanguages/COSYgames) | Language games |
| [COSYevents](https://github.com/cosylanguages/COSYevents) | Speaking clubs and live events |
| [COSYworld](https://github.com/cosylanguages/COSYworld) | Dialogue-engine language game |
| [COSYplatform](https://github.com/cosylanguages/COSYplatform) | Courses, classroom and student accounts |
| [COSYmanuals](https://github.com/cosylanguages/COSYmanuals) | Grammar manuals and textbooks (public) |
| [COSYdata](https://github.com/cosylanguages/COSYdata) | Shared linguistic data |
| [COSYstudio](https://github.com/cosylanguages/COSYstudio) | Content OS specification; print tools remain in `print-studio/` |

Ecosystem URLs are defined once, in `js/core/config.js`.

## Structure
- `index.html`, `courses/`, `languages/<code>/`, `about/`, `comparative/`, `print-studio/` – pages
- `css/` – design tokens, base and component styles, `modern.css` plus the home-only `home-modern.css`, self-hosted `fonts/`
- `data/ui/<lang>.json` – interface translations (`data-translate-key`)
- `js/core/` – config, nav/engine, i18n, UI behaviour
- `sw.js` – offline shell (best-effort precache)

## Course availability
The language and level tables on `courses/` are generated from
`data/course-plan.json`, a vendored copy of COSYplatform's canonical plan. Do not
edit those tables by hand.

- `npm run sync:course-plan` – refresh the vendored plan from a sibling `COSYplatform` checkout
- `npm run sync:availability` – re-render the tables on the course pages
- `npm run check:availability` – fail when a page drifts from the plan

`tests/course-availability.test.js` enforces the same check inside `npm test`.

## Daily elements
Every daily element stays in the repository that owns it; the pages link out to each other instead of copying content.

| Element | Owner |
|---|---|
| Word, verb, verb + preposition, phrasal verb and idiom of the day | [COSYdata](https://github.com/cosylanguages/COSYdata) |
| Speaking and writing prompts, Daily Challenge | [COSYpractice](https://github.com/cosylanguages/COSYpractice) |
| Fun fact and the hub daily strip | COSYlanguages (`data/daily/<lang>/facts.json`) |
| Cultural spotlights (holiday, science, music, film & TV) | [COSYevents](https://github.com/cosylanguages/COSYevents) |

- `js/daily-strip.js` + `css/daily-strip.css` – the hub daily strip. It reads the fact file above and
  pulls word, verb, verb + preposition and idiom data from COSYdata and prompts from COSYpractice,
  rotating by day of year.
  The speaking tab shows the speaking timer and follow-up questions; the writing tab shows
  the word target, time limit and follow-ups. Exam, part, task, genre and checklist fields
  stay in the data but are not painted. Panel labels ("Level:", "Speak", "Follow-up
  questions", …) come from `data/ui/<lang>.json` first, then from
  `data/daily/<lang>/band-guide.json` (14 languages), and finally from the English labels
  in `js/daily-strip.js`. Mount it with `<div data-daily-strip data-lang="en">`;
  `data-track="exam|general"` filters the prompts and `data-audience` picks the age tier.
  `data-slots="word,verb,verb-prep,idiom,speaking,writing,fact"` selects and orders the tabs;
  the language pages show every slot that language publishes. `data-recall="true"` starts
  vocabulary answers hidden behind a "Show answer" control, so the learner retrieves the
  meaning before revealing it.
- `js/daily-directory.js` + `css/daily-directory.css` – a shared directory of every daily surface.
  Other repositories load it cross-origin and mount it with `<div data-daily-directory data-self="data">`.
  `data-self` marks the host's own card as "You are here"; `data-lang` localises the heading.
- Tests: `node --test tests/*.test.js` (`tests/daily-directory.test.js` covers the directory).

## Documentation
Long-form specs and audits live in [`docs/`](docs/README.md): ecosystem architecture,
the placement system, the COSYmagazine editorial spec, and privacy notes. The
product-boundary map is [`docs/CONTENT_OWNERSHIP.md`](docs/CONTENT_OWNERSHIP.md).

## Notes
- The gateway is free to browse; lessons and COSYplatform courses are paid. Supabase is loaded only on `login.html`.
- Fonts are self-hosted (Fraunces, Literata, Commissioner). The only third-party runtime scripts are Three.js on the Comparative Atlas and Supabase on the login page.

© 2020–2026 COSYlanguages. All rights reserved.
