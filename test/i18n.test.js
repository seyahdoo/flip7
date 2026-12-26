import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANGUAGES, lang, pickLang, setLang, t } from '../public/i18n.js';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const STRING = `'(?:[^'\\\\\\n]|\\\\.)*'|"(?:[^"\\\\\\n]|\\\\.)*"`;
const strings = (source, before) =>
  [...source.matchAll(new RegExp(`${before}(${STRING})`, 'g'))].map((m) => new Function(`return ${m[1]}`)());

// Every text the player can see: t('…') in the client, and the errors that the
// server sends in English for the client to translate.
const app = read('public/app.js');
const server = read('server.js');
const game = read('game.js');
const texts = new Set([
  ...strings(app, String.raw`\bt\(\s*`),
  ...strings(app, String.raw`t\(res\.error \|\| `),
  ...[app, server, game].flatMap((source) => strings(source, String.raw`ok: false,[^}\n]*?error: `)),
  ...strings(server, String.raw`ackError\(ack, `),
]);
const holes = (text) => (text.match(/\{\w+\}/g) || []).sort();
const tags = (text) => (text.match(/<[^>]+>/g) || []).sort();

test('the text finder works', () => {
  assert.ok(texts.size > 150, `only found ${texts.size}`);
  for (const text of ['Got it', "It's not your turn.", 'Room not found. Check the code.']) assert.ok(texts.has(text), text);
});

for (const code of Object.keys(LANGUAGES).filter((c) => c !== 'en')) {
  test(`${code} covers every text, with the same blanks and tags`, async () => {
    const { default: dict } = await import(`../public/lang/${code}.js`);
    assert.deepEqual([...texts].filter((text) => !Object.hasOwn(dict, text)), [], 'missing');
    assert.deepEqual(Object.keys(dict).filter((text) => !texts.has(text)), [], 'no longer used');
    for (const [text, translated] of Object.entries(dict)) {
      assert.ok(translated.trim(), text);
      assert.deepEqual(holes(translated), holes(text), text);
      assert.deepEqual(tags(translated), tags(text), text);
    }
  });
}

test('t fills blanks and falls back to English', async () => {
  await setLang('tr');
  assert.equal(t('Round {n} is over', { n: 3 }), '3. el bitti');
  assert.equal(t('Not translated {n}', { n: '$&' }), 'Not translated $&');
  assert.equal(await setLang('nope'), false);
  assert.equal(t('Got it'), 'Anladım');
  await setLang('en');
  assert.equal(t('Got it'), 'Got it');
});

test('when languages are picked quickly, the last one wins', async () => {
  await Promise.all([setLang('fr'), setLang('de'), setLang('en')]);
  assert.equal(lang, 'en');
});

test('the saved choice wins over the browser languages', () => {
  assert.equal(pickLang(null, ['ko-KR', 'tr-TR', 'en-US']), 'tr');
  assert.equal(pickLang('en', ['tr-TR']), 'en');
  assert.equal(pickLang('constructor', ['ko']), 'en');
  assert.equal(pickLang(null, undefined), 'en');
});
