/**
 * js/data/languages.js
 * Master single-source-of-truth language registry for COSYlanguages.
 */

window.TRANSLATION_MAP = {
    'en': 'js/data/germanic/en/translations.js',
    'fr': 'js/data/romance/fr/translations.js',
    'it': 'js/data/romance/it/translations.js',
    'ru': 'js/data/slavic/ru/translations.js',
    'el': 'js/data/hellenic/el/translations.js'
};

// Master language registry (5 official languages).
// status: 'active' (lessons offered)
// groupLessons: true (group lessons offered in en, fr, it, ru)
// hasFreeVocabulary: true

window.COSY_LANGUAGES = [
  { code: 'en', name: 'English', native: 'English',  status: 'active', icon: '🇬🇧', flag: '🇬🇧', groupLessons: true,  hasFreeVocabulary: true, family: 'germanic', img: 'cosyenglish.png', has_cases: false, has_data: true },
  { code: 'fr', name: 'French',  native: 'Français', status: 'active', icon: '🇫🇷', flag: '🇫🇷', groupLessons: true,  hasFreeVocabulary: true, family: 'romance',  img: 'cosyfrench.png',  has_cases: false, has_data: true },
  { code: 'it', name: 'Italian', native: 'Italiano', status: 'active', icon: '🇮🇹', flag: '🇮🇹', groupLessons: true,  hasFreeVocabulary: true, family: 'romance',  img: 'cosyitalian.png', has_cases: false, has_data: true },
  { code: 'ru', name: 'Russian', native: 'Русский',  status: 'active', icon: '🇷🇺', flag: '🇷🇺', groupLessons: true,  hasFreeVocabulary: true, family: 'slavic',   img: 'cosyrussian.png', has_cases: true,  has_data: true },
  { code: 'el', name: 'Greek',   native: 'Ελληνικά', status: 'active', icon: '🇬🇷', flag: '🇬🇷', groupLessons: false, hasFreeVocabulary: true, family: 'hellenic', img: 'cosygreek.png',   has_cases: true,  has_data: true }
];

// Languages with data and daily content in the ecosystem but no lessons yet.
// Kept out of COSY_LANGUAGES on purpose: the nav, the language panel and
// getAvailableLanguages() must keep listing only the languages we teach.
window.COSY_UPCOMING_LANGUAGES = [
  { code: 'de', name: 'German',     native: 'Deutsch',    status: 'coming_soon', icon: '🇩🇪', family: 'germanic', hasFreeVocabulary: true },
  { code: 'es', name: 'Spanish',    native: 'Español',    status: 'coming_soon', icon: '🇪🇸', family: 'romance',  hasFreeVocabulary: true },
  { code: 'pt', name: 'Portuguese', native: 'Português',  status: 'coming_soon', icon: '🇵🇹', family: 'romance',  hasFreeVocabulary: true },
  { code: 'hy', name: 'Armenian',   native: 'Հայերեն',    status: 'coming_soon', icon: '🇦🇲', family: 'armenian', hasFreeVocabulary: true },
  { code: 'ka', name: 'Georgian',   native: 'ქართული',    status: 'coming_soon', icon: '🇬🇪', family: 'kartvelian', hasFreeVocabulary: true },
  { code: 'tt', name: 'Tatar',      native: 'Татарча',    status: 'coming_soon', icon: '',     family: 'turkic',   hasFreeVocabulary: true },
  { code: 'ba', name: 'Bashkir',    native: 'Башҡортса',  status: 'coming_soon', icon: '',     family: 'turkic',   hasFreeVocabulary: true },
  { code: 'cv', name: 'Chuvash',    native: 'Чӑвашла',    status: 'coming_soon', icon: '',     family: 'turkic',   hasFreeVocabulary: true },
  { code: 'br', name: 'Breton',     native: 'Brezhoneg',  status: 'coming_soon', icon: '',     family: 'celtic',   hasFreeVocabulary: true }
];

window.COSY_LEVELS = [
    { id: 'starter',           name: 'Starter (A1)',           short: 'A1' },
    { id: 'elementary',        name: 'Elementary (A2)',        short: 'A2' },
    { id: 'intermediate',      name: 'Intermediate (B1)',      short: 'B1' },
    { id: 'upper_intermediate', name: 'Upper-Intermediate (B2)', short: 'B2' },
    { id: 'advanced',          name: 'Advanced (C1)',          short: 'C1' },
    { id: 'proficiency',       name: 'Proficiency (C2)',       short: 'C2' }
];

// Planned teaching levels per language, in the daily strip's band order. The strip reads
// the same map from window.COSY_LANGUAGE_LEVELS when it is present, so a sibling repo that
// loads only js/daily-strip.js still gets the fallback copy inside that file.
//   en/fr/ru: A0-C2
//   it/el:    A0-B2
//   others:   A0-A1 and A2 until lessons start
window.COSY_LANGUAGE_LEVELS = {
    en: ['a0-a1', 'a2', 'b1-b2', 'c1-c2'],
    fr: ['a0-a1', 'a2', 'b1-b2', 'c1-c2'],
    ru: ['a0-a1', 'a2', 'b1-b2', 'c1-c2'],
    it: ['a0-a1', 'a2', 'b1-b2'],
    el: ['a0-a1', 'a2', 'b1-b2'],
    de: ['a0-a1', 'a2'],
    es: ['a0-a1', 'a2'],
    pt: ['a0-a1', 'a2'],
    hy: ['a0-a1', 'a2'],
    ka: ['a0-a1', 'a2'],
    tt: ['a0-a1', 'a2'],
    ba: ['a0-a1', 'a2'],
    cv: ['a0-a1', 'a2'],
    br: ['a0-a1', 'a2']
};

window.getLanguageLevels = function(code) {
    return (window.COSY_LANGUAGE_LEVELS || {})[String(code || '').toLowerCase()] || [];
};

window.COSY_LANGUAGES.forEach(function(l) { l.levels = window.getLanguageLevels(l.code); });
window.COSY_UPCOMING_LANGUAGES.forEach(function(l) { l.levels = window.getLanguageLevels(l.code); });

window.FAMILY_MAP = window.COSY_LANGUAGES.reduce((acc, l) => {
    acc[l.code] = l.family;
    return acc;
}, {});

/**
 * Normalises a language string/code to a standard ISO code.
 */
window.getLangCode = function(val) {
    if (!val) return localStorage.getItem('language') || 'en';
    const v = val.toLowerCase().trim();

    // 1. Exact matches for code or name
    const match = window.COSY_LANGUAGES.find(l =>
        l.code === v ||
        l.name.toLowerCase() === v ||
        l.native.toLowerCase() === v
    );
    if (match) return match.code;

    // 2. Partial matches (more permissive, but prioritized after exact)
    const partialMatch = window.COSY_LANGUAGES.find(l =>
        v.startsWith(l.code) ||
        v.includes(l.name.toLowerCase()) ||
        v.includes(l.native.toLowerCase())
    );

    return partialMatch ? partialMatch.code : 'en';
};

/**
 * Converts a level ID or short code to short code ('A1').
 */
window.levelIdToShort = function(val) {
    if (!val) return 'A1';
    const v = val.toLowerCase().trim();
    if (v === 'all') return 'all';
    const match = window.COSY_LEVELS.find(l =>
        l.id === v ||
        l.id === v.replace('-', '_') ||
        l.short.toLowerCase() === v ||
        l.name.toLowerCase().includes(v)
    );
    return match ? match.short : 'A1';
};

/**
 * Converts a short code ('A1') or level ID to full ID ('starter').
 */
window.levelShortToId = function(val) {
    if (!val) return 'starter';
    const v = val.toLowerCase().trim();
    if (v === 'all') return 'all';
    const match = window.COSY_LEVELS.find(l =>
        l.id === v ||
        l.id === v.replace('-', '_') ||
        l.short.toLowerCase() === v ||
        l.name.toLowerCase().includes(v)
    );
    return match ? match.id : 'starter';
};

window.getLevelCode = function(val, targetType = 'id') {
    if (targetType === 'short') return window.levelIdToShort(val);
    return window.levelShortToId(val);
};

window.normalizeLevel = function(val) {
    return window.levelIdToShort(val);
};

window.getLevelDir = function(levelId) {
    const match = (window.COSY_LEVELS || []).find(l => l.id === levelId);
    return match ? match.short : levelId.toUpperCase();
};

// Helper getters supporting both status conventions ('coming-soon' and 'coming_soon')
Object.defineProperty(window, 'COSY_ACTIVE_LANGUAGES', {
    get: function() {
        return window.COSY_LANGUAGES.filter(l => l.status === 'active');
    },
    configurable: true,
    enumerable: true
});

Object.defineProperty(window, 'COSY_COMING_SOON_LANGUAGES', {
    get: function() {
        const marked = window.COSY_LANGUAGES.filter(l => l.status === 'coming-soon' || l.status === 'coming_soon');
        const upcoming = window.COSY_UPCOMING_LANGUAGES || [];
        return marked.concat(upcoming.filter(u => !marked.some(m => m.code === u.code)));
    },
    configurable: true,
    enumerable: true
});

window.COSY_LANGUAGES_WITH_DATA = window.COSY_LANGUAGES.filter(l => l.hasFreeVocabulary || l.has_data);
