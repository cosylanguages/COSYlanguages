/**
 * tests/daily-engine.test.js
 * The shared daily engine exposes six separate CEFR levels.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/daily-engine.js');

test('the daily engine exposes the six CEFR levels', () => {
    assert.deepEqual(Array.from(engine.BANDS), ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']);
    for (const band of engine.BANDS) {
        assert.equal(engine.normalizeBand(band.toUpperCase()), band);
    }
});

test('old paired bands migrate to their lower level', () => {
    assert.equal(engine.normalizeBand('b1-b2'), 'b1');
    assert.equal(engine.normalizeBand('c1-c2'), 'c1');
    assert.equal(engine.normalizeBand('nonsense'), null);
});

test('a card belongs to its exact CEFR level, not to a range', () => {
    for (const level of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']) {
        assert.equal(engine.levelInBand(level, level.toLowerCase()), true);
    }
    assert.equal(engine.levelInBand('B1-B2', 'b1'), false);
    assert.equal(engine.levelInBand('B1-B2', 'b2'), false);
    assert.equal(engine.levelInBand('A2-B1', 'a2'), false);
    assert.equal(engine.levelInBand('A2-B1', 'b1'), false);
    assert.equal(engine.levelInBand('B2-C1', 'c1'), false);
    assert.equal(engine.levelInBand('C1-C2', 'c1'), false);
    assert.equal(engine.levelInBand('C1-C2', 'c2'), false);
    assert.equal(engine.levelInBand('', 'b1'), false);
});

test('level preference asks for the selected level only', () => {
    assert.deepEqual(Array.from(engine.levelPrefs('a1', 1)), ['A1']);
    assert.deepEqual(Array.from(engine.levelPrefs('b2', 2)), ['B2']);
    assert.deepEqual(Array.from(engine.levelPrefs('c2', 3)), ['C2']);
});

test('pool resolution filters range-tagged cards by the selected level', async () => {
    const items = [
        { id: 'a2', prompt: 'A2 task', level: 'A2', curated: true },
        { id: 'b1', prompt: 'B1 task', level: 'B1', curated: true },
        { id: 'b2', prompt: 'B2 task', level: 'B2', curated: true },
        { id: 'c1', prompt: 'C1 task', level: 'C1', curated: true },
        { id: 'c2', prompt: 'C2 task', level: 'C2', curated: true }
    ];
    const originalFetch = global.fetch;
    global.fetch = async () => ({ ok: true, json: async () => items });
    engine.clearCache();

    const element = {
        id: 'speaking', title: 'Speaking prompt', icon: '', owner: 'COSYpractice',
        mode: 'pool', status: 'live', url: 'https://example.test/speaking.json'
    };

    try {
        assert.equal((await engine.resolve(element, { lang: 'en', band: 'a2', date: '2026-12-10' })).id, 'a2');
        assert.equal((await engine.resolve(element, { lang: 'en', band: 'b1', date: '2026-12-10' })).id, 'b1');
        assert.equal((await engine.resolve(element, { lang: 'en', band: 'b2', date: '2026-12-10' })).id, 'b2');
        assert.equal((await engine.resolve(element, { lang: 'en', band: 'c1', date: '2026-12-10' })).id, 'c1');
        assert.equal((await engine.resolve(element, { lang: 'en', band: 'c2', date: '2026-12-10' })).id, 'c2');
    } finally {
        global.fetch = originalFetch;
        engine.clearCache();
    }
});

test('done state is scoped to language and CEFR level', () => {
    const storage = new Map();
    const previous = Object.prototype.hasOwnProperty.call(globalThis, 'localStorage')
        ? globalThis.localStorage : undefined;
    globalThis.localStorage = {
        getItem: (key) => storage.has(key) ? storage.get(key) : null,
        setItem: (key, value) => storage.set(key, String(value)),
        removeItem: (key) => storage.delete(key),
        clear: () => storage.clear()
    };
    try {
        engine.markDone('speaking', '2026-12-11', true, 'en.a2');
        assert.equal(engine.isDone('speaking', '2026-12-11', 'en.a2'), true);
        assert.equal(engine.isDone('speaking', '2026-12-11', 'el.a1'), false);
        assert.equal(engine.isDone('speaking', '2026-12-11'), false, 'legacy unscoped state is not reused');
        assert.deepEqual(JSON.parse(storage.get('cosy.dailyDone.2026-12-11.en.a2')), ['speaking']);
        assert.equal(engine.progress(['speaking', 'writing'], '2026-12-11', 'en.a2').done, 1);
        assert.equal(engine.progress(['speaking', 'writing'], '2026-12-11', 'el.a1').done, 0);
        engine.markDone('speaking', '2026-12-11', false, 'en.a2');
        assert.equal(engine.isDone('speaking', '2026-12-11', 'en.a2'), false);
    } finally {
        if (previous === undefined) delete globalThis.localStorage;
        else globalThis.localStorage = previous;
    }
});
