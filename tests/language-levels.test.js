'use strict';

/**
 * The teaching matrix is a product decision, so it needs a static guard:
 * English, French and Russian run to C1; Italian and Greek run to B2; the
 * languages still being learned by the teachers stay at A0-A1 and A2.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');

function registryLevels() {
    const context = vm.createContext({
        window: {},
        localStorage: { getItem() { return null; }, setItem() {} },
        console
    });
    vm.runInContext(read('js/data/languages.js'), context);
    return context.window.COSY_LANGUAGE_LEVELS;
}

test('the teaching matrix is A0-C1, A0-B2, A0-A2', () => {
    const levels = registryLevels();
    for (const code of ['en', 'fr', 'ru']) {
        assert.deepStrictEqual(Array.from(levels[code]), ['a0-a1', 'a2', 'b1-b2', 'c1'], code);
    }
    for (const code of ['it', 'el']) {
        assert.deepStrictEqual(Array.from(levels[code]), ['a0-a1', 'a2', 'b1-b2'], code);
    }
    for (const code of ['de', 'es', 'pt', 'hy', 'ka', 'tt', 'ba', 'cv', 'br']) {
        assert.deepStrictEqual(Array.from(levels[code]), ['a0-a1', 'a2'], code);
    }
});

test('current-coverage copy does not advertise C2', () => {
    for (const file of ['index.html', 'courses/index.html', 'courses/general.html', 'languages/en/index.html', 'languages/fr/index.html', 'languages/ru/index.html']) {
        const source = read(file);
        assert.ok(!/A0\s*(?:→|to)\s*C2/.test(source), `${file} advertises A0 to C2`);
        assert.ok(!/C1-C2 track open/.test(source), `${file} advertises a C1-C2 track`);
    }
});

test('the UI dictionaries describe the same ceiling', () => {
    for (const file of fs.readdirSync(path.join(ROOT, 'data', 'ui')).filter((name) => name.endsWith('.json'))) {
        const dict = JSON.parse(read(`data/ui/${file}`));
        if (dict.site_desc) {
            assert.ok(!/A0–C2/.test(dict.site_desc), `${file} site_desc advertises A0–C2`);
            assert.ok(/A0–C1/.test(dict.site_desc), `${file} site_desc does not state A0–C1`);
        }
    }
    for (const lang of ['en', 'fr', 'it', 'ru', 'el']) {
        const dict = JSON.parse(read(`data/ui/${lang}.json`));
        assert.ok(!/A0 → C2/.test(dict.course_stat_levels), `${lang} course_stat_levels advertises C2`);
        assert.ok(!/C1-C2/.test(dict.course_coverage_note_open), `${lang} coverage note advertises C1-C2`);
    }
});

test('the French marathon no longer offers a C2 level', () => {
    const hub = read('languages/fr/marathon-prononciation.html');
    assert.ok(!/card-c2|pill-c2|btn-c2/.test(hub), 'the pronunciation hub still styles a C2 card');
    assert.ok(!/marathon\/c2\.html/.test(hub), 'the pronunciation hub still links to C2');
    for (const file of ['a0-a1.html', 'a2.html', 'b1.html', 'b2.html', 'c1.html']) {
        assert.ok(!/c2\.html/.test(read(`languages/fr/marathon/${file}`)), `${file} still links to C2`);
    }
    const redirect = read('languages/fr/marathon/c2.html');
    assert.match(redirect, /http-equiv="refresh"[^>]*url=c1\.html/, 'c2.html must redirect to C1');
    assert.ok(!read('sitemap.xml').includes('marathon/c2.html'), 'the sitemap still lists C2');
});
