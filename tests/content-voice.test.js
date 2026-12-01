/**
 * tests/content-voice.test.js
 * The public copy should welcome adults and teenagers, describe level in CEFR
 * terms, and avoid mastery language. Interface dictionaries also must not carry
 * vocabulary topic labels: those belong to COSYdata.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const COPY_FILES = [
    'index.html',
    'courses/index.html',
    'courses/general.html',
    'courses/spoken.html',
    'courses/exam-preparation.html',
    'courses/travelling.html',
    'courses/professional.html',
    'courses/relocation.html',
    'languages/en/index.html',
    'languages/fr/index.html',
    'languages/it/index.html',
    'languages/ru/index.html',
    'languages/el/index.html',
    'about/index.html',
    'about/method.html',
    'about/teachers.html',
    'about/community.html',
    'about/clubs.html',
    'about/teens.html',
    'placement-quiz.html',
    'privacy.html',
    'login.html',
    '404.html',
    'js/core/engine.js',
    'data/ui/en.json',
    'data/ui/fr.json',
    'data/ui/it.json',
    'data/ui/ru.json',
    'data/ui/el.json',
    'js/placement/strings.js',
    'js/placement/report.js'
];

const BANNED = [
    /Baby level/i,
    /Professor level/i,
    /real adult life/i,
    /adult students/i,
    /Master conjugation/i,
    /🔒 Student Manual/,
    /Manual for students/,
    /high-intensity/i,
    /psychological speaking barrier/i,
    /career confidence/i,
    /conquer official/i,
    /oral diagnostic/i,
    /score optimization/i,
    /idiomatic fluidity/i,
    /Juridical/i,
    /Demands, Rigor/i,
    /psychological and chronological pressure/i,
    /strategic execution/i,
    /Diagnostic Writing Evaluation/i,
    /intensive double sessions/i,
    /lexical density/i,
    /syntactic architecture/i,
    /return on investment/i,
    /cognitive overload/i,
    /competency progress/i,
    /extensive intake analysis/i,
    /lexical corpus/i,
    /communicative benchmarks/i,
    /executive coaching/i,
    /premium customer experiences/i,
    /Methodological rigor/i,
    /rebuttal rhetoric/i,
    /vocal prosody/i,
    /De-escalation templates/i,
    /effortless fluency/i,
    /Zero hesitation/i,
    /Total freedom/i,
    /flawless/i,
    /publishable-grade/i,
    /perfect diplomatic tact/i,
    /1-to-1 coaching/i,
    /1-to-1/,
    /only way to become fluent/i,
    /"Maestro" Pack/i,
    /14 interactive language games/i,
    /before you commit/i,
    /compared notes on methodology/i,
    /special method/i,
    /Genuine learning over monetisation/i,
    /\bexpats?\b/i,
    /Monolingual Immersion/,
    /Our Philosophy/,
    /turning the lesson into a circus/i,
    /hidden discount code/i,
    /same method as our adult/i,
    /CEFR Adaptive Assessment/i,
    /Screening/i,
    /5-Skill Diagnostic/i,
    /Active-Passive/i,
    /Cognition Accelerator/i,
    /near-effortless/i,
    /Masterful/i,
    /productive confidence/i,
    /receptive comprehension/i,
    /bypass internal translation/i,
    /Data Sovereignty/i,
    /Transparent disclosure/i,
    /Third-Party Requests/i,
    /Zero Age Collection/i,
    /behavioral profiling/i,
    /Service Worker Caching/i,
    /Management Console/i,
    /Refresh Audit/i,
    /Data Ownership/i,
    /technical storage/i,
    /Placement Quiz/i,
    /Placement Assessment/i,
    /precise CEFR language level/i,
    /authentication entry point/i,
    /restricted COSYlanguages platform/i,
    /Public Access Notice/i,
    /and the founder/i,
    /Invalid email or password/i,
    /unexpected error occurred/i,
    /Shared Sign-In Entry Point/i,
    /Page Not Found/,
    /Let's get you back to learning/i,
    /online language learning platform/i,
    /Pedagogical Method/i,
    /Bilingual Polish/i,
    /workplace artifacts/i,
    /diplomatic tact/i,
    /professional registers/i,
    /textbook filler/i,
    /possess an intermediate/i,
    /Executive Precision/i,
    /Domain-Specific Fluency/i,
    /Course Selection Compass/i,
    /settlement language coaching/i,
    /fast-track travel readiness/i,
    /personal study style/i,
    /immediate priorities/i,
    /small cohorts/i,
    /cohort classes/i,
    /Personalized Weekly/i,
    /Coaching Formats/i,
    /Cognitive Stamina/i,
    /Neuro-linguistic/i,
    /Anxiety-Reduction/i,
    /Cognitive linguistics/i,
    /Neuroplasticity/i,
    /Near-Native Polish/i,
    /Effortless Rhetoric/i,
    /mental translation/i,
    /passive classroom/i,
    /Error tolerance/i,
    /Chunking method/i,
    /Rhetorical Polish/i,
    /High-Frequency/i,
    /Practical Autonomy/i,
    /Rapid-Immersion/i,
    /zero anxiety/i,
    /panick/i,
    /faux-pas/i,
    /exceptionally fun/i,
    /Roleplays/i,
    /Key Vocabulary & Phrasing/i,
    /Passive-Active Gap/i,
    /automaticity/i,
    /memorizing/i,
    /Zero Worksheets/i,
    /intense conversational workouts/i,
    /rubric criteria/i,
    /Luxury Hospitality/i,
    /fast-track survival/i,
    /off-the-beaten-path/i,
    /bogged down/i,
    /grammar theory/i,
    /executive negotiation/i,
    /unexpected mishaps/i,
    /Expat/i,
    /Social Integration/i,
    /Practical Competencies/i,
    /Bureaucracy/i,
    /Neighborhood/i,
    /Vital Wellbeing/i,
    /Thriving Locally/i,
    /translation coordinators/i,
    /social isolation/i,
    /administrative jargon/i,
    /Pillars of/i,
    /near-native/i,
    /Pedagogical Goal/i,
    /Pedagogical Architecture/i,
    /complete journey/i,
    /exact exam conditions/i,
    /executive presentations/i,
    /pedagogical advisor/i,
    /optimal plan/i,
    /specialized jargon/i,
    /Official Exam Preparation Course/i,
    /Official Certifications Supported/i,
    /Complete CEFR Level Roadmap/i,
    /Grammar Inventory/i,
    /Vocabulary Themes/i,
    /Can-Do Abilities/i,
    /Demands (&amp;|&) Expectations/i,
    /Effective Operational Proficiency/i,
    /targeted rubric drills/i,
    /objective examiner scoring/i,
    /strategic error remediation/i,
    /robust, long-term foundation/i,
    /true A0/i,
    /false-beginner/i,
    /assertively resolve lodging issues/i,
    /authentic untranslated menus/i,
    /Decision Matrix/i,
    /survival phrases/i,
    /full operational independence/i,
    /rhetorical elegance/i,
    /social integration/i,
    /digital translation apps/i,
    /long-term tenancy/i,
    /personalized assignments/i,
    /baseline language level/i
];

test('public copy does not use mastery or level-brand language', () => {
    const hits = [];
    for (const file of COPY_FILES) {
        const source = read(file);
        for (const pattern of BANNED) {
            if (pattern.test(source)) hits.push(`${file}: ${pattern}`);
        }
    }
    assert.deepEqual(hits, []);
});

test('the five UI dictionaries share one key set', () => {
    const langs = ['en', 'fr', 'it', 'ru', 'el'];
    const keys = Object.fromEntries(langs.map((lang) => [lang, Object.keys(JSON.parse(read(`data/ui/${lang}.json`)))]));
    for (const lang of langs.slice(1)) {
        assert.deepEqual(keys[lang].sort(), keys.en.sort(), `${lang} keys differ from en`);
    }
});

test('UI dictionaries contain no vocabulary topic keys', () => {
    const themeUiKeys = new Set(['theme_switched_dark', 'theme_switched_light']);
    for (const file of fs.readdirSync(path.join(root, 'data/ui')).filter((name) => name.endsWith('.json'))) {
        const dictionary = JSON.parse(read(`data/ui/${file}`));
        const stray = Object.keys(dictionary).filter((key) => key.startsWith('theme_') && !themeUiKeys.has(key));
        assert.deepEqual(stray, [], `${file} carries vocabulary topic keys`);
    }
});

test('the French interface-language lock notice is translated', () => {
    const fr = JSON.parse(read('js/i18n/fr.json'));
    assert.match(fr.lang_locked_notice, /verrouillée/);
    assert.match(fr.lang_unlocked_notice, /déverrouillée/);
});
