'use strict';

/**
 * The shell is what an offline visitor gets. Two rules keep it honest:
 *   1. It must contain every same-origin script the placement page needs, or the
 *      quiz opens to a blank panel when the network is gone.
 *   2. It must not contain the question banks. They are loaded on demand by
 *      bank-loader.js; pre-caching them here made every visitor pay ~320 KB
 *      whether or not they ever pressed Start.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SW = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const QUIZ = fs.readFileSync(path.join(ROOT, 'placement-quiz.html'), 'utf8');

const shellBlock = SW.match(/const SHELL = \[([\s\S]*?)\];/);
const SHELL = shellBlock ? [...shellBlock[1].matchAll(/'([^']+)'/g)].map(m => m[1]) : [];
const shellPaths = new Set(SHELL.map(entry => entry.replace(/^\.\//, '')));

test('sw.js declares a shell array', () => {
    assert.ok(shellBlock, 'sw.js must declare a SHELL array');
    assert.ok(SHELL.length > 0, 'the shell must not be empty');
});

test('the shell never pre-caches the on-demand question banks', () => {
    for (const bank of ['question-bank-en.js', 'question-banks-multilingual.js']) {
        assert.ok(!SHELL.some(entry => entry.includes(bank)), `${bank} must stay out of the shell`);
    }
});

test('the shell carries every same-origin script the placement page loads', () => {
    const scripts = [...QUIZ.matchAll(/<script[^>]+src="([^"]+)"/g)]
        .map(m => m[1])
        .filter(src => !/^https?:/.test(src))
        .map(src => src.replace(/^\.\//, '').split('?')[0]);

    assert.ok(scripts.length > 0, 'placement-quiz.html must load scripts');
    for (const src of scripts) {
        assert.ok(shellPaths.has(src), `${src} is loaded by the quiz page but missing from the shell`);
    }
});

test('the shell carries the printable generators for offline use', () => {
    for (const page of [
        'print-studio/index.html',
        'print-studio/print-cards.html',
        'print-studio/print-zine.html',
        'print-studio/print-box.html',
        'print-studio/print-boardgame.html'
    ]) {
        assert.ok(shellPaths.has(page), `${page} is missing from the offline shell`);
    }
});

test('every shell entry exists on disk', () => {
    for (const entry of SHELL) {
        if (entry === './') continue;
        const file = path.join(ROOT, entry.replace(/^\.\//, ''));
        assert.ok(fs.existsSync(file), `${entry} is listed in the shell but does not exist`);
    }
});

test('install discovers assets from shell pages instead of naming product files', () => {
    assert.match(SW, /cachePageAssets\s*\(/, 'sw.js must discover page assets at install');
    assert.doesNotMatch(SW, /(?:comparative|courses|print-studio|languages)\/[^'"]+\.(?:css|js)/,
        'sw.js must not hardcode a product asset path');
});

test('the shell carries every kernel CSS and JS asset its pages load', () => {
    const products = ['about/', 'comparative/', 'courses/', 'print-studio/', 'languages/'];
    const missing = [];
    for (const entry of SHELL) {
        if (entry === './' || !entry.endsWith('.html')) continue;
        const page = entry.replace(/^\.\//, '');
        const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
        const assets = [...html.matchAll(/(?:href|src)="([^"]+)"/g)]
            .map(m => m[1].split(/[?#]/)[0])
            .filter(src => src && !/^(?:https?:|#|mailto:|tel:|data:)/.test(src));
        for (const src of assets) {
            if (!/\.(?:css|js)$/.test(src)) continue;
            const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(page), src));
            // Product assets are added at install by cachePageAssets(); kernel
            // assets must be listed here so they exist before any page is opened.
            if (products.some(dir => resolved.startsWith(dir))) continue;
            if (!shellPaths.has(resolved)) missing.push(`${page} -> ${resolved}`);
        }
    }
    assert.deepEqual(missing, [], `shell pages need kernel assets the offline cache does not list:\n${missing.join('\n')}`);
});
