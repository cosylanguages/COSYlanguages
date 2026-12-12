/**
 * Date rules for the journal occasion bank.
 *
 * A date can match several occasions; the order below is the priority:
 * movable family and civic days, then fixed holidays, then season, month and
 * year boundaries, then the named weekdays. Mother's Day and Father's Day use
 * the date observed in each language's main market; Easter follows the Western
 * calendar except for Greek, Russian and Georgian, which use the Orthodox date.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.COSY_JOURNAL_OCCASIONS = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const ORTHODOX_EASTER_LANGS = new Set(['el', 'ru', 'ka']);
    const EASTER_LANGS = new Set(['en', 'fr', 'it', 'de', 'es', 'pt', 'hy', 'tt', 'ba', 'cv', 'br']);

    function sameDay(a, b) {
        return a.getFullYear() === b.getFullYear()
            && a.getMonth() === b.getMonth()
            && a.getDate() === b.getDate();
    }

    function nthWeekdayOfMonth(year, month, weekday, n) {
        const first = new Date(year, month, 1);
        const offset = (weekday - first.getDay() + 7) % 7;
        return 1 + offset + (n - 1) * 7;
    }

    function lastWeekdayOfMonth(year, month, weekday) {
        const last = new Date(year, month + 1, 0);
        const offset = (last.getDay() - weekday + 7) % 7;
        return last.getDate() - offset;
    }

    // Meeus/Jones/Butcher Gregorian computus.
    function westernEaster(year) {
        const a = year % 19;
        const b = Math.floor(year / 100);
        const c = year % 100;
        const d = Math.floor(b / 4);
        const e = b % 4;
        const f = Math.floor((b + 8) / 25);
        const g = Math.floor((b - f + 1) / 3);
        const h = (19 * a + b - d - g + 15) % 30;
        const i = Math.floor(c / 4);
        const k = c % 4;
        const l = (32 + 2 * e + 2 * i - h - k) % 7;
        const m = Math.floor((a + 11 * h + 22 * l) / 451);
        const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
        const day = ((h + l - 7 * m + 114) % 31) + 1;
        return new Date(year, month, day);
    }

    // Meeus Julian computus, shifted by the 13-day Julian/Gregorian gap.
    function orthodoxEaster(year) {
        const a = year % 4;
        const b = year % 7;
        const c = year % 19;
        const d = (19 * c + 15) % 30;
        const e = (2 * a + 4 * b - d + 34) % 7;
        const month = Math.floor((d + e + 114) / 31) - 1;
        const day = ((d + e + 114) % 31) + 1;
        return new Date(year, month, day + 13);
    }

    function easterFor(lang, year) {
        return ORTHODOX_EASTER_LANGS.has(lang) ? orthodoxEaster(year) : westernEaster(year);
    }

    function mothersDayFor(lang, year) {
        if (lang === 'fr') return new Date(year, 4, lastWeekdayOfMonth(year, 4, 0));
        if (lang === 'es' || lang === 'pt') return new Date(year, 4, nthWeekdayOfMonth(year, 4, 0, 1));
        if (lang === 'ru') return new Date(year, 10, lastWeekdayOfMonth(year, 10, 0));
        return new Date(year, 4, nthWeekdayOfMonth(year, 4, 0, 2));
    }

    function fathersDayFor(lang, year) {
        if (lang === 'it' || lang === 'es' || lang === 'pt') return new Date(year, 2, 19);
        if (lang === 'de') {
            const easter = westernEaster(year);
            return new Date(year, easter.getMonth(), easter.getDate() + 39);
        }
        if (lang === 'ru') return new Date(year, 9, nthWeekdayOfMonth(year, 9, 0, 3));
        return new Date(year, 5, nthWeekdayOfMonth(year, 5, 0, 3));
    }

    function movableOccasionForDate(date, lang) {
        const year = date.getFullYear();
        if (sameDay(date, easterFor(lang, year))) return 'easter';
        if (sameDay(date, mothersDayFor(lang, year))) return 'mothers_day';
        if (sameDay(date, fathersDayFor(lang, year))) return 'fathers_day';
        if (date.getMonth() === 3 && date.getDate() === 22) return 'earth_day';
        if (date.getMonth() === 2 && date.getDate() === 8) return 'womens_day';
        return '';
    }

    const OCCASION_RULES = [
        { id: 'christmas', test: (d) => d.getMonth() === 11 && d.getDate() === 25 },
        { id: 'halloween', test: (d) => d.getMonth() === 9 && d.getDate() === 31 },
        { id: 'valentines', test: (d) => d.getMonth() === 1 && d.getDate() === 14 },
        { id: 'new_years_eve', test: (d) => d.getMonth() === 11 && d.getDate() === 31 },
        { id: 'year_start', test: (d) => d.getMonth() === 0 && d.getDate() <= 3 },
        { id: 'year_end', test: (d) => d.getMonth() === 11 && d.getDate() >= 29 },
        { id: 'spring_start', test: (d) => d.getMonth() === 2 && d.getDate() <= 7 },
        { id: 'spring_end', test: (d) => d.getMonth() === 4 && d.getDate() >= 25 },
        { id: 'summer_start', test: (d) => d.getMonth() === 5 && d.getDate() <= 7 },
        { id: 'summer_end', test: (d) => d.getMonth() === 7 && d.getDate() >= 25 },
        { id: 'autumn_start', test: (d) => d.getMonth() === 8 && d.getDate() <= 7 },
        { id: 'autumn_end', test: (d) => d.getMonth() === 10 && d.getDate() >= 24 },
        { id: 'winter_start', test: (d) => d.getMonth() === 11 && d.getDate() <= 7 },
        { id: 'winter_end', test: (d) => d.getMonth() === 1 && d.getDate() >= 22 },
        { id: 'month_start', test: (d) => d.getDate() <= 3 },
        { id: 'month_end', test: (d) => d.getDate() >= new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - 2 },
        { id: 'monday', test: (d) => d.getDay() === 1 },
        { id: 'friday', test: (d) => d.getDay() === 5 },
        { id: 'saturday', test: (d) => d.getDay() === 6 },
        { id: 'sunday', test: (d) => d.getDay() === 0 }
    ];

    function occasionForDate(date = new Date(), lang = 'en') {
        const language = EASTER_LANGS.has(lang) || ORTHODOX_EASTER_LANGS.has(lang) ? lang : 'en';
        const movable = movableOccasionForDate(date, language);
        if (movable) return movable;
        const rule = OCCASION_RULES.find(({ test }) => test(date));
        return rule ? rule.id : '';
    }

    return {
        occasionForDate,
        westernEaster,
        orthodoxEaster,
        nthWeekdayOfMonth,
        lastWeekdayOfMonth
    };
}));
