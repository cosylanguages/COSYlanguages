'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const LANGUAGES = ['en', 'fr', 'it', 'ru', 'el', 'de', 'es', 'pt', 'hy', 'ka', 'tt', 'ba', 'cv', 'br'];
const OCCASIONS = [
    'monday', 'friday', 'saturday', 'sunday',
    'month_start', 'month_end', 'year_start', 'year_end',
    'spring_start', 'spring_end', 'summer_start', 'summer_end',
    'autumn_start', 'autumn_end', 'winter_start', 'winter_end',
    'halloween', 'christmas', 'valentines', 'new_years_eve'
];

test('every language ships the full date-specific journal bank', () => {
    for (const lang of LANGUAGES) {
        const file = path.join(ROOT, 'data', 'daily', lang, 'journal-occasions.json');
        assert.ok(fs.existsSync(file), `${lang}: missing journal-occasions.json`);
        const cards = JSON.parse(fs.readFileSync(file, 'utf8'));
        assert.equal(cards.length, OCCASIONS.length, `${lang}: expected ${OCCASIONS.length} occasion cards`);
        assert.deepEqual(cards.map((card) => card.occasion), OCCASIONS, `${lang}: occasion order`);
        assert.equal(new Set(cards.map((card) => card.id)).size, cards.length, `${lang}: duplicate ids`);
        assert.equal(new Set(cards.map((card) => card.prompt)).size, cards.length, `${lang}: duplicate prompts`);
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

// Mirrors OCCASION_RULES in js/daily-strip.js. The strip is a classic script,
// so the rule order is asserted against the same date cases here.
function occasionForDate(date) {
    const d = new Date(`${date}T12:00:00`);
    const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const rules = [
        ['christmas', d.getMonth() === 11 && d.getDate() === 25],
        ['halloween', d.getMonth() === 9 && d.getDate() === 31],
        ['valentines', d.getMonth() === 1 && d.getDate() === 14],
        ['new_years_eve', d.getMonth() === 11 && d.getDate() === 31],
        ['year_start', d.getMonth() === 0 && d.getDate() <= 3],
        ['year_end', d.getMonth() === 11 && d.getDate() >= 29],
        ['spring_start', d.getMonth() === 2 && d.getDate() <= 7],
        ['spring_end', d.getMonth() === 4 && d.getDate() >= 25],
        ['summer_start', d.getMonth() === 5 && d.getDate() <= 7],
        ['summer_end', d.getMonth() === 7 && d.getDate() >= 25],
        ['autumn_start', d.getMonth() === 8 && d.getDate() <= 7],
        ['autumn_end', d.getMonth() === 10 && d.getDate() >= 24],
        ['winter_start', d.getMonth() === 11 && d.getDate() <= 7],
        ['winter_end', d.getMonth() === 1 && d.getDate() >= 22],
        ['month_start', d.getDate() <= 3],
        ['month_end', d.getDate() >= lastDay - 2],
        ['monday', d.getDay() === 1],
        ['friday', d.getDay() === 5],
        ['saturday', d.getDay() === 6],
        ['sunday', d.getDay() === 0]
    ];
    const match = rules.find(([, ok]) => ok);
    return match ? match[0] : '';
}

test('the date rules pick the expected occasion, including overlapping days', () => {
    const cases = [
        ['2026-12-25', 'christmas'],
        ['2026-10-31', 'halloween'],
        ['2026-02-14', 'valentines'],
        ['2026-12-31', 'new_years_eve'],
        ['2026-01-02', 'year_start'],
        ['2026-12-30', 'year_end'],
        ['2026-03-03', 'spring_start'],
        ['2026-05-28', 'spring_end'],
        ['2026-06-03', 'summer_start'],
        ['2026-08-28', 'summer_end'],
        ['2026-09-03', 'autumn_start'],
        ['2026-11-27', 'autumn_end'],
        ['2026-12-03', 'winter_start'],
        ['2026-02-24', 'winter_end'],
        ['2026-04-02', 'month_start'],
        ['2026-04-29', 'month_end'],
        ['2026-04-06', 'monday'],
        ['2026-04-10', 'friday'],
        ['2026-04-11', 'saturday'],
        ['2026-04-12', 'sunday']
    ];
    for (const [date, expected] of cases) {
        assert.equal(occasionForDate(date), expected, date);
    }
});

test('the strip loads the occasion bank and every rule has a matching card', () => {
    const strip = fs.readFileSync(path.join(ROOT, 'js', 'daily-strip.js'), 'utf8');
    assert.match(strip, /fetchJournalOccasions/);
    assert.match(strip, /journal-occasions\.json/);
    for (const occasion of OCCASIONS) {
        assert.ok(strip.includes(`'${occasion}'`), `daily-strip.js: missing ${occasion} rule`);
    }
});
