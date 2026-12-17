#!/usr/bin/env node
/**
 * Expands the local journaling writing track from the gateway's own localized
 * speaking and writing banks.
 *
 * A journal card is a personal writing task, not an exam. The bank is balanced
 * in groups of five: three writing-sourced prompts and two speaking-sourced
 * prompts. Only curated general cards from this gateway are eligible.
 *
 * Run after adding general speaking or writing cards:
 *   node scripts/build-journal-writing.js
 * Check without writing:
 *   node scripts/build-journal-writing.js --check
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { simplifyA1Prompt } = require('./simplify-a1-prompts');

const A1_JOURNAL_OVERRIDES = {
    'fr:writing:jA106': 'Entrée de journal : Écrivez cinq phrases sur votre journée d’hier : ce que vous avez fait et ce que vous avez ressenti.',
    'it:writing:jA148': 'Voce di diario: Rispondi a cinque domande sulla tua settimana: cosa fai lunedì, qual è il giorno preferito e cosa fai nel weekend.',
    'ru:writing:jA127': 'Запись в дневнике: Напишите пять предложений о друге: как его зовут, где он работает или учится и что вы делаете вместе.',
    'ru:writing:jA128': 'Запись в дневнике: Опишите ваш обычный рабочий день в пяти предложениях: когда вы встаёте, что делаете днём и когда возвращаетесь домой.',
    'ru:writing:jA142': 'Запись в дневнике: Напишите пять предложений о любимом приложении: что оно делает и почему оно вам нравится.',
    'ru:writing:jA148': 'Запись в дневнике: Ответьте на пять вопросов о вашей неделе: что вы делаете в понедельник, какой день любимый и что делаете в выходные.'
};

const ROOT = path.join(__dirname, '..');
const DAILY = path.join(ROOT, 'data', 'daily');
const LANGS = ['en', 'fr', 'it', 'ru', 'el', 'de', 'es', 'pt', 'hy', 'ka', 'tt', 'ba', 'cv', 'br'];
// Languages whose journal.json is written by hand. The generator never rebuilds or
// overwrites these: edit data/daily/<lang>/journal.json directly and let the tests check it.
const HAND_WRITTEN = new Set(['en', 'fr', 'ru', 'es']);
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const TARGET = 50;
const WRITING_TARGET = 30;
const SPEAKING_TARGET = 20;
const ALLOWED = new Set([
    'journal', 'narrate', 'describe', 'creative-writing', 'brainstorm', 'plan',
    'discuss', 'analyse', 'compare', 'problem-solving', 'identify', 'role-play',
    'interview', 'explain', 'personal-message', 'inform', 'instruct', 'summarise',
    'persuade', 'review', 'formal-message', 'present'
]);
const ACTIVITY_ORDER = {
    journal: 0, narrate: 1, describe: 2, 'creative-writing': 3,
    brainstorm: 4, plan: 5, discuss: 6, analyse: 7, compare: 8,
    'problem-solving': 9, identify: 10, 'role-play': 11, interview: 12,
    explain: 13, 'personal-message': 14, inform: 15, instruct: 16,
    summarise: 17, persuade: 18, review: 19, 'formal-message': 20, present: 21
};
const PHOTO_REFERENCE = /photo|picture|image|photograph|chart|diagram|passage|listen to|look at this|partner|classmate|teacher|presentation|slides/i;
const PREFIX = {
    en: 'Journal entry: ',
    fr: 'Entrée de journal : ',
    it: 'Voce di diario: ',
    ru: 'Запись в дневнике: ',
    el: 'Καταχώριση ημερολογίου: ',
    de: 'Tagebucheintrag: ',
    es: 'Entrada de diario: ',
    pt: 'Entrada de diário: ',
    hy: 'Օրագրի գրառում՝ ',
    ka: 'დღიურის ჩანაწერი: ',
    tt: 'Көндәлек яҙмаһы: ',
    ba: 'Көндәлек яҙмаһы: ',
    cv: 'Кунсерен ҫырӑвӗ: ',
    br: 'Enskrivadenn deizlevr: '
};
const DIARY_OPENERS = [
    'Dear diary', 'Cher journal', 'Caro diario', 'Дорогой дневник',
    'Αγαπημένο μου ημερολόγιο', 'Liebes Tagebuch', 'Querido diario',
    'Querido diário', 'Սիրելի օրագիր', 'ძვირფასო დღიურო',
    'Көндәлек', 'Кунсерен ҫырӑвӗ', 'Deizlevr'
];
const FOLLOW_PREFIX = {
    en: 'In your journal: ',
    fr: 'Dans votre journal : ',
    it: 'Nel tuo diario: ',
    ru: 'В вашем дневнике: ',
    el: 'Στο ημερολόγιό σας: ',
    de: 'In deinem Tagebuch: ',
    es: 'En tu diario: ',
    pt: 'No seu diário: ',
    hy: 'Ձեր օրագրում՝ ',
    ka: 'თქვენს დღიურში: ',
    tt: 'Көндәлегегеҙҙә: ',
    ba: 'Көндәлегегеҙҙә: ',
    cv: 'Кунсерен ҫырӑвӗнче: ',
    br: 'En ho kerzlevr: '
};

// Speaking-sourced prompts become journal writing prompts, not spoken tasks.
const JOURNAL_REWRITES = {
    en: [
        [/^Talk about\b/i, 'Write about'],
        [/^Tell\b/i, 'Write about'],
        [/^Speak about\b/i, 'Write about'],
        [/^Present\b/i, 'Describe'],
        [/^Discuss\b/i, 'Write about'],
        [/for a community blog/gi, 'in your journal'],
        [/for a short blog post/gi, 'in your journal'],
        [/for a writing group/gi, 'in your journal'],
        [/in a short article for students/gi, 'in your journal'],
        [/in a short article for a community website/gi, 'in your journal'],
        [/for your sports club/gi, 'in your journal'],
        [/^Write a blog post/gi, 'Write in your journal'],
        [/for a blog about productivity/gi, 'in your journal'],
        [/for a council report/gi, 'in your journal'],
        [/in a short article about/gi, 'in your journal about'],
        [/in a short article/gi, 'in your journal']
    ],
    ru: [
        [/^Расскажите/, 'Напишите'],
        [/^Поговорите/, 'Напишите'],
        [/^Говорите/, 'Пишите']
    ],
    el: [
        [/^Μιλήστε/, 'Γράψτε'],
        [/^Πείτε/, 'Γράψτε'],
        [/^Μιλάτε/, 'Γράφετε']
    ],
    cv: [
        [/калаҫӑр/gi, 'ҫырӑр'],
        [/каласа парӑр/gi, 'ҫырса парӑр'],
        [/калӑр/gi, 'ҫырӑр']
    ]
};


const read = (lang, slot) => JSON.parse(fs.readFileSync(path.join(DAILY, lang, `${slot}.json`), 'utf8'));
const normalize = (text) => String(text || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const withPrefix = (text, prefix) => String(text).startsWith(prefix) ? String(text) : `${prefix}${text}`;
const cleanSource = (text, lang) => {
    let prompt = String(text || '').trim();
    if (lang === 'en') {
        prompt = prompt.replace(/^Write (a|an) (short )?(blog post|article|report|essay|review|letter|e-?mail|message) about /i, 'Write about ');
    }
    for (const [pattern, replacement] of JOURNAL_REWRITES[lang] || []) {
        prompt = prompt.replace(pattern, replacement);
    }
    return prompt;
};
const cleanJournalPrompt = (text, lang) => {
    const prompt = String(text || '').trim();
    const prefix = PREFIX[lang];
    if (prompt.startsWith(prefix)) return prefix + cleanSource(prompt.slice(prefix.length), lang);
    return cleanSource(prompt, lang);
};

function levelId(lang, level, index) {
    return `${lang}:writing:j${level[0]}${level[1]}${String(index + 1).padStart(2, '0')}`;
}

function sourcePool(lang, level, slot) {
    const seen = new Set();
    const cards = [];
    for (const card of read(lang, slot)) {
        if (!card || !card.curated || card.track !== 'general' || card.level !== level) continue;
        if (!ALLOWED.has(card.activity) || !card.prompt || PHOTO_REFERENCE.test(card.prompt)) continue;
        const prompt = normalize(cleanJournalPrompt(withPrefix(card.prompt, PREFIX[lang]), lang));
        if (seen.has(prompt)) continue;
        seen.add(prompt);
        cards.push(card);
    }
    return cards.sort((a, b) => {
        const byActivity = (ACTIVITY_ORDER[a.activity] ?? 99) - (ACTIVITY_ORDER[b.activity] ?? 99);
        return byActivity || String(a.id).localeCompare(String(b.id));
    });
}

function buildLanguage(lang) {
    const existing = read(lang, 'journal');
    const existingById = new Map(existing.map((card) => [card.id, card]));
    const templateByLevel = new Map();
    for (const card of existing) {
        if (!templateByLevel.has(card.level)) templateByLevel.set(card.level, card);
    }
    const out = [];
    const errors = [];
    for (const level of LEVELS) {
        const template = templateByLevel.get(level) || existing[0];
        if (!template) {
            errors.push(`${lang} ${level}: no existing template`);
            continue;
        }
        const taken = new Set();
        const topicCounts = new Map();
        const topicOf = (prompt) => {
            const match = prompt.match(/[«"“](.{2,60}?)[»"”]/);
            return match ? normalize(match[1]) : '';
        };
        const pick = (slot, count) => {
            const picked = [];
            for (const source of sourcePool(lang, level, slot)) {
                let prompt = cleanJournalPrompt(withPrefix(cleanSource(source.prompt, lang), PREFIX[lang]), lang);
                if (level === 'A1') prompt = simplifyA1Prompt(prompt, lang);
                const key = normalize(prompt);
                if (taken.has(key)) continue;
                const topic = topicOf(prompt);
                if (topic && (topicCounts.get(topic) || 0) >= 2) continue;
                taken.add(key);
                if (topic) topicCounts.set(topic, (topicCounts.get(topic) || 0) + 1);
                picked.push({ source, prompt });
                if (picked.length === count) break;
            }
            return picked;
        };
        const writing = pick('writing', WRITING_TARGET);
        const speaking = pick('speaking', SPEAKING_TARGET);
        if (writing.length < WRITING_TARGET || speaking.length < SPEAKING_TARGET) {
            errors.push(`${lang} ${level}: need ${WRITING_TARGET} writing + ${SPEAKING_TARGET} speaking prompts, got ${writing.length} + ${speaking.length}`);
            continue;
        }
        const selected = [];
        for (let group = 0; group < 10; group += 1) {
            selected.push(...writing.slice(group * 3, group * 3 + 3));
            selected.push(...speaking.slice(group * 2, group * 2 + 2));
        }
        selected.forEach(({ source, prompt }, index) => {
            const id = levelId(lang, level, index);
            if (level === 'A1' && A1_JOURNAL_OVERRIDES[id]) prompt = A1_JOURNAL_OVERRIDES[id];
            const previous = existingById.get(id);
            const keepDiary = previous && DIARY_OPENERS.some((opener) => String(previous.prompt || '').startsWith(opener));
            const followUps = Array.isArray(source.follow_ups) && source.follow_ups.length === 3
                ? source.follow_ups.map((question) => withPrefix(question, FOLLOW_PREFIX[lang]))
                : template.follow_ups;
            out.push({
                id,
                prompt: keepDiary ? previous.prompt : prompt,
                level,
                curated: true,
                track: 'journal',
                source: source.id.startsWith(`${lang}:speaking:`) ? 'speaking' : 'writing',
                task: template.task,
                activity: 'journal',
                genre: template.genre,
                word_min: template.word_min,
                word_max: template.word_max,
                write_minutes: template.write_minutes,
                checklist: template.checklist.slice(),
                follow_ups: keepDiary && Array.isArray(previous.follow_ups) && previous.follow_ups.length === 3
                    ? previous.follow_ups.slice()
                    : followUps
            });
        });
    }
    return { cards: out, errors };
}

let failed = false;
for (const lang of LANGS) {
    if (HAND_WRITTEN.has(lang)) {
        const file = path.join(DAILY, lang, 'journal.json');
        const kept = JSON.parse(fs.readFileSync(file, 'utf8'));
        const perKept = LEVELS.map((level) => kept.filter((card) => card.level === level).length);
        console.log(`${lang}: ${kept.length} journaling cards (${perKept.join('/')} by level) - hand-written, not regenerated`);
        continue;
    }
    const { cards, errors } = buildLanguage(lang);
    if (errors.length) {
        failed = true;
        errors.forEach((error) => console.error(error));
    }
    const perLevel = LEVELS.map((level) => cards.filter((card) => card.level === level).length);
    console.log(`${lang}: ${cards.length} journaling cards (${perLevel.join('/')} by level)`);
    if (!process.argv.includes('--check')) {
        fs.writeFileSync(path.join(DAILY, lang, 'journal.json'), `${JSON.stringify(cards, null, 2)}\n`);
    }
}
if (failed) process.exitCode = 1;
