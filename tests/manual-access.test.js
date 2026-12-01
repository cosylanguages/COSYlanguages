/**
 * tests/manual-access.test.js
 * COSYmanuals became a public product on 2026-11-16. The gateway must not
 * re-gate it in config, the ecosystem strip, the mega-menu or page copy.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('COSYmanuals is public in the ecosystem configuration', () => {
    const config = read('js/core/config.js');
    assert.doesNotMatch(config, /isManualsAuthorized/);
    assert.doesNotMatch(config, /allowRestricted/);
    assert.match(config, /COSYmanuals:\s*['"]https:\/\/cosylanguages\.github\.io\/COSYmanuals\//);

    const module = require(path.join(root, 'js/core/config.js'));
    const unsigned = module.getEcosystemConfig();
    assert.equal(unsigned.COSYmanuals, 'https://cosylanguages.github.io/COSYmanuals/');
    assert.equal(module.getRepoUrl('COSYmanuals'), 'https://cosylanguages.github.io/COSYmanuals/');
});

test('the mega-menu links to manuals directly, without a sign-in redirect', () => {
    const engine = read('js/core/engine.js');
    assert.match(engine, /href:\s*'https:\/\/cosylanguages\.github\.io\/COSYmanuals\/'/);
    assert.doesNotMatch(engine, /login\.html\?redirect=https:\/\/cosylanguages\.github\.io\/COSYmanuals/);
    assert.doesNotMatch(engine, /Manuals[\s\S]{0,200}isGated:\s*true/);
});

test('page copy no longer paints manuals as a locked student area', () => {
    assert.doesNotMatch(read('comparative/index.html'), /🔒\s*Student Manual|Manual for students/);
    assert.doesNotMatch(read('languages/el/index.html'), /🔒\s*\(για σπουδαστές\)/);
    assert.doesNotMatch(read('login.html'), /courses and manuals/);
    assert.match(read('login.html'), /manuals and the blog are free and need no account/);
});

test('the ecosystem strip keeps manuals out of the member-only set', () => {
    const strip = read('js/ecosystem-strip.js');
    const publicBlock = strip.match(/PUBLIC_DESTINATIONS\s*=\s*\[([\s\S]*?)\];/);
    const memberBlock = strip.match(/MEMBER_DESTINATIONS\s*=\s*\[([\s\S]*?)\];/);
    assert.ok(publicBlock && memberBlock);
    assert.match(publicBlock[1], /key:\s*'manuals'/);
    assert.doesNotMatch(memberBlock[1], /key:\s*'manuals'/);
});
