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
        .map(src => src.replace(/^\.\//, ''));

    assert.ok(scripts.length > 0, 'placement-quiz.html must load scripts');
    for (const src of scripts) {
        assert.ok(shellPaths.has(src), `${src} is loaded by the quiz page but missing from the shell`);
    }
});

test('every shell entry exists on disk', () => {
    for (const entry of SHELL) {
        if (entry === './') continue;
        const file = path.join(ROOT, entry.replace(/^\.\//, ''));
        assert.ok(fs.existsSync(file), `${entry} is listed in the shell but does not exist`);
    }
});
