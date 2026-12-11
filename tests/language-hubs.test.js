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

for (const lang of LANGS) {
    test(`${lang} hub carries Course structured data with its own language`, () => {
        const html = fs.readFileSync(path.join(ROOT, 'languages', lang, 'index.html'), 'utf8');
        const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
        assert.ok(block, `${lang} hub has no JSON-LD`);
        const data = JSON.parse(block[1]);
        assert.equal(data['@type'], 'Course');
        assert.equal(data.inLanguage, lang);
        assert.equal(data.provider.name, 'COSYlanguages');
        assert.equal(data.hasCourseInstance.courseMode, 'online');
        const expected = {
            en: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
            fr: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
            ru: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
            it: ['A1', 'A2', 'B1'],
            el: ['A1', 'A2', 'B1']
        }[lang];
        assert.deepStrictEqual(data.educationalLevel, expected, `${lang} hub level range`);
    });
}

for (const lang of LANGS) {
    test(`${lang} hub groups practice, explore, guides and clubs into one Use directory`, () => {
        const html = fs.readFileSync(path.join(ROOT, 'languages', lang, 'index.html'), 'utf8');
        assert.match(html, /<section id="use"[^>]*data-hub-directory/, 'Use act');
        const tabs = [...html.matchAll(/data-hub-tab/g)];
        assert.equal(tabs.length, 4, 'four directory tabs');
        for (const id of ['practice-free', 'explore', 'blog-guides', 'events']) {
            assert.match(html, new RegExp(`<section id="${id}"[^>]*role="tabpanel"`), `${id} tabpanel`);
            assert.match(html, new RegExp(`aria-controls="${id}"`), `${id} tab control`);
        }
        assert.match(html, /href="#use"/, 'three-act jump nav');
        assert.match(html, /js\/lang-hub\.js/, 'directory controller');
    });
}

for (const lang of LANGS) {
    test(`${lang} hub keeps the daily-life shop directory collapsed`, () => {
        const html = fs.readFileSync(path.join(ROOT, 'languages', lang, 'index.html'), 'utf8');
        assert.match(html, /<details class="shop-category">/, 'shop category disclosure');
        assert.doesNotMatch(html, /<div class="shop-category">/, 'no expanded shop category wrapper');
        assert.match(html, /<summary><h[34][^>]*>/, 'category summary heading');
    });
}
