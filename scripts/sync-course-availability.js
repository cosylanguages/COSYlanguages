#!/usr/bin/env node
/**
 * Renders honest per-course availability from data/course-plan.json.
 *
 * The plan is the canonical COSYplatform declaration of which language/course
 * levels are open. This script turns it into the tables on the course pages, so
 * a page cannot advertise a level that is not in the plan. The rendered markup
 * is committed; `--check` fails when a page drifts from the plan.
 *
 *   node scripts/sync-course-availability.js
 *   node scripts/sync-course-availability.js --check
 */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const PLAN_FILE = path.join(ROOT, 'data', 'course-plan.json');
const LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
const LEVEL_LABELS = { a1: 'A1', a2: 'A2', b1: 'B1', b2: 'B2', c1: 'C1', c2: 'C2' };
const CORE = ['en', 'fr', 'it', 'ru', 'el'];
const ALL = [...CORE, 'de', 'es', 'pt', 'hy', 'ka', 'tt', 'ba', 'cv', 'br'];

const START = '<!-- course-availability:start -->';
const END = '<!-- course-availability:end -->';

const COURSE_PAGES = {
    general: {
        file: 'courses/general.html',
        plan: 'general',
        languages: ALL,
        heading: '🌍 Levels open now',
        intro: 'Only the levels marked ✓ can be started today. A dash means the level is in preparation.',
        caption: 'General course availability by language and CEFR level',
        note: 'German, Spanish and Portuguese have an A1 General course. Armenian, Georgian, Tatar, Bashkir, Chuvash and Breton have no General course yet.'
    },
    spoken: {
        file: 'courses/spoken.html',
        plan: 'spoken',
        anchor: '  <!-- Speaking Competencies Across CEFR Roadmap -->',
        languages: CORE,
        heading: '🗣️ Spoken course availability',
        intro: 'Only the levels marked ✓ are open for conversation lessons today.',
        caption: 'Spoken course availability by language and CEFR level',
        note: 'German, Spanish, Portuguese, Armenian, Georgian, Tatar, Bashkir, Chuvash and Breton are not offered for the Spoken course yet.'
    },
    relocation: {
        file: 'courses/relocation.html',
        plan: null,
        anchor: '  <!-- Languages Offered -->',
        languages: CORE,
        heading: '🏡 Relocation course availability',
        intro: 'The relocation course is designed for the five core languages, but no group is open yet.',
        caption: 'Relocation course availability by language and CEFR level',
        note: 'No relocation level is open for enrolment yet. Join the waiting list and we will contact you when a group opens.'
    },
    'exam-preparation': {
        file: 'courses/exam-preparation.html',
        plan: 'exam',
        anchor: '  <!-- Supported Exam Suites -->',
        languages: CORE,
        heading: '📝 Exam preparation availability',
        intro: 'Only the levels marked ✓ are open for exam preparation teaching today. The exam guides below cover more levels than we currently teach.',
        caption: 'Exam preparation availability by language and CEFR level',
        note: 'English and French are open from B1 to C2. Italian, Russian and Greek are in preparation; their guides below are reference material.'
    },
    professional: {
        file: 'courses/professional.html',
        plan: 'professional',
        anchor: '  <!-- Languages & Formats -->',
        languages: CORE,
        heading: '💼 Professional course availability',
        intro: 'Only the levels marked ✓ are open for professional teaching today.',
        caption: 'Professional course availability by language and CEFR level',
        note: 'English and French are open from B1 to C2. Italian, Russian and Greek are in preparation.'
    },
    travelling: {
        file: 'courses/travelling.html',
        plan: 'travelling',
        anchor: '  <!-- Languages Offered -->',
        languages: CORE,
        heading: '✈️ Travelling course availability',
        intro: 'Only the levels marked ✓ are open for travel lessons today.',
        caption: 'Travelling course availability by language and CEFR level',
        note: 'English and French are open from A1 to B1. Italian, Russian and Greek are in preparation.'
    }
};

const INDEX_COURSES = [
    { label: 'General', plan: 'general' },
    { label: 'Spoken', plan: 'spoken' },
    { label: 'Exam preparation', plan: 'exam' },
    { label: 'Professional', plan: 'professional' },
    { label: 'Travelling', plan: 'travelling' },
    { label: 'Relocation', plan: null }
];

const INDEX_LANGUAGES = ['en', 'fr', 'it', 'ru', 'el', 'de', 'es', 'pt'];

function loadPlan() {
    return JSON.parse(fs.readFileSync(PLAN_FILE, 'utf8'));
}

function loadLanguages() {
    const sandbox = {
        window: {},
        localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
        console
    };
    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'data', 'languages.js'), 'utf8'), sandbox);
    const taught = sandbox.window.COSY_LANGUAGES || [];
    const upcoming = sandbox.window.COSY_UPCOMING_LANGUAGES || [];
    const byCode = new Map();
    for (const language of [...taught, ...upcoming]) {
        byCode.set(language.code, { code: language.code, name: language.name });
    }
    return byCode;
}

function levelsFor(plan, lang, course) {
    if (!course) return [];
    const declared = plan.courses[`${lang}/${course}`] || [];
    return LEVELS.filter(level => declared.includes(level));
}

function rangePart(first, last) {
    return first === last
        ? LEVEL_LABELS[LEVELS[first]]
        : `${LEVEL_LABELS[LEVELS[first]]} → ${LEVEL_LABELS[LEVELS[last]]}`;
}

function formatRange(levels) {
    const indexes = [...new Set(levels)]
        .map(level => LEVELS.indexOf(level))
        .filter(index => index >= 0)
        .sort((a, b) => a - b);
    if (!indexes.length) return '';
    const parts = [];
    let first = indexes[0];
    let previous = indexes[0];
    for (const index of indexes.slice(1)) {
        if (index === previous + 1) {
            previous = index;
            continue;
        }
        parts.push(rangePart(first, previous));
        first = index;
        previous = index;
    }
    parts.push(rangePart(first, previous));
    return parts.join(' · ');
}

function statusFor(levels) {
    if (levels.length === LEVELS.length) return 'Open now';
    if (levels.length) return 'Partly open';
    return 'In preparation';
}

function escapeHtml(value) {
    return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

function levelCell(level, open) {
    const mark = open ? '✓' : '—';
    const label = open ? 'Available' : 'Not yet available';
    return `<td class="availability-cell ${open ? 'is-open' : 'is-closed'}"><span aria-hidden="true">${mark}</span><span class="visually-hidden">${label}</span></td>`;
}

function renderCourseSection(key) {
    const config = COURSE_PAGES[key];
    if (!config) throw new Error(`Unknown course page: ${key}`);
    const plan = loadPlan();
    const languages = loadLanguages();
    const rows = config.languages.map(code => {
        const language = languages.get(code) || { code, name: code.toUpperCase() };
        const levels = levelsFor(plan, code, config.plan);
        const cells = LEVELS.map(level => levelCell(level, levels.includes(level))).join('\n          ');
        return `        <tr>
          <th scope="row">${escapeHtml(language.name)}</th>
          ${cells}
          <td class="availability-status ${levels.length ? 'is-open' : 'is-preparing'}">${statusFor(levels)}</td>
        </tr>`;
    }).join('\n');
    return `<section class="course-section level-coverage availability-section" id="level-coverage">
  <h2>${config.heading}</h2>
  <p style="color: var(--ink-soft); line-height: 1.6;">${config.intro}</p>
  <div class="level-coverage-scroll">
    <table class="level-coverage-table availability-matrix">
      <caption class="visually-hidden">${config.caption}</caption>
      <thead>
        <tr><th scope="col">Language</th>${LEVELS.map(level => `<th scope="col">${LEVEL_LABELS[level]}</th>`).join('')}<th scope="col">Status</th></tr>
      </thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </div>
  <p class="availability-note">${config.note}</p>
</section>`;
}

function renderIndexSection() {
    const plan = loadPlan();
    const languages = loadLanguages();
    const rows = INDEX_LANGUAGES.map(code => {
        const language = languages.get(code) || { code, name: code.toUpperCase() };
        const cells = INDEX_COURSES.map(course => {
            const levels = levelsFor(plan, code, course.plan);
            if (!levels.length) {
                return '<td class="availability-cell is-closed"><span aria-hidden="true">—</span><span class="visually-hidden">In preparation</span></td>';
            }
            return `<td class="availability-cell is-open">${formatRange(levels)}</td>`;
        }).join('');
        return `        <tr><th scope="row">${escapeHtml(language.name)}</th>${cells}</tr>`;
    }).join('\n');
    return `<section class="course-section level-coverage availability-section" id="level-coverage">
  <h2>🌍 Course availability at a glance</h2>
  <p style="color: var(--ink-soft); line-height: 1.6;">Only the combinations shown can be started today. A dash means the course or level is in preparation.</p>
  <div class="level-coverage-scroll">
    <table class="level-coverage-table availability-matrix">
      <caption class="visually-hidden">Course availability by language and course</caption>
      <thead>
        <tr><th scope="col">Language</th>${INDEX_COURSES.map(course => `<th scope="col">${course.label}</th>`).join('')}</tr>
      </thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </div>
  <p class="availability-note">German, Spanish and Portuguese have a General A1 course. Armenian, Georgian, Tatar, Bashkir, Chuvash and Breton have no course yet. Relocation is designed for the five core languages but no group is open yet.</p>
</section>`;
}

function inject(source, html, config) {
    if (source.includes(START) && source.includes(END)) {
        return source.replace(new RegExp(`${START}[\\s\\S]*?${END}`), `${START}\n${html}\n${END}`);
    }
    const section = /<section[^>]*id="level-coverage"[\s\S]*?<\/section>/;
    if (config.replaceSection && section.test(source)) {
        return source.replace(section, `${START}\n${html}\n${END}`);
    }
    if (config.anchor && source.includes(config.anchor)) {
        return source.replace(config.anchor, `${START}\n${html}\n${END}\n\n${config.anchor}`);
    }
    throw new Error(`No course-availability insertion point in ${config.file}`);
}

function main() {
    const check = process.argv.includes('--check');
    const drift = [];
    for (const [key, config] of Object.entries(COURSE_PAGES)) {
        const file = path.join(ROOT, config.file);
        const source = fs.readFileSync(file, 'utf8');
        const html = renderCourseSection(key);
        const next = inject(source, html, { ...config, replaceSection: key === 'general' });
        if (next === source) continue;
        drift.push(config.file);
        if (!check) fs.writeFileSync(file, next, 'utf8');
    }
    const indexConfig = { file: 'courses/index.html', replaceSection: true };
    const indexPath = path.join(ROOT, indexConfig.file);
    const indexSource = fs.readFileSync(indexPath, 'utf8');
    const indexNext = inject(indexSource, renderIndexSection(), indexConfig);
    if (indexNext !== indexSource) {
        drift.push(indexConfig.file);
        if (!check) fs.writeFileSync(indexPath, indexNext, 'utf8');
    }
    if (check && drift.length) {
        console.error(`course availability out of sync in ${drift.length} page(s):\n  ${drift.join('\n  ')}`);
        console.error('\nRun: node scripts/sync-course-availability.js');
        process.exit(1);
    }
    console.log(`${check ? 'checked' : 'synced'} ${Object.keys(COURSE_PAGES).length + 1} page(s), ${drift.length} changed`);
}

module.exports = {
    LEVELS,
    LEVEL_LABELS,
    COURSE_PAGES,
    INDEX_COURSES,
    INDEX_LANGUAGES,
    loadPlan,
    loadLanguages,
    levelsFor,
    formatRange,
    statusFor,
    renderCourseSection,
    renderIndexSection,
    inject
};

if (require.main === module) main();
