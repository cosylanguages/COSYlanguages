const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('the shared language menu keeps five main languages and a + 9 menu', () => {
  const source = read('shared/js/language-menu.js');
  assert.match(source, /var MAIN = \['en', 'fr', 'it', 'el', 'ru'\]/);
  assert.match(source, /var MORE = \['de', 'es', 'pt', 'hy', 'ka', 'tt', 'ba', 'cv', 'br'\]/);
  assert.match(source, /data-language-menu/);
  assert.match(source, /aria-haspopup/);
  assert.match(source, /'\+ ' \+ more\.length \+ ' languages'/);
  assert.match(source, /root\.COSYLanguageMenu/);
  assert.match(source, /rebuild: rebuild/);
  assert.match(source, /menu\.addEventListener\('pointerenter', cancelClose\)/);
  assert.match(source, /setTimeout\(close, 450\)/);
});

test('the homepage daily picker includes the nine upcoming languages', () => {
  const source = read('js/daily-language-picker.js');
  assert.match(source, /COSY_UPCOMING_LANGUAGES/);
  assert.match(source, /LANGUAGES = Array\.from\(LANGUAGE_META\.keys\(\)\)/);
  assert.match(source, /select\.appendChild\(option\)/);
  assert.match(read('index.html'), /shared\/js\/language-menu\.js/);
});

test('the service worker caches the shared menu', () => {
  assert.match(read('sw.js'), /\.\/shared\/js\/language-menu\.js/);
});
