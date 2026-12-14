'use strict';

/**
 * The gateway owns the daily cards its own strip renders. COSYpractice has a
 * separate daily library; this repository must not depend on it for speaking,
 * writing or fun facts.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const LANGUAGES = ['en', 'fr', 'it', 'ru', 'el', 'de', 'es', 'pt', 'hy', 'ka', 'tt', 'ba', 'cv', 'br'];
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const EXAM_LANGUAGES = new Set(['en', 'fr', 'it', 'ru', 'el', 'de', 'es', 'pt']);
// Dossier-based exams carry long source documents, so they hold fewer, fuller cards.
const DOSSIER_EXAMS = { 'fr:C1': { speaking: 10, writing: 20 }, 'fr:C2': { speaking: 5, writing: 5 } };
const LEVEL_SET = new Set(LEVELS);

function readDaily(lang, slot) {
    const file = path.join(ROOT, 'data', 'daily', lang, `${slot}.json`);
    assert.ok(fs.existsSync(file), `${lang}: missing ${slot}.json`);
    return JSON.parse(fs.readFileSync(file, 'utf8'));
}

test('the gateway ships its own speaking, writing and fun-fact data', () => {
    for (const lang of LANGUAGES) {
        const facts = readDaily(lang, 'facts');
        const speaking = readDaily(lang, 'speaking');
        const writing = readDaily(lang, 'writing');
        assert.ok(Array.isArray(facts) && facts.length > 0, `${lang}: facts`);
        assert.ok(Array.isArray(speaking) && speaking.length > 0, `${lang}: speaking`);
        assert.ok(Array.isArray(writing) && writing.length > 0, `${lang}: writing`);

        for (const [slot, cards] of [['speaking', speaking], ['writing', writing]]) {
            assert.equal(new Set(cards.map((card) => card.id)).size, cards.length, `${lang} ${slot}: duplicate ids`);
            assert.ok(cards.every((card) => LEVEL_SET.has(card.level)), `${lang} ${slot}: exact CEFR levels`);
            assert.ok(cards.every((card) => card.track !== 'journal'), `${lang} ${slot}: journaling lives in journal.json`);
            for (const level of LEVELS) {
                assert.ok(cards.some((card) => card.level === level), `${lang} ${slot}: no ${level} card`);
            }
            const curated = cards.filter((card) => card.curated);
            assert.ok(curated.length >= 350, `${lang} ${slot}: curated library too small`);
            for (const level of LEVELS) {
                const general = curated.filter((card) => card.level === level && card.track === 'general');
                const exam = curated.filter((card) => card.level === level && card.track === 'exam');
                if (level === 'A1') {
                    assert.ok(general.length >= 50, `${lang} ${slot}: A1 needs at least 50 general cards`);
                    assert.equal(exam.length, 0, `${lang} ${slot}: A1 is general-only`);
                } else if (EXAM_LANGUAGES.has(lang)) {
                    assert.equal(general.length, 50, `${lang} ${slot} ${level}: expected 50 general cards`);
                    const dossier = DOSSIER_EXAMS[`${lang}:${level}`];
                    const expected = dossier ? dossier[slot] : 50;
                    assert.equal(exam.length, expected, `${lang} ${slot} ${level}: expected ${expected} exam cards`);
                    if (dossier) {
                        assert.ok(exam.every((card) => card.documents?.length >= 1 && card.documents.every((doc) => doc.title && doc.text)), `${lang} ${slot} ${level}: dossier cards need documents`);
                    }
                    assert.ok(exam.every((card) => card.exam && card.part), `${lang} ${slot} ${level}: exam cards need exam/part labels`);
                } else {
                    assert.equal(general.length, 50, `${lang} ${slot} ${level}: expected 50 general cards`);
                    assert.equal(exam.length, 0, `${lang} ${slot} ${level}: this language has no exam track`);
                }
            }
        }
    }
});
