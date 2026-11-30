'use strict';

/**
 * Content that has moved to its owning repository keeps a route here, but the
 * route is only a pointer. These guards stop an old page from growing editorial
 * or course copy again and stop the sitemap from advertising the duplicate.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const MANUALS = 'https://cosylanguages.github.io/COSYmanuals/marathons/pronunciation-bootcamp';
const MAGAZINE = 'https://cosylanguages.github.io/COSYmagazine/issues-catalog.html#october';

const MOVED = {
    'print-studio/monthly-zine-issue-1.html': MAGAZINE,
    'languages/fr/marathon-prononciation.html': `${MANUALS}/index.html`,
    'languages/fr/marathon/a0-a1.html': `${MANUALS}/levels/a0-a1.html`,
    'languages/fr/marathon/a2.html': `${MANUALS}/levels/a2.html`,
    'languages/fr/marathon/b1.html': `${MANUALS}/levels/b1.html`,
    'languages/fr/marathon/b2.html': `${MANUALS}/levels/b2.html`,
    'languages/fr/marathon/c1.html': `${MANUALS}/levels/c1.html`,
    'languages/fr/marathon/c2.html': `${MANUALS}/levels/c2.html`
};

const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');

for (const [file, target] of Object.entries(MOVED)) {
    test(`${file} is a noindex redirect to its owning repository`, () => {
        const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
        assert.match(html, /<meta name="robots" content="noindex, follow">/);
        assert.ok(html.includes(`<link rel="canonical" href="${target}">`), 'canonical target drifted');
        assert.ok(html.includes(`<meta http-equiv="refresh" content="0; url=${target}">`), 'refresh target drifted');
        assert.ok(html.includes(`href="${target}"`), 'readable fallback link is missing');
        assert.doesNotMatch(html, /<footer\b/);
        assert.doesNotMatch(html, /fr-marathon-engine\.js/);
        assert.ok(!sitemap.includes(file.replace(/^print-studio\//, 'print-studio/')), 'moved route is still in the sitemap');
    });
}

test('the French hub links the marathon at its new home', () => {
    const html = fs.readFileSync(path.join(ROOT, 'languages/fr/pronunciation.html'), 'utf8');
    assert.ok(html.includes(`${MANUALS}/index.html`), 'French pronunciation hub does not link COSYmanuals');
});
