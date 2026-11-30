'use strict';

/**
 * The privacy page is the only place a visitor can learn what this site keeps
 * in their browser. It must match the code: the cache name, every documented
 * key, and the "Clear All Learning Data" button actually clearing them.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SW = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const PRIVACY = fs.readFileSync(path.join(ROOT, 'privacy.html'), 'utf8');

const cacheName = (SW.match(/const CACHE_NAME = '([^']+)'/) || [])[1];

test('the privacy page names the cache the service worker actually uses', () => {
    assert.ok(cacheName, 'sw.js must declare CACHE_NAME');
    assert.ok(PRIVACY.includes(cacheName), `privacy.html must mention ${cacheName}`);
    assert.doesNotMatch(PRIVACY, /cosy-hub-v1\b/, 'the old cache name must not remain');
});

test('every documented storage key is in the console key list', () => {
    const documented = [...PRIVACY.matchAll(/class="storage-key">([^<]+)</g)]
        .map(m => m[1].trim())
        .filter(key => !key.endsWith('*') && !key.includes('${'));

    const list = PRIVACY.match(/const STORAGE_KEYS = \[([\s\S]*?)\];/);
    assert.ok(list, 'privacy.html must declare STORAGE_KEYS');
    const listed = new Set([...list[1].matchAll(/'([^']+)'/g)].map(m => m[1]));

    for (const key of documented) {
        assert.ok(listed.has(key), `${key} is documented but missing from STORAGE_KEYS`);
    }
});

test('every data-translate-key on privacy.html exists in all five dictionaries', () => {
    const keys = new Set([...PRIVACY.matchAll(/data-translate-key="([^"]+)"/g)].map(m => m[1]));
    for (const lang of ['en', 'fr', 'it', 'ru', 'el']) {
        const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ui', `${lang}.json`), 'utf8'));
        for (const key of keys) {
            assert.ok(dict[key], `privacy.html: ${lang} is missing ${key}`);
        }
    }
});

test('Word Explorer keys are scanned and cleared', () => {
    assert.match(PRIVACY, /key\.indexOf\('cosy\.we\.'\) === 0/);
    assert.match(PRIVACY, /class="storage-key">cosy\.we\.\*/);
});

test('Clear All Learning Data clears the documented keys but keeps the session', () => {
    assert.match(PRIVACY, /function clearAllCozyData\(\)/);
    assert.match(PRIVACY, /allStorageKeys\(\)\.forEach/);
    assert.match(PRIVACY, /SESSION_KEYS\.has\(key\)/);
    assert.match(PRIVACY, /const SESSION_KEYS = new Set\(\[/);
});

test('the storage console never prints auth tokens or account emails', () => {
    assert.match(PRIVACY, /const SENSITIVE_KEYS = new Set\(\[/);
    assert.match(PRIVACY, /'cosy-auth'/);
    assert.match(PRIVACY, /'supabase\.auth\.token'/);
    assert.match(PRIVACY, /SENSITIVE_KEYS\.has\(key\)/);
    assert.match(PRIVACY, /privacy_console_hidden/);
});
