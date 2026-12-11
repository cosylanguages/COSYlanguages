#!/usr/bin/env node
/** Keep A1 prompts short enough for a first-year learner, without changing the task. */
'use strict';

const fs = require('fs');
const path = require('path');

const MAIN_INFO = {
    en: 'Give the main information.',
    fr: 'Donnez les informations principales.',
    it: 'Dai le informazioni principali.',
    ru: 'Дайте основную информацию.',
    el: 'Δώστε τις κύριες πληροφορίες.',
    de: 'Geben Sie die wichtigsten Informationen.',
    es: 'Dé la información principal.',
    pt: 'Dê as informações principais.',
    hy: 'Տվե՛ք հիմնական տեղեկությունները։',
    ka: 'მიაწოდეთ ძირითადი ინფორმაცია.',
    tt: 'Төп мәгълүматны бирегез.',
    ba: 'Төп мәғлүмәтте бирегеҙ.',
    cv: 'Тӗп информацие парӑр.',
    br: 'Roit ar pezh a zo pouezus.'
};
const REPAIR = {
    en: 'Explain the problem and ask for a solution.',
    fr: 'Expliquez le problème et demandez une solution.',
    it: 'Spiega il problema e chiedi una soluzione.',
    ru: 'Объясните проблему и попросите решение.',
    el: 'Εξηγήστε το πρόβλημα και ζητήστε μια λύση.',
    de: 'Erklären Sie das Problem und bitten Sie um eine Lösung.',
    es: 'Explique el problema y pida una solución.',
    pt: 'Explique o problema e peça uma solução.',
    hy: 'Բացատրե՛ք խնդիրը և լուծում խնդրե՛ք։',
    ka: 'ახსენით პრობლემა და მოითხოვეთ გადაწყვეტა.',
    tt: 'Проблеманы аңлатыгыз һәм чишелеш сорагыз.',
    ba: 'Проблеманы аңлатығыҙ һәм сиселеш һорағыҙ.',
    cv: 'Проблемана ӑнлантарӑр тата тутарӑш ыйтӑр.',
    br: 'Disklerit ar gudenn ha goulennit un diskoulm.'
};


const TRAILING = [
    /\s+Can you tell me more\?$/i,
    /\s+Pouvez-vous m[’']en dire plus \?$/i,
    /\s+Μπορείτε να μου πείτε περισσότερα;$/i,
    /\s+Können Sie mir mehr erzählen\?$/i,
    /\s+Тағы ла һөйләп бирә алаһығыҙмы\?$/i,
    /\s+Ha muioc'h a c'hallit lavarout din\?$/i
];

function simplifyA1Prompt(prompt, lang, slot = 'writing') {
    let text = String(prompt || '').trim();
    for (const pattern of TRAILING) text = text.replace(pattern, '').trim();
    if (text.endsWith('…')) {
        const base = text.slice(0, -1).trim();
        const last = Math.max(base.lastIndexOf('. '), base.lastIndexOf('? '), base.lastIndexOf('! '));
        const head = last >= 0 ? base.slice(0, last + 1).trim() : base;
        text = `${head} ${slot === 'speaking' ? (REPAIR[lang] || REPAIR.en) : (MAIN_INFO[lang] || MAIN_INFO.en)}`;
    }
    if (text.length <= 150) {
        if (lang !== 'en') return text;
        const words = text.match(/[\p{L}\p{N}’'-]+/gu) || [];
        if (words.length <= 18) return text;
    }

    if (lang === 'en') {
        const words = text.match(/[\p{L}\p{N}’'-]+/gu) || [];
        if (words.length > 18) {
            const sentences = text.match(/[^.!?]+[.!?]+/g);
            if (sentences && sentences.length > 1) {
                text = sentences.slice(0, 2).join(' ').trim();
                if ((text.match(/[\p{L}\p{N}’'-]+/gu) || []).length > 18) text = sentences[0].trim();
            }
        }
    }
    if (text.length <= 150) return text;

    const colon = text.search(/[:：]/);
    if (colon > 20 && text.length - colon > 55) {
        text = `${text.slice(0, colon + 1)} ${MAIN_INFO[lang] || MAIN_INFO.en}`.trim();
    }
    if (text.length <= 150) return text;

    const sentences = text.match(/[^.!?]+[.!?]+/g);
    if (sentences && sentences.length > 2) {
        text = sentences.slice(0, 2).join(' ').trim();
    }
    if (text.length <= 150) return text;

    const first = (text.match(/^[^.!?]+[.!?]/) || [text])[0].trim();
    return first.length > 0 ? first : text;
}

module.exports = { simplifyA1Prompt };

if (require.main === module) {
    const root = path.join(__dirname, '..');
    const languages = ['en', 'fr', 'it', 'ru', 'el', 'de', 'es', 'pt', 'hy', 'ka', 'tt', 'ba', 'cv', 'br'];
    let changed = 0;
    for (const lang of languages) {
        for (const slot of ['speaking', 'writing']) {
            const file = path.join(root, 'data', 'daily', lang, `${slot}.json`);
            const cards = JSON.parse(fs.readFileSync(file, 'utf8'));
            for (const card of cards) {
                if (card.level !== 'A1' || !card.curated) continue;
                const next = simplifyA1Prompt(card.prompt, lang, slot);
                if (next !== card.prompt) {
                    card.prompt = next;
                    changed += 1;
                }
            }
            fs.writeFileSync(file, `${JSON.stringify(cards, null, 2)}\n`, 'utf8');
        }
    }
    console.log(`Simplified ${changed} A1 prompts.`);
}
