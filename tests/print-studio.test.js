'use strict';

/**
 * Print Studio reads COSYdictionary vocabulary by topic. The topic list is repeated in
 * three standalone pages, so a stale option is invisible until a teacher prints
 * an empty sheet. Keep the contract static: every select offers a topic that the
 * data actually has, and every control asks the page to reload.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PAGES = [
    'print-boardgame.html',
    'print-cards.html',
    'print-zine.html'
];
const TOPICS = [
    'animals', 'family', 'food', 'colors',
    'travel', 'weather', 'work', 'emotions'
];

for (const page of PAGES) {
    test(`${page} offers only topics that exist in COSYdictionary`, () => {
        const html = fs.readFileSync(path.join(ROOT, 'print-studio', page), 'utf8');
        const select = html.match(/<select id="sel-topic"[^>]*>([\s\S]*?)<\/select>/);
        assert.ok(select, `${page} must have a topic select`);
        const values = [...select[1].matchAll(/<option value="([^"]+)"/g)].map(m => m[1]);
        assert.deepEqual(values, TOPICS, `${page} topic options drifted`);
        assert.match(select[0], /onchange="loadCategoryData\(\)"/, `${page} must reload when the topic changes`);
    });
}

test('the boardgame reloads when language or level changes', () => {
    const html = fs.readFileSync(path.join(ROOT, 'print-studio', 'print-boardgame.html'), 'utf8');
    for (const id of ['sel-lang', 'sel-level', 'sel-topic']) {
        const tag = html.match(new RegExp(`<select id="${id}"[^>]*>`));
        assert.ok(tag, `missing #${id}`);
        assert.match(tag[0], /onchange="loadCategoryData\(\)"/, `#${id} does not reload`);
    }
});

test('every runtime Print Studio label exists in all five UI dictionaries', () => {
    const dictionaries = Object.fromEntries(['en', 'fr', 'it', 'ru', 'el'].map(lang => [
        lang,
        JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ui', `${lang}.json`), 'utf8'))
    ]));
    const keys = new Set();
    for (const page of PAGES) {
        const html = fs.readFileSync(path.join(ROOT, 'print-studio', page), 'utf8');
        if (html.includes('printT(')) {
            assert.match(html, /function printT\(key, fallback\)/, `${page} uses printT without defining it`);
        }
        for (const match of html.matchAll(/(?:printT|uiText)\('([^']+)'/g)) keys.add(match[1]);
    }
    assert.ok(keys.size > 0, 'print pages must resolve generated labels through the dictionary');
    for (const [lang, dict] of Object.entries(dictionaries)) {
        for (const key of keys) {
            assert.equal(typeof dict[key], 'string', `${lang}.json is missing ${key}`);
            assert.ok(dict[key].trim(), `${lang}.json has an empty ${key}`);
        }
    }
});

test('the Print Studio hub links every generator', () => {
    const html = fs.readFileSync(path.join(ROOT, 'print-studio', 'index.html'), 'utf8');
    for (const page of ['print-cards.html', 'print-box.html', 'print-boardgame.html', 'print-zine.html']) {
        assert.ok(html.includes(`href="${page}"`), `hub does not link ${page}`);
    }
});

test('the Print Studio README does not advertise missing pages', () => {
    const readme = fs.readFileSync(path.join(ROOT, 'print-studio', 'README.md'), 'utf8');
    assert.doesNotMatch(readme, /print-grammar\.html/);
    assert.doesNotMatch(readme, /package\.json/);
});

test('the retired zine sample is a magazine redirect, not an editorial copy', () => {
    const html = fs.readFileSync(path.join(ROOT, 'print-studio', 'monthly-zine-issue-1.html'), 'utf8');
    const target = 'https://cosylanguages.github.io/COSYmagazine/issues-catalog.html#october';
    assert.match(html, /<meta http-equiv="refresh" content="0; url=https:\/\/cosylanguages\.github\.io\/COSYmagazine\/issues-catalog\.html#october">/);
    assert.match(html, new RegExp(`<link rel="canonical" href="${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">`));
    assert.doesNotMatch(html, /Featured Editorial Story|Monthly Session Highlights|session-card/);
});
