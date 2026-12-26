// Translations. The English text is the key, so a missing translation simply
// shows up in English. To add a language, copy lang/tr.js and list it here.
import tr from './lang/tr.js';

export const LANGUAGES = { en: 'English', tr: 'Türkçe' };
const TEXTS = { en: {}, tr };

export let lang = 'en';

export function setLang(code) {
  if (Object.hasOwn(LANGUAGES, code)) lang = code;
}

// The player's own choice wins, then the first browser language we have.
export function pickLang(saved, preferred = []) {
  const codes = [saved, ...preferred].map((code) => String(code || '').toLowerCase().split('-')[0]);
  return codes.find((code) => Object.hasOwn(LANGUAGES, code)) || 'en';
}

// `{name}` in the text is replaced by vars.name. Values go in as they are, so
// escape them first when the result is used as HTML.
export function t(text, vars = {}) {
  const found = Object.hasOwn(TEXTS[lang], text) ? TEXTS[lang][text] : text;
  return String(found ?? '').replace(/\{(\w+)\}/g, (all, key) => (key in vars ? String(vars[key]) : all));
}
