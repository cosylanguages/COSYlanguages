// Compact language picker for the homepage daily strip. It switches the strip in
// place through the strip's public setLang() and never mounts a second card.
(function () {
    'use strict';

    const LANGUAGES = Array.isArray(window.COSY_LANGUAGES)
        ? window.COSY_LANGUAGES.map((language) => language.code)
        : [];
    const STORAGE_KEY = 'cosy.dailyLang';
    let started = false;

    function languageName(code) {
        try {
            const names = new Intl.DisplayNames([document.documentElement.lang || 'en'], { type: 'language' });
            return names.of(code) || code.toUpperCase();
        } catch (err) {
            return code.toUpperCase();
        }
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

        function sync() {
            const stripInstance = dailyStrip();
            const current = (stripInstance && stripInstance.lang) || strip.getAttribute('data-lang') || document.documentElement.lang || 'en';
            Array.prototype.forEach.call(picker.querySelectorAll('button'), (button) => {
                button.setAttribute('aria-pressed', String(button.getAttribute('data-lang') === current));
            });
        }

        function choose(code) {
            store(code);
            const stripInstance = dailyStrip();
            if (stripInstance && typeof stripInstance.setLang === 'function') {
                stripInstance.setLang(code).then(sync).catch(sync);
            } else {
                strip.setAttribute('data-lang', code);
            }
            sync();
        }

        function render() {
            picker.innerHTML = '';
            LANGUAGES.forEach((code) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.setAttribute('data-lang', code);
                button.textContent = languageName(code);
                button.addEventListener('click', () => choose(code));
                picker.appendChild(button);
            });
            const stored = readStored();
            if (stored && LANGUAGES.indexOf(stored) > -1) {
                choose(stored);
            } else {
                sync();
            }
        }

        document.addEventListener('cosyLanguageChanged', sync);
        window.addEventListener('cosy:langchange', sync);

        render();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
