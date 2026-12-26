// Translations. The English text is the key, so a missing translation simply
// shows up in English. To add a language, copy lang/tr.js and list it here.
export const LANGUAGES = {
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
  fr: 'Français',
  id: 'Indonesia',
  pt: 'Português',
  tr: 'Türkçe',
  ru: 'Русский',
  ar: 'العربية',
  hi: 'हिन्दी',
  zh: '中文',
  ja: '日本語',
};
const RIGHT_TO_LEFT = ['ar'];
const TEXTS = { en: {} };

export let lang = 'en';
let wanted = lang;

export const textDirection = () => (RIGHT_TO_LEFT.includes(lang) ? 'rtl' : 'ltr');

// Only the texts of the chosen language are downloaded. Resolves to false, and
// keeps the current language, when that fails.
export async function setLang(code) {
  if (!Object.hasOwn(LANGUAGES, code)) return false;
  wanted = code;
  try {
    TEXTS[code] ??= (await import(`./lang/${code}.js`)).default;
  } catch {
    return false;
  }
  if (wanted === code) lang = code; // unless another one was picked meanwhile
  return true;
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
