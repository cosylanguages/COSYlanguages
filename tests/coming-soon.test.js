/**
 * tests/coming-soon.test.js
 * The upcoming-language list is data, not markup: it must stay in the registry,
 * out of the languages we teach, and reachable from the page that shows it.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');

function loadRegistry() {
    const sandbox = {
        window: {},
        localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
        console
    };
    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/data/languages.js'), 'utf8'), sandbox);
    return sandbox.window;
}

const UI_LANGS = ['en', 'fr', 'it', 'ru', 'el'];

test('upcoming languages are listed once, outside the taught set', () => {
    const registry = loadRegistry();
    const upcoming = Array.from(registry.COSY_COMING_SOON_LANGUAGES);
    const taught = Array.from(registry.COSY_LANGUAGES, l => l.code);

    assert.equal(upcoming.length, 9, 'nine languages are in preparation');
    assert.deepEqual(
        Array.from(upcoming, l => l.code),
        ['de', 'es', 'pt', 'hy', 'ka', 'tt', 'ba', 'cv', 'br']
    );

    for (const lang of upcoming) {
        assert.ok(lang.name, `${lang.code} needs an English name`);
        assert.ok(lang.native, `${lang.code} needs a native name`);
        assert.equal(lang.status, 'coming_soon');
        assert.ok(!taught.includes(lang.code), `${lang.code} must not enter the taught registry`);
    }
});

test('every upcoming language has a first taste, not only a waiting list', () => {
    const registry = loadRegistry();
    const tasters = registry.COSY_LANGUAGE_TASTERS || {};
    for (const lang of Array.from(registry.COSY_COMING_SOON_LANGUAGES)) {
        const taster = tasters[lang.code];
        assert.ok(taster, `${lang.code} needs a taster`);
        assert.ok(taster.greeting && taster.greetingGloss, `${lang.code} needs a greeting and gloss`);
        assert.ok(taster.script && taster.scriptNote, `${lang.code} needs a script note`);
        assert.ok(taster.note, `${lang.code} needs a short note`);
        assert.equal(taster.phrases.length, 3, `${lang.code} needs three phrases`);
        for (const phrase of taster.phrases) {
            assert.ok(phrase.text && phrase.gloss, `${lang.code} phrase needs text and gloss`);
        }
    }
});

test('the coming-soon page renders the first taste and links the owning products', () => {
    const page = fs.readFileSync(path.join(root, 'languages/coming-soon.html'), 'utf8');
    assert.match(page, /window\.COSY_LANGUAGE_TASTERS/);
    assert.match(page, /class="cs-taster"/);
    assert.match(page, /COSYmanuals\/manuals\/\$\{encodeURIComponent\(l\.code\)\}/);
    assert.match(page, /COSYmagazine\/top-10-verbs-part-3-/);
    assert.match(page, /COSYpractice\/\?lang=/);
    assert.match(page, /COSYworld\//);
});

test('the taught registry still drives the language picker', () => {
    const registry = loadRegistry();
    const codes = (list) => Array.from(list, l => l.code);
    assert.deepEqual(codes(registry.COSY_LANGUAGES), ['en', 'fr', 'it', 'ru', 'el']);
    assert.deepEqual(codes(registry.COSY_ACTIVE_LANGUAGES), ['en', 'fr', 'it', 'ru', 'el']);
});

test('the coming-soon page renders from the registry', () => {
    const page = fs.readFileSync(path.join(root, 'languages/coming-soon.html'), 'utf8');

    assert.match(page, /window\.COSY_COMING_SOON_LANGUAGES/);
    assert.match(page, /lang-grid-soon/);
    assert.match(page, /data-translate-key="coming_hero_sub"/);
    assert.match(page, /data-translate-key="coming_lessons_note"/);
    // No language page exists yet, so a card must not link to languages/<code>/.
    const card = page.slice(page.indexOf('<article class="lang-card-soon">'), page.indexOf('</article>'));
    assert.ok(card.includes('lang-card-soon'), 'the card template is present');
    assert.doesNotMatch(card, /href="\$\{l\.code\}\/"/);
});

test('the teacher note is translated in every interface language', () => {
    for (const lang of UI_LANGS) {
        const dict = JSON.parse(fs.readFileSync(path.join(root, `data/ui/${lang}.json`), 'utf8'));
        for (const key of [
            'coming_hero_sub', 'coming_lessons_note', 'coming_vocab',
            'coming_notify_status', 'coming_notify_placeholder',
            'coming_notify_input_aria', 'coming_notify_button_aria', 'coming_empty',
            'coming_notify_subject', 'coming_notify_body', 'coming_cta_desc'
        ]) {
            assert.equal(typeof dict[key], 'string', `${lang}.json is missing ${key}`);
            assert.ok(dict[key].trim().length > 0, `${lang}.json has an empty ${key}`);
        }
    }
});

test('the notify form labels follow the interface language', () => {
    const page = fs.readFileSync(path.join(root, 'languages/coming-soon.html'), 'utf8');
    assert.match(page, /data-translate-placeholder="coming_notify_placeholder"/);
    assert.match(page, /data-translate-aria-label="coming_notify_input_aria"/);
    assert.match(page, /data-translate-aria-label="coming_notify_button_aria"/);
    assert.match(page, /data-translate-key="coming_empty"/);
    const engine = fs.readFileSync(path.join(root, 'js/core/i18n.js'), 'utf8');
    assert.match(engine, /data-translate-placeholder/, 'the engine must apply the placeholder hook');
});

test('the notify status follows the interface language', () => {
    const ui = fs.readFileSync(path.join(root, 'js/core/ui.js'), 'utf8');
    assert.match(ui, /coming_notify_status/);
    assert.match(ui, /coming_notify_subject/);
    assert.match(ui, /coming_notify_body/);
    assert.match(ui, /Intl\.DisplayNames/);
    assert.doesNotMatch(ui, /Your mail app is opening ✉️ Just press send\.<\/span>/);
});

test('native language names carry their own lang attribute', () => {
    const page = fs.readFileSync(path.join(root, 'languages/coming-soon.html'), 'utf8');
    assert.match(page, /<div class="ls-name" lang="\$\{escapeHTML\(l\.code\)\}">/,
        'a screen reader should not read Deutsch with English pronunciation');
    assert.match(page, /<a href="\$\{l\.code\}\/" lang="\$\{escapeHTML\(l\.code\)\}">/,
        'the open-language fallback names need the same treatment');
    assert.match(page, /<div class="cs-en" lang="en">/, 'the English name stays English');
});
