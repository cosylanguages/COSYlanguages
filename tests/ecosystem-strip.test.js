/**
 * tests/ecosystem-strip.test.js
 * Unit tests for the shared ecosystem dock (js/ecosystem-strip.js).
 *
 * The dock is the compact "🌐 Ecosystem" launcher in the bottom-right corner of every
 * COSYlanguages site except the hub. These tests assert the canonical link set and order,
 * that the host's own site is left out, that COSYmanuals is public, that COSYworld is part
 * of the map, and that the reserved student/teacher tier stays visible but locked until the
 * visitor signs in.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SOURCE = fs.readFileSync(path.join(__dirname, '../js/ecosystem-strip.js'), 'utf8');

function fakeNode(attrs = {}) {
    return {
        _html: '',
        _attrs: attrs,
        _classes: [],
        getAttribute(k) { return k in this._attrs ? this._attrs[k] : null; },
        hasAttribute(k) { return k in this._attrs; },
        setAttribute(k, v) { this._attrs[k] = v; },
        querySelector() { return null; },
        classList: {
            add(c) { if (!this._owner._classes.includes(c)) this._owner._classes.push(c); },
            toggle() {}
        },
        get innerHTML() { return this._html; },
        set innerHTML(v) { this._html = v; }
    };
}

function makeHost(selfKey) {
    const host = fakeNode(selfKey ? { 'data-self': selfKey } : {});
    host.classList._owner = host;
    return host;
}

// A minimal <button> for the theme toggle the dock may create.
function fakeButton() {
    return {
        type: '', id: '', className: '', textContent: '',
        _attrs: {},
        setAttribute(k, v) { this._attrs[k] = v; },
        hasAttribute(k) { return k in this._attrs; },
        getAttribute(k) { return k in this._attrs ? this._attrs[k] : null; }
    };
}

function load(hostEl, storage = {}, lang = 'en', opts = {}) {
    const store = Object.assign({}, storage);
    const docEl = {
        lang,
        _attrs: {},
        style: {},
        getAttribute(k) { return k in this._attrs ? this._attrs[k] : null; },
        setAttribute(k, v) { this._attrs[k] = v; },
        classList: {
            _set: new Set(),
            toggle(c, on) { if (on) this._set.add(c); else this._set.delete(c); },
            contains(c) { return this._set.has(c); }
        }
    };
    const document = {
        readyState: 'complete',
        documentElement: docEl,
        body: opts.body,
        createElement: () => fakeButton(),
        querySelector(sel) {
            if (opts.querySelector) return opts.querySelector(sel);
            // Default: an opted-in mount is found only when the host carries the attribute.
            if (sel === '[data-ecosystem-strip][data-theme-toggle]') {
                return hostEl && hostEl.hasAttribute && hostEl.hasAttribute('data-theme-toggle') ? hostEl : null;
            }
            return null;
        },
        querySelectorAll(sel) {
            if (sel === '[data-ecosystem-strip]') return hostEl ? [hostEl] : [];
            if (sel === '[data-ecosystem-links]') return opts.globalLinks ? [opts.globalLinks] : [];
            if (sel === '[data-ecosystem-tools]') return opts.globalTools ? [opts.globalTools] : [];
            return opts.controls || [];
        },
        addEventListener() {}
    };
    const localStorage = {
        getItem: (k) => (k in store ? store[k] : null),
        setItem: (k, v) => { store[k] = String(v); },
        removeItem: (k) => { delete store[k]; }
    };
    const window = {
        localStorage,
        addEventListener() {},
        matchMedia: () => ({ matches: !!opts.systemDark, addEventListener() {} })
    };
    const context = { window, document, console, Date, Math, JSON, Set };
    context.window.document = document;
    vm.createContext(context);
    vm.runInContext(SOURCE, context);
    return { api: context.window.COSY_EcosystemStrip, document, docEl, store, window };
}

const PUBLIC_KEYS = ['languages', 'data', 'tools', 'practice', 'manuals', 'events', 'games', 'magazine', 'world'];
const MEMBER_KEYS = ['platform', 'live-classroom'];

function liveSession() {
    return JSON.stringify({ access_token: 'token', refresh_token: 'refresh', expires_at: Math.floor(Date.now() / 1000) + 3600 });
}

// Cards are anchors with data-key and href. Parsing the attribute block keeps the test
// independent of the card's nested icon/title/promise markup.
function cardsOf(html) {
    return [...html.matchAll(/<a class="[^"]*cosy-strip-link[^"]*"([^>]*)>/g)].map((m) => {
        const attrs = m[1];
        return {
            url: (attrs.match(/href="([^"]+)"/) || [])[1],
            key: (attrs.match(/data-key="([^"]+)"/) || [])[1],
            locked: /data-locked="true"/.test(attrs)
        };
    });
}

test('Ecosystem Dock Suite', async (t) => {

    await t.test('1. Canonical free and member set, in order, for a signed-out visitor', () => {
        const host = makeHost('studio'); // not a public site, so nothing is filtered out
        load(host);
        assert.deepEqual(cardsOf(host.innerHTML).map((c) => c.key), PUBLIC_KEYS.concat(MEMBER_KEYS));
        assert.ok(cardsOf(host.innerHTML).filter((c) => c.key === 'platform')[0].locked, 'member cards start locked');
    });

    await t.test('2. The host\'s own site is left out', () => {
        for (const self of PUBLIC_KEYS) {
            const host = makeHost(self);
            load(host);
            const keys = cardsOf(host.innerHTML).map((c) => c.key);
            assert.deepEqual(keys, PUBLIC_KEYS.filter((k) => k !== self).concat(MEMBER_KEYS), `${self}: own link must be removed`);
            assert.equal(keys.length, PUBLIC_KEYS.length + MEMBER_KEYS.length - 1);
        }
    });

    await t.test('3. Every link points at its repository on the github.io origin', () => {
        const host = makeHost('events');
        load(host);
        for (const card of cardsOf(host.innerHTML)) {
            assert.match(card.url, /^https:\/\/cosylanguages\.github\.io\//);
        }
    });

    await t.test('4. Signed-out visitors see both tiers, with member cards locked', () => {
        const host = makeHost('events');
        load(host, {});
        const cards = cardsOf(host.innerHTML);
        const platform = cards.find((c) => c.key === 'platform');
        assert.ok(platform, 'the reserved tier stays visible');
        assert.ok(platform.locked, 'the reserved tier is locked while signed out');
        assert.match(platform.url, /login\.html\?redirect=/, 'locked cards lead to sign-in');
        assert.ok(cards.some((c) => c.key === 'manuals'), 'manuals are public');
        assert.ok(cards.some((c) => c.key === 'world'), 'COSYworld is part of the map');
        assert.ok(host.innerHTML.includes('Students &amp; teachers'), 'the reserved tier is labelled');
    });

    await t.test('5. Signed-in visitors see the member tier unlocked', () => {
        const host = makeHost('events');
        load(host, { 'cosy-auth': liveSession() });
        const cards = cardsOf(host.innerHTML);
        const keys = cards.map((c) => c.key);
        assert.ok(keys.includes('platform'), 'platform link shown when signed in');
        assert.ok(keys.includes('live-classroom'), 'live classroom link shown when signed in');
        assert.ok(!cards.find((c) => c.key === 'platform').locked, 'platform is unlocked');
        assert.ok(keys.includes('manuals'), 'manuals link stays public');
        assert.equal(keys.length, PUBLIC_KEYS.length + MEMBER_KEYS.length - 1);
    });

    await t.test('6. An expired or malformed session counts as signed out', () => {
        const expired = JSON.stringify({ access_token: 't', expires_at: Math.floor(Date.now() / 1000) - 10 });
        const host = makeHost('events');
        load(host, { 'cosy-auth': expired });
        assert.ok(cardsOf(host.innerHTML).find((c) => c.key === 'platform').locked);

        const host2 = makeHost('events');
        load(host2, { 'cosy-auth': '{not json' });
        assert.ok(cardsOf(host2.innerHTML).find((c) => c.key === 'platform').locked);
    });

    await t.test('7. Renders the dock, the panel and the branded container', () => {
        const host = makeHost('data');
        load(host);
        assert.ok(host.innerHTML.includes('🌐 COSYlanguages Ecosystem:'));
        assert.ok(host.innerHTML.includes('class="cosy-eco-panel-body"'));
        assert.ok(host.innerHTML.includes('class="cosy-eco-trigger"'));
        assert.match(host.innerHTML, /class="cosy-eco-trigger"[^>]*aria-label="[^"]+"/, 'the icon-only trigger needs an accessible name');
        assert.ok(host.innerHTML.includes('class="cosy-eco-panel"'));
        assert.ok(host.innerHTML.includes('aria-expanded="false"'));
        assert.ok(host.innerHTML.includes('data-key="world"'));
        assert.ok(host.innerHTML.includes('You are here'));
        assert.ok(host.innerHTML.includes('COSYdictionary'));
        assert.ok(host._classes.includes('cosy-ecosystem-strip'));
        assert.equal(host.getAttribute('role'), 'navigation');
    });

    await t.test('8. Brand and label follow the page language', () => {
        const fr = makeHost('events');
        load(fr, {}, 'fr');
        assert.ok(fr.innerHTML.includes('Écosystème COSYlanguages'));
        assert.equal(fr.getAttribute('aria-label'), 'Produits de l’écosystème COSYlanguages');

        const ru = makeHost('events');
        load(ru, {}, 'ru');
        assert.ok(ru.innerHTML.includes('Экосистема COSYlanguages'));

        const unknown = makeHost('events');
        load(unknown, {}, 'zz');
        assert.ok(unknown.innerHTML.includes('🌐 COSYlanguages Ecosystem:'), 'unknown language falls back to English');
    });

    await t.test('9. A host control inside the mount is moved into the dock', () => {
        const toggle = { id: 'cosy-theme-toggle' };
        const slot = { _kids: [], appendChild(n) { this._kids.push(n); } };
        const host = {
            _html: '', _attrs: { 'data-self': 'tools' }, _classes: [],
            classList: { add(c) { host._classes.push(c); } },
            getAttribute(k) { return k in this._attrs ? this._attrs[k] : null; },
            setAttribute(k, v) { this._attrs[k] = v; },
            get innerHTML() { return this._html; },
            set innerHTML(v) { this._html = v; },
            querySelector(sel) {
                if (sel.indexOf('cosy-theme-toggle') !== -1) return toggle;
                if (sel === '.cosy-eco-panel') return null;
                if (sel === '.cosy-strip-extra') {
                    return host._html.includes('cosy-strip-extra') ? slot : null;
                }
                return null;
            }
        };
        load(host);
        assert.deepEqual(slot._kids, [toggle], 'the live control node is moved into the trailing slot');
        assert.ok(host.innerHTML.includes('cosy-strip-extra'));
        assert.ok(host.innerHTML.includes('COSYlanguages'), 'links still render');
    });

    await t.test('10. Pages that do not opt in are left untouched', () => {
        const host = makeHost('events'); // no data-theme-toggle
        const { docEl, api } = load(host);
        assert.equal(docEl.getAttribute('data-theme'), null, 'no theme attribute set');
        assert.equal(api.getTheme(), 'light');
    });

    await t.test('11. Opted-in page ignores a saved dark theme (light-only)', () => {
        const host = makeHost('manuals');
        host.setAttribute('data-theme-toggle', '');
        const { docEl } = load(host, { 'cosy.theme': 'dark' });
        assert.equal(docEl.getAttribute('data-theme'), 'light');
    });

    await t.test('12. Legacy dark keys are ignored (light-only)', () => {
        const host = makeHost('manuals');
        host.setAttribute('data-theme-toggle', '');
        const { docEl } = load(host, { cosy_theme: 'dark' });
        assert.equal(docEl.getAttribute('data-theme'), 'light');
    });

    await t.test('13. The page stays light whatever the system preference', () => {
        const darkHost = makeHost('manuals');
        darkHost.setAttribute('data-theme-toggle', '');
        assert.equal(load(darkHost, {}, 'en', { systemDark: true }).docEl.getAttribute('data-theme'), 'light');

        const lightHost = makeHost('manuals');
        lightHost.setAttribute('data-theme-toggle', '');
        assert.equal(load(lightHost, {}, 'en', { systemDark: false }).docEl.getAttribute('data-theme'), 'light');
    });

    await t.test('14. Toggling never switches the page to dark (light-only)', () => {
        const host = makeHost('manuals');
        host.setAttribute('data-theme-toggle', '');
        const { api, docEl } = load(host, { 'cosy.theme': 'light' });
        api.toggleTheme();
        assert.equal(docEl.getAttribute('data-theme'), 'light');
        assert.equal(api.getTheme(), 'light');
    });

    await t.test('15. A page that ships its own control gets no second toggle', () => {
        const host = makeHost('events');
        host.setAttribute('data-theme-toggle', '');
        const own = { _attrs: {}, setAttribute(k, v) { this._attrs[k] = v; }, hasAttribute(k) { return k in this._attrs; } };
        const slot = { _kids: [], appendChild(n) { this._kids.push(n); }, querySelector() { return null; } };
        const host2 = makeHost('events');
        host2.setAttribute('data-theme-toggle', '');
        host2.querySelector = (sel) => {
            if (sel === '.cosy-eco-panel') return null;
            if (sel === '.cosy-strip-extra') return slot;
            return null;
        };
        load(host2, { 'cosy.theme': 'dark' }, 'en', {
            controls: [own],
            querySelector: (sel) => {
                if (sel === '[data-ecosystem-strip][data-theme-toggle]') return host2;
                if (sel === '[data-ecosystem-strip]') return host2;
                if (sel.indexOf('#cosy-theme-toggle') === 0) return null;
                return own; // THEME_CONTROL_SELECTOR matches an existing control
            }
        });
        assert.deepEqual(slot._kids, [], 'no extra toggle is appended');
        assert.equal(own._attrs['aria-pressed'], 'false', 'the existing control reflects light-only');
    });
    await t.test('16. A host top bar gets one trigger, not four quick links', () => {
        const nav = {
            _html: '',
            _attrs: { 'data-ecosystem-links': '' },
            hasAttribute(k) { return k in this._attrs; },
            getAttribute(k) { return k in this._attrs ? this._attrs[k] : null; },
            setAttribute(k, v) { this._attrs[k] = v; },
            get innerHTML() { return this._html; },
            set innerHTML(v) { this._html = v; }
        };
        const host = makeHost('events');
        load(host, {}, 'en', {
            globalLinks: nav,
            querySelector: (sel) => (sel === '[data-ecosystem-trigger]' && nav._html.includes('data-ecosystem-trigger') ? nav : null)
        });
        assert.ok(nav._html.includes('data-ecosystem-trigger'), 'the top bar receives the trigger');
        assert.ok(nav._html.includes('Ecosystem'), 'the trigger is labelled');
        assert.equal((nav._html.match(/<a /g) || []).length, 0, 'no duplicate quick links');
        assert.ok(host._classes.includes('has-topbar-trigger'), 'the dock yields to the top bar');
    });

});
