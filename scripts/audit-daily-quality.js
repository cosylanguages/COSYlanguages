#!/usr/bin/env node
/**
 * Structural and editorial audit of the gateway's local daily bank.
 * Exits non-zero only for defects that would break the strip or the product
 * contract; softer repetition/style findings are reported as warnings.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DAILY = path.join(ROOT, 'data', 'daily');
const LANGUAGES = ['en', 'fr', 'it', 'ru', 'el', 'de', 'es', 'pt', 'hy', 'ka', 'tt', 'ba', 'cv', 'br'];
const EXAM_LANGUAGES = new Set(['en', 'fr', 'it', 'ru', 'el', 'de', 'es', 'pt']);
const GENERAL_ONLY = new Set(['hy', 'ka', 'tt', 'ba', 'cv', 'br']);
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const read = (lang, slot) => JSON.parse(fs.readFileSync(path.join(DAILY, lang, `${slot}.json`), 'utf8'));
const nonEmpty = (value) => typeof value === 'string' && value.trim().length > 0;
const normalized = (value) => String(value || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();

const errors = [];
const warnings = [];
const counts = {};

function checkCards(lang, slot) {
    const cards = read(lang, slot);
    const curated = cards.filter((card) => card.curated);
    const ids = new Set();
    const prompts = new Set();
    for (const card of curated) {
        if (!nonEmpty(card.id) || ids.has(card.id)) errors.push(`${lang}/${slot}: duplicate or empty id (${card.id})`);
        ids.add(card.id);
        if (!nonEmpty(card.prompt)) errors.push(`${lang}/${slot}: empty prompt (${card.id})`);
        const prompt = normalized(card.prompt);
        if (prompt && prompts.has(prompt)) errors.push(`${lang}/${slot}: duplicate prompt (${card.id})`);
        prompts.add(prompt);
        if (!LEVELS.includes(card.level)) errors.push(`${lang}/${slot}: invalid level (${card.id})`);
        if (card.level === 'A1' && card.prompt.length > 150) errors.push(`${lang}/${slot}: A1 prompt longer than 150 characters (${card.id})`);
        if (card.prompt.endsWith('…')) errors.push(`${lang}/${slot}: incomplete truncated prompt (${card.id})`);
        if (!Array.isArray(card.follow_ups) || card.follow_ups.length !== 3) errors.push(`${lang}/${slot}: expected 3 follow-ups (${card.id})`);
        if (new Set((card.follow_ups || []).map(normalized)).size !== (card.follow_ups || []).length) errors.push(`${lang}/${slot}: duplicate follow-ups (${card.id})`);
        if (!['general', 'exam', 'journal'].includes(card.track)) errors.push(`${lang}/${slot}: invalid track (${card.id})`);
        if (card.track === 'exam' && (!nonEmpty(card.exam) || !nonEmpty(card.part))) errors.push(`${lang}/${slot}: exam card missing exam/part (${card.id})`);
        if (card.track === 'exam') {
            const declared = String(card.exam || '').match(/\b(A1|A2|B1|B2|C1|C2)\b/);
            if (declared && declared[1] !== card.level) errors.push(`${lang}/${slot}: exam label ${card.exam} does not match ${card.level} (${card.id})`);
        }
    }
    counts[`${lang}/${slot}`] = curated.length;
    return curated;
}

for (const lang of LANGUAGES) {
    for (const slot of ['speaking', 'writing']) {
        const curated = checkCards(lang, slot);
        for (const level of LEVELS) {
            const general = curated.filter((card) => card.level === level && card.track === 'general');
            const exam = curated.filter((card) => card.level === level && card.track === 'exam');
            if (level === 'A1') {
                if (general.length < 50) errors.push(`${lang}/${slot}/A1: only ${general.length} general cards`);
                if (exam.length) errors.push(`${lang}/${slot}/A1: exam cards are not served at A1`);
            } else if (EXAM_LANGUAGES.has(lang)) {
                if (general.length !== 50) errors.push(`${lang}/${slot}/${level}: ${general.length} general cards, expected 50`);
                if (exam.length !== 50) errors.push(`${lang}/${slot}/${level}: ${exam.length} exam cards, expected 50`);
            } else if (GENERAL_ONLY.has(lang)) {
                if (general.length !== 50) errors.push(`${lang}/${slot}/${level}: ${general.length} general cards, expected 50`);
                if (exam.length) errors.push(`${lang}/${slot}/${level}: this language has no exam track`);
            }
        }
    }

    const journal = checkCards(lang, 'journal');
    const perLevel = new Map();
    for (const level of LEVELS) {
        const levelCards = journal.filter((card) => card.level === level);
        perLevel.set(level, levelCards);
        if (levelCards.length !== 50) errors.push(`${lang}/journal/${level}: ${levelCards.length} cards, expected 50`);
        if (levelCards.filter((card) => card.source === 'writing').length !== 30) errors.push(`${lang}/journal/${level}: expected 30 writing-sourced cards`);
        if (levelCards.filter((card) => card.source === 'speaking').length !== 20) errors.push(`${lang}/journal/${level}: expected 20 speaking-sourced cards`);
        for (let group = 0; group < 10; group += 1) {
            const pattern = levelCards.slice(group * 5, group * 5 + 5).map((card) => card.source).join(',');
            if (pattern !== 'writing,writing,writing,speaking,speaking') errors.push(`${lang}/journal/${level}: group ${group + 1} is not 3 writing + 2 speaking`);
        }
    }

    const facts = read(lang, 'facts');
    if (facts.length < 30) errors.push(`${lang}/facts: only ${facts.length} facts`);
    const factIds = new Set();
    for (const fact of facts) {
        if (!nonEmpty(fact.id) || factIds.has(fact.id)) errors.push(`${lang}/facts: duplicate or empty id`);
        factIds.add(fact.id);
        if (!nonEmpty(fact.fact) || !nonEmpty(fact.topic)) errors.push(`${lang}/facts: empty field (${fact.id})`);
    }
}

const placeholders = /\bTODO\b|\bTBD\b|Lorem ipsum|\bplaceholder\b|sample prompt|test prompt/;
for (const lang of LANGUAGES) {
    for (const slot of ['speaking', 'writing', 'journal', 'facts']) {
        const cards = read(lang, slot);
        for (const card of cards) {
            const text = Object.values(card).filter((value) => typeof value === 'string').join(' ');
            if (placeholders.test(text)) errors.push(`${lang}/${slot}: placeholder text (${card.id})`);
        }
    }
}

for (const lang of LANGUAGES) {
    const journal = read(lang, 'journal');
    for (const level of LEVELS) {
        const topics = new Map();
        for (const card of journal.filter((item) => item.level === level)) {
            for (const match of card.prompt.matchAll(/[«"“](.{2,60}?)[»"”]/g)) {
                const topic = normalized(match[1]);
                topics.set(topic, (topics.get(topic) || 0) + 1);
            }
        }
        const repeated = [...topics.entries()].filter(([, count]) => count > 2);
        if (repeated.length) warnings.push(`${lang}/journal/${level}: repeated themes ${repeated.slice(0, 3).map(([topic, count]) => `${topic}×${count}`).join(', ')}`);
    }
}

console.log('Daily bank:', Object.values(counts).reduce((sum, count) => sum + count, 0), 'curated speaking/writing/journal cards');
for (const lang of LANGUAGES) {
    console.log(`  ${lang}: speaking ${counts[`${lang}/speaking`]}, writing ${counts[`${lang}/writing`]}, journal ${counts[`${lang}/journal`]}, facts ${read(lang, 'facts').length}`);
}
if (warnings.length) {
    console.log('\nEditorial warnings:');
    warnings.forEach((warning) => console.log(`  ! ${warning}`));
}
if (errors.length) {
    console.error('\nDefects:');
    errors.forEach((error) => console.error(`  x ${error}`));
    process.exitCode = 1;
} else {
    console.log('\nNo structural defects found.');
}
