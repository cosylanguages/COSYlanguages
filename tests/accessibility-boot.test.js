/**
 * tests/accessibility-boot.test.js
 *
 * The text-size and reduced-motion choices used to work only on the homepage,
 * because js/core/audience.js and css/audience.css were loaded there only.
 * shared/js/cosy-theme.js is the one script every page loads before paint, so
 * it now applies those two preferences and css/modern.css owns the rules.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'shared', 'js', 'cosy-theme.js'), 'utf8');

function boot({ stored = {}, dark = false, reduced = false } = {}) {
    const store = new Map(Object.entries(stored));
    const attrs = {};
    const classes = new Set();
    const listeners = { document: {}, window: {} };
    const root = {
        style: {},
        setAttribute: (k, v) => { attrs[k] = String(v); },
        getAttribute: (k) => (k in attrs ? attrs[k] : null),
        removeAttribute: (k) => { delete attrs[k]; },
        classList: {
            toggle: (name, on) => { if (on) classes.add(name); else classes.delete(name); }
        }
    };
    function media(query) {
        return {
            matches: query.includes('prefers-color-scheme') ? dark : reduced,
            addEventListener: () => {}
        };
    }
    const document = {
        readyState: 'loading',
        documentElement: root,
        body: { classList: { toggle: () => {} } },
        querySelectorAll: () => [],
        addEventListener: (type, fn) => { listeners.document[type] = fn; }
    };
    const window = {
        matchMedia: media,
        addEventListener: (type, fn) => { listeners.window[type] = fn; }
    };
    const localStorage = {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k)
    };
    window.window = window;
    window.document = document;
    window.localStorage = localStorage;
    vm.runInContext(SRC, vm.createContext({ window, document, localStorage, console }), { filename: 'cosy-theme.js' });
    return { attrs, listeners, store };
}

test('boots the saved text scale and reduced-motion choice before first paint', () => {
    const { attrs } = boot({
        stored: {
            'cosy_accessibility_text_scale': '1.25',
            'cosy_accessibility_reduced_motion': 'true'
        }
    });
    assert.equal(attrs['data-text-scale'], '1.25');
    assert.equal(attrs['data-reduced-motion'], 'true');
});

test('honours the system reduced-motion setting unless the visitor chose otherwise', () => {
    assert.equal(boot({ reduced: true }).attrs['data-reduced-motion'], 'true');
    assert.equal(boot({ reduced: true, stored: { 'cosy_accessibility_reduced_motion': 'false' } }).attrs['data-reduced-motion'], 'false');
});

test('ignores an invalid text scale instead of applying it', () => {
    const { attrs } = boot({ stored: { 'cosy_accessibility_text_scale': '900%' } });
    assert.equal(attrs['data-text-scale'], undefined);
});

test('a storage change re-applies the preferences', () => {
    const { attrs, listeners, store } = boot();
    store.set('cosy_accessibility_text_scale', '1.40');
    store.set('cosy_accessibility_reduced_motion', 'true');
    listeners.window.storage({ key: 'cosy_accessibility_text_scale', newValue: '1.40' });
    assert.equal(attrs['data-text-scale'], '1.40');
    listeners.window.storage({ key: 'cosy_accessibility_reduced_motion', newValue: 'true' });
    assert.equal(attrs['data-reduced-motion'], 'true');
});

test('the kernel stylesheet owns the accessibility rules, not the homepage sheet', () => {
    const global = fs.readFileSync(path.join(ROOT, 'css', 'modern.css'), 'utf8');
    const audience = fs.readFileSync(path.join(ROOT, 'css', 'audience.css'), 'utf8');
    assert.match(global, /html\[data-text-scale="1\.40"\]\s*\{\s*font-size:\s*140%/);
    assert.match(global, /html\[data-reduced-motion="true"\]/);
    assert.doesNotMatch(audience, /html\[data-text-scale=/);
    assert.doesNotMatch(audience, /html\[data-reduced-motion=/);
});

test('every real page loads the global stylesheet that carries the rules', () => {
    const skipDirs = new Set(['.git', 'node_modules', 'partials', 'tests']);
    const redirect = [
        /^courses\/exam\.html$/,
        /^languages\/(?:en|fr|it|el|ru|de|es|pt)\.html$/,
        /^print-studio\/monthly-zine-issue-1\.html$/,
        /^languages\/fr\/marathon(?:-prononciation\.html|\/.*\.html)$/,
    ];
    const missing = [];
    function walk(dir) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            if (skipDirs.has(entry.name)) continue;
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) walk(full);
            else if (entry.name.endsWith('.html')) {
                const rel = path.relative(ROOT, full).split(path.sep).join('/');
                if (rel === 'google43a10f426eb2253d.html' || redirect.some(r => r.test(rel))) continue;
                if (!fs.readFileSync(full, 'utf8').includes('modern.css')) missing.push(rel);
            }
        }
    }
    walk(ROOT);
    assert.deepEqual(missing, [], `pages without modern.css: ${missing.join(', ')}`);
});
