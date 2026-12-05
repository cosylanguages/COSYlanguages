'use strict';

/**
 * The home language tabs used to replace their markup with English-only course
 * copy, and Italian and Greek listed only three of the six course formats.
 * The grid is navigation, so its labels follow the interface language and every
 * language offers the same six formats.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const inline = HTML.match(/<script(?![^>]*src=)(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/);
assert.ok(inline, 'index.html must keep its inline course-hub controller');

const COURSE_TYPES = ['general', 'spoken', 'exam', 'travelling', 'professional', 'relocation'];
const UI_LANGS = ['en', 'fr', 'it', 'ru', 'el'];

function runController(translations = {}) {
    const elements = {
        'lhb-code': { textContent: '' },
        'lhb-title': { textContent: '' },
        'lhb-subtitle': { textContent: '' },
        'lhb-link': { href: '', textContent: '' },
        'lang-courses-grid': { innerHTML: '' },
        'calc-lang': { value: 'en' }
    };
    const document = {
        addEventListener() {},
        querySelectorAll() { return []; },
        getElementById(id) { return elements[id] || null; }
    };
    const window = {
        t(key) { return translations[key] || ''; }
    };
    const context = vm.createContext({ document, window, console });
    vm.runInContext(
        inline[1] + '\n;globalThis.__hub = { LANG_COURSES_DATA, COURSE_META, ALL_COURSES, switchLangCourseTab };',
        context
    );
    return { hub: context.__hub, elements };
}

test('every language tab offers all six course formats', () => {
    const { hub } = runController();
    assert.deepStrictEqual([...hub.ALL_COURSES], COURSE_TYPES);
    for (const [lang, data] of Object.entries(hub.LANG_COURSES_DATA)) {
        assert.deepStrictEqual([...data.courses], COURSE_TYPES, lang);
    }
});

test('every course key exists in all five UI dictionaries', () => {
    const { hub } = runController();
    const keys = ['home_lang_title', 'home_lang_desc', 'home_lang_cta'];
    for (const meta of Object.values(hub.COURSE_META)) keys.push(meta.nameKey, meta.descKey);

    for (const lang of UI_LANGS) {
        const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ui', `${lang}.json`), 'utf8'));
        for (const key of keys) {
            assert.strictEqual(typeof dict[key], 'string', `${lang} is missing ${key}`);
            assert.ok(dict[key].trim(), `${lang} has an empty ${key}`);
        }
    }
});

test('home level ceilings follow window.COSY_LANGUAGE_LEVELS', () => {
    const context = vm.createContext({
        window: {},
        localStorage: { getItem() { return null; }, setItem() {} },
        console
    });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'data', 'languages.js'), 'utf8'), context);
    const levels = context.window.COSY_LANGUAGE_LEVELS;
    const { hub } = runController();

    for (const [lang, data] of Object.entries(hub.LANG_COURSES_DATA)) {
        const bands = levels[lang] || [];
        const published = { it: 'A1 → B1', el: 'A1 → B1' };
        const expected = published[lang] || (bands.includes('c1-c2') ? 'A1 → C2' : bands.includes('b1-b2') ? 'A1 → B2' : 'A1 → A2');
        assert.strictEqual(data.levels, expected, `${lang} ceiling`);
    }
});

test('the grid renders six rows and follows the interface language', () => {
    const { hub, elements } = runController({
        home_lang_title: 'Italiano · {levels}',
        home_lang_desc: 'Niveaux {levels}. Les six formats de cours, en individuel et en groupe.',
        home_lang_cta: 'Ressources et manuels pour {name} →',
        course_name_general: 'Cours général',
        course_general_desc: 'Le voyage complet.',
        course_name_spoken: 'Cours oral',
        course_spoken_desc: 'Une vraie conversation.',
        course_name_exam: 'Préparation aux examens',
        course_exam_desc: 'Conditions d’examen réelles.',
        course_name_travelling: 'Cours de voyage',
        course_travelling_desc: 'La langue du voyage.',
        course_name_professional: 'Cours professionnel',
        course_professional_desc: 'La langue du travail.',
        course_name_relocation: 'Cours d’installation',
        course_relocation_desc: 'La langue de l’installation.'
    });

    hub.switchLangCourseTab('it');

    const grid = elements['lang-courses-grid'].innerHTML;
    assert.strictEqual((grid.match(/class="course-row /g) || []).length, 6);
    assert.match(grid, /Cours général/);
    assert.match(grid, /Cours d’installation/);
    assert.strictEqual(elements['lhb-title'].textContent, 'Italiano · A1 → B1');
    assert.strictEqual(elements['lhb-subtitle'].textContent, 'Niveaux A1 → B1. Les six formats de cours, en individuel et en groupe.');
    assert.match(elements['lhb-link'].textContent, /Ressources et manuels pour Italiano/);
    assert.strictEqual(elements['lhb-link'].href, 'languages/it/');
});

test('the price calculator withdraws group lessons for languages without them', () => {
    const ui = fs.readFileSync(path.join(ROOT, 'js/core/ui.js'), 'utf8');
    assert.match(ui, /groupLessons !== false/);
    assert.match(ui, /groupOption\.hidden = !groupAvailable/);
});

test('the price calculator rebuilds when the interface language lands or changes', () => {
    const ui = fs.readFileSync(path.join(ROOT, 'js/core/ui.js'), 'utf8');
    assert.match(ui, /calc_single_lesson/);
    assert.match(ui, /calc_pack_detail/);
    assert.match(ui, /calc_standard_note/);
    assert.match(ui, /calc_cta_message/);
    assert.match(ui, /addEventListener\('cosyI18nReady', refreshCalculator\)/);
    assert.match(ui, /addEventListener\('cosyLanguageChanged', refreshCalculator\)/);
});

