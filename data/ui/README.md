# UI dictionaries

`data/ui/<lang>.json` holds the flat or nested interface strings used by `t()` and
`[data-translate-key]` in `js/core/i18n.js`.

The engine loads **only** the five interface languages listed in `UI_DATA_LANGS`:
`el`, `en`, `fr`, `it` and `ru`. Those five are kept at exact key parity.

The other eight files (`ba`, `br`, `de`, `es`, `hy`, `ka`, `pt`, `tt`) are
staged dictionaries for the upcoming language list. Chuvash (`cv`) has no UI file. They are deliberately partial
and are not fetched by any page today; adding one to the interface means adding it
to `UI_DATA_LANGS`, completing the missing keys and adding its chrome file under
`js/i18n/`. Until then, the engine falls back to English rather than loading a
partial dictionary.

Product names are identifiers, not translated phrases: write `COSYevents`,
`COSYmagazine`, `COSYpractice` and the rest. Do not localise them into "Cosy
Events" or "Événements Cosy". The bare umbrella label is not a public product
name. Code keys such as `cosy_events` stay unchanged.
