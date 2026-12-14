# Daily data

The daily strip (`js/daily-strip.js`) reads its own cards from this folder. The gateway
does not fetch speaking or writing prompts from COSYpractice; that repository has a
separate daily practice library.

Each language has:

- `facts.json` — the fun fact
- `speaking.json` — general and exam speaking prompts
- `writing.json` — general and exam writing prompts
- `journal.json` — the journaling writing track

## Speaking and writing targets

Every language has six exact CEFR levels: `A1`, `A2`, `B1`, `B2`, `C1`, `C2`.

For A2–C2, the eight exam languages carry:

- **50 general speaking + 50 exam speaking** cards per level
- **50 general writing + 50 exam writing** cards per level

Armenian, Georgian, Tatar, Bashkir, Chuvash and Breton have no exam track: they carry
50 general speaking and 50 general writing cards per A2–C2 level. A1 is general-only
everywhere because the strip hides the exam track below A2; it carries at least 50
general speaking and 50 general writing cards. English has one extra A1 speaking card.

Journaling is a writing track in its own file and carries **50 cards per level**. Every
five-card group is balanced as three writing-sourced prompts and two speaking-sourced
prompts.

The complete local library now holds about 18,000 exact-level cards across 14 languages.

French C1 is the exception to the 50 exam cards: it follows the DALF dossier format, with
10 speaking cards and 20 writing cards (10 dossiers, each with a synthesis and an essay).
French C2 follows the same format with 5 speaking and 5 writing dossiers. It has no audio
task: the oral report works from a written document.
Those cards carry `documents: [{ "title": "…", "text": "…" }]`, with paragraphs separated by
a blank line. The strip shows them in a collapsed, scrollable block.

## Card shapes

A speaking or writing card carries one exact `level`, `track` (`general` or `exam`) and
three `follow_ups`. Exam cards also carry `exam` and `part`; those labels stay in the
data even though the strip paints only the prompt and timer.

```json
{ "id": "en:speaking:c7", "prompt": "Describe a skill you learned that changed your daily life…",
  "level": "B1", "curated": true, "track": "exam",
  "exam": "IELTS", "part": "Part 2 · Long turn (cue card)", "task": "Cue card talk",
  "prep_seconds": 60, "speak_seconds": 120, "follow_ups": ["Was it difficult at the beginning?"] }
```

Journal cards carry `track: "journal"`, `activity: "journal"`, a word target, a time limit,
three follow-ups, and `source` (`writing` or `speaking`) for the five-card balance.

All fields are optional at render time, so older cards continue to render.

## Fun facts

`facts.json` holds one short fact about the language, its culture, history or literature
per entry. Every language holds 30 curated facts (English has 41).

```json
{ "id": "en:fact:1", "fact": "English is a West Germanic language whose vocabulary is more than half Latin and French in origin.",
  "topic": "etymology" }
```

Each entry has a stable `id` (`<lang>:fact:<n>`), a `fact`, and a `topic`.
A native-speaker review should still confirm every fact before the files are treated as
final copy.

## Track switching

The Speaking and Writing tabs carry a **Track** switch (General course / Exam prep) from
A2 up. It writes `cosy.dailyTrack`, defaults to general, and filters with `data-track`.
A1 hides the switch and forces general practice. The journaling option sits in Writing and
uses `track: "journal"` cards from `journal.json`.
