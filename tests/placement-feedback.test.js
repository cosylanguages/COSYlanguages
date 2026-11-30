'use strict';

/**
 * Writing feedback used to be collected in English and then never shown.
 * The evaluator now emits code + params for every sentence, the report renders
 * them, and every code must exist in all five placement dictionaries.
 */

const test = require('node:test');
const assert = require('node:assert');
const strings = require('../js/placement/strings.js');
const evaluator = require('../js/placement/writing-evaluator.js');
const scoring = require('../js/placement/scoring-model.js');
const report = require('../js/placement/report.js');

const prompt = { minWords: 40, maxWords: 120, register: 'neutral', language: 'fr' };
const longText = "D'abord, je pense que apprendre une langue est important. Ensuite, parce que cela ouvre des portes. Cependant, il faut pratiquer chaque jour. Enfin, la patience est essentielle pour progresser.";

function collectCodes(items, out = []) {
    if (!items) return out;
    if (Array.isArray(items)) {
        items.forEach(item => collectCodes(item, out));
    } else if (typeof items === 'object') {
        if (items.code) out.push(items.code);
        else Object.values(items).forEach(value => collectCodes(value, out));
    }
    return out;
}

test('the evaluator emits structured feedback for a normal submission', () => {
    const result = evaluator.evaluateSubmission(longText, prompt, { language: 'fr' });
    assert.ok(result.feedback.items, 'feedback.items must exist');
    assert.ok(result.feedback.items.summary.code, 'summary must carry a code');
    const codes = collectCodes(result.feedback.items);
    assert.ok(codes.includes('writing.summary'));
    assert.ok(codes.length >= 1);
});

test('the short-submission path also emits structured feedback', () => {
    const result = evaluator.evaluateSubmission('Trop court.', prompt, { language: 'fr' });
    const codes = collectCodes(result.feedback.items);
    assert.ok(codes.includes('writing.tooShort'));
    assert.ok(codes.includes('writing.adviceComplete'));
});

test('every feedback code exists in all five dictionaries', () => {
    const result = evaluator.evaluateSubmission(longText, prompt, { language: 'fr' });
    const codes = new Set(collectCodes(result.feedback.items));
    codes.add('writing.tooShort');
    codes.add('writing.insufficientLength');
    codes.add('writing.adviceComplete');

    for (const lang of strings.languages) {
        const table = strings.table(lang);
        for (const code of codes) {
            assert.ok(table[code], `${lang} is missing ${code}`);
        }
    }
});

test('the scoring model carries writing feedback into the report data', () => {
    const evaluation = evaluator.evaluateSubmission(longText, prompt, { language: 'fr' });
    const thread = {
        itemsAnswered: [{ estimatedBand: evaluation.estimatedBand, rubricScores: evaluation.rubricScores, evalFeedback: evaluation.feedback }]
    };
    const result = scoring.evaluateProductiveThread('writing', thread);
    assert.strictEqual(result.feedback, evaluation.feedback);
});

test('the report renders the feedback in the interface language', () => {
    const evaluation = evaluator.evaluateSubmission(longText, prompt, { language: 'fr' });
    const previousWindow = global.window;
    global.window = { COSYPlacementStrings: strings };
    try {
        strings.setLang('fr');
        const html = report.generateReportHTML({
            timestamp: new Date().toISOString(),
            language: 'fr',
            purpose: 'general',
            overallPlacement: { level: 'B1', range: 'B1' },
            skills: {
                writing: {
                    band: evaluation.estimatedBand,
                    range: evaluation.estimatedBand,
                    numericLevel: 4,
                    confidence: 'provisional_automated',
                    scoreCode: 'rubric',
                    scoreParams: { band: evaluation.estimatedBand },
                    evidenceCount: 1,
                    feedback: evaluation.feedback
                },
                grammar: { band: 'B1', range: 'B1', numericLevel: 4, confidence: 'high', scoreCode: 'accuracy', scoreParams: { correct: 6, count: 6, pct: 100 }, evidenceCount: 6 },
                vocabulary: { band: 'B1', range: 'B1', numericLevel: 4, confidence: 'high', scoreCode: 'accuracy', scoreParams: { correct: 6, count: 6, pct: 100 }, evidenceCount: 6 },
                reading: { band: 'B1', range: 'B1', numericLevel: 4, confidence: 'high', scoreCode: 'accuracy', scoreParams: { correct: 6, count: 6, pct: 100 }, evidenceCount: 6 },
                speaking: { band: 'B1', range: 'B1', numericLevel: 4, confidence: 'provisional_automated', scoreCode: 'rubric', scoreParams: { band: 'B1' }, evidenceCount: 1 }
            },
            diagnostics: { strengths: [], weaknesses: [] },
            recommendations: [],
            activePassiveGap: { detected: false }
        });
        assert.match(html, /Retour sur l'écrit/, 'the heading must be French');
        assert.match(html, /Niveau estimé/, 'the summary must be French');
        assert.doesNotMatch(html, /Writing Feedback/, 'the English fallback must not leak');
    } finally {
        strings.setLang('en');
        if (previousWindow === undefined) delete global.window;
        else global.window = previousWindow;
    }
});
