/**
 * tests/daily-strip.test.js
 * Unit and integration tests for Daily Strip and COSYpractice collaboration.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function setupTestEnvironment(extraGlobals = {}) {
    const storage = new Map();
    const fakeLocalStorage = {
        getItem: (k) => storage.has(k) ? storage.get(k) : null,
        setItem: (k, v) => storage.set(k, String(v)),
        removeItem: (k) => storage.delete(k),
        clear: () => storage.clear()
    };

    const listeners = {};
    const fakeWindow = {
        localStorage: fakeLocalStorage,
        sessionStorage: fakeLocalStorage,
        addEventListener: (event, handler) => {
            if (!listeners[event]) listeners[event] = [];
            listeners[event].push(handler);
        },
        dispatchEvent: (event) => {
            const list = listeners[event.type] || [];
            list.forEach(h => h(event));
            return true;
        },
        CustomEvent: function(type, params) {
            return { type, detail: params?.detail };
        },
        URL: URL,
        COSY_DAILY_SPEAKING: {
            'en': { 'a1': [{ prompt: 'Say hello in English', translation: 'Привет' }] }
        },
        COSY_DAILY_WRITING: {},
        COSY_DAILY_FACTS: {},
        COSY_DAILY_IDIOMS: {}
    };

    const fakeDocument = {
        readyState: 'complete',
        querySelectorAll: () => [],
        addEventListener: () => {},
        dispatchEvent: fakeWindow.dispatchEvent
    };

    const context = {
        window: fakeWindow,
        document: fakeDocument,
        localStorage: fakeLocalStorage,
        sessionStorage: fakeLocalStorage,
        URL: URL,
        CustomEvent: fakeWindow.CustomEvent,
        Date: Date,
        Math: Math,
        console: console,
        ...extraGlobals
    };
    fakeWindow.window = fakeWindow;
    fakeWindow.document = fakeDocument;

    vm.createContext(context);
    const code = fs.readFileSync(path.join(__dirname, '../js/daily-strip.js'), 'utf8');
    vm.runInContext(code, context);

    return {
        context,
        storage,
        helpers: context.window.COSY_DailyStrip_Helpers,
        Component: context.window.COSY_DailyStrip
    };
}

test('Daily Strip & COSYpractice Collaboration Suite', async (t) => {

    await t.test('1. The generic Practice Hub deep link is gone', () => {
        const { helpers } = setupTestEnvironment();
        assert.equal(helpers.buildPracticeUrl, undefined, 'buildPracticeUrl was removed with the hub link');
    });

    await t.test('2. Streak synchronization across cosy-streak and practice_streak', () => {
        const { helpers, storage } = setupTestEnvironment();

        // Initially zero
        assert.equal(helpers.getUnifiedStreak(), 0);

        // When practice_streak is updated by COSYpractice to 5
        storage.set('practice_streak', '5');
        assert.equal(helpers.getUnifiedStreak(), 5);

        // When cosy-streak was higher (e.g. 7)
        storage.set('cosy-streak', '7');
        assert.equal(helpers.getUnifiedStreak(), 7);
    });

    await t.test('3. Unified points helper compatibility with cosy_total_points', () => {
        const { helpers, storage } = setupTestEnvironment();

        assert.equal(helpers.getUnifiedPoints(), 0);
        storage.set('cosy_total_points', '150');
        assert.equal(helpers.getUnifiedPoints(), 150);
    });

    await t.test('4. Marking daily practice done preserves day streak without adding XP', async () => {
        const { storage, Component, helpers } = setupTestEnvironment();

        const fakeNode = {
            addEventListener: () => {},
            classList: { add: () => {}, remove: () => {} },
            setAttribute: () => {},
            removeAttribute: () => {},
            querySelectorAll: () => [],
            querySelector: () => null
        };

        let renderedHTML = '';
        const element = {
            classList: { add: () => {} },
            getAttribute: () => 'en',
            set innerHTML(html) {
                renderedHTML = html;
            },
            get innerHTML() {
                return renderedHTML;
            },
            querySelector: () => fakeNode,
            querySelectorAll: () => []
        };

        const comp = new Component(element);
        // Wait for async init
        await new Promise(r => setTimeout(r, 20));

        const todayStr = helpers.getTodayKey();
        const yesterdayStr = helpers.getYesterdayKey();

        // Simulate continuing yesterday's streak of 3 days
        storage.set('cosy-streak', '3');
        storage.set('practice_streak', '3');
        storage.set('cosy-last-practice', yesterdayStr);
        storage.set('cosy_total_points', '100');

        comp.handleMarkDone();

        // Day streak should increment to 4
        assert.equal(storage.get('cosy-streak'), '4');
        assert.equal(storage.get('practice_streak'), '4');
        assert.equal(storage.get('cosy-last-practice'), todayStr);

        // Points should remain unchanged (no XP awarded in daily practice)
        assert.equal(storage.get('cosy_total_points'), '100');
    });

    await t.test('5. Rendered daily practice shell does not contain XP elements or text', async () => {
        const { Component } = setupTestEnvironment();
        let renderedHTML = '';
        const fakeNode = {
            addEventListener: () => {},
            classList: { add: () => {}, remove: () => {} },
            setAttribute: () => {},
            removeAttribute: () => {},
            querySelectorAll: () => [],
            querySelector: () => null
        };
        const element = {
            classList: { add: () => {} },
            getAttribute: () => 'en',
            set innerHTML(html) {
                renderedHTML = html;
            },
            get innerHTML() {
                return renderedHTML;
            },
            querySelector: () => fakeNode,
            querySelectorAll: () => []
        };

        const comp = new Component(element);
        await new Promise(r => setTimeout(r, 20));

        // Ensure no XP badge or mention in daily strip markup
        assert.ok(!renderedHTML.includes('XP'), 'Daily practice shell should not contain any XP references');
        assert.ok(!renderedHTML.includes('daily-strip-points-badge'), 'Points badge should not be present');
        assert.ok(!renderedHTML.includes('daily-strip-challenge-xp'), 'Challenge XP pill should not be present');
        assert.ok(!renderedHTML.includes('daily-strip-challenge-pill'), 'Daily Challenge pill should not be present');
        assert.ok(!renderedHTML.includes('COSYpractice Daily Challenge'), 'Challenge topic should not be present');
        assert.ok(renderedHTML.includes('day streak'), 'Day streak display should be preserved');
        assert.ok(renderedHTML.includes('Mark done today'), 'Done button should have clean text without XP');
    });

    await t.test('5b. The strip renders no outbound owner buttons', () => {
        const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'daily-strip.js'), 'utf8');
        assert.ok(!source.includes('daily-strip-practice-link'), 'no owner link markup');
        assert.ok(!source.includes('strip_open_'), 'no owner link labels');
        assert.ok(!source.includes('ownerLink'), 'no owner link helper');
    });

    await t.test('6. Today completion check recognises both cosy-last-practice and dc_last_completed', () => {
        const { helpers, storage } = setupTestEnvironment();
        const todayStr = helpers.getTodayKey();

        assert.equal(helpers.isPracticeDoneToday(), false);

        // Completed via COSYpractice Daily Challenge
        storage.set('dc_last_completed', todayStr);
        assert.equal(helpers.isPracticeDoneToday(), true);

        // Or completed via COSYlanguages strip
        storage.delete('dc_last_completed');
        storage.set('cosy-last-practice', todayStr);
        assert.equal(helpers.isPracticeDoneToday(), true);
    });

    await t.test('7. COSYpractice 7-day schedule mapping coverage', () => {
        const { helpers } = setupTestEnvironment();
        const schedule = helpers.DAILY_SCHEDULE;

        // Verify all 7 days have corresponding categories matching COSYpractice
        for (let day = 0; day <= 6; day++) {
            assert.ok(schedule[day], `Day ${day} should be defined in schedule`);
            assert.ok(['speaking', 'writing', 'grammar', 'vocabulary'].includes(schedule[day].cat));
            assert.ok(schedule[day].label && schedule[day].label.length > 0);
            assert.ok(schedule[day].icon);
        }

        const todaySchedule = helpers.getTodaySchedule();
        assert.ok(todaySchedule);
        assert.ok(todaySchedule.label);
    });
});

test('Daily Strip dictionary-backed idiom calendar', async (t) => {
    const day = {
        A2: { id: 'en:a:idiom', word: 'On cloud nine', definition: 'Extremely happy', example: 'She was on cloud nine.' },
        B1: { id: 'en:b:idiom', word: 'Piece of cake', definition: 'Very easy', example: 'The test was a piece of cake.', literal_meaning: 'A slice of cake' },
        C1: { id: 'en:c:idiom', word: 'Bone of contention', definition: 'A subject of dispute', example: 'Money is a bone of contention.' }
    };

    await t.test('each level band maps to its own calendar level; legacy pairs migrate down', () => {
        const { helpers } = setupTestEnvironment();
        const pref = helpers.calendarLevelPreference;
        assert.deepEqual(Array.from(pref('a1', 10)), ['A2'], 'idioms start at A2');
        assert.deepEqual(Array.from(pref('a2', 11)), ['A2']);
        assert.deepEqual(Array.from(pref('b1', 10)), ['B1']);
        assert.deepEqual(Array.from(pref('b2', 11)), ['B2']);
        assert.deepEqual(Array.from(pref('c1', 10)), ['C1']);
        assert.deepEqual(Array.from(pref('c2', 11)), ['C2']);
        assert.deepEqual(Array.from(pref('b1-b2', 10)), ['B1'], 'old stored pair becomes B1');
        assert.deepEqual(Array.from(pref('c1-c2', 10)), ['C1'], 'old stored pair becomes C1');
    });

    await t.test('pickCalendarCard prefers the band, else the nearest available level, else null', () => {
        const { helpers } = setupTestEnvironment();
        const pick = helpers.pickCalendarCard;
        assert.equal(pick(day, 'a2', 10).level, 'A2');
        assert.equal(pick(day, 'b1', 10).level, 'B1');
        // B2 is absent: falls to the nearest published level, B1
        assert.equal(pick(day, 'b2', 11).level, 'B1');
        assert.equal(pick(day, 'c1', 10).card.word, 'Bone of contention');
        // C2 is absent: falls to the nearest published level, C1
        assert.equal(pick(day, 'c2', 10).card.word, 'Bone of contention');
        // language with only A2 and B1 (e.g. Italian) and C2 selected: nearest is B1
        assert.equal(pick({ A2: day.A2, B1: day.B1 }, 'c2', 10).level, 'B1');
        assert.equal(pick({}, 'a2', 10), null);
        assert.equal(pick(null, 'a2', 10), null);
    });

    await t.test('fetchCalendarDay returns the day, caches the month, and retries a missing calendar', async () => {
        const calls = [];
        const fakeFetch = async (url) => {
            calls.push(url);
            if (url.includes('/en/calendar/idiom/2026-11.json')) {
                return { ok: true, json: async () => ({ month: '2026-11', days: { '2026-11-10': day } }) };
            }
            return { ok: false, status: 404 };
        };
        const { helpers, storage } = setupTestEnvironment({ fetch: fakeFetch });

        const got = await helpers.fetchCalendarDay('en', 'idiom', '2026-11-10');
        assert.equal(got.B1.word, 'Piece of cake');
        assert.ok(calls[0].endsWith('/COSYdictionary/daily/en/calendar/idiom/2026-11.json'));
        await helpers.fetchCalendarDay('en', 'idiom', '2026-11-11');
        assert.equal(calls.length, 1, 'second call for the same month must hit the session cache');

        assert.equal(await helpers.fetchCalendarDay('el', 'idiom', '2026-11-10'), null);
        assert.equal(await helpers.fetchCalendarDay('el', 'idiom', '2026-11-10'), null);
        assert.equal(calls.length, 2, 'a 404 is not re-requested on the same page');
        assert.equal(storage.has('cosy_daily_cal_el_idiom_2026-11'), false,
            'a missing calendar is not persisted, so a reload can retry it');
        assert.equal(await helpers.fetchCalendarDay('en', 'idiom', '2030-01-01'), null);

        // A {missing:true} entry cached by an older version must heal when the file exists.
        const retryCalls = [];
        const retry = setupTestEnvironment({
            fetch: async (url) => {
                retryCalls.push(url);
                return { ok: true, json: async () => ({ month: '2026-11', days: { '2026-11-10': day } }) };
            }
        });
        retry.storage.set('cosy_daily_cal_el_idiom_2026-11', JSON.stringify({ missing: true }));
        const healed = await retry.helpers.fetchCalendarDay('el', 'idiom', '2026-11-10');
        assert.equal(healed.B1.word, 'Piece of cake');
        assert.equal(retryCalls.length, 1, 'a stale missing entry is refetched');
    });

    await t.test('a calendar card renders its definition, literal meaning and example', () => {
        const { helpers } = setupTestEnvironment();
        const item = helpers.parseDailyItem({
            idiom: 'Piece of cake', definition: 'Very easy', example: 'The test was a piece of cake.',
            literal_meaning: 'A slice of cake', level: 'B1'
        });
        assert.equal(item.text, 'Piece of cake');
        assert.equal(item.definition, 'Very easy');
        assert.equal(item.translation, '', 'the definition is shown by default, not hidden as a translation');
        assert.match(item.meta, /^Literally: "A slice of cake" • Example: "The test was a piece of cake\."$/);
    });
});

test('Daily Strip CEFR level task differentiation', async (t) => {
    await t.test('tasks differ meaningfully across all six CEFR levels', () => {
        const { helpers } = setupTestEnvironment();
        const levels = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];

        for (const cat of ['speaking', 'writing']) {
            const promptsByLevel = levels.map(lvl => {
                const list = helpers.getLocalFallback('en', cat, lvl, 1);
                const picked = helpers.pickItemForLevel(list, lvl, 1);
                return picked.prompt;
            });

            const uniquePrompts = new Set(promptsByLevel);
            assert.equal(uniquePrompts.size, 6, `All 6 CEFR levels must yield different ${cat} tasks`);
        }
    });

    await t.test('pickItemForLevel correctly filters items by CEFR level', () => {
        const { helpers } = setupTestEnvironment();
        const items = [
            { prompt: 'Starter task', level: 'A1' },
            { prompt: 'Elementary task', level: 'A2' },
            { prompt: 'Lower intermediate task', level: 'B1' },
            { prompt: 'Upper intermediate task', level: 'B2' },
            { prompt: 'Advanced task', level: 'C1' },
            { prompt: 'Proficient task', level: 'C2' }
        ];

        assert.equal(helpers.pickItemForLevel(items, 'a1', 0).prompt, 'Starter task');
        assert.equal(helpers.pickItemForLevel(items, 'a2', 0).prompt, 'Elementary task');
        assert.equal(helpers.pickItemForLevel(items, 'b1', 0).prompt, 'Lower intermediate task');
        assert.equal(helpers.pickItemForLevel(items, 'b2', 0).prompt, 'Upper intermediate task');
        assert.equal(helpers.pickItemForLevel(items, 'c1', 0).prompt, 'Advanced task');
        assert.equal(helpers.pickItemForLevel(items, 'c2', 0).prompt, 'Proficient task');

        // B1 and B2 are separate levels. An old range tag no longer serves both.
        const separate = [
            { prompt: 'B1 task', level: 'B1' },
            { prompt: 'B2 task', level: 'B2' }
        ];
        assert.equal(helpers.pickItemForLevel(separate, 'b1', 0).prompt, 'B1 task');
        assert.equal(helpers.pickItemForLevel(separate, 'b2', 0).prompt, 'B2 task');
        assert.equal(helpers.levelInBand('B1-B2', 'b1'), false);
        assert.equal(helpers.levelInBand('B1-B2', 'b2'), false);
        assert.equal(helpers.levelInBand('C1-C2', 'c1'), false);
        assert.equal(helpers.levelInBand('C1-C2', 'c2'), false);

        // A track filter is strict. General practice at A1 must never fall back to an exam card.
        const examOnly = [{ prompt: 'A1 exam task', level: 'A1', track: 'exam' }];
        assert.equal(helpers.pickItemForLevel(examOnly, 'a1', 0, 'general'), null);
    });
});

test('Daily Strip word-of-the-day slot and configurable tabs', async (t) => {
    const frDay = {
        A1: { id: 'fr:orage:noun', word: 'orage', pos: 'noun', article: "l'", gender: 'masculine', transcription: '/ɔ.ʁaʒ/',
              definition: 'Perturbation avec de la pluie et du tonnerre.', example: "Un grand orage a éclaté cette nuit.", emoji: '⛈️' },
        A2: { id: 'fr:gare:noun', word: 'gare', pos: 'noun', article: 'la', definition: "Bâtiment où s'arrêtent les trains.", example: 'Le train arrive à la gare.' }
    };

    await t.test('word level bands: each of the six levels is separate', () => {
        const { helpers } = setupTestEnvironment();
        const pref = (lvl, d) => Array.from(helpers.calendarLevelPreference(lvl, d, 'word'));
        assert.deepEqual(pref('a1', 10), ['A1']);
        assert.deepEqual(pref('a2', 10), ['A2']);
        assert.deepEqual(pref('b1', 11), ['B1']);
        assert.deepEqual(pref('b2', 11), ['B2']);
        assert.deepEqual(pref('c1', 10), ['C1']);
        assert.deepEqual(pref('c2', 10), ['C2']);
        // idioms are unchanged: they start at A2
        assert.deepEqual(Array.from(helpers.calendarLevelPreference('a1', 10, 'idiom')), ['A2']);
        assert.deepEqual(Array.from(helpers.calendarLevelPreference('a1', 10)), ['A2']);
    });

    await t.test('word pick falls back to the other half of the band, then the nearest published level', () => {
        const { helpers } = setupTestEnvironment();
        // French publishes A1 and A2 only. A1 preferred on odd days but absent: A1.
        assert.equal(helpers.pickCalendarCard(frDay, 'a1', 11, 'word').level, 'A1');
        assert.equal(helpers.pickCalendarCard(frDay, 'a2', 10, 'word').level, 'A2');
        // B2 is not published: nearest to B2 among A1 and A2 is A2
        assert.equal(helpers.pickCalendarCard(frDay, 'b2', 10, 'word').level, 'A2');
    });

    await t.test('a word card becomes an item with article, part of speech, IPA and emoji', () => {
        const { helpers } = setupTestEnvironment();
        const item = helpers.parseDailyItem(helpers.calendarCardToItem({ level: 'A1', card: frDay.A1 }, 'word'));
        assert.equal(item.text, "l'orage", 'no space after an elided article');
        assert.equal(item.definition, 'Perturbation avec de la pluie et du tonnerre.');
        assert.equal(item.emoji, '⛈️');
        assert.equal(item.fromCalendar, true);
        assert.equal(item.meta, 'noun • /ɔ.ʁaʒ/ • Example: "Un grand orage a éclaté cette nuit."');
        const gare = helpers.parseDailyItem(helpers.calendarCardToItem({ level: 'A2', card: frDay.A2 }, 'word'));
        assert.equal(gare.text, 'la gare');
        assert.equal(gare.meta, 'noun • Example: "Le train arrive à la gare."');
        assert.equal(gare.emoji, '');
    });

    await t.test('data-slots, data-title and data-compact configure a rendered strip', async () => {
        const urls = [];
        const todayKey = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
        const fakeFetch = async (url) => {
            urls.push(url);
            if (url.includes('/fr/calendar/word/')) return { ok: true, json: async () => ({ days: { [todayKey]: frDay } }) };
            return { ok: false, status: 404 };
        };
        const { Component } = setupTestEnvironment({ fetch: fakeFetch });
        const nodes = {};
        const makeNode = () => ({
            html: '', attrs: {}, addEventListener() {}, classList: { add() {}, remove() {} },
            setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [],
            set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; }
        });
        let shell = '';
        const attrs = { 'data-lang': 'fr', 'data-slots': 'word, phrasal-verb, nonsense', 'data-compact': 'true', 'data-title': 'Daily vocabulary' };
        const element = {
            classList: { add() {} },
            getAttribute: (k) => (k in attrs ? attrs[k] : null),
            setAttribute: (k, v) => { attrs[k] = v; },
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()),
            querySelectorAll: () => []
        };
        const comp = new Component(element);
        await new Promise(r => setTimeout(r, 30));

        assert.ok(shell.includes('Daily vocabulary'), 'custom title');
        assert.ok(shell.includes('Word of the Day') && shell.includes('Phrasal Verb of the Day'), 'requested tabs');
        assert.ok(!shell.includes('Speaking prompt') && !shell.includes('Fun fact') && !shell.includes('nonsense'), 'unrequested tabs are absent');
        assert.ok(!shell.includes('Mark done today') && !shell.includes('day streak'), 'compact hides the Practice widgets');
        assert.equal(comp.activeTab, 'word', 'first requested tab is active');

        const wordPanel = nodes[`#${comp.uniqueId}_panel_word`];
        assert.ok(wordPanel, 'word panel rendered');
        assert.ok(wordPanel.html.includes("l'orage"), 'article + word');
        assert.ok(wordPanel.html.includes('daily-strip-icon'), 'line icon shown');
        assert.ok(wordPanel.html.includes('<svg'), 'icon is inline SVG, not an emoji glyph');
        assert.ok(wordPanel.html.includes('daily-strip-definition'), 'definition visible by default');
        assert.ok(wordPanel.html.includes('data-level="a1"'), 'level bar offered for calendar cards');
        assert.ok(urls.some(u => u.endsWith('/COSYdictionary/daily/fr/calendar/word/' + todayKey.slice(0, 7) + '.json')));

        urls.length = 0;
        await comp.setLang('it');
        assert.equal(attrs['data-lang'], 'it');
        assert.ok(urls.some(u => u.includes('/it/calendar/word/')), 'setLang reloads from the new language');
    });

    await t.test('noun and adjective cards keep the word shape', () => {
        const { helpers } = setupTestEnvironment();
        const noun = helpers.parseDailyItem(helpers.calendarCardToItem({ level: 'A1', card: frDay.A1 }, 'noun'));
        assert.equal(noun.text, "l'orage", 'noun keeps the article');
        assert.equal(noun.raw.pos, 'noun');
        assert.ok(noun.meta.includes('noun'), 'part of speech in the meta line');
        const adjective = { id: 'fr:grand:adjective', word: 'grand', pos: 'adjective', definition: 'Qui a une grande taille.', example: 'Un grand arbre pousse ici.' };
        const adj = helpers.parseDailyItem(helpers.calendarCardToItem({ level: 'A2', card: adjective }, 'adjective'));
        assert.equal(adj.text, 'grand');
        assert.equal(adj.raw.pos, 'adjective');
        assert.ok(adj.meta.includes('adjective'), 'part of speech in the meta line');
        assert.deepEqual(Array.from(helpers.calendarLevelPreference('a1', 10, 'noun')), ['A1']);
        assert.deepEqual(Array.from(helpers.calendarLevelPreference('b2', 10, 'adjective')), ['B2']);
    });

    await t.test('a strip can mount noun, adjective, verb and idiom tabs', async () => {
        const todayKey = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
        const urls = [];
        const fakeFetch = async (url) => {
            urls.push(url);
            if (url.includes('/fr/calendar/noun/')) return { ok: true, json: async () => ({ days: { [todayKey]: { A1: frDay.A1, A2: frDay.A2 } } }) };
            if (url.includes('/fr/calendar/adjective/')) return { ok: true, json: async () => ({ days: { [todayKey]: { A2: { id: 'fr:grand:adjective', word: 'grand', pos: 'adjective', definition: 'Qui a une grande taille.', example: 'Un grand arbre pousse ici.' } } } }) };
            return { ok: false, status: 404 };
        };
        const { Component } = setupTestEnvironment({ fetch: fakeFetch });
        const nodes = {};
        const makeNode = () => ({
            html: '', attrs: {}, addEventListener() {}, classList: { add() {}, remove() {} },
            setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [],
            set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; }
        });
        let shell = '';
        const attrs = { 'data-lang': 'fr', 'data-slots': 'noun,adjective,verb,idiom', 'data-compact': 'true' };
        const element = {
            classList: { add() {} },
            getAttribute: (k) => (k in attrs ? attrs[k] : null),
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()),
            querySelectorAll: () => []
        };
        const comp = new Component(element);
        await new Promise(r => setTimeout(r, 30));

        for (const label of ['Noun of the Day', 'Adjective of the Day', 'Verb of the Day', 'Idiom of the Day']) {
            assert.ok(shell.includes(label), `${label} tab`);
        }
        assert.ok(!shell.includes('Word of the Day'), 'the generic word tab is not mounted');
        assert.ok(urls.some(u => u.includes('/fr/calendar/noun/')), 'noun calendar fetched');
        assert.ok(urls.some(u => u.includes('/fr/calendar/adjective/')), 'adjective calendar fetched');
        assert.equal(comp.activeTab, 'noun');
        assert.ok(nodes[`#${comp.uniqueId}_panel_noun`].html.includes("l'orage"));
    });

    await t.test('a vocabulary card shows its derivatives, antonyms and synonyms', () => {
        const card = {
            id: 'en:immunity:noun', word: 'immunity', pos: 'noun',
            definition: 'The ability to resist an infection.',
            example: 'Vaccination builds immunity against the virus.',
            derivatives: ['immune (adjective)', 'immunize (verb)'],
            antonyms: ['susceptibility'],
            synonyms: ['resistance', 'protection']
        };
        const { helpers } = setupTestEnvironment();
        const item = helpers.parseDailyItem(helpers.calendarCardToItem({ level: 'B1', card }, 'noun'));
        assert.equal(item.meta, 'noun • Derivatives: immune (adjective), immunize (verb) • Antonyms: susceptibility • Synonyms: resistance, protection • Example: "Vaccination builds immunity against the virus."');
    });

    await t.test('card metadata is split into facts, details and an example', () => {
        const card = {
            id: 'fr:solipsisme:noun', word: 'solipsisme', pos: 'noun',
            definition: 'La théorie philosophique selon laquelle seule la conscience individuelle existe certainement.',
            transcription: '/sɔ.lip.sism/',
            derivatives: ['solipsiste (adjective)'],
            synonyms: ['subjectivisme extrême', 'égocentrisme ontologique'],
            example: "Le solipsisme est une position extrême de l'idéalisme subjectif."
        };
        const { helpers } = setupTestEnvironment();
        const parts = helpers.buildMetaParts(helpers.calendarCardToItem({ level: 'C2', card }, 'noun'));
        assert.deepEqual(Array.from(parts.facts, f => f.value), ['noun', '/sɔ.lip.sism/']);
        assert.deepEqual(Array.from(parts.details, d => d.label), ['Derivatives', 'Synonyms']);
        assert.equal(parts.details[1].value, 'subjectivisme extrême, égocentrisme ontologique');
        assert.equal(parts.example, "Le solipsisme est une position extrême de l'idéalisme subjectif.");
    });
});

test('Daily Strip reads each daily file from its single owner', async (t) => {
    const HUB = 'https://cosylanguages.github.io/COSYlanguages/data/daily/';

    await t.test('sources: speaking, writing and facts all come from this gateway', () => {
        const { helpers } = setupTestEnvironment();
        const src = helpers.DAILY_SOURCES;
        assert.deepEqual(Array.from(src.speaking), [HUB]);
        assert.deepEqual(Array.from(src.writing), [HUB]);
        assert.deepEqual(Array.from(src.facts), [HUB]);
        assert.equal(src.idioms, undefined, 'idioms live in COSYdictionary, not here');
    });

    await t.test('journaling is fetched from this gateway, not COSYpractice', async () => {
        const calls = [];
        const journal = [{ id: 'en:writing:jA101', prompt: 'Journal: today', level: 'A1', track: 'journal' }];
        const { helpers } = setupTestEnvironment({
            fetch: async (url) => {
                calls.push(url);
                return { ok: true, json: async () => journal };
            }
        });
        assert.deepEqual(await helpers.fetchJournalData('en'), journal);
        assert.deepEqual(calls, [HUB + 'en/journal.json']);
        await helpers.fetchJournalData('en');
        assert.equal(calls.length, 1, 'journal data is cached for the session');
    });

    await t.test('a successful read is cached and the tab id maps to its file', async () => {
        const calls = [];
        const fakeFetch = async (url) => {
            calls.push(url);
            return { ok: true, json: async () => [{ id: 'x', prompt: 'from ' + url }] };
        };
        const { helpers } = setupTestEnvironment({ fetch: fakeFetch });
        const got = await helpers.fetchCategoryData('de', 'speaking');
        assert.equal(got[0].prompt, 'from ' + HUB + 'de/speaking.json');
        assert.deepEqual(calls, [HUB + 'de/speaking.json']);
        await helpers.fetchCategoryData('de', 'speaking');
        assert.equal(calls.length, 1, 'second call uses the session cache');
        await helpers.fetchCategoryData('de', 'fact');
        assert.equal(calls[1], HUB + 'de/facts.json', 'the strip tab id "fact" maps to facts.json on the hub');
    });

    await t.test('a missing or empty file is not retried from another repository', async () => {
        const calls = [];
        const { helpers } = setupTestEnvironment({
            fetch: async (url) => {
                calls.push(url);
                return { ok: false, status: 404 };
            }
        });
        assert.equal(await helpers.fetchCategoryData('es', 'writing'), null);
        assert.deepEqual(calls, [HUB + 'es/writing.json'], 'the gateway has no copy of that language file');

        const emptyCalls = [];
        const second = setupTestEnvironment({
            fetch: async (url) => {
                emptyCalls.push(url);
                return { ok: true, json: async () => [] };
            }
        }).helpers;
        assert.equal(await second.fetchCategoryData('es', 'fact'), null, 'an empty list counts as missing');
        assert.deepEqual(emptyCalls, [HUB + 'es/facts.json']);
    });

    await t.test('returns null when the owning repository has no data, so the caller uses built-in prompts', async () => {
        const { helpers } = setupTestEnvironment({ fetch: async () => ({ ok: false, status: 404 }) });
        assert.equal(await helpers.fetchCategoryData('ka', 'speaking'), null);
    });
});

test('Daily Strip phrasal-verb-of-the-day tab', async (t) => {
    const card = { id: 'en:splash-out:verb', word: 'splash out', definition: 'To spend money freely on something special.',
                   example: 'We decided to splash out on a luxury suite.', transcription: '/splæʃ aʊt/', emoji: '💸',
                   synonyms: ['splurge', 'spend extravagantly'] };

    await t.test('a phrasal verb card shows definition, IPA, synonyms and example', () => {
        const { helpers } = setupTestEnvironment();
        const item = helpers.parseDailyItem(helpers.calendarCardToItem({ level: 'B1', card }, 'phrasal-verb'));
        assert.equal(item.text, 'splash out');
        assert.equal(item.definition, 'To spend money freely on something special.');
        assert.equal(item.emoji, '💸');
        assert.equal(item.fromCalendar, true);
        assert.equal(item.meta, '/splæʃ aʊt/ • Synonyms: splurge, spend extravagantly • Example: "We decided to splash out on a luxury suite."');
    });

    await t.test('level bands use the idiom mapping: A1 reads A2, each advanced level maps separately', () => {
        const { helpers } = setupTestEnvironment();
        const pref = (lvl, d) => Array.from(helpers.calendarLevelPreference(lvl, d, 'phrasal-verb'));
        assert.deepEqual(pref('a1', 10), ['A2']);
        assert.deepEqual(pref('b1', 11), ['B1']);
        assert.deepEqual(pref('b2', 11), ['B2']);
        // English publishes A2-C1: C2 is absent, so C2 lands on C1
        const day = { A2: card, B1: card, B2: card, C1: { ...card, word: 'weigh in on' } };
        assert.equal(helpers.pickCalendarCard(day, 'c1', 10, 'phrasal-verb').level, 'C1');
        assert.equal(helpers.pickCalendarCard(day, 'c2', 11, 'phrasal-verb').level, 'C1');
    });

    await t.test('data-slots can request the tab and the strip loads calendar/phrasal-verb', async () => {
        const urls = [];
        const todayKey = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
        const fakeFetch = async (url) => {
            urls.push(url);
            if (url.includes('/calendar/phrasal-verb/')) return { ok: true, json: async () => ({ days: { [todayKey]: { A2: card, B1: card } } }) };
            return { ok: false, status: 404 };
        };
        const { Component } = setupTestEnvironment({ fetch: fakeFetch });
        const nodes = {};
        const makeNode = () => ({ html: '', addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [], set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; } });
        let shell = '';
        const attrs = { 'data-lang': 'en', 'data-slots': 'phrasal-verb,word', 'data-compact': 'true' };
        const element = { classList: { add() {} }, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute() {},
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()), querySelectorAll: () => [] };
        const comp = new Component(element);
        await new Promise(r => setTimeout(r, 30));
        assert.ok(shell.includes('Phrasal Verb of the Day'));
        assert.equal(comp.activeTab, 'phrasal-verb');
        const panel = nodes[`#${comp.uniqueId}_panel_phrasal-verb`];
        assert.ok(panel && panel.html.includes('splash out') && panel.html.includes('daily-strip-definition'));
        assert.ok(urls.some(u => u.includes('/COSYdictionary/daily/en/calendar/phrasal-verb/')));
    });
});

test('Daily Strip idiom-of-the-day tab', async (t) => {
    const card = { id: 'en:break-a-leg:idiom', word: 'break a leg', definition: 'To wish someone good luck before a performance.',
                   example: 'Break a leg at your audition!', literal_meaning: 'Break a bone in your leg', emoji: '🍀' };

    await t.test('an idiom card shows its meaning, literal gloss and example', () => {
        const { helpers } = setupTestEnvironment();
        const item = helpers.parseDailyItem(helpers.calendarCardToItem({ level: 'B1', card }, 'idiom'));
        assert.equal(item.text, 'break a leg');
        assert.equal(item.definition, 'To wish someone good luck before a performance.');
        assert.equal(item.emoji, '🍀');
        assert.ok(item.meta.includes('Literally: "Break a bone in your leg"'));
        assert.ok(item.meta.includes('Example: "Break a leg at your audition!"'));
    });

    await t.test('data-slots can request the idiom tab and the strip loads calender/idiom', async () => {
        const urls = [];
        const todayKey = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
        const fakeFetch = async (url) => {
            urls.push(url);
            if (url.includes('/calendar/idiom/')) return { ok: true, json: async () => ({ days: { [todayKey]: { A2: card, B1: card } } }) };
            return { ok: false, status: 404 };
        };
        const { Component } = setupTestEnvironment({ fetch: fakeFetch });
        const nodes = {};
        const makeNode = () => ({ html: '', addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [], set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; } });
        let shell = '';
        const attrs = { 'data-lang': 'en', 'data-slots': 'idiom', 'data-compact': 'true' };
        const element = { classList: { add() {} }, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute() {},
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()), querySelectorAll: () => [] };
        const comp = new Component(element);
        await new Promise(r => setTimeout(r, 30));
        assert.ok(shell.includes('Idiom of the Day'));
        assert.equal(comp.activeTab, 'idiom');
        const panel = nodes[`#${comp.uniqueId}_panel_idiom`];
        assert.ok(panel && panel.html.includes('break a leg') && panel.html.includes('daily-strip-definition'));
        assert.ok(urls.some(u => u.includes('/COSYdictionary/daily/en/calendar/idiom/')));
    });
});

test('Daily Strip recall mode', async (t) => {
    const card = { id: 'fr:semaine:noun', word: 'semaine', pos: 'noun', definition: 'Une période composée de sept jours.',
                   example: 'Je travaille cinq jours par semaine.', transcription: '/sə.mɛn/', emoji: '🗓️' };

    async function mount(recall) {
        const todayKey = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
        const fakeFetch = async (url) => {
            if (url.includes('/calendar/word/')) return { ok: true, json: async () => ({ days: { [todayKey]: { A1: card } } }) };
            return { ok: false, status: 404 };
        };
        const { Component } = setupTestEnvironment({ fetch: fakeFetch });
        const nodes = {};
        const makeNode = () => ({ html: '', addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [], set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; } });
        let shell = '';
        const attrs = { 'data-lang': 'fr', 'data-slots': 'word', 'data-compact': 'true', 'data-recall': recall ? 'true' : 'false' };
        const element = { classList: { add() {} }, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute() {},
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()), querySelectorAll: () => [] };
        const comp = new Component(element);
        await new Promise(r => setTimeout(r, 30));
        return { comp, nodes, shell };
    }

    await t.test('recall mode hides the answer and shows a reveal control', async () => {
        const { comp, nodes } = await mount(true);
        const html = nodes[`#${comp.uniqueId}_panel_word`].html;
        assert.ok(html.includes('daily-strip-answer'));
        assert.ok(/daily-strip-answer[^>]* hidden/.test(html), 'answer starts hidden');
        assert.ok(html.includes('daily-strip-reveal-btn'));
        assert.ok(html.includes('Show answer'));
    });

    await t.test('without recall mode the answer is visible and can be hidden', async () => {
        const { comp, nodes } = await mount(false);
        const html = nodes[`#${comp.uniqueId}_panel_word`].html;
        assert.ok(/daily-strip-answer/.test(html));
        assert.ok(!/daily-strip-answer[^>]* hidden/.test(html), 'answer starts visible');
        assert.ok(html.includes('Hide answer'));
    });
});

test('Daily Strip verb of the day and verb + preposition tabs', async (t) => {
    const card = { id: 'fr:marcher:verb', word: 'marcher', level: 'A1', definition: 'Se déplacer à pied en faisant des pas.',
                   example: 'Nous marchons dans le parc.', transcription: '/maʁ.ʃe/', emoji: '🚶' };

    await t.test('a verb card shows the verb, its own level, IPA and example', () => {
        const { helpers } = setupTestEnvironment();
        // drawn for the B2 pool, but the verb itself is A1
        const item = helpers.parseDailyItem(helpers.calendarCardToItem({ level: 'B2', card }, 'verb'));
        assert.equal(item.text, 'marcher');
        assert.equal(item.emoji, '🚶');
        assert.equal(item.meta, '/maʁ.ʃe/ • Example: "Nous marchons dans le parc."');
        const vp = helpers.parseDailyItem(helpers.calendarCardToItem({ level: 'B2', card }, 'verb-prep'));
        assert.equal(vp.text, 'marcher');
    });

    await t.test('a verb + preposition card shows the preposition, pattern and review label', () => {
        const { helpers } = setupTestEnvironment();
        const vpCard = {
            id: 'en:depend:verb', word: 'depend', level: 'A2',
            definition: 'To rely on something.', example: 'It depends on the weather.',
            preposition: 'on', prepositions: ['on'], pattern: 'depend on [someone / something]',
            slot_level: 'C1', review: true
        };
        const item = helpers.parseDailyItem(helpers.calendarCardToItem({ level: 'C1', card: vpCard }, 'verb-prep'));
        assert.equal(item.text, 'depend on');
        assert.equal(item.preposition, 'on');
        assert.equal(item.review, true);
        assert.equal(item.slotLevel, 'C1');
        assert.ok(item.meta.includes('Review for C1'));
        assert.ok(item.meta.includes('+ on'));
        assert.ok(item.meta.includes('Pattern: depend on'));
    });

    await t.test('a verb with two governed prepositions shows both', () => {
        const { helpers } = setupTestEnvironment();
        const vpCard = {
            id: 'fr:jouer:verb', word: 'jouer', level: 'A1',
            definition: 'Se livrer à un jeu.', example: 'Elle joue au tennis.',
            preposition: 'à', prepositions: ['à', 'de'], pattern: 'jouer + à + [sport] / jouer + de + [instrument]',
            slot_level: 'B1', review: true
        };
        const item = helpers.parseDailyItem(helpers.calendarCardToItem({ level: 'B1', card: vpCard }, 'verb-prep'));
        assert.equal(item.text, 'jouer à');
        assert.ok(item.meta.includes('+ à / de'));
    });

    await t.test('a direct-object verb says so instead of inventing a preposition', () => {
        const { helpers } = setupTestEnvironment();
        const vpCard = {
            id: 'en:greet:verb', word: 'greet', level: 'A2',
            definition: 'To welcome someone.', example: 'She greeted everyone.',
            preposition: 'none', prepositions: ['none'], pattern: 'greet [someone] (direct object)',
            slot_level: 'B1', review: true
        };
        const item = helpers.parseDailyItem(helpers.calendarCardToItem({ level: 'B1', card: vpCard }, 'verb-prep'));
        assert.equal(item.text, 'greet');
        assert.ok(item.meta.includes('No preposition (direct object)'));
        assert.ok(item.meta.includes('Pattern: greet'));
    });

    await t.test('legacy idiom real_meaning becomes the visible definition', () => {
        const { helpers } = setupTestEnvironment();
        const item = helpers.parseDailyItem({
            idiom: 'Avoir le cafard',
            literal_meaning: 'To have the cockroach',
            real_meaning: 'To feel sad, gloomy, or blue',
            example: "Il a le cafard depuis l'hiver."
        });
        assert.equal(item.definition, 'To feel sad, gloomy, or blue');
        assert.equal(item.translation, 'To feel sad, gloomy, or blue');
        assert.ok(item.meta.includes('Literally: "To have the cockroach"'));
    });

    await t.test('level bands: each level is separate for verbs, like words', () => {
        const { helpers } = setupTestEnvironment();
        for (const slot of ['verb', 'verb-prep']) {
            assert.deepEqual(Array.from(helpers.calendarLevelPreference('a1', 10, slot)), ['A1']);
            assert.deepEqual(Array.from(helpers.calendarLevelPreference('a1', 11, slot)), ['A1']);
            assert.deepEqual(Array.from(helpers.calendarLevelPreference('a2', 10, slot)), ['A2']);
            assert.deepEqual(Array.from(helpers.calendarLevelPreference('c2', 11, slot)), ['C2']);
        }
    });

    await t.test('verb tabs no longer link out to the COSYtools Daily page', async () => {
        const todayKey = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
        const fakeFetch = async (url) => (url.includes('/calendar/verb')
            ? { ok: true, json: async () => ({ days: { [todayKey]: { A1: card, A1: card, A2: card, B1: card, B2: card, C1: card, C2: card } } }) }
            : { ok: false, status: 404 });
        const { Component } = setupTestEnvironment({ fetch: fakeFetch });
        const nodes = {};
        const makeNode = () => ({ html: '', addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [], set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; } });
        let shell = '';
        const attrs = { 'data-lang': 'fr', 'data-slots': 'verb,verb-prep,word', 'data-compact': 'true' };
        const element = { classList: { add() {} }, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute() {},
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()), querySelectorAll: () => [] };
        const comp = new Component(element);
        await new Promise(r => setTimeout(r, 30));
        assert.ok(shell.includes('Verb of the Day') && shell.includes('Verb + Preposition'));
        const verbPanel = nodes[`#${comp.uniqueId}_panel_verb`].html;
        const prepPanel = nodes[`#${comp.uniqueId}_panel_verb-prep`].html;
        assert.ok(!verbPanel.includes('https://cosylanguages.github.io/COSYtools/'), 'the verb panel has no COSYtools link');
        assert.ok(!prepPanel.includes('https://cosylanguages.github.io/COSYtools/'), 'the verb + preposition panel has no COSYtools link');
        assert.ok(!verbPanel.includes('daily-strip-practice-link') && !prepPanel.includes('daily-strip-practice-link'), 'no owner link markup');
        assert.ok(!verbPanel.includes('Practice in Hub'), 'the hub practice link is gone');
        assert.ok(!verbPanel.includes('daily-strip-audio-btn'), 'the Listen button is gone');
    });
});

test('Daily Strip reads prompts and facts from data files, not from tables or globals', async (t) => {
    await t.test('pickItemForLevel prefers curated entries for the learner band', () => {
        const { helpers } = setupTestEnvironment();
        const items = [
            { prompt: 'loose A2', level: 'A2' },
            { prompt: 'curated A2', level: 'A2', curated: true },
            { prompt: 'loose B1', level: 'B1' },
            { prompt: 'curated B1', level: 'B1', curated: true },
            { prompt: 'loose B2', level: 'B2' },
            { prompt: 'curated B2', level: 'B2', curated: true },
            { prompt: 'loose C1', level: 'C1' },
            { prompt: 'curated C1', level: 'C1', curated: true },
            { prompt: 'loose C2', level: 'C2' },
            { prompt: 'curated C2', level: 'C2', curated: true }
        ];
        for (let d = 0; d < 6; d++) assert.equal(helpers.pickItemForLevel(items, 'a2', d).prompt, 'curated A2');
        for (let d = 0; d < 6; d++) assert.equal(helpers.pickItemForLevel(items, 'b1', d).prompt, 'curated B1');
        for (let d = 0; d < 6; d++) assert.equal(helpers.pickItemForLevel(items, 'b2', d).prompt, 'curated B2');
        for (let d = 0; d < 6; d++) assert.equal(helpers.pickItemForLevel(items, 'c1', d).prompt, 'curated C1');
        for (let d = 0; d < 6; d++) assert.equal(helpers.pickItemForLevel(items, 'c2', d).prompt, 'curated C2');
    });

    await t.test('legacy window.COSY_DAILY_* tables are ignored; built-ins are English one-liners', () => {
        const { helpers, context } = setupTestEnvironment();
        context.window.COSY_DAILY_FACTS = { fr: ['Fait n°1 : synthetic'] };
        context.window.COSY_DAILY_SPEAKING = { fr: { 'a2': [{ prompt: 'Sujet n°1 synthetic', level: 'A2' }] } };
        assert.deepEqual(Array.from(helpers.getLocalFallback('fr', 'fact', 'a2', 0)), ['Learning a new language expands memory and cognitive flexibility.']);
        const sp = helpers.getLocalFallback('fr', 'speaking', 'a2', 0);
        assert.ok(!JSON.stringify(sp).includes('synthetic'));
        assert.equal(sp.length, 1);
    });

    await t.test('a strip in a language without curated prompts shows that language, not English', async () => {
        const de = [
            { id: 'de:speaking:1', prompt: 'Beschreiben Sie Ihren idealen Tag.', level: 'A2', track: 'general' },
            { id: 'de:speaking:2', prompt: 'Erzählen Sie von Ihrer Familie.', level: 'A1-A2', track: 'general' }
        ];
        const fakeFetch = async (url) => (url.endsWith('/de/speaking.json') ? { ok: true, json: async () => de } : { ok: false, status: 404 });
        const { Component } = setupTestEnvironment({ fetch: fakeFetch });
        const nodes = {};
        const makeNode = () => ({ html: '', addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [], set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; } });
        let shell = '';
        const attrs = { 'data-lang': 'de', 'data-slots': 'speaking,fact', 'data-compact': 'true' };
        const element = { classList: { add() {} }, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute() {},
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()), querySelectorAll: () => [] };
        const comp = new Component(element);
        await new Promise(r => setTimeout(r, 30));
        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.ok(/Beschreiben Sie|Erzählen Sie/.test(html), 'German prompt from the data file');
        // The band guide is English UI copy and may say "introduce yourself"; the *prompt* must be German.
        assert.ok(!html.includes('Introduce yourself: say your name'), 'no English curated prompt for a German learner');
        // the fact file is missing: the built-in fact is the last resort
        assert.ok(nodes[`#${comp.uniqueId}_panel_fact`].html.includes('Learning a new language'));
    });

    await t.test('with every fetch failing the strip still shows a prompt per level', async () => {
        const { Component } = setupTestEnvironment({ fetch: async () => ({ ok: false, status: 500 }) });
        const nodes = {};
        const makeNode = () => ({ html: '', addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [], set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; } });
        let shell = '';
        const attrs = { 'data-lang': 'ka', 'data-slots': 'speaking,writing', 'data-compact': 'true' };
        const element = { classList: { add() {} }, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute() {},
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()), querySelectorAll: () => [] };
        const comp = new Component(element);
        await new Promise(r => setTimeout(r, 30));
        assert.ok(nodes[`#${comp.uniqueId}_panel_speaking`].html.includes('Introduce yourself'));
        assert.ok(nodes[`#${comp.uniqueId}_panel_writing`].html.includes('Write 3-4 simple sentences'));
    });
});

test('Daily Strip speaking brief: task, exam, timings, follow-ups and band guide', async (t) => {
    const speaking = [
        { id: 'en:speaking:c1', prompt: 'Describe a skill you learned that changed your daily life.', topic: 'skills',
          level: 'B2', curated: true, exam: 'IELTS', part: 'Part 2 · Long turn (cue card)', task: 'Cue card talk',
          prep_seconds: 60, speak_seconds: 120, follow_ups: ['Was it difficult at the beginning?', 'Would you recommend it?'] },
        { id: 'en:speaking:c2', prompt: 'Introduce yourself: name, town, work and one hobby.', topic: 'introductions',
          level: 'A1', curated: true, track: 'general', task: 'Personal introduction', activity: 'interview',
          prep_seconds: 15, speak_seconds: 45, follow_ups: ['How do you spell your name?'] }
    ];

    function mountStrip(items) {
        const fakeFetch = async (url) => (url.endsWith('/en/speaking.json') ? { ok: true, json: async () => items } : { ok: false, status: 404 });
        const { Component, helpers } = setupTestEnvironment({ fetch: fakeFetch });
        const nodes = {};
        const makeNode = () => ({ html: '', addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [], set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; } });
        let shell = '';
        const attrs = { 'data-lang': 'en', 'data-slots': 'speaking', 'data-compact': 'true' };
        const element = { classList: { add() {} }, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute() {},
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()), querySelectorAll: () => [] };
        return { comp: new Component(element), nodes, helpers };
    }

    await t.test('formatDuration reads as 45s, 1 min 30s and 2 min', () => {
        const { helpers } = setupTestEnvironment();
        assert.equal(helpers.formatDuration(45), '45s');
        assert.equal(helpers.formatDuration(90), '1 min 30s');
        assert.equal(helpers.formatDuration(120), '2 min');
        assert.equal(helpers.formatDuration(0), '0s');
        assert.equal(helpers.formatDuration('nonsense'), '0s');
    });

    await t.test('parseDailyItem keeps the exam scaffolding and drops junk', () => {
        const { helpers } = setupTestEnvironment();
        const item = helpers.parseDailyItem(speaking[0]);
        assert.equal(item.task, 'Cue card talk');
        assert.equal(item.exam, 'IELTS');
        assert.equal(item.part, 'Part 2 · Long turn (cue card)');
        assert.equal(item.prepSeconds, 60);
        assert.equal(item.speakSeconds, 120);
        assert.deepEqual(Array.from(item.followUps), ['Was it difficult at the beginning?', 'Would you recommend it?']);

        const bare = helpers.parseDailyItem({ prompt: 'Just a prompt', level: 'A2' });
        assert.equal(bare.task, '');
        assert.equal(bare.exam, '');
        assert.equal(bare.part, '');
        assert.equal(bare.prepSeconds, 0);
        assert.equal(bare.speakSeconds, 0);
        assert.deepEqual(Array.from(bare.followUps), []);

        const junk = helpers.parseDailyItem({ prompt: 'p', prep_seconds: -5, speak_seconds: 'x', follow_ups: [1, '', 'ok?'] });
        assert.equal(junk.prepSeconds, 0);
        assert.equal(junk.speakSeconds, 0);
        assert.deepEqual(Array.from(junk.followUps), ['ok?']);

        // A failed fetch renders the empty state, not a TypeError on followUps.length.
        const empty = helpers.parseDailyItem(null);
        assert.deepEqual(Array.from(empty.followUps), []);
    });

    await t.test('the B2 speaking panel shows the prompt, the speaking timer and the follow-ups', async () => {
        const { comp, nodes } = mountStrip(speaking);
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'b2';
        comp.track = 'exam';
        await comp.loadAllCategories();
        comp.renderContent();

        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.ok(!html.includes('Cue card talk'), 'no task chip');
        assert.ok(!html.includes('IELTS'), 'no exam chip');
        assert.ok(!html.includes('Part 2 · Long turn (cue card)'), 'no part chip');
        assert.ok(!html.includes('Prep 1 min'), 'no prep timer');
        assert.ok(html.includes('Speak 2 min'), 'speaking time');
        assert.ok(html.includes('Follow-up questions'), 'follow-up heading');
        assert.ok(html.includes('Was it difficult at the beginning?'), 'first follow-up');
        assert.ok(!html.includes('daily-strip-band-guide'), 'the CEFR band guide is not rendered');
        assert.ok(!html.includes('Certified by:'), 'no certifying-exam line');
        assert.ok(!html.includes('Language to aim for'), 'no focus line');
    });

    await t.test('the selected level picks the card and its speaking timer', async () => {
        const { comp, nodes } = mountStrip(speaking);
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'a1';
        await comp.loadAllCategories();
        comp.renderContent();

        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.ok(!html.includes('Se présenter'), 'no task chip');
        assert.ok(!html.includes('DELF A1'), 'no exam chip');
        assert.ok(!html.includes('Part 1 · Entretien dirigé'), 'no part chip');
        assert.ok(!html.includes('Prep 15s'), 'no preparation timer');
        assert.ok(html.includes('Speak 45s'), 'A1 keeps the speaking timer');
        assert.ok(!html.includes('Threshold to Vantage'), 'no other band guide');
    });

    await t.test('no CEFR band guide is rendered for any band', async () => {
        for (const level of ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']) {
            const { comp, nodes } = mountStrip(speaking);
            await new Promise(r => setTimeout(r, 30));
            comp.selectedLevel = level;
            await comp.loadAllCategories();
            comp.renderContent();

            const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
            assert.ok(!html.includes('daily-strip-band-guide'), `no guide block for ${level}`);
            assert.ok(!html.includes('What this level expects'), `no expectations heading for ${level}`);
            assert.ok(!html.includes('At this level you can:'), `no can-do line for ${level}`);
            assert.ok(!html.includes('Certified by:'), `no exam destinations for ${level}`);
            assert.ok(!html.includes('Typical length'), `no length line for ${level}`);
            assert.ok(html.includes('daily-strip-prompt'), `the prompt still renders for ${level}`);
        }
    });

    await t.test('a prompt without scaffolding renders no chips and no follow-ups', async () => {
        const plain = [{ id: 'en:speaking:1', prompt: 'What do you do at the weekend?', level: 'A2' }];
        const { comp, nodes } = mountStrip(plain);
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'a2';
        await comp.loadAllCategories();
        comp.renderContent();

        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.ok(!html.includes('daily-strip-chips'), 'no chips');
        assert.ok(!html.includes('Follow-up questions'), 'no follow-ups');
        assert.ok(!html.includes('daily-strip-band-guide'), 'no band guide');
    });

    await t.test('the writing tab shows its word target, time limit and its own follow-ups, never the speaking ones', async () => {
        const writing = [{ id: 'en:writing:1', prompt: 'Write a short paragraph about your week.', level: 'A2', curated: true,
                           track: 'general', task: 'Paragraph', genre: 'Description', exam: 'IELTS', part: 'Part 1',
                           word_min: 140, word_max: 190, write_minutes: 40,
                           checklist: ['Each paragraph has one main idea.', 'You gave a reason for your opinion.'],
                           prep_seconds: 30, speak_seconds: 60, follow_ups: ['Why?'] }];
        const fakeFetch = async (url) => (url.endsWith('/en/writing.json') ? { ok: true, json: async () => writing } : { ok: false, status: 404 });
        const { Component } = setupTestEnvironment({ fetch: fakeFetch });
        const nodes = {};
        const makeNode = () => ({ html: '', addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [], set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; } });
        let shell = '';
        const attrs = { 'data-lang': 'en', 'data-slots': 'writing', 'data-compact': 'true' };
        const element = { classList: { add() {} }, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute() {},
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()), querySelectorAll: () => [] };
        const comp = new Component(element);
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'a2';
        await comp.loadAllCategories();
        comp.renderContent();

        const html = nodes[`#${comp.uniqueId}_panel_writing`].html;
        assert.ok(html.includes('daily-strip-chips'), 'writing cards show their brief');
        assert.ok(!html.includes('IELTS') && !html.includes('Part 1'), 'no exam or part chip');
        assert.ok(!html.includes('Description'), 'no genre chip');
        assert.ok(html.includes('140-190 words'), 'word target chip renders');
        assert.ok(html.includes('40 min'), 'time limit chip renders');
        assert.ok(!html.includes('Before you finish, check'), 'no self-check list');
        assert.ok(!html.includes('Each paragraph has one main idea.'), 'no checklist items');
        assert.ok(!html.includes('daily-strip-band-guide'), 'no band guide on writing');
        assert.ok(!html.includes('Typical length'), 'no length line');
        assert.ok(html.includes('Follow-up questions'), 'writing cards carry follow-ups too');
        assert.ok(html.includes('Why?'), 'the writing follow-up is shown');
        assert.ok(!html.includes('Prep 30s') && !html.includes('Speak 1m'), 'no speaking timings on writing');
    });

    await t.test('a writing card without follow-ups renders neither a follow-up block nor a checklist', async () => {
        const writing = [{ id: 'en:writing:2', prompt: 'Write a note to your neighbour.', level: 'A2', curated: true,
                           task: 'Note', genre: 'Message', exam: 'Cambridge A2 Key', part: 'Part 6',
                           word_min: 25, word_max: 35, write_minutes: 10,
                           checklist: ['You said where the key is.', 'You used a greeting.'] }];
        const fakeFetch = async (url) => (url.endsWith('/en/writing.json') ? { ok: true, json: async () => writing } : { ok: false, status: 404 });
        const { Component } = setupTestEnvironment({ fetch: fakeFetch });
        const nodes = {};
        const makeNode = () => ({ html: '', addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [], set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; } });
        let shell = '';
        const attrs = { 'data-lang': 'en', 'data-slots': 'writing', 'data-compact': 'true' };
        const element = { classList: { add() {} }, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute() {},
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()), querySelectorAll: () => [] };
        const comp = new Component(element);
        await new Promise(r => setTimeout(r, 30));

        const html = nodes[`#${comp.uniqueId}_panel_writing`].html;
        assert.ok(!html.includes('Follow-up questions'), 'no follow-up block without data');
        assert.ok(!html.includes('Before you finish, check'), 'the checklist is not rendered');
        assert.ok(!html.includes('You said where the key is.'), 'no checklist items');
    });
});

test('Daily Strip general-course cards: activity instead of exam', async (t) => {
    const mixed = [
        { id: 'en:speaking:g1', prompt: 'Name ten things in a kitchen. Which do you use every day? What do you do with them?', level: 'A1', curated: true,
          track: 'general', task: 'Name as many as you can', activity: 'brainstorm',
          prep_seconds: 10, speak_seconds: 45,
          follow_ups: ['Which one is the most useful?', 'Which one is dangerous for children?', 'What is in your kitchen that is not in mine?'] },
        { id: 'en:speaking:g2', prompt: 'Present a proposal for your community.', level: 'C1', curated: true,
          track: 'general', task: 'Present a proposal', activity: 'present',
          prep_seconds: 45, speak_seconds: 120, follow_ups: ['What is the first step?'] },
        { id: 'en:speaking:c1', prompt: 'Describe a skill you learned.', level: 'B2', curated: true,
          exam: 'IELTS', part: 'Part 2 · Long turn (cue card)', task: 'Cue card talk',
          prep_seconds: 60, speak_seconds: 120, follow_ups: ['Was it difficult?'] }
    ];

    function mountWith(items, extraAttrs = {}) {
        const fakeFetch = async (url) => (url.endsWith('/speaking.json') ? { ok: true, json: async () => items } : { ok: false, status: 404 });
        const { Component } = setupTestEnvironment({ fetch: fakeFetch });
        const nodes = {};
        const makeNode = () => ({ html: '', addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [], set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; } });
        let shell = '';
        const attrs = { 'data-lang': 'en', 'data-slots': 'speaking', 'data-compact': 'true', ...extraAttrs };
        const element = { classList: { add() {} }, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute() {},
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()), querySelectorAll: () => [] };
        return { comp: new Component(element), nodes };
    }

    await t.test('parseDailyItem marks a general card and keeps its activity', () => {
        const { helpers } = setupTestEnvironment();
        const item = helpers.parseDailyItem(mixed[0]);
        assert.equal(item.track, 'general');
        assert.equal(item.activity, 'brainstorm');
        assert.equal(item.exam, '');
        const exam = helpers.parseDailyItem(mixed[2]);
        assert.equal(exam.track, 'exam');
        assert.equal(exam.activity, '');
    });

    await t.test('a general card shows its activity chip from A2 and no exam chip', async () => {
        const { comp, nodes } = mountWith(mixed);
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'a2';
        await comp.loadAllCategories();
        comp.renderContent();
        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.ok(html.includes('daily-strip-chip-activity'), 'activity chip');
        assert.ok(html.includes('daily-strip-chip-activity"><span class="daily-strip-icon"'), 'activity chip uses an inline icon');
        assert.ok(html.includes('Brainstorm'), 'activity label');
        assert.ok(!html.includes('💡'), 'activity chip no longer uses emoji');
        assert.ok(!html.includes('daily-strip-chip-exam'), 'no exam chip on a general card');
        assert.ok(!html.includes('daily-strip-chip-part'), 'no part chip on a general card');
    });

    await t.test('A1 general cards omit the activity chip', async () => {
        const { comp, nodes } = mountWith(mixed, {});
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'a1';
        await comp.loadAllCategories();
        comp.renderContent();
        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.ok(!html.includes('daily-strip-chip-activity'), 'no activity chip at A1');
        assert.ok(!html.includes('Describe'), 'no Describe activity label at A1');
    });

    await t.test('data-track="general" keeps exam tasks out', async () => {
        const { comp, nodes } = mountWith(mixed, { 'data-track': 'general' });
        await new Promise(r => setTimeout(r, 30));
        assert.equal(comp.track, 'general');
        comp.selectedLevel = 'b2';
        await comp.loadAllCategories();
        comp.renderContent();
        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.ok(!html.includes('Describe a skill you learned'), 'exam task is filtered out');
        assert.ok(!html.includes('daily-strip-chip-exam'), 'no exam chip in general mode');
    });

    await t.test('a general card shows all three follow-up questions', async () => {
        const { comp, nodes } = mountWith(mixed, {});
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'a1';
        await comp.loadAllCategories();
        comp.renderContent();
        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.ok(html.includes('Follow-up questions'), 'follow-ups block rendered');
        for (const q of mixed[0].follow_ups) assert.ok(html.includes(q), `shows: ${q}`);
    });

    await t.test('data-track="exam" keeps course material out', async () => {
        const { comp, nodes } = mountWith(mixed, { 'data-track': 'exam' });
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'b2';
        await comp.loadAllCategories();
        comp.renderContent();
        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.ok(html.includes('Describe a skill you learned'), 'exam task is shown');
        assert.ok(!html.includes('daily-strip-chip-activity'), 'no activity chip in exam mode');
        assert.ok(html.includes('daily-strip-track-btn active" data-track-mode="exam"'), 'exam mode is active');
    });

    await t.test('the speaking panel hides the track switch at A1', async () => {
        const { comp, nodes } = mountWith(mixed, {});
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'a1';
        await comp.loadAllCategories();
        comp.renderContent();
        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.equal(comp.track, 'general', 'general is the default track');
        assert.ok(!html.includes('daily-strip-track-bar'), 'no track switch at A1');
        assert.ok(!html.includes('Exams start at A2'), 'no redundant A1 exam note');
        assert.ok(html.includes('Name ten things in a kitchen'), 'general card is shown');
    });

    await t.test('the speaking panel carries the general/exam switch from A2', async () => {
        const { comp, nodes } = mountWith(mixed, {});
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'a2';
        await comp.loadAllCategories();
        comp.renderContent();
        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.ok(html.includes('daily-strip-track-bar'), 'track switch rendered');
        assert.ok(html.includes('data-track-mode="general"') && html.includes('data-track-mode="exam"'), 'both modes offered');
        assert.ok(html.includes('daily-strip-track-btn active" data-track-mode="general"'), 'general mode is active');
        assert.ok(html.includes('daily-strip-level-btn active" data-level="a2" aria-pressed="true"'), 'selected level is pressed');
        assert.ok(html.includes('data-level="a1" aria-pressed="false"'), 'other levels are not pressed');
        assert.ok(html.includes('aria-label="General course"') && html.includes('aria-label="Exam prep"'), 'icon buttons keep accessible labels');
        assert.ok((html.match(/daily-strip-icon/g) || []).length >= 2, 'general and exam options use inline SVG icons');
        assert.ok(!html.includes('📖') && !html.includes('📝'), 'the track switch no longer renders emoji');
        assert.ok(html.includes('lang="en"'), 'practice language is marked on the prompt block');
    });

    await t.test('general-only languages hide the exam switch and ignore a stored exam mode', async () => {
        const { comp, nodes } = mountWith(mixed, { 'data-lang': 'hy', 'data-track': 'exam' });
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'b2';
        await comp.loadAllCategories();
        comp.renderContent();
        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.equal(comp.track, 'general', 'exam mode is forced to general');
        assert.ok(!html.includes('daily-strip-track-bar'), 'no exam switch');
        assert.ok(!html.includes('Describe a skill you learned'), 'exam task is filtered out');
        assert.ok(html.includes('Present a proposal'), 'general card is shown');
    });
});

test('Daily Strip writing brief: task, genre, word target and general-track activity', async (t) => {
    function mountWriting(items, extraAttrs = {}, fetchImpl) {
        const fakeFetch = fetchImpl || (async (url) => (url.endsWith('/en/writing.json') ? { ok: true, json: async () => items } : { ok: false, status: 404 }));
        const { Component } = setupTestEnvironment({ fetch: fakeFetch });
        const nodes = {};
        const makeNode = () => ({ html: '', addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [], set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; } });
        let shell = '';
        const attrs = { 'data-lang': 'en', 'data-slots': 'writing', 'data-compact': 'true', ...extraAttrs };
        const element = { classList: { add() {} }, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute() {},
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()), querySelectorAll: () => [] };
        return { comp: new Component(element), nodes };
    }

    const writing = [
        { id: 'en:writing:g0', prompt: 'Describe your morning in five sentences.', level: 'A1', curated: true,
          track: 'general', task: 'Describe your morning', activity: 'describe', genre: 'Description',
          word_min: 40, word_max: 70, write_minutes: 15,
          checklist: ['You wrote all the information the task asks for.', 'You joined ideas with and or but.'] },
        { id: 'en:writing:e1', prompt: 'Write four sentences about your family.', level: 'A1', curated: true,
          track: 'exam', exam: 'Cambridge Pre A1 Starters', part: 'Reading & Writing', task: 'Short sentences',
          genre: 'Short sentences', word_min: 10, word_max: 25, write_minutes: 10,
          checklist: ['Every sentence starts with a capital letter.', 'You answered every part of the task.'] },
        { id: 'en:writing:j0', prompt: 'Journal: this morning. Write three short sentences about your morning.', level: 'A1', curated: true,
          track: 'journal', task: 'Journal entry', activity: 'journal', genre: 'Journal',
          word_min: 20, word_max: 40, write_minutes: 10,
          checklist: ['You wrote in the first person.', 'You used short sentences.'] },
        { id: 'en:writing:g1', prompt: 'Describe your bedroom in five sentences.', level: 'A2', curated: true,
          track: 'general', task: 'Describe your room', activity: 'describe', genre: 'Description',
          word_min: 40, word_max: 70, write_minutes: 15,
          checklist: ['You wrote all the information the task asks for.', 'You joined ideas with and or but.'] },
        { id: 'en:writing:j1', prompt: 'Journal: today. Write a short entry about what happened and how you felt.', level: 'A2', curated: true,
          track: 'journal', task: 'Journal entry', activity: 'journal', genre: 'Journal',
          word_min: 40, word_max: 70, write_minutes: 15,
          checklist: ['You wrote in the first person.', 'You included what happened and how you felt.'] },
        { id: 'en:writing:e3', prompt: 'Write an essay on remote work.', level: 'B1', curated: true,
          track: 'exam', exam: 'Cambridge B1 Preliminary', part: 'Writing Part 1', task: 'Essay', genre: 'Essay',
          word_min: 90, word_max: 110, write_minutes: 20,
          checklist: ['Each paragraph has one main idea.', 'You gave a reason for your opinion.'] },
        { id: 'en:writing:e5', prompt: 'Write an essay on city transport.', level: 'B2', curated: true,
          track: 'exam', exam: 'Cambridge B2 First', part: 'Writing Part 1', task: 'Essay', genre: 'Essay',
          word_min: 140, word_max: 190, write_minutes: 40,
          checklist: ['Each paragraph has one main idea.', 'You gave a reason for your opinion.'] },
        { id: 'en:writing:e4', prompt: 'Write an essay on free speech.', level: 'C1', curated: true,
          track: 'exam', exam: 'Cambridge C1 Advanced', part: 'Writing Part 1', task: 'Essay', genre: 'Essay',
          word_min: 220, word_max: 260, write_minutes: 45,
          checklist: ['Your position is clear in the introduction.', 'You addressed a counterargument.'] },
        { id: 'en:writing:e6', prompt: 'Write a critical essay on language and power.', level: 'C2', curated: true,
          track: 'exam', exam: 'Cambridge C2 Proficiency', part: 'Writing Part 1', task: 'Essay', genre: 'Essay',
          word_min: 220, word_max: 260, write_minutes: 45,
          checklist: ['Your position is clear in the introduction.', 'You addressed a counterargument.'] },
    ];

    await t.test('no writing band guide is rendered for any band', async () => {
        for (const level of ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']) {
            const { comp, nodes } = mountWriting(writing);
            await new Promise(r => setTimeout(r, 30));
            comp.selectedLevel = level;
            await comp.loadAllCategories();
            comp.renderContent();

            const html = nodes[`#${comp.uniqueId}_panel_writing`].html;
            assert.ok(!html.includes('daily-strip-band-guide'), `no guide block for ${level}`);
            assert.ok(!html.includes('What this level expects'), `no expectations heading for ${level}`);
            assert.ok(!html.includes('At this level you can:'), `no can-do line for ${level}`);
            assert.ok(!html.includes('Certified by:'), `no certifying exams for ${level}`);
            assert.ok(!html.includes('Typical length'), `no typical length for ${level}`);
            assert.ok(!html.includes('Language to aim for'), `no focus line for ${level}`);
            assert.ok(html.includes('daily-strip-prompt'), `the prompt still renders for ${level}`);
        }
    });

    await t.test('a general writing card shows only the word target and the time limit', async () => {
        const { comp, nodes } = mountWriting(writing);
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'a2';
        await comp.loadAllCategories();
        comp.renderContent();

        const html = nodes[`#${comp.uniqueId}_panel_writing`].html;
        assert.ok(!html.includes('🎨 Describe'), 'no activity chip on a general card');
        assert.ok(!html.includes('daily-strip-chip-activity'), 'no activity chip');
        assert.ok(!html.includes('daily-strip-chip-exam'), 'no exam chip');
        assert.ok(html.includes('40-70 words'), 'word target from the card');
        assert.ok(html.includes('15 min'), 'time limit from the card');
        assert.equal((html.match(/<span class="daily-strip-chip">/g) || []).length, 2, 'only two chips');
    });

    await t.test('A1 writing uses general practice only, even when exam track is selected', async () => {
        const { comp, nodes } = mountWriting(writing, { 'data-track': 'exam' });
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'a1';
        await comp.loadAllCategories();
        comp.renderContent();

        const html = nodes[`#${comp.uniqueId}_panel_writing`].html;
        assert.ok(html.includes('Describe your morning in five sentences.'), 'the general prompt renders');
        assert.ok(!html.includes('Write four sentences about your family.'), 'the A1 exam card is filtered out');
        assert.ok(!html.includes('Cambridge Pre A1 Starters'), 'no exam chip');
        assert.ok(!html.includes('Reading &amp; Writing') && !html.includes('Reading & Writing'), 'no part chip');
        assert.ok(html.includes('15 min'), 'the time limit stays');
        assert.ok(!html.includes('daily-strip-chip-activity'), 'no activity chip');
        assert.ok(!html.includes('Before you finish, check'), 'no self-check list');
        assert.ok(html.includes('40-70 words'), 'the word target stays');
        assert.ok(html.includes('daily-strip-track-bar'), 'writing keeps its general/journal switch at A1');
        assert.ok(html.includes('data-track-mode="general"') && html.includes('data-track-mode="journal"'), 'general and journaling offered');
        assert.ok(!html.includes('data-track-mode="exam"'), 'no exam option at A1');
        assert.ok(!html.includes('Exams start at A2'), 'no redundant A1 exam note');
        assert.ok(!html.includes('<textarea') && !html.includes('daily-strip-draft'), 'writing has no text box');
    });

    await t.test('B1, B2, C1 and C2 writing cards stay separate', async () => {
        const rows = [
            ['b1', 'Write an essay on remote work.', 'Write an essay on city transport.', '20 min', '90-110 words'],
            ['b2', 'Write an essay on city transport.', 'Write an essay on remote work.', '40 min', '140-190 words'],
            ['c1', 'Write an essay on free speech.', 'Write a critical essay on language and power.', '45 min', '220-260 words'],
            ['c2', 'Write a critical essay on language and power.', 'Write an essay on free speech.', '45 min', '220-260 words']
        ];
        for (const [level, own, adjacent, minutes, words] of rows) {
            const { comp, nodes } = mountWriting(writing, { 'data-track': 'exam' });
            await new Promise(r => setTimeout(r, 30));
            comp.selectedLevel = level;
            await comp.loadAllCategories();
            comp.renderContent();

            const html = nodes[`#${comp.uniqueId}_panel_writing`].html;
            assert.ok(html.includes(own), `${level}: own card renders`);
            assert.ok(!html.includes(adjacent), `${level}: adjacent level card stays out`);
            assert.ok(!html.includes('Writing Part 1'), `${level}: no part chip`);
            assert.ok(!html.includes('daily-strip-chip-activity'), `${level}: no activity chip`);
            assert.ok(html.includes(minutes), `${level}: time limit`);
            assert.ok(html.includes(words), `${level}: word target`);
            assert.ok(!html.includes('Before you finish, check'), `${level}: no self-check list`);
        }
    });

    await t.test('the writing panel carries the general/journal/exam switch', async () => {
        const { comp, nodes } = mountWriting(writing, { 'data-track': 'general' });
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'a2';
        await comp.loadAllCategories();
        comp.renderContent();

        const html = nodes[`#${comp.uniqueId}_panel_writing`].html;
        assert.ok(html.includes('daily-strip-track-bar'), 'track switch rendered on writing');
        assert.ok(html.includes('data-track-mode="general"') && html.includes('data-track-mode="journal"') && html.includes('data-track-mode="exam"'), 'all three modes offered');
        assert.ok(html.includes('daily-strip-track-btn active" data-track-mode="general"'), 'general mode is active');
        assert.ok(html.includes('Describe your bedroom in five sentences.'), 'general card is shown');
        assert.ok(!html.includes('Write four sentences about your family.'), 'exam card is filtered out');
    });

    await t.test('journaling filters the writing pool and has no text box', async () => {
        const { comp, nodes } = mountWriting(writing, { 'data-track': 'general' });
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'a2';
        comp.writingTrack = 'journal';
        await comp.loadAllCategories();
        comp.renderContent();

        const html = nodes[`#${comp.uniqueId}_panel_writing`].html;
        assert.ok(html.includes('Journal: today.'), 'journal card is shown');
        assert.ok(!html.includes('Describe your bedroom in five sentences.'), 'general card is filtered out');
        assert.ok(!html.includes('Write four sentences about your family.'), 'exam card is filtered out');
        assert.ok(html.includes('daily-strip-track-btn active" data-track-mode="journal"'), 'journal mode is active');
        assert.ok(!html.includes('daily-strip-track-note'), 'no fallback note when a journal card exists');
        assert.ok(!html.includes('<textarea') && !html.includes('daily-strip-draft'), 'writing has no text box');
    });

    await t.test('journaling without journal cards explains the general fallback', async () => {
        const generalOnly = writing.filter((item) => item.track === 'general');
        const { comp, nodes } = mountWriting(generalOnly, { 'data-track': 'journal' });
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'a2';
        await comp.loadAllCategories();
        comp.renderContent();

        const html = nodes[`#${comp.uniqueId}_panel_writing`].html;
        assert.ok(html.includes('Describe your bedroom in five sentences.'), 'general writing card is the fallback');
        assert.ok(html.includes('daily-strip-track-note'), 'fallback note is visible');
        assert.ok(html.includes('No journaling cards yet'), 'note explains why the card is general');
        assert.ok(html.includes('daily-strip-track-btn active" data-track-mode="journal"'), 'journal mode stays selected');
        assert.ok(!html.includes('Write four sentences about your family.'), 'exam card is not used as a fallback');
    });

    await t.test('journaling uses the local gateway cards', async () => {
        const general = writing.find((card) => card.track === 'general' && card.level === 'A2');
        const journal = {
            id: 'en:writing:jA201', prompt: 'Journal: today I felt calm.', level: 'A2', curated: true,
            track: 'journal', task: 'Journal entry', activity: 'journal', genre: 'Journal',
            word_min: 40, word_max: 70, write_minutes: 15,
            checklist: ['I wrote in the first person.'],
            follow_ups: ['What made you feel calm?', 'Where were you?', 'What will you remember?']
        };
        const fakeFetch = async (url) => {
            if (url.endsWith('/en/writing.json')) return { ok: true, json: async () => [general] };
            if (url.endsWith('/en/journal.json')) return { ok: true, json: async () => [journal] };
            return { ok: false, status: 404 };
        };
        const { comp, nodes } = mountWriting([], { 'data-track': 'journal' }, fakeFetch);
        await new Promise(r => setTimeout(r, 30));
        comp.selectedLevel = 'a2';
        await comp.loadAllCategories();
        comp.renderContent();

        const html = nodes[`#${comp.uniqueId}_panel_writing`].html;
        assert.ok(html.includes('Journal: today I felt calm.'), 'the local journal card is selected');
        assert.ok(!html.includes(general.prompt), 'the general card is not used when a journal card exists');
        assert.ok(!html.includes('daily-strip-track-note'), 'no fallback note for a real local journal card');
    });
});

test('Daily Strip chrome localization: every language labels its own controls', async (t) => {
    const fsLocal = require('node:fs');
    const pathLocal = require('node:path');
    const DATA = pathLocal.join(__dirname, '../data/daily');
    const LANGS = ['en', 'fr', 'de', 'es', 'it', 'pt', 'ru', 'el', 'hy', 'ka', 'tt', 'ba', 'cv', 'br'];
    // listen/practice are no longer rendered: the Listen button and the Practice in Hub link were removed.
    // prep and checklist are no longer rendered: speaking keeps only the speaking timer, writing its word target.
    const CHROME_KEYS = ['level', 'speak', 'words', 'followUps'];

    // Serve the real band-guide.json from disk, so the test exercises the same files the browser fetches.
    function mount(lang, items, opts = {}) {
        const guidePath = pathLocal.join(DATA, lang, 'band-guide.json');
        const fakeFetch = async (url) => {
            if (opts.ui && (url.endsWith(`/data/ui/${lang}.json`) || url.endsWith(`/data/daily/${lang}/strip-ui.json`))) {
                return { ok: true, json: async () => opts.ui };
            }
            if (url.endsWith(`/${lang}/band-guide.json`)) {
                if (opts.breakGuide) return { ok: false, status: 500 };
                const doc = JSON.parse(fsLocal.readFileSync(guidePath, 'utf8'));
                return { ok: true, json: async () => doc };
            }
            if (url.endsWith(`/${lang}/speaking.json`)) {
                return { ok: true, json: async () => items.filter(i => i.id.includes(':speaking:')) };
            }
            if (url.endsWith(`/${lang}/writing.json`)) {
                return { ok: true, json: async () => items.filter(i => i.id.includes(':writing:')) };
            }
            return { ok: false, status: 404 };
        };
        const env = setupTestEnvironment({ fetch: fakeFetch });
        if (opts.t) env.context.window.t = opts.t;
        const { Component } = env;
        const nodes = {};
        const makeNode = () => ({ html: '', addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [], set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; } });
        let shell = '';
        const attrs = { 'data-lang': lang, 'data-slots': 'speaking,writing', 'data-compact': 'true' };
        const element = { classList: { add() {} }, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute() {},
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()), querySelectorAll: () => [] };
        return { comp: new Component(element), nodes };
    }

    const prompt = (lang, level = 'B2') => [
        { id: `${lang}:speaking:1`, prompt: 'Describe your town.', level, curated: true,
          track: 'general', exam: 'X', part: 'Part 1', task: 'Talk', prep_seconds: 30, speak_seconds: 90, follow_ups: ['Why?'] },
        { id: `${lang}:writing:1`, prompt: 'Write about your town.', level, curated: true,
          track: 'exam', exam: 'X', part: 'Part 1', task: 'Essay', genre: 'Essay',
          word_min: 100, word_max: 180, write_minutes: 30, checklist: ['One idea per paragraph.'] },
    ];

    await t.test('every language ships the chrome labels the panel needs', () => {
        for (const lang of LANGS) {
            const doc = JSON.parse(fsLocal.readFileSync(pathLocal.join(DATA, lang, 'band-guide.json'), 'utf8'));
            assert.equal(doc.lang, lang, `${lang}: lang field`);
            for (const k of CHROME_KEYS) {
                assert.ok(doc.chrome && doc.chrome[k], `${lang}: chrome.${k}`);
            }
        }
    });

    await t.test('the panel uses the language\'s own labels, not the English ones', async () => {
        for (const lang of LANGS) {
            const { comp, nodes } = mount(lang, prompt(lang));
            await new Promise(r => setTimeout(r, 40));
            comp.selectedLevel = 'b2';
            await comp.loadAllCategories();
            comp.renderContent();

            const doc = JSON.parse(fsLocal.readFileSync(pathLocal.join(DATA, lang, 'band-guide.json'), 'utf8'));
            const c = doc.chrome;
            const speak = nodes[`#${comp.uniqueId}_panel_speaking`].html;

            assert.ok(speak.includes(c.followUps), `${lang}: localized follow-up heading`);
            assert.ok(speak.includes(c.speak), `${lang}: localized speak label`);
            if (lang !== 'en') {
                assert.ok(!speak.includes('Follow-up questions'), `${lang}: no English follow-up heading`);
            }
        }
    });

    await t.test('no band guide text is rendered in any language', async () => {
        for (const lang of LANGS) {
            const { comp, nodes } = mount(lang, prompt(lang));
            await new Promise(r => setTimeout(r, 40));
            comp.selectedLevel = 'b2';
            await comp.loadAllCategories();
            comp.renderContent();

            const doc = JSON.parse(fsLocal.readFileSync(pathLocal.join(DATA, lang, 'band-guide.json'), 'utf8'));
            const b = doc.bands['b1-b2'];
            const speak = nodes[`#${comp.uniqueId}_panel_speaking`].html;
            const write = nodes[`#${comp.uniqueId}_panel_writing`].html;

            assert.ok(!speak.includes('daily-strip-band-guide'), `${lang}: no guide on speaking`);
            assert.ok(!write.includes('daily-strip-band-guide'), `${lang}: no guide on writing`);
            assert.ok(!speak.includes(b.speaking.expects), `${lang}: no expectation text on the panel`);
            assert.ok(!speak.includes(b.label), `${lang}: no band label on the panel`);
            assert.ok(!speak.includes(doc.ui.what), `${lang}: no "what" heading`);
            assert.ok(!write.includes(b.writing.focus), `${lang}: no writing focus`);
            // the guide's own length *label*, since a card's word-target chip can share the value text
            assert.ok(!write.includes(doc.ui.length), `${lang}: no typical-length label`);
        }
    });

    await t.test('a missing or broken guide file falls back to the English chrome labels', async () => {
        const { comp, nodes } = mount('tt', prompt('tt'), { breakGuide: true });
        await new Promise(r => setTimeout(r, 40));
        comp.selectedLevel = 'b2';
        await comp.loadAllCategories();
        comp.renderContent();

        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.ok(html.includes('Follow-up questions'), 'English follow-up heading used');
        assert.ok(html.includes('daily-strip-prompt'), 'the prompt still renders');
    });

    await t.test('the panel chrome follows the daily language, not the interface language', async () => {
        // The visitor's interface is English, but the strip is practising French:
        // every control in the card must read in French.
        const fr = {
            strip_level: 'Niveau :',
            strip_follow_ups: 'Questions de suivi',
            strip_listen: 'Écouter',
            strip_card_mark_done: 'Marquer fait'
        };
        const { comp, nodes } = mount('fr', prompt('fr'), {
            ui: fr,
            t: (k) => (k === 'strip_level' ? 'Niveau (interface)' : '')
        });
        await new Promise(r => setTimeout(r, 40));
        comp.selectedLevel = 'b2';
        await comp.loadAllCategories();
        comp.renderContent();

        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.ok(html.includes('Niveau :'), 'daily-language label wins over the interface');
        assert.ok(html.includes('Questions de suivi'), 'localised follow-up heading');
        assert.ok(html.includes('Écouter'), 'localised listen button');
        assert.ok(html.includes('Marquer fait'), 'localised mark-done button');
        assert.ok(!html.includes('Niveau (interface)'), 'interface label does not leak');
        assert.ok(!html.includes('Follow-up questions'), 'no English guide label leaks');
    });

    await t.test('German uses its strip-ui dictionary when the interface has no German dictionary', async () => {
        const de = JSON.parse(fsLocal.readFileSync(pathLocal.join(DATA, 'de', 'strip-ui.json'), 'utf8'));
        const { comp, nodes } = mount('de', prompt('de'), { ui: de });
        await new Promise(r => setTimeout(r, 40));
        comp.selectedLevel = 'b2';
        await comp.loadAllCategories();
        comp.renderContent();

        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.ok(html.includes('Niveau:'), 'German level label');
        assert.ok(html.includes('Folgefragen'), 'German follow-up heading');
        assert.ok(html.includes('Anhören'), 'German listen button');
        assert.ok(html.includes('Als erledigt markieren'), 'German mark-done button');
        assert.ok(!html.includes('Follow-up questions'), 'no English label leaks');
    });

    await t.test('the Next button is gone from every tab', async () => {
        const { comp, nodes } = mount('en', prompt('en'));
        await new Promise(r => setTimeout(r, 40));
        comp.selectedLevel = 'b2';
        await comp.loadAllCategories();
        comp.renderContent();

        for (const id of ['speaking', 'writing']) {
            const html = nodes[`#${comp.uniqueId}_panel_${id}`].html;
            assert.ok(!html.includes('daily-strip-next-btn'), `${id}: no Next button class`);
            assert.ok(!html.includes('Next'), `${id}: no Next label`);
        }
    });

    await t.test('switching language reloads the chrome labels for the new language', async () => {
        const guideFor = (lang) => JSON.parse(fsLocal.readFileSync(pathLocal.join(DATA, lang, 'band-guide.json'), 'utf8'));
        const fakeFetch = async (url) => {
            for (const lang of ['de', 'fr']) {
                if (url.endsWith(`/${lang}/band-guide.json`)) return { ok: true, json: async () => guideFor(lang) };
                if (url.endsWith(`/${lang}/speaking.json`)) {
                    return { ok: true, json: async () => prompt(lang).filter((item) => item.id.includes(':speaking:')) };
                }
                if (url.endsWith(`/${lang}/writing.json`)) {
                    return { ok: true, json: async () => prompt(lang).filter((item) => item.id.includes(':writing:')) };
                }
            }
            return { ok: false, status: 404 };
        };
        const { Component } = setupTestEnvironment({ fetch: fakeFetch });
        const nodes = {};
        const makeNode = () => ({ html: '', addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [], set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; } });
        let shell = '';
        const attrs = { 'data-lang': 'de', 'data-slots': 'speaking', 'data-compact': 'true' };
        const element = { classList: { add() {} }, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute() {},
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()), querySelectorAll: () => [] };
        const comp = new Component(element);
        await new Promise(r => setTimeout(r, 40));
        await comp.loadBandGuide();
        comp.selectedLevel = 'b2';
        await comp.loadAllCategories();
        comp.renderContent();
        assert.ok(nodes[`#${comp.uniqueId}_panel_speaking`].html.includes('Nachfragen'), 'German label first');

        await comp.setLang('fr');
        comp.selectedLevel = 'b2';
        await comp.loadAllCategories();
        comp.renderContent();
        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.ok(html.includes('Questions de suivi'), 'French label after switching');
        assert.ok(!html.includes('Nachfragen'), 'German label gone after switching');
    });
});

test('Daily Strip exposes six exact levels for the daily library', async (t) => {
    const { helpers } = setupTestEnvironment();
    const bands = (lang, override) => Array.from(helpers.levelsForLanguage(lang, override));
    const SIX = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];

    await t.test('the component fallback and the daily registry agree', () => {
        const registry = { window: {}, localStorage: { getItem: () => null } };
        registry.window.window = registry.window;
        registry.localStorage = registry.localStorage;
        vm.createContext(registry);
        vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/data/languages.js'), 'utf8'), registry);
        assert.deepEqual(Object.keys(helpers.LEVELS_BY_LANG), Object.keys(registry.window.COSY_DAILY_LEVELS));
        for (const code of Object.keys(helpers.LEVELS_BY_LANG)) {
            assert.deepEqual(Array.from(helpers.LEVELS_BY_LANG[code]),
                Array.from(registry.window.COSY_DAILY_LEVELS[code]), `${code} matches the registry`);
        }
    });

    await t.test('the teaching roadmap stays separate from the daily library', () => {
        const registry = { window: {}, localStorage: { getItem: () => null } };
        registry.window.window = registry.window;
        registry.localStorage = registry.localStorage;
        vm.createContext(registry);
        vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/data/languages.js'), 'utf8'), registry);
        assert.deepEqual(Array.from(registry.window.COSY_LANGUAGE_LEVELS.it), ['a1', 'a2', 'b1', 'b2']);
        assert.deepEqual(Array.from(registry.window.COSY_LANGUAGE_LEVELS.de), ['a1', 'a2']);
        assert.deepEqual(Array.from(registry.window.COSY_DAILY_LEVELS.it), SIX);
        assert.deepEqual(Array.from(registry.window.COSY_DAILY_LEVELS.de), SIX);
    });

    await t.test('maps every language to all six daily bands', () => {
        for (const lang of ['en', 'fr', 'ru', 'it', 'el', 'de', 'es', 'pt', 'hy', 'ka', 'tt', 'ba', 'cv', 'br']) {
            assert.deepEqual(bands(lang), SIX, `${lang} offers A1-C2 in the daily library`);
        }
        assert.deepEqual(bands('xx'), SIX, 'unknown hosts keep every band');
    });

    await t.test('clamps a level to a narrowed mount', () => {
        assert.equal(helpers.clampLevel('c2', bands('de')), 'c2');
        assert.equal(helpers.clampLevel('c1', bands('de', 'a1,a2,b1-b2')), 'b2');
        assert.equal(helpers.clampLevel('c1-c2', bands('de', 'a1,a2,b1-b2')), 'b2');
        assert.equal(helpers.clampLevel('b1-b2', bands('en')), 'b1');
        assert.equal(helpers.clampLevel('a2', bands('en')), 'a2');
    });

    await t.test('data-levels can narrow a mount', () => {
        assert.deepEqual(bands('de', 'a1,a2,b1-b2'), ['a1', 'a2', 'b1', 'b2']);
        assert.deepEqual(bands('de', 'c1-c2,nonsense'), ['c1', 'c2']);
        assert.deepEqual(bands('de', 'a1,b2'), ['a1', 'b2']);
    });

    await t.test('a sibling host with the old two-level registry keeps every band', () => {
        const { helpers, context } = setupTestEnvironment();
        context.window.COSY_LANGUAGE_LEVELS = { en: ['a1', 'a2', 'b1-b2', 'c1-c2'] };
        assert.deepEqual(Array.from(helpers.levelsForLanguage('en')), SIX);
    });

    function mountLevel(lang, attrsExtra = {}) {
        const items = [{
            id: `${lang}:speaking:1`, prompt: 'Describe your town.', level: 'A2', curated: true,
            exam: 'X', part: 'Part 1', task: 'Talk', prep_seconds: 30, speak_seconds: 90,
            follow_ups: ['Why?', 'Where?', 'When?']
        }];
        const fakeFetch = async (url) => {
            if (url.endsWith('/band-guide.json')) return { ok: false, status: 404 };
            if (url.endsWith('/speaking.json')) return { ok: true, json: async () => items };
            if (url.endsWith('/writing.json')) return { ok: true, json: async () => [] };
            return { ok: false, status: 404 };
        };
        const env = setupTestEnvironment({ fetch: fakeFetch });
        const { Component } = env;
        const nodes = {};
        const makeNode = () => ({ html: '', addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {},
            querySelector: () => null, querySelectorAll: () => [], set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; } });
        let shell = '';
        const attrs = { 'data-lang': lang, 'data-slots': 'speaking,writing', 'data-compact': 'true', ...attrsExtra };
        const element = { classList: { add() {} }, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute() {},
            set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
            querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()), querySelectorAll: () => [] };
        return { comp: new Component(element), nodes };
    }

    await t.test('German renders every level with no ceiling note', async () => {
        const { comp, nodes } = mountLevel('de');
        await new Promise(r => setTimeout(r, 40));
        comp.selectedLevel = 'c1-c2';
        comp.clampLevelToLanguage();
        await comp.loadAllCategories();
        comp.renderContent();
        assert.equal(comp.selectedLevel, 'c1', 'a legacy pair resolves to its lower exact level');
        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        for (const band of SIX) {
            assert.ok(html.includes(`data-level="${band}"`), `${band} button`);
        }
        assert.ok(!html.includes('daily-strip-levels-note'));
    });

    await t.test('English keeps every band and shows no ceiling note', async () => {
        const { comp, nodes } = mountLevel('en');
        await new Promise(r => setTimeout(r, 40));
        comp.selectedLevel = 'c1-c2';
        await comp.loadAllCategories();
        comp.renderContent();
        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        for (const band of SIX) {
            assert.ok(html.includes(`data-level="${band}"`), `${band} button`);
        }
        assert.ok(!html.includes('daily-strip-levels-note'));
    });

    await t.test('data-levels narrows the German mount to A1-B2', async () => {
        const { comp, nodes } = mountLevel('de', { 'data-levels': 'a1,a2,b1-b2' });
        await new Promise(r => setTimeout(r, 40));
        await comp.loadAllCategories();
        comp.renderContent();
        const html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
        assert.ok(html.includes('data-level="b1"'));
        assert.ok(html.includes('data-level="b2"'));
        assert.ok(!html.includes('data-level="c1"'));
        assert.ok(!html.includes('data-level="c2"'));
    });
});

test('the tab bar wraps instead of shrinking labels into each other', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'daily-strip.css'), 'utf8');
    assert.match(css, /\.daily-strip-tabs\s*\{[^}]*flex-wrap:\s*wrap/s,
        'the tab bar must wrap when a language exposes seven tabs');
    assert.match(css, /\.daily-strip-tab\s*\{[^}]*min-width:\s*max-content/s,
        'tab labels must keep their intrinsic width so they cannot overlap');
});

test('the homepage daily language picker switches the strip in place', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    assert.equal((html.match(/data-daily-strip/g) || []).length, 1,
        'the hero must mount one daily strip, not a second copy');
    assert.match(html, /id="today-daily-picker"/);
    assert.doesNotMatch(html, /id="today-daily-strip"/);
    assert.match(html, /js\/daily-language-picker\.js/);
    assert.doesNotMatch(html, /js\/today-dictionary\.js/);

    const picker = fs.readFileSync(path.join(__dirname, '..', 'js', 'daily-language-picker.js'), 'utf8');
    assert.match(picker, /setLang\(/);
    assert.match(picker, /cosy\.dailyLang/);
    assert.doesNotMatch(picker, /new window\.COSY_DailyStrip/);
});

test('the gateway does not publish a tongue twister tab', () => {
    const { helpers } = setupTestEnvironment();
    assert.ok(!Object.prototype.hasOwnProperty.call(helpers.DAILY_SOURCES, 'tongue-twister'),
        'no daily source should fetch tongue twisters');
    for (const lang of ['en', 'fr', 'it', 'ru', 'el']) {
        const dict = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'ui', `${lang}.json`), 'utf8'));
        assert.ok(!Object.prototype.hasOwnProperty.call(dict, 'strip_tab_tongue_twister'),
            `${lang} should not label a tongue twister tab`);
    }
    const de = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'daily', 'de', 'strip-ui.json'), 'utf8'));
    assert.ok(!Object.prototype.hasOwnProperty.call(de, 'strip_tab_tongue_twister'));
});

test('Daily Strip links role-play and interview cards to their COSYgames practice', async (t) => {
    const items = [
        { id: 'en:speaking:r1', prompt: 'You are at a café. Order a drink and ask for the bill.', level: 'A2', curated: true,
          track: 'general', task: 'Order at a café', activity: 'role-play', speak_seconds: 60,
          follow_ups: ['Was the drink hot or cold?', 'How much was it?', 'Would you come back?'] },
        { id: 'en:speaking:i1', prompt: 'Tell me about yourself in three sentences.', level: 'A2', curated: true,
          track: 'general', task: 'Interview introduction', activity: 'interview', speak_seconds: 60,
          follow_ups: ['Why this role?', 'What are you good at?', 'Where do you see yourself?'] }
    ];

    const fakeFetch = async (url) => (url.endsWith('/en/speaking.json') ? { ok: true, json: async () => items } : { ok: false, status: 404 });
    const { Component, helpers } = setupTestEnvironment({ fetch: fakeFetch });
    const nodes = {};
    const makeNode = () => ({ html: '', addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {},
        querySelector: () => null, querySelectorAll: () => [], set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; } });
    let shell = '';
    const attrs = { 'data-lang': 'en', 'data-slots': 'speaking', 'data-compact': 'true' };
    const element = { classList: { add() {} }, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute() {},
        set innerHTML(v) { shell = v; }, get innerHTML() { return shell; },
        querySelector: (sel) => (nodes[sel] = nodes[sel] || makeNode()), querySelectorAll: () => [] };
    const comp = new Component(element);
    await new Promise(r => setTimeout(r, 30));
    comp.selectedLevel = 'a2';
    await comp.loadAllCategories();

    comp.categoryData.speaking = helpers.parseDailyItem(items[0]);
    comp.renderContent();
    let html = nodes[`#${comp.uniqueId}_panel_speaking`].html;
    assert.ok(html.includes('daily-strip-game-link'), 'role-play card has a game link');
    assert.ok(html.includes('COSYgames/roleplay/?level=A2'), 'links to the Roleplay game at A2');

    await t.test('interview cards and ordinary cards resolve by activity', () => {
        const { helpers } = setupTestEnvironment();
        const interview = helpers.gamePracticeLink({ activity: 'interview', level: 'A2' }, 'en');
        assert.ok(interview.href.includes('100-questions/?deck=interview'), 'interview card links to the interview deck');
        assert.ok(interview.href.includes('&lang=en'), 'interview card carries its language');
        const photo = helpers.gamePracticeLink({ activity: 'describe', level: 'A2' }, 'en');
        assert.equal(photo.href, 'https://cosylanguages.github.io/COSYgames/scene-match/?mode=photo&track=general&level=A2&lang=en');
        assert.equal(photo.labelKey, 'strip_game_photo_description');
        assert.equal(helpers.gamePracticeLink({ activity: 'interview', level: 'A2' }, 'it'), null, 'no English interview deck for Italian');
        const exact = helpers.gamePracticeLink({ activity: 'role-play', level: 'B1', raw: { id: 'en:speaking:gx3' } }, 'en');
        assert.ok(exact.href.includes('&card=en%3Aspeaking%3Agx3'), 'exact daily card id reaches Roleplay');
        const exam = helpers.gamePracticeLink({ activity: 'role-play', level: 'B1', track: 'exam', raw: { id: 'el:speaking:c46' } }, 'el');
        assert.ok(exam.href.includes('&mode=exam'), 'exam role-play opens the examiner and student cards');
    });


});

test('the track switch reads the mode from the button, not the icon span', () => {
    const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'daily-strip.js'), 'utf8');
    assert.match(source, /e\.currentTarget\.getAttribute\('data-track-mode'\)/);
    assert.doesNotMatch(source, /e\.target\.getAttribute\('data-track-mode'\)/);
});

test('all daily languages ship a complete strip dictionary', () => {
    const langs = ['de', 'es', 'pt', 'hy', 'ka', 'tt', 'ba', 'cv', 'br'];
    const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'daily-strip.js'), 'utf8');
    for (const lang of langs) {
        assert.ok(source.includes(`'${lang}'`), `${lang} is listed in STRIP_UI_LANGS`);
        const dict = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'daily', lang, 'strip-ui.json'), 'utf8'));
        assert.ok(Object.keys(dict).length >= 85, `${lang} has the full strip dictionary`);
        assert.ok(dict['strip_activity_role-play'], `${lang} has activity labels`);
        assert.ok(dict.strip_track_journal, `${lang} has the journaling label`);
    }
});

test('daily level buttons stay on one scrollable row and follow-ups are visible', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'daily-strip.css'), 'utf8');
    const home = fs.readFileSync(path.join(__dirname, '..', 'css', 'home-modern.css'), 'utf8');
    assert.match(css, /\.daily-strip-level-bar\s*\{[\s\S]*?flex-wrap:\s*nowrap/);
    assert.match(css, /\.daily-strip-level-bar\s*\{[\s\S]*?overflow-x:\s*auto/);
    assert.doesNotMatch(home, /\.hero-daily-column \.daily-strip-followups\s*\{\s*display:\s*none/);
});

test('the strip UI cache is invalidated when emoji labels are removed', () => {
    const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'daily-strip.js'), 'utf8');
    assert.match(source, /cosy_strip_ui_v6_\$\{lang\}/);
    assert.doesNotMatch(source, /cosy_strip_ui_v3_/);
});

test('strip card done state is scoped to language and level', () => {
    const { helpers, storage } = setupTestEnvironment();
    const today = helpers.getTodayKey();
    helpers.markTabDone('speaking', true, 'en.a2');
    assert.equal(helpers.isTabDone('speaking', 'en.a2'), true);
    assert.equal(helpers.isTabDone('speaking', 'el.a1'), false);
    assert.deepEqual(Array.from(helpers.getDoneTabs('en.a2')), ['speaking']);
    assert.ok(storage.has(`cosy.dailyDone.${today}.en.a2`));
    assert.ok(!storage.has(`cosy.dailyDone.${today}`));
});
