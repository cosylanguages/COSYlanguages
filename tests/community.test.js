'use strict';

/**
 * The community page is the human layer the gateway was missing: learner voices,
 * a club note and a word of the week. It must stay linked from the places a
 * visitor actually visits, and its footer must come from the shared partial.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('the community page has the three promised sections', () => {
    const html = read('about/community.html');
    assert.match(html, /<h1>A community for people who love languages<\/h1>/);
    for (const id of ['voices', 'club', 'word', 'family']) {
        assert.match(html, new RegExp(`id="${id}"`), `community page has no #${id}`);
    }
    assert.match(html, /lang="fr">flâner/, 'word of the week is not marked as French');
});

test('the community page is reachable from the homepage and footer', () => {
    assert.match(read('index.html'), /href="about\/community\.html"/);
    assert.match(read('about/community.html'), /https:\/\/cosylanguages\.github\.io\/COSYevents\//);
    assert.match(read('shared/partials/footer.html'), /footer_community/);
});

test('every footer carries the community link', () => {
    const partial = read('shared/partials/footer.html');
    assert.match(partial, /href="\{\{root\}\}about\/community\.html"/);
});
