/**
 * tests/component-i18n.test.js
 * Chrome that JavaScript renders itself must ask the dictionaries for its labels.
 *
 * The nav, the ecosystem mega-menu, the language panel and the daily strip build
 * their labels in template literals. Those literals used to be the only copy, so a
 * French page still read "Mark done today", "Learn for free" and "Languages We Teach".
 * Each label now resolves through window.t(key) with the English string as fallback;
 * this test fails when a key the components ask for is missing from a dictionary,
 * which would blank the label in every language that ships translations.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const UI_LANGS = ['en', 'fr', 'it', 'ru', 'el'];

// `tt(` is the engine helper; the strip's `t(`; the ecosystem strip carries its own map.
const COMPONENTS = {
    'js/daily-strip.js': /(?<![\w.])t\(\s*'([a-z][a-z0-9_.-]*)'/g,
    'js/core/engine.js': /(?<![\w.])tt\(\s*'([a-z][a-z0-9_.-]*)'/g,
    'js/core/ui.js': /(?<![\w.])contactText\(\s*'([a-z][a-z0-9_.-]*)'/g,
};

function keysUsedBy(file) {
    const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const keys = new Set();
    for (const match of source.matchAll(COMPONENTS[file])) {
        keys.add(match[1]);
    }
    for (const match of source.matchAll(/data-translate-key="([^"]+)"/g)) {
        keys.add(match[1]);
    }
    return keys;
}

const dictionaries = Object.fromEntries(UI_LANGS.map(lang => [
    lang,
    JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ui', `${lang}.json`), 'utf8')),
]));

function block(source, start, end) {
    const from = source.indexOf(start);
    assert.notEqual(from, -1, `missing ${start}`);
    return source.slice(from, source.indexOf(end, from));
}

// Keys built as `prefix + key` at runtime cannot be read from the literal alone, so the
// vocabularies they are built from are parsed out of the component instead.
function generatedKeys() {
    const strip = fs.readFileSync(path.join(ROOT, 'js', 'daily-strip.js'), 'utf8');
    const engine = fs.readFileSync(path.join(ROOT, 'js', 'core', 'engine.js'), 'utf8');
    const keys = [];

    for (const [name, prefix] of [
        ['ACTIVITY_LABELS', 'strip_activity_'],
        ['WRITING_ACTIVITY_LABELS', 'strip_writing_activity_'],
    ]) {
        const map = block(strip, `const ${name} = {`, '\n    };');
        for (const match of map.matchAll(/^\s*'?([a-z-]+)'?:/gm)) keys.push(prefix + match[1]);
    }

    const menu = block(engine, 'const COSY_ECOSYSTEM_MENU = [', '\n];');
    for (const match of menu.matchAll(/key: '([a-z-]+)'/g)) {
        keys.push(`eco_${match[1].replace(/-/g, '_')}_title`, `eco_${match[1].replace(/-/g, '_')}_promise`);
    }
    for (const match of menu.matchAll(/accentKey: '([a-z-]+)'/g)) {
        keys.push(`eco_group_${match[1].replace(/-/g, '_')}`);
    }
    return keys;
}

test('every label a component asks for exists in all five dictionaries', () => {
    const used = new Set();
    for (const file of Object.keys(COMPONENTS)) {
        for (const key of keysUsedBy(file)) {
            if (key.endsWith('_') || key.includes('${')) continue;
            used.add(key);
        }
    }
    for (const key of generatedKeys()) used.add(key);

    const problems = [];
    for (const key of [...used].sort()) {
        for (const lang of UI_LANGS) {
            if (!(key in dictionaries[lang])) problems.push(`${key} missing from ${lang}.json`);
        }
    }
    assert.equal(problems.length, 0, problems.join('\n'));
});

test('the components ask for their own labels instead of hardcoding them', () => {
    const strip = fs.readFileSync(path.join(ROOT, 'js', 'daily-strip.js'), 'utf8');
    const engine = fs.readFileSync(path.join(ROOT, 'js', 'core', 'engine.js'), 'utf8');

    const banned = [
        [strip, /'Mark done today'/, 'strip done button'],
        [strip, /'Show answer'/, 'strip reveal button'],
        [strip, /'Daily Practice Strip'/, 'strip title default'],
        [engine, /group: 'Learn for free'[\s\S]{0,200}?title: 'Practice'[\s\S]{0,200}?\$\{grp\.group\}/, 'menu group rendered raw'],
    ];
    for (const [source, pattern, what] of banned) {
        if (pattern.test(source) && !/t\(|tt\(/.test(source)) {
            assert.fail(`${what} is still hardcoded`);
        }
    }

    assert.match(strip, /const t = \(key, fallback\)/, 'the strip needs its translation helper');
    assert.match(engine, /function tt\(key, fallback\)/, 'the engine needs its translation helper');
});

test('the nav main landmark label is translated', () => {
    const engine = fs.readFileSync(path.join(ROOT, 'js', 'core', 'engine.js'), 'utf8');
    assert.match(engine, /t\('main_aria'/, 'the nav must resolve its landmark label through getNavLabel');
    for (const lang of UI_LANGS) {
        assert.ok(dictionaries[lang].main_aria, `${lang}.json is missing main_aria`);
    }
});

test('the mobile nav landmark label is translated', () => {
    for (const file of ['js/core/engine.js', 'js/core/ui.js']) {
        const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
        assert.match(source, /quick_nav/, `${file} must translate the mobile nav label`);
    }
    for (const lang of UI_LANGS) {
        assert.ok(dictionaries[lang].quick_nav, `${lang}.json is missing quick_nav`);
    }
});

function htmlPages(dir) {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (['node_modules', '.git', 'tests', '.agent_tmp', 'workspace'].includes(entry.name)) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...htmlPages(full));
        else if (entry.name.endsWith('.html')) out.push(full);
    }
    return out;
}

test('every translation hook in page markup exists in all five dictionaries', () => {
    const attrs = ['data-translate-key', 'data-translate-aria-label', 'data-translate-placeholder'];
    for (const page of htmlPages(ROOT)) {
        const markup = fs.readFileSync(page, 'utf8');
        for (const attr of attrs) {
            for (const match of markup.matchAll(new RegExp(`${attr}="([^"]+)"`, 'g'))) {
                const key = match[1];
                for (const lang of UI_LANGS) {
                    assert.ok(dictionaries[lang][key],
                        `${path.relative(ROOT, page)} asks for ${attr}="${key}" missing from ${lang}.json`);
                }
            }
        }
    }
});

function nestedValue(dictionary, key) {
    let current = dictionary;
    for (const part of key.split('.')) {
        if (!current || typeof current !== 'object' || !(part in current)) return undefined;
        current = current[part];
    }
    return typeof current === 'string' ? current : undefined;
}

test('every data-i18n hook exists in all five chrome dictionaries', () => {
    const chrome = Object.fromEntries(UI_LANGS.map(lang => [
        lang,
        JSON.parse(fs.readFileSync(path.join(ROOT, 'js', 'i18n', `${lang}.json`), 'utf8')),
    ]));
    for (const page of htmlPages(ROOT)) {
        const markup = fs.readFileSync(page, 'utf8');
        for (const match of markup.matchAll(/data-i18n="([^"]+)"/g)) {
            for (const lang of UI_LANGS) {
                assert.ok(nestedValue(chrome[lang], match[1]),
                    `${path.relative(ROOT, page)} asks data-i18n="${match[1]}" missing from js/i18n/${lang}.json`);
            }
        }
    }
});

test('every window.t key in page markup exists in all five dictionaries', () => {
    for (const page of htmlPages(ROOT)) {
        const markup = fs.readFileSync(page, 'utf8');
        for (const match of markup.matchAll(/window\.t\s*\(\s*'([a-z][a-z0-9_.-]*)'/g)) {
            for (const lang of UI_LANGS) {
                assert.ok(dictionaries[lang][match[1]],
                    `${path.relative(ROOT, page)} asks window.t('${match[1]}') missing from ${lang}.json`);
            }
        }
    }
});

test('every nav label resolves through nav_<key> or <key>', () => {
    const engine = fs.readFileSync(path.join(ROOT, 'js', 'core', 'engine.js'), 'utf8');
    const literals = new Set([...engine.matchAll(/(?<![\w.])t\(\s*'([a-z][a-z0-9_.-]*)'/g)].map(m => m[1]));
    for (const key of literals) {
        for (const lang of UI_LANGS) {
            assert.ok(dictionaries[lang]['nav_' + key] || dictionaries[lang][key],
                `${lang}.json is missing nav_${key} or ${key}`);
        }
    }
});

test('every literal key in the UI helpers exists in all five dictionaries', () => {
    const ui = fs.readFileSync(path.join(ROOT, 'js', 'core', 'ui.js'), 'utf8');
    const keys = new Set([
        ...[...ui.matchAll(/(?:contactText|uiText|uiLabel)\(\s*'([a-z][a-z0-9_.-]*)'/g)].map(m => m[1]),
        ...[...ui.matchAll(/window\.t\(\s*'([a-z][a-z0-9_.-]*)'/g)].map(m => m[1])
    ]);
    for (const key of keys) {
        for (const lang of UI_LANGS) {
            assert.ok(dictionaries[lang][key], `${lang}.json is missing ${key}`);
        }
    }
});

test('the skip link is translated in every dictionary', () => {
    for (const lang of UI_LANGS) {
        assert.ok(dictionaries[lang].skip_to_content, `${lang}.json is missing skip_to_content`);
    }
});

test('the five UI dictionaries carry the same keys', () => {
    const base = Object.keys(dictionaries.en).sort();
    for (const lang of UI_LANGS) {
        assert.deepEqual(Object.keys(dictionaries[lang]).sort(), base, `${lang}.json key set`);
    }
});

test('the nav never ships a hardcoded English aria-label', () => {
    const engine = fs.readFileSync(path.join(ROOT, 'js', 'core', 'engine.js'), 'utf8');
    const literals = [...engine.matchAll(/aria-label="([A-Z][^"$]*)"/g)].map(m => m[1]);
    assert.deepEqual(literals, [], `localise these aria-labels: ${literals.join(', ')}`);
});

test('pages do not carry their own translation tables or a hardcoded site base', () => {
    const pages = [];
    for (const dir of ['.', 'courses', 'about', 'comparative']) {
        for (const file of fs.readdirSync(path.join(ROOT, dir))) {
            if (file.endsWith('.html')) pages.push(path.join(dir, file));
        }
    }
    const problems = [];
    for (const page of pages) {
        const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
        // 404.html used to translate itself from an inline UI_TEXT map, so switching
        // language there left the nav and the footer in English.
        if (/const UI_TEXT\s*=/.test(html)) problems.push(`${page}: inline UI_TEXT table`);
        // 404.html answers unknown paths, so it derives its <base> from the URL; a
        // hardcoded one 404s every asset whenever the site is not at /COSYlanguages/.
        if (/<base href="\/COSYlanguages\/">/.test(html)) problems.push(`${page}: hardcoded <base href>`);
    }
    assert.deepEqual(problems, [], problems.join('\n'));
});

test('dictionary fetches stay cacheable across page loads', () => {
    const i18n = fs.readFileSync(path.join(ROOT, 'js', 'core', 'i18n.js'), 'utf8');
    assert.ok(!i18n.includes('Date.now()'),
        'do not add a per-load cache-buster to dictionary fetches; it defeats the service worker cache and offline fallback');
});

test('login feedback is translated instead of falling back to English after submit', () => {
    const keys = [
        'login_signing_in', 'login_error_required', 'login_error_unavailable',
        'login_error_invalid', 'login_error_unexpected', 'login_success'
    ];
    for (const lang of UI_LANGS) {
        for (const key of keys) {
            assert.equal(typeof dictionaries[lang][key], 'string', `${lang}.json is missing ${key}`);
            assert.ok(dictionaries[lang][key].trim(), `${lang}.json has an empty ${key}`);
        }
    }
    const login = fs.readFileSync(path.join(ROOT, 'login.html'), 'utf8');
    for (const key of keys.filter(k => k !== 'login_signing_in')) {
        assert.ok(login.includes(`loginText('${key}'`), `login.html should resolve ${key} through the dictionary`);
    }
    assert.ok(login.includes("setSubmitLabel('login_signing_in'"), 'the submitting label should be translated');
});

test('the theme toast follows the interface language', () => {
    for (const lang of UI_LANGS) {
        for (const key of ['theme_switched_dark', 'theme_switched_light']) {
            assert.equal(typeof dictionaries[lang][key], 'string', `${lang}.json is missing ${key}`);
            assert.ok(dictionaries[lang][key].trim(), `${lang}.json has an empty ${key}`);
        }
    }
    const engine = fs.readFileSync(path.join(ROOT, 'js', 'core', 'engine.js'), 'utf8');
    assert.match(engine, /tt\(dark \? 'theme_switched_dark' : 'theme_switched_light'/,
        'the toast must resolve through the dictionary, not a template literal');
});

test('the daily verb tooltip is localised', () => {
    for (const lang of UI_LANGS) {
        assert.equal(typeof dictionaries[lang].strip_tools_title, 'string', `${lang}.json is missing strip_tools_title`);
        assert.ok(dictionaries[lang].strip_tools_title.trim(), `${lang}.json has an empty strip_tools_title`);
    }
    const strip = fs.readFileSync(path.join(ROOT, 'js', 'daily-strip.js'), 'utf8');
    assert.match(strip, /t\('strip_tools_title'/, 'the COSYtools tooltip must use the dictionary');
});

test('the five UI dictionaries stay at exact key parity', () => {
    const reference = Object.keys(dictionaries.en).sort();
    for (const lang of UI_LANGS) {
        assert.deepEqual(Object.keys(dictionaries[lang]).sort(), reference,
            `${lang}.json does not match en.json`);
    }
});
