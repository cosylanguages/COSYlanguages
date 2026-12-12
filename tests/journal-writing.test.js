'use strict';

/**
 * Journaling is owned by this gateway because it is a daily-strip writing mode,
 * not an exam/general writing card in COSYpractice. The strip fetches these
 * local files whenever the Journal track is selected.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const LANGUAGES = ['en', 'fr', 'it', 'ru', 'el', 'de', 'es', 'pt', 'hy', 'ka', 'tt', 'ba', 'cv', 'br'];
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

test('every daily language ships journaling cards for all six levels', () => {
    for (const lang of LANGUAGES) {
        const file = path.join(ROOT, 'data', 'daily', lang, 'journal.json');
        assert.ok(fs.existsSync(file), `${lang}: missing journal.json`);
        const cards = JSON.parse(fs.readFileSync(file, 'utf8'));
        assert.equal(cards.length, 300, `${lang}: expected 300 journal cards`);
        assert.equal(new Set(cards.map((card) => card.id)).size, cards.length, `${lang}: duplicate ids`);
        for (const level of LEVELS) {
            const levelCards = cards.filter((card) => card.level === level);
            assert.equal(levelCards.length, 50, `${lang} ${level}: expected 50 cards`);
            assert.ok(levelCards.every((card) => card.prompt.trim().length > 0), `${lang} ${level}: empty prompt`);
            // Each level offers a distinct diary entry for every card.
            assert.ok(new Set(levelCards.map((card) => card.prompt.trim().toLowerCase())).size >= 50, `${lang} ${level}: expected 50 unique diary prompts`);
            assert.equal(levelCards.filter((card) => card.source === 'writing').length, 30, `${lang} ${level}: expected 30 writing-sourced cards`);
            assert.equal(levelCards.filter((card) => card.source === 'speaking').length, 20, `${lang} ${level}: expected 20 speaking-sourced cards`);
            for (let group = 0; group < 10; group += 1) {
                const cardsInGroup = levelCards.slice(group * 5, group * 5 + 5);
                assert.deepEqual(cardsInGroup.map((card) => card.source), ['writing', 'writing', 'writing', 'speaking', 'speaking'], `${lang} ${level} group ${group + 1}: 3 writing + 2 speaking`);
            }
        }
        for (const card of cards) {
            assert.equal(card.track, 'journal', `${card.id}: track`);
            assert.equal(card.activity, 'journal', `${card.id}: activity`);
            assert.equal(card.curated, true, `${card.id}: curated`);
            assert.ok(!card.exam && !card.part, `${card.id}: journal cards are not exam tasks`);
            assert.ok(card.prompt && card.task && card.genre, `${card.id}: content labels`);
            assert.ok(Number.isInteger(card.word_min) && Number.isInteger(card.word_max), `${card.id}: word target`);
            assert.ok(Number.isInteger(card.write_minutes), `${card.id}: time limit`);
            assert.ok(Array.isArray(card.follow_ups) && card.follow_ups.length === 3, `${card.id}: three follow-ups`);
            assert.equal(new Set(card.follow_ups).size, 3, `${card.id}: distinct follow-ups`);
        }
        assert.ok(new Set(cards.flatMap((card) => card.follow_ups)).size >= 20, `${lang}: expected at least 20 distinct follow-ups`);
    }
});

test('the journaling builder keeps the local bank in sync', () => {
    const result = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'build-journal-writing.js'), '--check'], {
        cwd: ROOT,
        encoding: 'utf8'
    });
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.match(result.stdout, /en: 300 journaling cards/);
});
