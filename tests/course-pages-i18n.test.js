'use strict';

/**
 * Course pages are half-translated by design: chrome and calls to action are
 * keyed, body copy stays English until a translator writes it. These checks keep
 * the keyed half complete and stop a new page from shipping an orphan key.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const UI_LANGS = ['en', 'fr', 'it', 'ru', 'el'];
const PAGES = [
    'courses/index.html',
    'courses/general.html',
    'courses/spoken.html',
    'courses/exam-preparation.html',
    'courses/travelling.html',
    'courses/professional.html',
    'courses/relocation.html'
];

const dicts = Object.fromEntries(UI_LANGS.map(lang => [
    lang,
    JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ui', `${lang}.json`), 'utf8'))
]));

const read = page => fs.readFileSync(path.join(ROOT, page), 'utf8');

test('every data-translate-key on a course page exists in all five dictionaries', () => {
    for (const page of PAGES) {
        const keys = new Set([...read(page).matchAll(/data-translate-key="([^"]+)"/g)].map(m => m[1]));
        for (const key of keys) {
            for (const lang of UI_LANGS) {
                assert.ok(dicts[lang][key], `${page}: ${lang} is missing ${key}`);
            }
        }
    }
});

test('the course index keys its exam card and every card CTA', () => {
    const html = read('courses/index.html');
    assert.match(html, /data-translate-key="course_name_exam"/, 'the exam card title must be keyed');
    const links = [...html.matchAll(/<a[^>]*class="chc-link"[^>]*>/g)].map(m => m[0]);
    assert.strictEqual(links.length, 6, 'there must be six course cards');
    for (const link of links) {
        assert.match(link, /data-translate-key="course_[a-z]+_cta"/, link);
    }
});

test('the placement handoff follows the interface language', () => {
    const html = read('courses/general.html');
    assert.match(html, /course_placement_handoff/);
    assert.match(html, /course_placement_whatsapp/);
    assert.match(html, /cosyI18nReady/);
    assert.match(html, /cosyLanguageChanged/);
    assert.ok(
        html.indexOf('const render =') < html.indexOf('Intl.DisplayNames'),
        'the language name must resolve inside render(), after <html lang> is set'
    );
    for (const lang of UI_LANGS) {
        assert.ok(dicts[lang].course_placement_handoff, `${lang} is missing the handoff string`);
        assert.match(dicts[lang].course_placement_handoff, /\{detail\}/);
        assert.ok(dicts[lang].course_placement_whatsapp, `${lang} is missing the handoff WhatsApp message`);
        assert.match(dicts[lang].course_placement_whatsapp, /\{detail\}/);
    }
});
