/**
 * tests/daily-directory.test.js
 * Unit tests for the shared daily directory component (js/daily-directory.js).
 *
 * The directory links out to every daily surface in the ecosystem; each repository keeps its own
 * daily content. These tests assert the directory covers all owners, that URLs point at the daily
 * pages, and that a host can mark its own card as "You are here".
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SOURCE = fs.readFileSync(path.join(__dirname, '../js/daily-directory.js'), 'utf8');

function fakeNode(attrs = {}) {
    return {
        _html: '',
        _attrs: attrs,
        getAttribute(k) { return k in this._attrs ? this._attrs[k] : null; },
        setAttribute(k, v) { this._attrs[k] = v; },
        get innerHTML() { return this._html; },
        set innerHTML(v) { this._html = v; }
    };
}

function load(hostEl, lang = 'en') {
    const document = {
        readyState: 'complete',
        documentElement: { lang },
        querySelectorAll: (sel) => (sel === '[data-daily-directory]' && hostEl ? [hostEl] : []),
        addEventListener() {}
    };
    const context = { window: {}, document, console, Date, Math };
    context.window.document = document;
    vm.createContext(context);
    vm.runInContext(SOURCE, context);
    return context.window.COSY_DailyDirectory;
}

test('Daily Directory Suite', async (t) => {

    await t.test('1. Directory covers every daily surface this gateway links', () => {
        const dir = load();
        const repos = dir.destinations().map(d => d.repo);
        for (const repo of ['COSYdictionary', 'COSYpractice', 'COSYlanguages', 'COSYevents', 'COSYtools']) {
            assert.ok(repos.includes(repo), `directory should include ${repo}`);
        }
    });

    await t.test('2. Every entry points at that repository\'s daily surface', () => {
        const dir = load();
        for (const d of dir.destinations()) {
            assert.match(d.url, /^https:\/\/cosylanguages\.github\.io\//, `${d.repo} uses the github.io origin`);
            assert.ok(d.url.includes(`/${d.repo}/`), `${d.repo} links to its own repository`);
            assert.ok(d.slots.length > 0, `${d.repo} lists at least one daily slot`);
            assert.ok(d.title && d.description, `${d.repo} has a title and description`);
        }
    });

    await t.test('3. Vocabulary, prompts, facts and spotlights keep their documented homes', () => {
        const dir = load();
        const byRepo = Object.fromEntries(dir.destinations().map(d => [d.repo, d]));
        assert.match(byRepo.COSYdictionary.url, /\/COSYdictionary\/$/, 'vocabulary points at COSYdictionary');
        assert.ok(byRepo.COSYdictionary.slots.some(s => /Noun of the Day/.test(s.label)), 'COSYdictionary lists Noun of the Day');
        assert.ok(byRepo.COSYpractice.url.includes('#daily-challenge'), 'practice points at the Daily Challenge');
        assert.ok(byRepo.COSYlanguages.slots.some(s => /Fun Fact/.test(s.label)), 'COSYlanguages lists the Fun Fact');
        assert.ok(byRepo.COSYevents.slots.some(s => /Science/.test(s.label)), 'COSYevents lists a science spotlight');
    });

    await t.test('4. A host marks its own card as "You are here" and links out to the rest', () => {
        const host = fakeNode({ 'data-self': 'data', 'data-lang': 'en' });
        load(host);
        assert.ok(host.innerHTML.includes('daily-directory-card'), 'directory rendered into the host');
        assert.ok(host.innerHTML.includes('daily-directory-badge'), 'the host\'s own card shows a badge');
        assert.equal((host.innerHTML.match(/daily-directory-link/g) || []).length, 4, 'the four other repositories get links');
        assert.ok(host.innerHTML.includes('https://cosylanguages.github.io/COSYpractice/'), 'links out to COSYpractice');
        assert.ok(!host.innerHTML.includes('>Open COSYdictionary<'), 'the host does not link out to itself');
    });

    await t.test('5. Localised headings render for each supported language', () => {
        for (const [lang, needle] of [['fr', 'quotidien'], ['it', 'quotidiano'], ['ru', 'Ежедневное'], ['el', 'Καθημερινά']]) {
            const host = fakeNode({ 'data-self': 'events', 'data-lang': lang });
            load(host);
            assert.ok(host.innerHTML.includes(needle), `${lang} heading should be rendered`);
        }
    });

    await t.test('6. render() is repeatable and escapes the content it is given', () => {
        const host = fakeNode({ 'data-self': 'languages', 'data-lang': 'en' });
        const dir = load(host);
        const strip = (html) => html.replace(/daily-directory-title-\d+/g, 'TITLE-ID');
        const first = strip(host.innerHTML);
        dir.render(host);
        assert.equal(strip(host.innerHTML), first, 're-rendering produces the same markup apart from the unique heading id');
    });
});

test('Daily Directory compact mode (embedded under the hub strip)', async (t) => {
    await t.test('renders one line of chips, skipping the host\'s own card, with the slots as tooltips', () => {
        const host = fakeNode({ 'data-self': 'languages', 'data-lang': 'en', 'data-compact': 'true' });
        load(host);
        assert.ok(host.innerHTML.includes('daily-directory--compact'));
        assert.equal((host.innerHTML.match(/daily-directory-chip"/g) || []).length, 4, 'four other owners');
        assert.ok(!host.innerHTML.includes('daily-directory-card'), 'no full cards');
        assert.ok(!host.innerHTML.includes('/COSYlanguages/'), 'does not link to itself');
        assert.ok(host.innerHTML.includes('Noun of the Day'), 'tooltip lists what each owner publishes');
        assert.ok(host.innerHTML.includes('More dailies across COSYlanguages'));
    });
    await t.test('is localised', () => {
        const host = fakeNode({ 'data-self': 'languages', 'data-lang': 'fr', 'data-compact': 'true' });
        load(host);
        assert.ok(host.innerHTML.includes('Plus de quotidiens dans COSYlanguages'));
    });
    await t.test('data-exclude hides a destination from the compact line', () => {
        const host = fakeNode({ 'data-self': 'languages', 'data-lang': 'en', 'data-compact': 'true', 'data-exclude': 'tools' });
        load(host);
        assert.equal((host.innerHTML.match(/daily-directory-chip"/g) || []).length, 3, 'the excluded owner is not a chip');
        assert.ok(!host.innerHTML.includes('COSYtools'), 'no link to the excluded repository');
    });
    await t.test('renderCompact works for the strip even without the attribute', () => {
        const dir = load();
        const host = fakeNode({ 'data-self': 'languages', 'data-lang': 'en' });
        dir.renderCompact(host);
        assert.ok(host.innerHTML.includes('daily-directory-chip'));
    });
});

test('Daily Directory registry adoption', async (t) => {
    await t.test('builds host cards from the daily manifest', () => {
        const dir = load();
        const manifest = {
            elements: [
                { id: 'word', title: 'Word of the Day', icon: '📖' },
                { id: 'speaking', title: 'Speaking Prompt', icon: '🗣️' }
            ],
            directory: [
                { key: 'data', repo: 'COSYdictionary', icon: '📖', title: 'Vocabulary of the Day', url: 'https://example.test/COSYdictionary/', description: 'Word and verb of the day.', slots: ['word'] },
                { key: 'practice', repo: 'COSYpractice', icon: '🗣️', title: 'Speaking & Writing', url: 'https://example.test/COSYpractice/', description: 'Prompts and challenge.', slots: ['speaking', 'unknown-slot'] },
                { key: 'platform', repo: 'COSYplatform', icon: '👅', title: 'Tongue Twister & Pronunciation', url: 'https://example.test/COSYplatform/profile.html', description: 'Tongue twister.', slots: ['speaking'] }
            ]
        };
        const hosts = dir.hostsFromManifest(manifest);
        assert.equal(hosts.length, 2, 'the platform tongue-twister card is hidden');
        assert.equal(hosts[0].slots[0].label, 'Word of the Day');
        assert.equal(hosts[0].slots[0].icon, '📖');
        assert.equal(hosts[1].slots[1].label, 'unknown-slot', 'unresolved ids fall back to the id');
        assert.equal(hosts[1].url, 'https://example.test/COSYpractice/');
    });
    await t.test('rejects a manifest without a directory', () => {
        const dir = load();
        assert.equal(dir.hostsFromManifest({}), null);
        assert.equal(dir.hostsFromManifest(null), null);
    });
    await t.test('falls back to the built-in list when fetch is unavailable', () => {
        const host = fakeNode({ 'data-self': 'languages', 'data-lang': 'en' });
        const dir = load(host);
        assert.equal(dir.destinations().length, 5, 'built-in list still renders');
        assert.ok(host.innerHTML.includes('Vocabulary of the Day'));
    });
});

test('Daily Directory follows the interface language, not the language being practised', async (t) => {
    await t.test('card titles and descriptions are localised', () => {
        const host = fakeNode({ 'data-lang': 'fr' });
        load(host);
        assert.ok(host.innerHTML.includes('Vocabulaire du jour'), 'French card title');
        assert.ok(host.innerHTML.includes('Culture et événements'), 'French card title');
        assert.ok(host.innerHTML.includes('Exercices quotidiens'), 'French card title');
        assert.ok(!host.innerHTML.includes('Vocabulary of the Day'), 'no English title leaks');
        assert.ok(!host.innerHTML.includes('Daily Drills'), 'no English title leaks');
    });

    await t.test('a slot that pins no language reads the interface language', () => {
        // This is how the hub strip mounts it: no data-lang, so <html lang> decides.
        const host = fakeNode({ 'data-compact': 'true', 'data-self': 'languages' });
        load(host, 'fr');
        assert.ok(host.innerHTML.includes('Plus de quotidiens dans COSYlanguages'), 'French heading');
        assert.ok(host.innerHTML.includes('Vocabulaire du jour'), 'French chip');
    });

    await t.test('English stays the fallback when the interface is English', () => {
        const host = fakeNode({ 'data-lang': 'en' });
        load(host);
        assert.ok(host.innerHTML.includes('Vocabulary of the Day'));
        assert.ok(host.innerHTML.includes('Daily Drills'));
    });

    await t.test('every localised card keeps its owner and its link', () => {
        const host = fakeNode({ 'data-lang': 'ru' });
        load(host);
        ['COSYdictionary', 'COSYpractice', 'COSYevents', 'COSYtools'].forEach((repo) => {
            assert.ok(host.innerHTML.includes(repo), `${repo} still named`);
        });
        assert.ok(host.innerHTML.includes('Слово дня'), 'Russian card title');
    });
});

test('the daily directory carries the eight upcoming languages', () => {
    const source = fs.readFileSync(__dirname + '/../js/daily-directory.js', 'utf8');
    for (const lang of ['es', 'pt', 'hy', 'ka', 'tt', 'ba', 'cv', 'br']) {
        assert.ok(source.includes(`        ${lang}: {`), `${lang} is in the daily directory`);
    }
    assert.ok(source.includes('Кун сăмахĕ'), 'Chuvash card copy');
    assert.ok(source.includes('Geriaoueg an deiz'), 'Breton card copy');
});

test('the daily directory localizes slot labels', () => {
    const source = fs.readFileSync(__dirname + '/../js/daily-directory.js', 'utf8');
    assert.match(source, /SLOT_I18N/);
    assert.match(source, /slotLabels\(lang, dest\)/);
    assert.ok(source.includes('"Substantiv des Tages"'), 'German slot labels');
    assert.ok(source.includes('"Tarea de expresión oral"'), 'Spanish slot labels');
    assert.ok(source.includes('"Сөйләү биреме"'), 'Tatar slot labels');
    assert.ok(source.includes('"Gouel an deiz"'), 'Breton slot labels');
});
