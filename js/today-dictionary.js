// "Today in the dictionary": the same noun / verb / adjective / idiom card COSYdata publishes,
// mounted on the gateway home page. The language list and slot coverage come from COSYdata's
// calendar config; if it cannot be fetched, the six languages that have calendars are used.
(function () {
    'use strict';

    const CONFIG_URL = 'https://cosylanguages.github.io/COSYdata/daily/calendar-config.json';
    const SLOT_ORDER = ['noun', 'verb', 'adjective', 'idiom'];
    const FALLBACK = {
        en: SLOT_ORDER,
        fr: SLOT_ORDER,
        it: SLOT_ORDER,
        ru: SLOT_ORDER,
        el: ['noun', 'verb', 'adjective'],
        de: ['noun', 'verb', 'adjective']
    };
    let started = false;

    function languageName(code) {
        try {
            const names = new Intl.DisplayNames([document.documentElement.lang || 'en'], { type: 'language' });
            return names.of(code) || code.toUpperCase();
        } catch (err) {
            return code.toUpperCase();
        }
    }

    function init() {
        if (started || !window.COSY_DailyStrip) return;
        const section = document.getElementById('today-dictionary');
        const host = document.getElementById('today-dictionary-strip');
        const picker = document.getElementById('today-dictionary-picker');
        if (!section || !host || !picker) return;
        started = true;

        let langs = Object.keys(FALLBACK);
        let slotsFor = (code) => FALLBACK[code] || [];

        function show(code) {
            Array.prototype.forEach.call(picker.querySelectorAll('button'), (button) => {
                button.setAttribute('aria-pressed', String(button.getAttribute('data-lang') === code));
            });
            host.innerHTML = '';
            host.setAttribute('data-lang', code);
            host.setAttribute('data-slots', slotsFor(code).join(','));
            host.setAttribute('data-compact', 'true');
            host.setAttribute('data-title', window.t ? window.t('today_dictionary_strip_title', 'Daily vocabulary') : 'Daily vocabulary');
            host.__dailyStripInstance = new window.COSY_DailyStrip(host);
        }

        function render() {
            let pinned = null;
            try { pinned = localStorage.getItem('cosy.pinnedLang'); } catch (err) { /* storage unavailable */ }
            const initial = langs.indexOf(pinned) > -1 ? pinned : (langs.indexOf('en') > -1 ? 'en' : langs[0]);
            picker.innerHTML = '';
            langs.forEach((code) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.setAttribute('data-lang', code);
                button.textContent = languageName(code);
                button.addEventListener('click', () => show(code));
                picker.appendChild(button);
            });
            section.hidden = false;
            show(initial);
        }

        fetch(CONFIG_URL, { cache: 'no-cache' })
            .then((res) => (res.ok ? res.json() : null))
            .then((config) => {
                if (config) {
                    const union = [];
                    SLOT_ORDER.forEach((slot) => {
                        ((config[slot] && config[slot].languages) || []).forEach((code) => {
                            if (union.indexOf(code) < 0) union.push(code);
                        });
                    });
                    if (union.length) langs = union;
                    slotsFor = (code) => SLOT_ORDER.filter((slot) => (
                        config[slot] && Array.isArray(config[slot].languages) && config[slot].languages.indexOf(code) > -1
                    ));
                }
                render();
            })
            .catch(render);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
