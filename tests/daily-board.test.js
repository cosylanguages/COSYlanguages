const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const BOARD = fs.readFileSync(path.join(__dirname, '../js/daily-board.js'), 'utf8');
const ENGINE = fs.readFileSync(path.join(__dirname, '../js/daily-engine.js'), 'utf8');
const DAILY_HTML = fs.readFileSync(path.join(__dirname, '../daily/index.html'), 'utf8');
const DIRECTORY = fs.readFileSync(path.join(__dirname, '../js/daily-directory.js'), 'utf8');
const ECOSYSTEM = fs.readFileSync(path.join(__dirname, '../js/ecosystem-strip.js'), 'utf8');
const CSS = fs.readFileSync(path.join(__dirname, '../css/daily-board.css'), 'utf8');

test('daily board generated links use noopener noreferrer', () => {
    assert.match(BOARD, /rel="noopener noreferrer"/);
    assert.doesNotMatch(BOARD, /rel="noopener"(?! noreferrer)/);
    assert.doesNotMatch(DIRECTORY, /rel="noopener"(?! noreferrer)/);
    assert.doesNotMatch(ECOSYSTEM, /rel="noopener"(?! noreferrer)/);
});

test('daily board UI no longer uses colour emoji', () => {
    assert.doesNotMatch(BOARD, /[\u{1F000}-\u{1FAFF}]/u);
    assert.match(BOARD, /class="daily-board-icon"/);
});

test('daily board controls are touch-sized and the done state uses an on-accent token', () => {
    assert.match(CSS, /\.daily-board-icon-btn[^}]*min-height:\s*44px/s);
    assert.match(CSS, /\.daily-card-btn[^}]*min-height:\s*44px/s);
    assert.match(CSS, /\.daily-card-link[^}]*min-height:\s*44px/s);
    assert.match(CSS, /--db-accent-on/);
    assert.match(CSS, /\.daily-card-done\[aria-pressed="true"\][^}]*color:\s*var\(--db-accent-on\)/s);
});

test('the daily page ships a static shell, one real h1 and a skeleton', () => {
    assert.equal((DAILY_HTML.match(/<h1\b/g) || []).length, 1, 'one h1');
    assert.match(DAILY_HTML, /<h1[^>]*id="daily-board-title"[^>]*data-daily-title[^>]*>Today in COSYlanguages<\/h1>/);
    assert.match(DAILY_HTML, /data-daily-shell/);
    assert.match(DAILY_HTML, /data-daily-cards[^>]*aria-busy="true"/s);
    assert.match(DAILY_HTML, /data-daily-skeleton/);
    assert.match(DAILY_HTML, /class="daily-skeleton-card"/);
    assert.match(DAILY_HTML, /data-daily-progress/);
    assert.match(DAILY_HTML, /data-prev/);
    assert.match(DAILY_HTML, /data-lang/);
    assert.match(DAILY_HTML, /<noscript>/);
});

test('the board hydrates the static shell instead of replacing it', () => {
    assert.match(BOARD, /querySelector\('\[data-daily-shell\]'\)/);
    assert.match(BOARD, /function refreshShellLabels/);
    assert.match(BOARD, /<h1 data-daily-title>/);
    assert.match(BOARD, /<h2>' \+ icon\(g\.icon\)/);
    assert.match(BOARD, /<h3>' \+ esc\(card\.title/);
    assert.doesNotMatch(BOARD, /<h4>/);
    assert.match(BOARD, /data-daily-skeleton/);
    assert.match(BOARD, /body\.setAttribute\('aria-busy', 'false'\)/);
});

test('the skeleton has reduced-motion and responsive rules', () => {
    assert.match(CSS, /\.daily-board-head h1/);
    assert.match(CSS, /\.daily-skeleton-card/);
    assert.match(CSS, /@keyframes dailySkeletonShimmer/);
    assert.match(CSS, /prefers-reduced-motion[\s\S]*daily-skeleton-line/);
    assert.match(CSS, /@media \(max-width: 640px\)[\s\S]*daily-skeleton-card/);
    assert.match(CSS, /\.daily-board-noscript/);
});

test('copy link falls back when the clipboard API is unavailable or rejected', () => {
    assert.match(BOARD, /function copyText/);
    assert.match(BOARD, /navigator\.clipboard\.writeText\(text\)\.then\(done, function \(\) \{ legacyCopy\(text\) && done\(\); \}\)/);
    assert.match(BOARD, /document\.execCommand\('copy'\)/);
});

test('board done state is scoped to the selected language and level', () => {
    assert.match(BOARD, /engine\.isDone\(card\.element, state\.dateKey, doneScope\(state\)\)/);
    assert.match(BOARD, /engine\.progress\(ids, state\.dateKey, doneScope\(state\)\)/);
    assert.match(BOARD, /engine\.markDone\(id, state\.dateKey, next, doneScope\(state\)\)/);
});

test('daily board includes the seven speaking-club daily wheels', () => {
    for (const id of ['wheel-mind-matters', 'wheel-debates', 'wheel-science', 'wheel-quotes', 'wheel-karaoke', 'wheel-films', 'wheel-life']) {
        assert.match(BOARD, new RegExp("'" + id + "'"));
    }
    assert.match(BOARD, /id: 'clubs'/);
});

test('speaking-club wheels stay available for every daily-board language', () => {
    assert.match(ENGINE, /element\.mode !== 'wheel'/);
    assert.match(BOARD, /CLUB_GROUP_LABEL/);
    assert.match(BOARD, /en_only/);
});

test('localized club wheels are requested with an English fallback', () => {
    assert.match(ENGINE, /\/wheels\/.*\/\$1\.json/);
    assert.match(ENGINE, /fetchJSON\(url\)\.catch/);
    assert.match(BOARD, /PROMPTS_TODAY/);
    assert.match(BOARD, /FOLLOW_UPS/);
});
