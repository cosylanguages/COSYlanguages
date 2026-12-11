const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = file => JSON.parse(read(file));

const html = read('index.html');

test('homepage hero groups the three text links in their own row', () => {
  assert.match(html, /<span class="hero-links">[\s\S]*?home\.method[\s\S]*?home\.pricing[\s\S]*?home\.reviews[\s\S]*?<\/span>/);
});

test('homepage language tabs carry a mobile swipe hint', () => {
  assert.match(html, /class="lang-tabs-hint" data-translate-key="lang_tabs_hint"/);
  assert.match(read('css/home-modern.css'), /\.lang-tabs-hint\s*\{\s*display:\s*none/);
  assert.match(read('css/home-modern.css'), /@media \(max-width: 720px\)[\s\S]*?\.lang-tabs-hint\s*\{\s*display:\s*flex/);
});

test('reviews carousel is a named region with hidden inactive slides and a live status', () => {
  assert.match(html, /id="reviews-carousel" role="region" aria-roledescription="carousel"/);
  assert.match(html, /aria-label="Student reviews" data-i18n-aria-label="aria.reviewsCarousel"/);
  assert.match(html, /id="reviews-status" role="status" aria-live="polite"/);
  const slides = [...html.matchAll(/class="review-slide[^"]*"[^>]*aria-hidden="(true|false)"/g)];
  assert.equal(slides.length, 6);
  assert.equal(slides.filter(m => m[1] === 'false').length, 1);
  assert.match(read('js/core/ui.js'), /slide\.setAttribute\('aria-hidden', active \? 'false' : 'true'\)/);
  assert.match(read('js/core/ui.js'), /uiLabel\('reviews_status'/);
  assert.match(read('css/home.css'), /\.reviews-nav-btn\s*\{[\s\S]*?min-width:\s*44px;[\s\S]*?min-height:\s*44px/);
});

test('community teaser copy matches the single learner quote it shows', () => {
  assert.match(html, /data-i18n="home\.communityH2">A community to belong to/);
  assert.match(html, /data-i18n="home\.communityP">A learner voice from the community/);
});

test('tablet header keeps contact and login visible', () => {
  assert.match(read('css/shared-nav.css'), /@media \(min-width: 900px\) and \(max-width: 1099px\)[\s\S]*?#cosy-nav \.nav-login,[\s\S]*?#cosy-nav \.nav-cta \{ display: inline-flex !important; \}/);
});

test('tool cards pin their actions to the bottom', () => {
  assert.match(read('css/home-modern.css'), /\.page-home \.learn-free-card \{ display: flex; flex-direction: column; \}/);
  assert.match(read('css/home-modern.css'), /\.page-home \.learn-free-card \.tool-card-actions \{ margin-top: auto; \}/);
});

test('new homepage strings exist in all five UI dictionaries', () => {
  for (const lang of ['en', 'fr', 'it', 'ru', 'el']) {
    const ui = json(`data/ui/${lang}.json`);
    assert.ok(ui.lang_tabs_hint, `${lang}: lang_tabs_hint`);
    assert.ok(ui.reviews_status.includes('{n}'), `${lang}: reviews_status`);
    const i18n = json(`js/i18n/${lang}.json`);
    assert.ok(i18n.aria.reviewsCarousel, `${lang}: aria.reviewsCarousel`);
    assert.notEqual(i18n.home.communityH2, 'A community, not a corridor');
  }
});

test('PWA metadata has a 1200x630 share image, touch icon and aligned theme', () => {
  const png = fs.readFileSync(path.join(root, 'images/og/cosylanguages-1200x630.png'));
  assert.equal(png.toString('ascii', 1, 4), 'PNG');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  assert.match(html, /og:image" content="[^"]*images\/og\/cosylanguages-1200x630\.png"/);
  assert.match(html, /rel="apple-touch-icon" href="images\/logos\/cosylanguages-192\.png"/);
  const manifest = json('manifest.json');
  assert.equal(manifest.theme_color, '#FAF7F2');
  assert.equal(manifest.orientation, undefined);
});
