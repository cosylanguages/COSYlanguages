'use strict';

/**
 * A language is not a country. Language identity uses a code badge (EN, FR, РУ)
 * or a script letter, never a national flag. Country references (the UK
 * broadcaster card, the country tabs) may keep their flags.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const FLAG = /[\u{1F1E6}-\u{1F1FF}]{2}/u;
const UI_LANGS = ['en', 'fr', 'it', 'ru', 'el'];
const LANGUAGE_KEYS = [
    'armenian', 'calculator_greek_coming_soon', 'english', 'french', 'georgian',
    'german', 'greek', 'italian', 'portuguese', 'russian', 'spanish'
];

function registry() {
    const context = vm.createContext({
        window: {},
        localStorage: { getItem() { return null; }, setItem() {} },
        console
    });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'data', 'languages.js'), 'utf8'), context);
    return context.window;
}

test('every registry language carries a badge and no flag', () => {
    const { COSY_LANGUAGES, COSY_UPCOMING_LANGUAGES } = registry();
    for (const language of [...COSY_LANGUAGES, ...COSY_UPCOMING_LANGUAGES]) {
        assert.ok(language.badge && language.badge.trim(), `${language.code} has no badge`);
        assert.ok(!FLAG.test(language.badge), `${language.code} badge is a flag`);
        assert.ok(!('icon' in language), `${language.code} still has an icon field`);
        assert.ok(!('flag' in language), `${language.code} still has a flag field`);
    }
});

test('the five hubs use a script letter watermark, not a flag', () => {
    for (const code of UI_LANGS) {
        const html = fs.readFileSync(path.join(ROOT, 'languages', code, 'index.html'), 'utf8');
        assert.match(html, /<header class="hero" data-letter="[^"]+"/, `${code} has no data-letter hero`);
        assert.ok(!html.includes('data-flag'), `${code} still has data-flag`);
        assert.match(html, /class="hero-eyebrow"><span class="lang-code"/, `${code} eyebrow has no code badge`);
    }
});

test('the homepage language tabs use code badges', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    assert.ok(!html.includes('lt-flag'), 'homepage still has the flag class');
    assert.ok(!html.includes('lhb-flag'), 'homepage still has the flag banner id');
    assert.match(html, /id="lhb-code"/, 'homepage banner has no code badge');
    assert.equal((html.match(/class="lang-code"/g) || []).length, 5);
});

test('language-name labels carry no national flag', () => {
    for (const lang of UI_LANGS) {
        const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ui', `${lang}.json`), 'utf8'));
        for (const key of LANGUAGE_KEYS) {
            if (!(key in dict)) continue;
            assert.ok(!FLAG.test(dict[key]), `${lang}.json ${key} still has a flag`);
        }
    }
});

test('the coming-soon cards prefer the registry badge', () => {
    const html = fs.readFileSync(path.join(ROOT, 'languages', 'coming-soon.html'), 'utf8');
    assert.match(html, /l\.badge \|\|/, 'coming-soon still slices the Latin code');
});

test('the Georgian badge is a script sample, not a cut native name', () => {
    const { COSY_UPCOMING_LANGUAGES } = registry();
    const ka = COSY_UPCOMING_LANGUAGES.find(l => l.code === 'ka');
    assert.equal(ka.badge, 'ქარ');
    assert.equal(ka.native, 'ქართული');
});

test('the comparative tree badges languages instead of flagging them', () => {
    const tree = JSON.parse(fs.readFileSync(path.join(ROOT, 'comparative', 'data', 'language-tree.json'), 'utf8'));
    for (const node of tree.nodes.filter(n => n.type === 'language')) {
        assert.ok(node.badge && node.badge.trim(), `${node.id} has no badge`);
        assert.ok(!FLAG.test(node.badge), `${node.id} badge is a flag`);
        assert.ok(!('flag' in node), `${node.id} still has a flag field`);
    }
});

test('the badge is a documented kernel component', () => {
    const css = fs.readFileSync(path.join(ROOT, 'css', 'components.css'), 'utf8');
    const docs = fs.readFileSync(path.join(ROOT, 'docs', 'COMPONENTS.md'), 'utf8');
    assert.match(css, /^\.lang-code \{/m, 'components.css has no .lang-code rule');
    assert.match(docs, /^\| `\.lang-code` \|/m, 'COMPONENTS.md does not document .lang-code');
});

test('placement questions ask about language, not country flags', () => {
    const bank = fs.readFileSync(path.join(ROOT, 'js', 'placement', 'question-banks-multilingual.js'), 'utf8');
    assert.ok(!FLAG.test(bank), 'a placement question still uses a national flag');
});
