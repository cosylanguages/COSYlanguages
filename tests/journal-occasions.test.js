'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { occasionForDate, westernEaster, orthodoxEaster } = require('../js/journal-occasions.js');

const ROOT = path.join(__dirname, '..');
const LANGUAGES = ['en', 'fr', 'it', 'ru', 'el', 'de', 'es', 'pt', 'hy', 'ka', 'tt', 'ba', 'cv', 'br'];
const OCCASIONS = [
    'monday', 'friday', 'saturday', 'sunday',
    'month_start', 'month_end', 'year_start', 'year_end',
    'spring_start', 'spring_end', 'summer_start', 'summer_end',
    'autumn_start', 'autumn_end', 'winter_start', 'winter_end',
    'halloween', 'christmas', 'valentines', 'new_years_eve',
    'easter', 'mothers_day', 'fathers_day', 'earth_day', 'womens_day'
];
const VARIADIC = new Set([
    'monday', 'friday', 'saturday', 'sunday',
    'spring_start', 'spring_end', 'summer_start', 'summer_end',
    'autumn_start', 'autumn_end', 'winter_start', 'winter_end'
]);

const day = (year, month, date) => new Date(year, month - 1, date, 12);

test('every language ships the full date-specific journal bank', () => {
    for (const lang of LANGUAGES) {
        const file = path.join(ROOT, 'data', 'daily', lang, 'journal-occasions.json');
        assert.ok(fs.existsSync(file), `${lang}: missing journal-occasions.json`);
        const cards = JSON.parse(fs.readFileSync(file, 'utf8'));
        assert.equal(cards.length, 49, `${lang}: expected 49 occasion cards`);
        assert.equal(new Set(cards.map((card) => card.id)).size, cards.length, `${lang}: duplicate ids`);
        assert.equal(new Set(cards.map((card) => card.prompt)).size, cards.length, `${lang}: duplicate prompts`);
        for (const occasion of OCCASIONS) {
            const matching = cards.filter((card) => card.occasion === occasion);
            assert.equal(matching.length, VARIADIC.has(occasion) ? 3 : 1, `${lang} ${occasion}: card count`);
        }
        for (const card of cards) {
            assert.equal(card.track, 'journal', `${card.id}: track`);
            assert.equal(card.activity, 'journal', `${card.id}: activity`);
            assert.equal(card.level, 'all', `${card.id}: available at every level`);
            assert.equal(card.curated, true, `${card.id}: curated`);
            assert.ok(card.occasionLabel && card.occasionLabel.trim(), `${card.id}: occasion label`);
            assert.ok(card.prompt && card.prompt.trim(), `${card.id}: prompt`);
            assert.ok(Array.isArray(card.follow_ups) && card.follow_ups.length === 3, `${card.id}: three follow-ups`);
            assert.equal(new Set(card.follow_ups).size, 3, `${card.id}: distinct follow-ups`);
            assert.ok(!card.exam && !card.part, `${card.id}: not an exam task`);
        }
    }
});

test('the movable and civic dates resolve for each language', () => {
    const western = westernEaster(2026);
    assert.deepEqual([western.getFullYear(), western.getMonth(), western.getDate()], [2026, 3, 5]);
    const orthodox = orthodoxEaster(2026);
    assert.deepEqual([orthodox.getFullYear(), orthodox.getMonth(), orthodox.getDate()], [2026, 3, 12]);

    const cases = [
        ['2026-12-25', 'en', 'christmas'],
        ['2026-10-31', 'en', 'halloween'],
        ['2026-02-14', 'en', 'valentines'],
        ['2026-12-31', 'en', 'new_years_eve'],
        ['2026-01-02', 'en', 'year_start'],
        ['2026-12-30', 'en', 'year_end'],
        ['2026-03-03', 'en', 'spring_start'],
        ['2026-05-28', 'en', 'spring_end'],
        ['2026-06-03', 'en', 'summer_start'],
        ['2026-08-28', 'en', 'summer_end'],
        ['2026-09-03', 'en', 'autumn_start'],
        ['2026-11-27', 'en', 'autumn_end'],
        ['2026-12-03', 'en', 'winter_start'],
        ['2026-02-24', 'en', 'winter_end'],
        ['2026-04-02', 'en', 'month_start'],
        ['2026-04-29', 'en', 'month_end'],
        ['2026-04-06', 'en', ''],
        ['2026-04-10', 'en', ''],
        ['2026-04-11', 'en', ''],
        ['2026-04-12', 'en', ''],
        ['2026-04-05', 'en', 'easter'],
        ['2026-04-12', 'ru', 'easter'],
        ['2026-04-12', 'el', 'easter'],
        ['2026-05-10', 'en', 'mothers_day'],
        ['2026-05-31', 'fr', 'mothers_day'],
        ['2026-05-03', 'es', 'mothers_day'],
        ['2026-05-03', 'pt', 'mothers_day'],
        ['2026-11-29', 'ru', 'mothers_day'],
        ['2026-06-21', 'en', 'fathers_day'],
        ['2026-03-19', 'it', 'fathers_day'],
        ['2026-03-19', 'es', 'fathers_day'],
        ['2026-03-19', 'pt', 'fathers_day'],
        ['2026-05-14', 'de', 'fathers_day'],
        ['2026-10-18', 'ru', 'fathers_day'],
        ['2026-04-22', 'en', 'earth_day'],
        ['2026-03-08', 'en', 'womens_day']
    ];
    for (const [date, lang, expected] of cases) {
        const [year, month, dateNumber] = date.split('-').map(Number);
        assert.equal(occasionForDate(day(year, month, dateNumber), lang), expected, `${date} ${lang}`);
    }
});

test('the strip loads the occasion module and bank', () => {
    const strip = fs.readFileSync(path.join(ROOT, 'js', 'daily-strip.js'), 'utf8');
    assert.match(strip, /fetchJournalOccasions/);
    assert.match(strip, /journal-occasions\.json/);
    assert.match(strip, /COSY_JOURNAL_OCCASIONS/);
    const module = fs.readFileSync(path.join(ROOT, 'js', 'journal-occasions.js'), 'utf8');
    // Weekday cards stay in the banks but are no longer scheduled.
    for (const occasion of OCCASIONS.filter((id) => !['monday', 'friday', 'saturday', 'sunday'].includes(id))) {
        assert.ok(module.includes(`'${occasion}'`), `journal-occasions.js: missing ${occasion} rule`);
    }
    const shell = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    assert.match(shell, /\.\/js\/journal-occasions\.js/);
});
