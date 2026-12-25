/**
 * shared/js/daily-board.js
 *
 * The unified Daily Board: one manifest, one date/level/language model and one card
 * language for every COSY daily element. The board never owns content; it resolves the
 * element from the repository that publishes it and links back there.
 *
 * Host:
 *   <link rel="stylesheet" href="shared/css/daily-board.css">
 *   <div data-daily-board data-theme="hub" data-lang="en" data-band="a1"></div>
 *   <script src="shared/js/daily-engine.js"></script>
 *   <script src="shared/js/daily-board.js"></script>
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory(require('./daily-engine.js'));
    } else {
        root.CosyDailyBoard = factory(root.CosyDaily);
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (engine) {
    'use strict';

    if (!engine) throw new Error('CosyDailyBoard requires CosyDaily');

    var DEFAULT_ELEMENTS = [
        'speaking', 'writing',
        'word', 'idiom', 'verb', 'verb-prep', 'phrasal-verb',
        'fact', 'celebration', 'science', 'music', 'film',
        'wheel-mind-matters', 'wheel-debates', 'wheel-science', 'wheel-quotes',
        'wheel-karaoke', 'wheel-films', 'wheel-life',
        'conjugation-drill', 'preposition-drill'
    ];

    // Tongue twisters stay in COSYplatform; the gateway never renders one.
    var HIDDEN_ELEMENTS = ['tongue-twister'];

    var ICON_SVG = {
        speak: '<path d="M4 5h16v10H9l-5 4V5z"/><path d="M8 9h8M8 12h5"/>',
        write: '<path d="M4 20l4-1 10-10-3-3L5 16l-1 4z"/><path d="M13 6l3 3"/>',
        fact: '<path d="M9 18h6M10 21h4"/><path d="M8 14a5 5 0 1 1 8 0c-.8.8-1.3 1.7-1.4 3H9.4c-.1-1.3-.6-2.2-1.4-3z"/>',
        book: '<path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4z"/><path d="M20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/>',
        palette: '<path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 0-4H12a2 2 0 0 1 0-4h4a5 5 0 0 0 5-5c0-3-4-5-9-5z"/><circle cx="7.5" cy="10" r=".8"/><circle cx="10" cy="6.5" r=".8"/><circle cx="15" cy="7" r=".8"/>',
        chat: '<path d="M4 5h16v10H9l-5 4V5z"/><path d="M8 9h8M8 12h5"/>',
        link: '<path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/>',
        letter: '<path d="M5 19L12 5l7 14"/><path d="M8 14h8"/>',
        puzzle: '<path d="M10 4h4v3a2 2 0 1 0 4 0V4h2v6h-3a2 2 0 1 0 0 4h3v6h-6v-3a2 2 0 1 0-4 0v3H4v-6h3a2 2 0 1 0 0-4H4V4h6z"/>',
        flame: '<path d="M12 3c1 4 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-2-1-4 0-8z"/>',
        listen: '<path d="M4 10v4h3l5 4V6l-5 4H4z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',
        spark: '<path d="M12 3.5l1.7 5.1 5.1 1.7-5.1 1.7L12 17.1l-1.7-5.1-5.1-1.7 5.1-1.7z"/>'
    };

    var ELEMENT_ICON = {
        speaking: 'speak', writing: 'write',
        word: 'book', noun: 'book', adjective: 'palette', idiom: 'chat',
        verb: 'letter', 'verb-prep': 'puzzle', 'phrasal-verb': 'link',
        fact: 'fact', celebration: 'spark', science: 'fact', music: 'palette', film: 'spark',
        'wheel-mind-matters': 'fact', 'wheel-debates': 'chat', 'wheel-science': 'fact',
        'wheel-quotes': 'chat', 'wheel-karaoke': 'speak', 'wheel-films': 'palette', 'wheel-life': 'spark',
        'conjugation-drill': 'puzzle', 'preposition-drill': 'puzzle'
    };

    function icon(name) {
        var svg = ICON_SVG[name] || ICON_SVG.spark;
        return '<span class="daily-board-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">' + svg + '</svg></span>';
    }

    var CLUB_GROUP_LABEL = {
        en: 'Speaking clubs', fr: 'Clubs de conversation', it: 'Club di conversazione',
        ru: 'Разговорные клубы', el: 'Λέσχες συνομιλίας', de: 'Gesprächsclubs',
        es: 'Clubes de conversación', pt: 'Clubes de conversa', hy: 'Զրույցի ակումբներ',
        ka: 'საუბრის კლუბები', tt: 'Сөйләшү клублары', ba: 'Һөйләшеү клубтары',
        cv: 'Калаҫу клубӗсем', br: 'Kluboù komz'
    };

    var PROMPTS_TODAY = {
        en: '{n} prompts today', fr: '{n} invitations aujourd’hui', it: '{n} spunti oggi',
        ru: '{n} вопросов на сегодня', el: '{n} προτροπές σήμερα', de: '{n} Impulse für heute',
        es: '{n} propuestas para hoy', pt: '{n} propostas para hoje', hy: '{n} առաջարկ այսօր',
        ka: '{n} შეთავაზება დღეს', tt: 'Бүген {n} сорау', ba: 'Бөгөн {n} һорау',
        cv: 'Паян {n} ыйту', br: '{n} goulenn hiziv'
    };

    var FOLLOW_UPS = {
        en: 'Follow-up questions', fr: 'Questions de suivi', it: 'Domande di follow-up',
        ru: 'Дополнительные вопросы', el: 'Ερωτήσεις συνέχειας', de: 'Weiterführende Fragen',
        es: 'Preguntas de seguimiento', pt: 'Perguntas de seguimento', hy: 'Հետագա հարցեր',
        ka: 'შემდგომი კითხვები', tt: 'Өстәмә сораулар', ba: 'Өҫтәмә һорауҙар',
        cv: 'Хушма ыйтусем', br: 'Goulennoù ouzhpenn'
    };

    var LISTEN = {
        en: 'Listen', fr: 'Écouter', it: 'Ascolta', ru: 'Слушать', el: 'Ακρόαση',
        de: 'Anhören', es: 'Escuchar', pt: 'Ouvir', hy: 'Լսել', ka: 'მოსმენა',
        tt: 'Тыңлау', ba: 'Тыңлау', cv: 'Итле', br: 'Selaou'
    };

    var DONE = {
        en: 'Done', fr: 'Fait', it: 'Fatto', ru: 'Готово', el: 'Έτοιμο',
        de: 'Fertig', es: 'Hecho', pt: 'Concluído', hy: 'Կատարված', ka: 'შესრულებული',
        tt: 'Булды', ba: 'Бөттө', cv: 'Пӗтернӗ', br: 'Echu'
    };

    var MARK_DONE = {
        en: 'Mark done', fr: 'Marquer fait', it: 'Segna fatto', ru: 'Отметить', el: 'Σημείωση',
        de: 'Als erledigt markieren', es: 'Marcar hecho', pt: 'Marcar como concluído',
        hy: 'Նշել կատարված', ka: 'მონიშნე შესრულებული', tt: 'Билгеләү', ba: 'Билдәләү',
        cv: 'Паллӑ тунӑ', br: 'Merkañ echu'
    };

    var OPEN_IN = {
        en: 'Open in', fr: 'Ouvrir dans', it: 'Apri in', ru: 'Открыть в', el: 'Άνοιγμα στο',
        de: 'Öffnen in', es: 'Abrir en', pt: 'Abrir em', hy: 'Բացել', ka: 'გახსნა',
        tt: 'Ачу', ba: 'Асыу', cv: 'Уҫас', br: 'Digeriñ e'
    };

    var GROUPS = [
        { id: 'speak', icon: 'speak', title: 'Speak & write', ids: ['speaking', 'writing'] },
        { id: 'words', icon: 'book', title: 'Words & structures', ids: ['word', 'idiom', 'verb', 'verb-prep', 'phrasal-verb'] },
        { id: 'culture', icon: 'fact', title: 'Culture & play', ids: ['fact', 'celebration', 'science', 'music', 'film'] },
        { id: 'clubs', icon: 'chat', title: 'Speaking clubs', ids: ['wheel-mind-matters', 'wheel-debates', 'wheel-science', 'wheel-quotes', 'wheel-karaoke', 'wheel-films', 'wheel-life'] },
        { id: 'drills', icon: 'puzzle', title: 'Drills', ids: ['conjugation-drill', 'preposition-drill'] }
    ];

    var HOST_URL = {
        COSYlanguages: 'https://cosylanguages.github.io/COSYlanguages/',
        COSYdictionary: 'https://cosylanguages.github.io/COSYdictionary/',
        COSYpractice: 'https://cosylanguages.github.io/COSYpractice/#daily-challenge',
        COSYevents: 'https://cosylanguages.github.io/COSYevents/',
        COSYtools: 'https://cosylanguages.github.io/COSYtools/#daily',
        COSYplatform: 'https://cosylanguages.github.io/COSYplatform/profile.html'
    };

    var SPEECH_LANG = {
        en: 'en-US', fr: 'fr-FR', it: 'it-IT', ru: 'ru-RU', el: 'el-GR',
        de: 'de-DE', es: 'es-ES', pt: 'pt-PT', br: 'pt-BR', hy: 'hy-AM',
        ka: 'ka-GE', tt: 'tt-RU', ba: 'ba-RU', cv: 'cv-RU'
    };

    var I18N = {
        en: {
            title: 'Today in COSYlanguages', sub: 'One daily pass across the whole ecosystem. Every card stays in the repository that owns it.',
            language: 'Language', level: 'Level', today: 'Today', previous: 'Previous day', next: 'Next day',
            progress: 'Daily pass', complete: 'Daily pass complete', done: 'Done', markDone: 'Mark done', listen: 'Listen', open: 'Open in',
            translation: 'Translation', tip: 'Tip', sounds: 'Sounds', followUps: 'Follow-up questions',
            loading: 'Loading today’s cards…', empty: 'No cards for this language and level yet.',
            copied: 'Link copied', copy: 'Copy link', groups: { speak: 'Speak & write', words: 'Words & structures', pronounce: 'Pronunciation', culture: 'Culture & play', clubs: 'Speaking clubs', drills: 'Drills' }
        },
        fr: {
            title: 'Aujourd’hui dans COSYlanguages', sub: 'Une seule passe quotidienne dans tout l’écosystème. Chaque carte reste dans le dépôt qui la publie.',
            language: 'Langue', level: 'Niveau', today: 'Aujourd’hui', previous: 'Jour précédent', next: 'Jour suivant',
            progress: 'Passe quotidienne', complete: 'Passe quotidienne terminée', done: 'Fait', markDone: 'Marquer fait', listen: 'Écouter', open: 'Ouvrir dans',
            translation: 'Traduction', tip: 'Conseil', sounds: 'Sons', followUps: 'Questions de suivi',
            loading: 'Chargement des cartes du jour…', empty: 'Pas encore de cartes pour cette langue et ce niveau.',
            copied: 'Lien copié', copy: 'Copier le lien', groups: { speak: 'Parler et écrire', words: 'Mots et structures', pronounce: 'Prononciation', culture: 'Culture et jeu', clubs: 'Clubs de conversation', drills: 'Exercices' }
        },
        it: {
            title: 'Oggi in COSYlanguages', sub: 'Un unico passaggio quotidiano in tutto l’ecosistema. Ogni scheda resta nel repository che la pubblica.',
            language: 'Lingua', level: 'Livello', today: 'Oggi', previous: 'Giorno precedente', next: 'Giorno successivo',
            progress: 'Pass quotidiano', complete: 'Pass quotidiano completato', done: 'Fatto', markDone: 'Segna fatto', listen: 'Ascolta', open: 'Apri in',
            translation: 'Traduzione', tip: 'Consiglio', sounds: 'Suoni', followUps: 'Domande di follow-up',
            loading: 'Caricamento delle schede di oggi…', empty: 'Nessuna scheda per questa lingua e questo livello.',
            copied: 'Link copiato', copy: 'Copia link', groups: { speak: 'Parlare e scrivere', words: 'Parole e strutture', pronounce: 'Pronuncia', culture: 'Cultura e gioco', clubs: 'Club di conversazione', drills: 'Esercizi' }
        },
        ru: {
            title: 'Сегодня в COSYlanguages', sub: 'Один ежедневный проход по всей экосистеме. Каждая карточка остаётся в своём репозитории.',
            language: 'Язык', level: 'Уровень', today: 'Сегодня', previous: 'Предыдущий день', next: 'Следующий день',
            progress: 'Дневной прогресс', complete: 'Дневной прогресс завершён', done: 'Готово', markDone: 'Отметить', listen: 'Слушать', open: 'Открыть в',
            translation: 'Перевод', tip: 'Совет', sounds: 'Звуки', followUps: 'Дополнительные вопросы',
            loading: 'Загрузка карточек на сегодня…', empty: 'Для этого языка и уровня пока нет карточек.',
            copied: 'Ссылка скопирована', copy: 'Копировать ссылку', groups: { speak: 'Говорение и письмо', words: 'Слова и структуры', pronounce: 'Произношение', culture: 'Культура и игра', clubs: 'Разговорные клубы', drills: 'Упражнения' }
        },
        el: {
            title: 'Σήμερα στο COSYlanguages', sub: 'Ένα καθημερινό πέρασμα σε όλο το οικοσύστημα. Κάθε κάρτα μένει στο αποθετήριο που τη δημοσιεύει.',
            language: 'Γλώσσα', level: 'Επίπεδο', today: 'Σήμερα', previous: 'Προηγούμενη ημέρα', next: 'Επόμενη ημέρα',
            progress: 'Ημερήσια πρόοδος', complete: 'Η ημερήσια πρόοδος ολοκληρώθηκε', done: 'Έτοιμο', markDone: 'Σημείωση', listen: 'Ακρόαση', open: 'Άνοιγμα στο',
            translation: 'Μετάφραση', tip: 'Συμβουλή', sounds: 'Ήχοι', followUps: 'Ερωτήσεις συνέχειας',
            loading: 'Φόρτωση των σημερινών καρτών…', empty: 'Δεν υπάρχουν ακόμη κάρτες για αυτή τη γλώσσα και επίπεδο.',
            copied: 'Ο σύνδεσμος αντιγράφηκε', copy: 'Αντιγραφή συνδέσμου', groups: { speak: 'Ομιλία και γραφή', words: 'Λέξεις και δομές', pronounce: 'Προφορά', culture: 'Πολιτισμός και παιχνίδι', clubs: 'Λέσχες συνομιλίας', drills: 'Ασκήσεις' }
        }
    };

    function strings(lang) { return I18N[lang] || I18N.en; }
    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function attr(value) { return esc(value).replace(/`/g, '&#96;'); }

    function manifestUrl() {
        if (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) {
            return new URL('daily-manifest.json', document.currentScript.src).href;
        }
        return 'https://cosylanguages.github.io/COSYtools/shared/js/daily-manifest.json';
    }

    function dateKeyToday() {
        return engine.localDateKey(new Date());
    }

    function shiftDate(key, delta) {
        var d = new Date(key + 'T12:00:00');
        d.setDate(d.getDate() + delta);
        return engine.localDateKey(d);
    }

    function formatDate(key, lang) {
        try {
            return new Intl.DateTimeFormat(lang || 'en', { weekday: 'short', day: 'numeric', month: 'short' })
                .format(new Date(key + 'T12:00:00'));
        } catch (e) { return key; }
    }

    function ownerUrl(card) {
        var render = card.render || {};
        var base = HOST_URL[render.host] || HOST_URL[card.owner] || '';
        if (base && render.route) return base.split('#')[0].replace(/\/$/, '') + render.route;
        return base;
    }

    function chip(label, value) {
        if (!value) return '';
        return '<span class="daily-card-chip"><span class="daily-card-chip-label">' + esc(label) + '</span> ' + esc(value) + '</span>';
    }

    function extraChips(card, t) {
        var e = card.extra || {};
        var out = [];
        if (e.pos) out.push(chip('POS', e.pos));
        if (e.transcription) out.push(chip('IPA', e.transcription));
        if (e.preposition && e.preposition !== 'none') out.push(chip('+', e.preposition));
        if (e.preposition === 'none') out.push(chip('+', 'direct object'));
        if (e.pattern) out.push(chip('Pattern', e.pattern));
        if (e.case) out.push(chip('Case', e.case));
        if (e.review) out.push(chip('Review', e.slot_level || ''));
        if (Array.isArray(e.synonyms) && e.synonyms.length) out.push(chip('Similar', e.synonyms.join(', ')));
        if (e.literal_meaning) out.push(chip('Literally', e.literal_meaning));
        if (Array.isArray(card.phonemes) && card.phonemes.length) out.push(chip(t.sounds, card.phonemes.join(' ')));
        if (e.common_mistake) out.push(chip('Watch out', e.common_mistake));
        return out.length ? '<div class="daily-card-chips">' + out.join('') + '</div>' : '';
    }

    function followUps(card, t, state) {
        var list = card.follow_ups || (card.extra && card.extra.follow_ups) || [];
        if (!Array.isArray(list) || !list.length) return '';
        var label = FOLLOW_UPS[state.lang] || t.followUps;
        return '<div class="daily-card-followups"><p>' + esc(label) + '</p><ul>' +
            list.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul></div>';
    }

    function doneScope(state) {
        return state.lang + '.' + state.band;
    }

    function cardHTML(card, state) {
        var t = strings(state.lang);
        var e = card.extra || {};
        var level = card.level || e.level || '';
        var headword = card.headword || '';
        var body = card.body || '';
        if (card.wheel_count) {
            body = (PROMPTS_TODAY[state.lang] || '{n} prompts today').replace('{n}', card.wheel_count);
        }
        var translation = card.translation || e.translation || '';
        var tip = card.tip || e.tip || '';
        var done = engine.isDone(card.element, state.dateKey, doneScope(state));
        var url = ownerUrl(card);
        var linkOwner = (card.render && card.render.host) || card.owner || '';
        var speech = [headword, body].filter(Boolean).join('. ').slice(0, 500);
        return '<article class="daily-card' + (done ? ' is-done' : '') + '" data-element="' + attr(card.element) + '" data-level="' + attr(level) + '">' +
            '<div class="daily-card-top">' +
                '<span class="daily-card-icon" aria-hidden="true">' + icon(ELEMENT_ICON[card.element] || 'fact') + '</span>' +
                '<div class="daily-card-heading"><h3>' + esc(card.title || card.element) + '</h3><p>' + esc(card.owner || '') + '</p></div>' +
                (level ? '<span class="daily-card-level">' + esc(level) + '</span>' : (card.en_only ? '<span class="daily-card-level" title="English">EN</span>' : '')) +
            '</div>' +
            '<div class="daily-card-body">' +
                (headword ? '<p class="daily-card-headword">' + esc(headword) + '</p>' : '') +
                (body ? '<p class="daily-card-copy">' + esc(body) + '</p>' : '') +
                extraChips(card, t) +
                (translation ? '<details class="daily-card-translation"><summary>' + esc(t.translation) + '</summary><p>' + esc(translation) + '</p></details>' : '') +
                (tip ? '<p class="daily-card-tip">' + icon('fact') + ' ' + esc(tip) + '</p>' : '') +
                followUps(card, t, state) +
            '</div>' +
            '<div class="daily-card-actions">' +
                (speech ? '<button type="button" class="daily-card-btn" data-listen data-speak="' + attr(speech) + '">' + icon('listen') + ' ' + esc(LISTEN[state.lang] || t.listen) + '</button>' : '') +
                '<button type="button" class="daily-card-btn daily-card-done" data-done aria-pressed="' + String(done) + '">' + (done ? '✓ ' + esc(DONE[state.lang] || t.done) : '○ ' + esc(MARK_DONE[state.lang] || t.markDone)) + '</button>' +
                (url ? '<a class="daily-card-link" href="' + attr(url) + '" target="_blank" rel="noopener noreferrer">' + esc(OPEN_IN[state.lang] || t.open) + ' ' + esc(linkOwner) + ' ↗</a>' : '') +
            '</div>' +
        '</article>';
    }

    function groupsFor(cards, state) {
        if (state.customElements) return [{ id: 'today', icon: 'spark', title: strings(state.lang).title, cards: cards }];
        var t = strings(state.lang);
        var used = {};
        var out = [];
        GROUPS.forEach(function (g) {
            var list = cards.filter(function (c) { return g.ids.indexOf(c.element) !== -1; });
            if (!list.length) return;
            list.forEach(function (c) { used[c.element] = true; });
            var title = g.id === 'clubs' ? (CLUB_GROUP_LABEL[state.lang] || t.groups.clubs) : g.title;
            out.push({ id: g.id, icon: g.icon, title: title, cards: list });
        });
        var rest = cards.filter(function (c) { return !used[c.element]; });
        if (rest.length) out.push({ id: 'more', icon: 'spark', title: 'More today', cards: rest });
        return out;
    }

    function shellHTML(state) {
        var t = strings(state.lang);
        var langOptions = (state.manifest ? state.manifest.languages : ['en']).map(function (code) {
            return '<option value="' + attr(code) + '"' + (code === state.lang ? ' selected' : '') + '>' + esc(code.toUpperCase()) + '</option>';
        }).join('');
        var bandOptions = engine.BANDS.map(function (band) {
            return '<option value="' + attr(band) + '"' + (band === state.band ? ' selected' : '') + '>' + esc(band.toUpperCase()) + '</option>';
        }).join('');
        return '<div class="daily-board-head">' +
                '<div><p class="daily-board-eyebrow" data-daily-date>' + esc(formatDate(state.dateKey, state.lang)) + '</p>' +
                '<h1 data-daily-title>' + esc(t.title) + '</h1><p class="daily-board-sub" data-daily-sub>' + esc(t.sub) + '</p></div>' +
                '<div class="daily-board-progress" data-daily-progress aria-live="polite"></div>' +
            '</div>' +
            '<div class="daily-board-controls">' +
                '<div class="daily-board-nav">' +
                    '<button type="button" class="daily-board-icon-btn" data-prev aria-label="' + attr(t.previous) + '" title="' + attr(t.previous) + '">←</button>' +
                    '<button type="button" class="daily-board-today" data-today>' + esc(t.today) + '</button>' +
                    '<button type="button" class="daily-board-icon-btn" data-next aria-label="' + attr(t.next) + '" title="' + attr(t.next) + '">→</button>' +
                '</div>' +
                '<label class="daily-board-select"><span data-daily-label="language">' + esc(t.language) + '</span><select data-lang>' + langOptions + '</select></label>' +
                '<label class="daily-board-select"><span data-daily-label="level">' + esc(t.level) + '</span><select data-band>' + bandOptions + '</select></label>' +
                '<button type="button" class="daily-board-copy" data-copy>' + esc(t.copy) + '</button>' +
            '</div>' +
            '<div class="daily-board-body" data-daily-cards aria-busy="true"><p class="daily-board-loading">' + esc(t.loading) + '</p></div>';
    }

    function progressHTML(state) {
        var ids = state.cards.map(function (c) { return c.element; });
        var p = engine.progress(ids, state.dateKey, doneScope(state));
        var t = strings(state.lang);
        var complete = p.total > 0 && p.done === p.total;
        return '<div class="daily-board-progress-inner' + (complete ? ' is-complete' : '') + '" style="--daily-progress:' + p.percent + '%">' +
            '<span class="daily-board-progress-label">' + esc(complete ? t.complete : t.progress) + '</span>' +
            '<strong>' + p.done + '/' + p.total + '</strong>' +
            '<span class="daily-board-progress-track"><span></span></span>' +
            '<span class="daily-board-streak">' + icon('flame') + ' ' + engine.streak() + '</span>' +
        '</div>';
    }

    function renderCards(host, state) {
        var t = strings(state.lang);
        var body = host.querySelector('[data-daily-cards]');
        if (!body) return;
        body.setAttribute('aria-busy', 'false');
        if (!state.cards.length) {
            body.innerHTML = '<p class="daily-board-empty">' + esc(t.empty) + '</p>';
            return;
        }
        var groups = groupsFor(state.cards, state);
        body.innerHTML = groups.map(function (g) {
            return '<section class="daily-board-group" data-group="' + attr(g.id) + '">' +
                '<h2>' + icon(g.icon) + ' ' + esc(g.id === 'clubs' ? g.title : (t.groups[g.id] || g.title)) + '</h2>' +
                '<div class="daily-board-grid">' + g.cards.map(function (c) { return cardHTML(c, state); }).join('') + '</div>' +
            '</section>';
        }).join('');
        refreshProgress(host, state);
    }

    function refreshProgress(host, state) {
        var slot = host.querySelector('[data-daily-progress]');
        if (slot) slot.innerHTML = progressHTML(state);
        var ids = state.cards.map(function (c) { return c.element; });
        host.querySelectorAll('.daily-card').forEach(function (card) {
            var id = card.getAttribute('data-element');
            var done = ids.indexOf(id) !== -1 && engine.isDone(id, state.dateKey, doneScope(state));
            card.classList.toggle('is-done', done);
            var btn = card.querySelector('[data-done]');
            if (btn) {
                btn.setAttribute('aria-pressed', String(done));
                var t = strings(state.lang);
                btn.innerHTML = done ? '✓ ' + esc(DONE[state.lang] || t.done) : '○ ' + esc(MARK_DONE[state.lang] || t.markDone);
            }
        });
    }

    function speak(text, lang) {
        if (typeof window === 'undefined' || !window.speechSynthesis || !text) return;
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = SPEECH_LANG[lang] || 'en-US';
        u.rate = 0.9;
        window.speechSynthesis.speak(u);
    }

    function updateURL(state) {
        if (typeof window === 'undefined' || !window.history || !window.location) return;
        var url = new URL(window.location.href);
        url.searchParams.set('date', state.dateKey);
        url.searchParams.set('lang', state.lang);
        url.searchParams.set('band', state.band);
        window.history.replaceState(null, '', url.toString());
    }

    function copyText(text, done) {
        if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text) && done(); });
            return;
        }
        if (legacyCopy(text)) done();
    }

    function legacyCopy(text) {
        if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false;
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.top = '-1000px';
        document.body.appendChild(area);
        area.select();
        var copied = false;
        try { copied = document.execCommand('copy'); } catch (e) { copied = false; }
        document.body.removeChild(area);
        return copied;
    }

    function refreshSelects(host, state) {
        if (!state.manifest) return;
        var langSelect = host.querySelector('[data-lang]');
        var bandSelect = host.querySelector('[data-band]');
        if (langSelect) {
            langSelect.innerHTML = state.manifest.languages.map(function (code) {
                return '<option value="' + attr(code) + '"' + (code === state.lang ? ' selected' : '') + '>' + esc(code.toUpperCase()) + '</option>';
            }).join('');
        }
        if (bandSelect) {
            bandSelect.innerHTML = engine.BANDS.map(function (band) {
                return '<option value="' + attr(band) + '"' + (band === state.band ? ' selected' : '') + '>' + esc(band.toUpperCase()) + '</option>';
            }).join('');
        }
    }

    function refreshShellLabels(host, state) {
        var t = strings(state.lang);
        function setText(selector, value) {
            var node = host.querySelector(selector);
            if (node) node.textContent = value;
        }
        setText('[data-daily-date]', formatDate(state.dateKey, state.lang));
        setText('[data-daily-title]', t.title);
        setText('[data-daily-sub]', t.sub);
        setText('[data-daily-label="language"]', t.language);
        setText('[data-daily-label="level"]', t.level);
        setText('[data-today]', t.today);
        setText('[data-copy]', t.copy);
        var progressLabel = host.querySelector('.daily-board-progress-label');
        if (progressLabel) progressLabel.textContent = t.progress;
        var prev = host.querySelector('[data-prev]');
        var next = host.querySelector('[data-next]');
        if (prev) {
            prev.setAttribute('aria-label', t.previous);
            prev.setAttribute('title', t.previous);
        }
        if (next) {
            next.setAttribute('aria-label', t.next);
            next.setAttribute('title', t.next);
        }
    }

    function load(host, state) {
        var body = host.querySelector('[data-daily-cards]');
        refreshShellLabels(host, state);
        if (body) {
            body.setAttribute('aria-busy', 'true');
            // The static page ships skeleton cards; a dynamic mount starts with text.
            if (!body.querySelector('[data-daily-skeleton]')) {
                body.innerHTML = '<p class="daily-board-loading" role="status">' + esc(strings(state.lang).loading) + '</p>';
            }
        }
        return engine.loadManifest(state.manifestUrl).then(function (manifest) {
            state.manifest = manifest;
            refreshSelects(host, state);
            refreshShellLabels(host, state);
            var wanted = state.elements.length ? state.elements : DEFAULT_ELEMENTS;
            var selected = manifest.elements.filter(function (e) {
                return wanted.indexOf(e.id) !== -1 && HIDDEN_ELEMENTS.indexOf(e.id) === -1;
            });
            return Promise.all(selected.map(function (element) {
                return engine.resolve(element, {
                    lang: state.lang, band: state.band, date: state.dateKey
                }, manifest).catch(function (err) {
                    return { element: element.id, title: element.title, icon: ELEMENT_ICON[element.id] || 'fact', owner: element.owner, status: 'error', body: String(err.message || err) };
                });
            }));
        }).then(function (cards) {
            state.cards = cards.filter(function (c) { return c.status === 'ok' || c.status === 'stale'; });
            renderCards(host, state);
            refreshProgress(host, state);
        }).catch(function (err) {
            if (body) {
                body.setAttribute('aria-busy', 'false');
                body.innerHTML = '<p class="daily-board-empty">' + esc(String(err.message || err)) + '</p>';
            }
        });
    }

    function mount(host, options) {
        options = options || {};
        var prefs = engine.getPrefs();
        var params = (typeof window !== 'undefined' && window.location) ? new URLSearchParams(window.location.search) : new URLSearchParams();
        var state = {
            manifestUrl: options.manifestUrl || host.getAttribute('data-manifest') || manifestUrl(),
            lang: options.lang || host.getAttribute('data-lang') || params.get('lang') || prefs.lang || 'en',
            band: engine.normalizeBand(options.band || host.getAttribute('data-band') || params.get('band') || prefs.band) || 'a1',
            dateKey: options.date || host.getAttribute('data-date') || params.get('date') || dateKeyToday(),
            theme: options.theme || host.getAttribute('data-theme') || 'hub',
            elements: (options.elements || host.getAttribute('data-elements') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean),
            customElements: Boolean(options.elements || host.getAttribute('data-elements')),
            cards: [],
            manifest: null
        };
        host.classList.add('daily-board');
        host.setAttribute('data-daily-theme', state.theme);
        // The gateway ships the shell and skeleton in HTML; a bare mount still gets it built here.
        if (!host.querySelector('[data-daily-shell]')) host.innerHTML = shellHTML(state);
        refreshShellLabels(host, state);
        host.querySelector('[data-prev]').addEventListener('click', function () {
            state.dateKey = shiftDate(state.dateKey, -1); updateURL(state); load(host, state);
        });
        host.querySelector('[data-next]').addEventListener('click', function () {
            state.dateKey = shiftDate(state.dateKey, 1); updateURL(state); load(host, state);
        });
        host.querySelector('[data-today]').addEventListener('click', function () {
            state.dateKey = dateKeyToday(); updateURL(state); load(host, state);
        });
        host.querySelector('[data-lang]').addEventListener('change', function (event) {
            state.lang = event.target.value; engine.setPrefs({ lang: state.lang }); updateURL(state); load(host, state);
        });
        host.querySelector('[data-band]').addEventListener('change', function (event) {
            state.band = event.target.value; engine.setPrefs({ band: state.band }); updateURL(state); load(host, state);
        });
        host.querySelector('[data-copy]').addEventListener('click', function () {
            var button = this;
            copyText(window.location.href, function () {
                button.textContent = strings(state.lang).copied;
                setTimeout(function () { button.textContent = strings(state.lang).copy; }, 1800);
            });
        });
        host.addEventListener('click', function (event) {
            var done = event.target.closest('[data-done]');
            if (done) {
                var card = done.closest('.daily-card');
                var id = card && card.getAttribute('data-element');
                if (!id) return;
                var next = !engine.isDone(id, state.dateKey, doneScope(state));
                engine.markDone(id, state.dateKey, next, doneScope(state));
                refreshProgress(host, state);
                return;
            }
            var listen = event.target.closest('[data-listen]');
            if (listen) {
                speak(listen.getAttribute('data-speak'), state.lang);
            }
        });
        if (typeof document !== 'undefined') {
            document.addEventListener('cosyDailyProgress', function () { refreshProgress(host, state); });
        }
        return load(host, state);
    }

    function initAll() {
        if (typeof document === 'undefined') return [];
        return Array.prototype.map.call(document.querySelectorAll('[data-daily-board]'), function (host) {
            if (host.__cosyDailyBoard) return host.__cosyDailyBoard;
            host.__cosyDailyBoard = mount(host);
            return host.__cosyDailyBoard;
        });
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
        else initAll();
    }

    return {
        mount: mount,
        initAll: initAll,
        cardHTML: cardHTML,
        groupsFor: groupsFor,
        defaultElements: DEFAULT_ELEMENTS
    };
});
