/**
 * tests/metadata.test.js
 * Guards the indexable pages' title and description metadata.
 *
 * Redirect stubs and the Google verification token are not indexable and are skipped.
 * A duplicated description is the defect this test was written for: seven French
 * marathon stubs once shared one sentence, so a preview described the wrong level.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const IGNORED_DIRS = new Set(['.git', 'node_modules', '.github', 'partials']);
const EXEMPT = new Set(['google43a10f426eb2253d.html']);

function htmlFiles(dir = ROOT, found = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
            if (!IGNORED_DIRS.has(entry.name)) htmlFiles(path.join(dir, entry.name), found);
        } else if (entry.name.endsWith('.html')) {
            found.push(path.join(dir, entry.name));
        }
    }
    return found;
}

function attribute(tag, name) {
    const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
    return match ? (match[2] ?? match[3] ?? '') : '';
}

function metaContent(html, name) {
    for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
        if (attribute(tag, 'name').toLowerCase() === name) return attribute(tag, 'content').trim();
    }
    return '';
}

function isIndexable(html) {
    return !/noindex/i.test(metaContent(html, 'robots'));
}

function titleOf(html) {
    const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    return match ? match[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '';
}

const pages = htmlFiles()
    .filter((file) => !EXEMPT.has(path.basename(file)))
    .map((file) => ({ file: path.relative(ROOT, file), html: fs.readFileSync(file, 'utf8') }))
    .filter((page) => isIndexable(page.html));

test('indexable pages have one non-empty title and description', () => {
    assert.ok(pages.length > 0, 'no indexable pages found');
    for (const page of pages) {
        assert.ok(titleOf(page.html), `${page.file}: missing <title>`);
        assert.ok(metaContent(page.html, 'description'), `${page.file}: missing meta description`);
    }
});

test('titles and descriptions are unique across indexable pages', () => {
    for (const field of ['title', 'description']) {
        const seen = new Map();
        for (const page of pages) {
            const value = field === 'title' ? titleOf(page.html) : metaContent(page.html, 'description');
            assert.ok(!seen.has(value), `${page.file}: duplicate ${field} shared with ${seen.get(value)}`);
            seen.set(value, page.file);
        }
    }
});

test('the homepage Course catalog points at real course pages', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .map((match) => JSON.parse(match[1]));
    const organisation = blocks.find((block) => block['@type'] === 'EducationalOrganization');
    assert.ok(organisation, 'homepage has no EducationalOrganization JSON-LD');
    const prefix = 'https://cosylanguages.github.io/COSYlanguages/';
    for (const course of organisation.hasOfferCatalog.itemListElement) {
        assert.ok(course.url.startsWith(prefix), `${course.name} points outside this repo: ${course.url}`);
        const relative = course.url.slice(prefix.length);
        assert.ok(fs.existsSync(path.join(ROOT, relative)), `${course.name} points at missing ${relative}`);
    }
});

test('structured data in this repo parses and points at real files', () => {
    const prefix = 'https://cosylanguages.github.io/COSYlanguages/';
    const visit = (value, file) => {
        if (Array.isArray(value)) return value.forEach((item) => visit(item, file));
        if (!value || typeof value !== 'object') return;
        for (const [key, child] of Object.entries(value)) {
            if ((key === 'url' || key === '@id') && typeof child === 'string' && child.startsWith(prefix)) {
                const relative = child.slice(prefix.length);
                assert.ok(fs.existsSync(path.join(ROOT, relative)), `${file}: missing ${relative}`);
            }
            visit(child, file);
        }
    };
    for (const file of htmlFiles()) {
        const html = fs.readFileSync(file, 'utf8');
        const relative = path.relative(ROOT, file);
        for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
            let block;
            assert.doesNotThrow(() => { block = JSON.parse(match[1]); }, `${relative}: invalid JSON-LD`);
            visit(block, relative);
        }
    }
});
