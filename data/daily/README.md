# Daily fun facts

`data/daily/<lang>/facts.json`: one short fact about the language, its culture, history or
literature per entry. Every language holds 30 curated facts (English has 41).

```json
{ "id": "en:fact:1", "fact": "English is a West Germanic language whose vocabulary is more than half Latin and French in origin.",
  "topic": "etymology" }
```

Each entry has a stable `id` (`<lang>:fact:<n>`), a `fact`, and a `topic`. Topics include
`history`, `literature`, `etymology`, `figures`, `grammar`, `alphabet`, `phonetics`,
`linguistics`, `vocabulary`, `culture`, `demographics`, `global`, `institutions`, `media`,
`education`, `typography` and `punctuation`.

The facts were written to be accurate and genuinely interesting: script and alphabet history,
etymology and word origins, grammar quirks, literature and its major figures, language policy and
institutions, and each language's place in the world. A native-speaker review should still confirm
every fact in its own language before the files are treated as final copy.

- **Consumer:** the daily strip (`js/daily-strip.js`), which reads
  `https://cosylanguages.github.io/COSYlanguages/data/daily/<lang>/facts.json`. The hub owns these
  facts; the strip has no local fallback copy.
- Speaking and writing prompts live in COSYpractice (`data/daily/`); idioms and words are generated
  from the dictionary in COSYdata.

## Speaking prompts in the strip

The Speaking tab reads `COSYpractice/data/daily/<lang>/speaking.json`. Every language has curated
prompts for all six CEFR levels (`A1`, `A2`, `B1`, `B2`, `C1`, `C2`), modelled on the speaking
parts of IELTS, TOEFL, DELF/DALF, DELE, Goethe, ТРКИ and the other exams each language is taught for.
The strip exposes six level buttons (A1, A2, B1, B2, C1, C2); every card carries one exact level, so
B1 content never appears at B2 and C1 never appears at C2. A curated entry can also carry the exam brief:

```json
{ "id": "en:speaking:c7", "prompt": "Describe a skill you learned that changed your daily life…",
  "level": "B1", "curated": true,
  "exam": "IELTS", "part": "Part 2 · Long turn (cue card)", "task": "Cue card talk",
  "prep_seconds": 60, "speak_seconds": 120, "follow_ups": ["Was it difficult at the beginning?"] }
```

The strip paints the speaking timer and the `follow_ups` list. The prompt itself carries the task,
so `exam`, `part`, `task` and `prep_seconds` stay in the data but are not rendered as chips.
`part` still names the real speaking part of that exam (for example "Part 2 · Long turn (cue card)").
All fields are optional at render time, so prompts without them still render. Schema and validation live
in COSYpractice (`data/daily/README.md`, `scripts/validate-daily-prompts.js`).

The Speaking and Writing tabs carry a small **Track** switch (General course / Exam prep)
from A2 up. It writes `cosy.dailyTrack`, defaults to general, and filters the pool with the
same `data-track` contract a host can set on the mount. A1 is general-only: the switch is
hidden, the strip forces general practice even when `cosy.dailyTrack` is `exam`, and the
level bar says exams start at A2. The general track covers the general, spoken, relocation,
travelling and professional courses; the exam track keeps real exam-shaped tasks. A1 target
is 100 general speaking + 100 general writing. A2–C2 target 50 exam speaking + 50 exam
writing + 50 general speaking + 50 general writing. Armenian, Georgian, Tatar, Bashkir,
Chuvash and Breton teach the general course only: their 3,000 exam cards were removed on
2026-12-11, the switch is hidden, and each targets 50 general speaking + 50 general writing
at A2–C2. The library now holds 13,801 exact-level cards: English has 1,201; the other
seven exam languages 1,200 each; the six general-only languages 700 each.
