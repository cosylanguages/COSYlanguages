// Compact language picker for the homepage daily strip. It switches the strip in
// place through the strip's public setLang() and never mounts a second card.
(function () {
    'use strict';

    const active = Array.isArray(window.COSY_LANGUAGES) ? window.COSY_LANGUAGES : [];
    const upcoming = Array.isArray(window.COSY_UPCOMING_LANGUAGES) ? window.COSY_UPCOMING_LANGUAGES : [];
    const LANGUAGE_META = new Map(active.concat(upcoming).map((language) => [language.code, language]));
    const LANGUAGES = Array.from(LANGUAGE_META.keys());
    const STORAGE_KEY = 'cosy.dailyLang';
    let started = false;

    function languageName(code) {
        let name = '';
        try {
            const names = new Intl.DisplayNames([document.documentElement.lang || 'en'], { type: 'language' });
            name = names.of(code) || '';
        } catch (err) {
            name = '';
        }
        if (!name || name.toLowerCase() === String(code).toLowerCase()) {
            const meta = LANGUAGE_META.get(code);
            name = (meta && (meta.name || meta.native)) || String(code).toUpperCase();
        }
        return name;
    }

    function readStored() {
        try {
            return localStorage.getItem(STORAGE_KEY);
        } catch (err) {
            return null;
        }
    }

    function store(code) {
        try {
            localStorage.setItem(STORAGE_KEY, code);
        } catch (err) {
            // storage unavailable
        }
    }

    function init() {
        if (started) return;
        const picker = document.getElementById('today-daily-picker');
        const strip = document.querySelector('.hero-daily-column [data-daily-strip]');
        if (!picker || !strip || !LANGUAGES.length) return;
        started = true;

        function dailyStrip() {
            return strip.__dailyStripInstance || null;
        }

        function currentCode() {
            const stripInstance = dailyStrip();
            return (stripInstance && stripInstance.lang) || strip.getAttribute('data-lang') || document.documentElement.lang || 'en';
        }

        function moreLabel() {
            return (window.t && window.t('lang_more')) || '+ 9 languages';
        }

        function relabel(select) {
            if (!select) return;
            const label = moreLabel();
            if (select.getAttribute('data-language-more-label') !== label) {
                select.setAttribute('data-language-more-label', label);
            }
            Array.from(select.options).forEach((option) => {
                const name = languageName(option.value);
                if (option.textContent !== name) option.textContent = name;
            });
        }

        function sync(rebuildLabels) {
            const select = picker.querySelector('select');
            if (!select) return;
            const code = currentCode();
            if (select.value !== code) select.value = code;
            if (window.COSYLanguageMenu) window.COSYLanguageMenu.refresh(select);
            if (rebuildLabels) {
                relabel(select);
                if (window.COSYLanguageMenu && select.dataset.clmReady) {
                    window.COSYLanguageMenu.rebuild(select);
                    const rebuilt = picker.querySelector('select');
                    if (rebuilt) rebuilt.value = code;
                }
            }
        }

        function choose(code) {
            if (LANGUAGES.indexOf(code) === -1) return;
            store(code);
            const select = picker.querySelector('select');
            if (select) {
                select.value = code;
                if (window.COSYLanguageMenu) window.COSYLanguageMenu.refresh(select);
            }
            const stripInstance = dailyStrip();
            if (stripInstance && typeof stripInstance.setLang === 'function' && currentCode() !== code) {
                stripInstance.setLang(code).then(() => sync(false)).catch(() => sync(false));
            } else {
                strip.setAttribute('data-lang', code);
                sync(false);
            }
        }

        function render() {
            picker.innerHTML = '';
            const select = document.createElement('select');
            select.className = 'daily-lang-select';
            select.setAttribute('aria-label', (window.t && window.t('today_dictionary_language')) || 'Practice language');
            select.setAttribute('data-language-more-label', moreLabel());
            LANGUAGES.forEach((code) => {
                const option = document.createElement('option');
                option.value = code;
                option.textContent = languageName(code);
                select.appendChild(option);
            });
            select.addEventListener('change', () => choose(select.value));
            picker.appendChild(select);
            if (window.COSYLanguageMenu) window.COSYLanguageMenu.enhance(select);

            const stored = readStored();
            if (stored && LANGUAGES.indexOf(stored) > -1) {
                choose(stored);
            } else {
                select.value = currentCode();
                sync();
            }
        }

        const onInterfaceLanguage = () => setTimeout(() => sync(true), 0);
        document.addEventListener('cosyLanguageChanged', onInterfaceLanguage);
        window.addEventListener('cosy:langchange', onInterfaceLanguage);
        document.addEventListener('cosy:dailylangchange', () => sync(true));
        document.addEventListener('cosyI18nReady', () => sync(true), { once: true });

        render();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
