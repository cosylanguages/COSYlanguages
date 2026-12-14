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
const DOSSIER_EXAMS = { 'fr:C1': { speaking: 10, writing: 20 }, 'fr:C2': { speaking: 5, writing: 5 } };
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
        // Journal prompts are a rotating diary set, so revisiting a question is deliberate.
        if (prompt && prompts.has(prompt) && slot !== 'journal') errors.push(`${lang}/${slot}: duplicate prompt (${card.id})`);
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
        if (slot === 'speaking' && !(Number(card.speak_seconds) > 0)) {
            errors.push(`${lang}/${slot}: speak_seconds must be positive (${card.id})`);
        }
        if (slot === 'writing' || slot === 'journal') {
            if (!Array.isArray(card.checklist) || card.checklist.length < 2 || card.checklist.length > 3) {
                errors.push(`${lang}/${slot}: checklist must have 2-3 items (${card.id})`);
            }
            if (!(Number(card.word_min) > 0) || !(Number(card.word_max) > Number(card.word_min))) {
                errors.push(`${lang}/${slot}: word range is invalid (${card.id})`);
            }
            if (!(Number(card.write_minutes) > 0)) {
                errors.push(`${lang}/${slot}: write_minutes must be positive (${card.id})`);
            }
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
                const expected = DOSSIER_EXAMS[`${lang}:${level}`]?.[slot] ?? 50;
                if (exam.length !== expected) errors.push(`${lang}/${slot}/${level}: ${exam.length} exam cards, expected ${expected}`);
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

// The generated bank used to wrap the topic or task in a fixed skeleton
// ("For the task «…»: …", "Zum Thema „…“: …", "sobre el tema «…»"). These are
// the markers that identify such a label, and the checks below fail if one
// survives in a prompt or follow-up.
const TEMPLATE_LABEL = /(exam|exame|examen|prüfung|esame|εξέταση|экзамен|imtihan|имтихан|გამოცდ|task|tarefa|tarea|aufgabe|compito|εργασία|задани|тапшыр|დავალ|tema|thema|theme|topic|sujet|sujed|θέμα|теме|тема|тем|թեմ|თემ|danvez|bezogen|diwar-benn|prueba|prova|redacción|redacção|texto|escrita|escrito|detalle|detalhe|profundidad|profundidade|mirada|olhar|analizar|analisar|sobre «|թեմայով|темасы|темаһы|темӑпа|schriftlichen|analyse)/i;

function firstColonOutsideQuotes(text) {
    const closes = { '«': '»', '„': '“', '“': '”', '"': '"' };
    let depth = 0;
    let opener = null;
    for (let i = 0; i < text.length; i += 1) {
        const ch = text[i];
        if (depth === 0) {
            if (closes[ch]) {
                depth = 1;
                opener = ch;
                continue;
            }
            if (ch === ':' || ch === '：' || ch === '՝') return i;
        } else if (ch === closes[opener]) {
            depth = 0;
            opener = null;
        }
    }
    return -1;
}

function hasTemplateLabel(text) {
    const colon = firstColonOutsideQuotes(text);
    return colon >= 0 && TEMPLATE_LABEL.test(text.slice(0, colon));
}

const TEMPLATE_PROMPT = [
    { langs: ['es'], pattern: /\b(?:sobre|del|en|para|con|al|el) tema «/i, label: 'Spanish "el tema «…»" wrapper' },
    { langs: ['pt'], pattern: /\b(?:sobre|do|no|para|com|ao|o) tema «/i, label: 'Portuguese "o tema «…»" wrapper' },
    { langs: ['de'], pattern: /Thema\s+[„“]/i, label: 'German "Thema „…“" wrapper' },
    { langs: ['it'], pattern: /\bparlando\s+(?:di|del|dello|della|dei|degli|delle)/i, label: 'Italian "parlando di…" tail' },
    { langs: ['tt', 'ba'], pattern: /(?:«[^»]+»\s*тема|тема[^\s«]*\s*«)/i, label: 'Turkic quoted topic' },
    { langs: ['cv'], pattern: /(?:«[^»]+»\s*тем|тем[^\s«]*\s*«)/i, label: 'Chuvash quoted topic' },
    { langs: ['ka'], pattern: /(?:თემაზე|თემა)\s+«/i, label: 'Georgian quoted topic' },
    { langs: ['br'], pattern: /(?:sujed|diwar-benn|tema)\s+«/i, label: 'Breton quoted topic' }
];

for (const lang of LANGUAGES) {
    for (const slot of ['speaking', 'writing', 'journal', 'facts']) {
        const cards = read(lang, slot);
        for (const card of cards) {
            const text = Object.values(card).filter((value) => typeof value === 'string').join(' ');
            if (placeholders.test(text)) errors.push(`${lang}/${slot}: placeholder text (${card.id})`);
            // Journal prompts are diary entries and intentionally name their topic;
            // the mechanical-wrapper check only applies to speaking, writing and facts.
            if (slot !== 'journal' && typeof card.prompt === 'string') {
                for (const check of TEMPLATE_PROMPT) {
                    if (check.langs.includes(lang) && check.pattern.test(card.prompt)) {
                        errors.push(`${lang}/${slot}: ${check.label} in prompt (${card.id})`);
                    }
                }
            }
            for (const followUp of card.follow_ups || []) {
                if (typeof followUp === 'string' && hasTemplateLabel(followUp)) {
                    errors.push(`${lang}/${slot}: template label left in follow-up (${card.id}): ${followUp.slice(0, 60)}`);
                }
            }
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
