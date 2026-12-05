'use strict';

/**
 * CEFR A0 is part of A1 in the COSYlanguages course model. A0 labels must not
 * reappear in learner-facing HTML.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const A0 = /(?<![A-Za-z0-9])(?:A0|Α0)(?![A-Za-z0-9])/;

function htmlFiles(dir) {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === '.git') continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...htmlFiles(full));
        else if (entry.name.endsWith('.html')) out.push(full);
    }
    return out;
}

function visibleText(html) {
    return html
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
        .replace(/\sstyle="[^"]*"/gi, '')
        .replace(/<[^>]+>/g, ' ');
}

test('learner-facing HTML has no CEFR A0 labels', () => {
    const offenders = htmlFiles(ROOT).filter(file =>
        A0.test(visibleText(fs.readFileSync(file, 'utf8'))));
    assert.deepStrictEqual(offenders, [], `A0 labels found in:\n${offenders.join('\n')}`);
});
