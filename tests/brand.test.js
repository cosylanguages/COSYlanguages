/**
 * tests/brand.test.js
 * Public product names are identifiers, not translated phrases.
 *
 * The interface dictionaries used to carry dormant labels such as
 * "Cosy Events" / "Événements Cosy". They had no consumer, but the values were
 * one render away from putting a translated product name in front of a learner.
 * Product names stay as COSYevents, COSYmagazine and the rest of the ecosystem
 * identifiers; code keys remain unchanged. The exceptions are the approved
 * brand phrases (the magazine desk and the homepage headline), which use the
 * brand as a pun.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DICTIONARY_DIRS = ['data/ui', 'js/i18n'];
const PRODUCT_KEYS = new Set(['desk_cosy_events', 'cosy_events']);
// Approved brand phrases stand alone on purpose: the magazine desk and the
// homepage headline are puns on the brand, so they read "Grammar Made COSY"
// and "COSY, personalised, one-to-one" in every locale that names the brand.
const BRAND_PHRASE_KEYS = new Set(['desk_grammar_made_cosy', 'grammar_made_cosy', 'why_3_title']);
const BARE_PRODUCT_NAME = /(^|[^A-Za-z0-9_])COSY([^A-Za-z0-9_]|$)/;

function dictionaries() {
    const files = [];
    for (const dir of DICTIONARY_DIRS) {
        for (const name of fs.readdirSync(path.join(ROOT, dir)).sort()) {
            if (name.endsWith('.json')) files.push(path.join(dir, name));
        }
    }
    return files;
}

function walkEntries(value, visit) {
    if (Array.isArray(value)) {
        value.forEach(item => walkEntries(item, visit));
    } else if (value && typeof value === 'object') {
        for (const [key, child] of Object.entries(value)) {
            visit(key, child);
            walkEntries(child, visit);
        }
    }
}

function walkStrings(value, visit) {
    if (typeof value === 'string') {
        visit(value);
    } else if (Array.isArray(value)) {
        value.forEach(item => walkStrings(item, visit));
    } else if (value && typeof value === 'object') {
        for (const child of Object.values(value)) walkStrings(child, visit);
    }
}

test('event product labels use the COSYevents identifier', () => {
    for (const file of dictionaries()) {
        const data = JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
        walkEntries(data, (key, value) => {
            if (PRODUCT_KEYS.has(key)) {
                assert.equal(value, 'COSYevents', `${file}: ${key} must be "COSYevents"`);
            }
        });
    }
});

test('interface dictionaries contain no bare umbrella label', () => {
    for (const file of dictionaries()) {
        const data = JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
        const approved = new Set();
        walkEntries(data, (key, value) => {
            if (BRAND_PHRASE_KEYS.has(key) && typeof value === 'string') approved.add(value);
        });
        walkStrings(data, value => {
            if (approved.has(value)) return;
            assert.doesNotMatch(value, BARE_PRODUCT_NAME, `${file}: "${value}" contains a bare product label`);
        });
    }
});

test('page titles and metadata contain no bare umbrella label', () => {
    const htmlFiles = [];
    const visit = dir => {
        for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
            const relative = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                if (!['.git', 'node_modules', 'fonts'].includes(entry.name)) visit(relative);
            } else if (entry.name.endsWith('.html')) {
                htmlFiles.push(relative);
            }
        }
    };
    visit('.');
    for (const file of htmlFiles) {
        const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
        for (const match of html.matchAll(/<title[^>]*>([\s\S]*?)<\/title>/gi)) {
            assert.doesNotMatch(match[1], BARE_PRODUCT_NAME, `${file}: <title> contains a bare product label`);
        }
        for (const match of html.matchAll(/<meta\b[^>]*\bcontent=(?:"([^"]*)"|'([^']*)')/gi)) {
            const value = match[1] ?? match[2];
            assert.doesNotMatch(value, BARE_PRODUCT_NAME, `${file}: meta content contains a bare product label`);
        }
    }
});
