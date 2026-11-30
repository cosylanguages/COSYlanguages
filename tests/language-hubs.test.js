'use strict';

/**
 * Every language hub shows the same six course formats. Italian and Greek used
 * to list four while the home grid and the course pages offered six, so a
 * learner could not reach professional or relocation from their own hub.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const LANGS = ['en', 'fr', 'it', 'ru', 'el'];
const TYPES = ['general', 'spoken', 'exam', 'travelling', 'professional', 'relocation'];

for (const lang of LANGS) {
    test(`${lang} hub offers all six course formats`, () => {
        const html = fs.readFileSync(path.join(ROOT, 'languages', lang, 'index.html'), 'utf8');
        const found = new Set([...html.matchAll(/course-card course-card-([a-z]+)/g)].map(m => m[1]));
        assert.deepStrictEqual([...found].sort(), [...TYPES].sort(), `${lang} hub cards`);
    });
}

for (const lang of LANGS) {
    test(`${lang} hub declares its content language separately from the UI chrome`, () => {
        const html = fs.readFileSync(path.join(ROOT, 'languages', lang, 'index.html'), 'utf8');
        assert.match(html, new RegExp(`<main\\b[^>]*\\blang="${lang}"`),
            'the hub content is written in the target language even when the nav follows another UI language');
    });
}
