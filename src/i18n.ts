// The page's language. English is the default, Simplified Chinese the other choice.
import { NOTES, RULES, WORDS } from './zh.ts';

export type Lang = 'en' | 'zh';
const KEY = 'language';
let current: Lang = 'en';
// Some browsers block storage. The choice then only lasts until the page is closed.
try { if (localStorage.getItem(KEY) === 'zh') current = 'zh'; } catch { /* keep English */ }

export const lang = (): Lang => current;
export function setLang(l: Lang): void {
  current = l;
  try { localStorage.setItem(KEY, l); } catch { /* not kept */ }
}

/** Picks the text for the current language. Both are written side by side where they are used. */
export const t = (en: string, zh: string): string => (current === 'zh' ? zh : en);

const has = (o: Record<string, string>, k: string) => Object.hasOwn(o, k);
/** Labels and values from the parts files. "where" is the group it stands in, for words that mean different things. A text without a translation stays in English. */
export function say(text: string, where = ''): string {
  if (current === 'en') return text;
  if (has(WORDS, `${where}: ${text}`)) return WORDS[`${where}: ${text}`]!;
  if (has(WORDS, text)) return WORDS[text]!;
  return RULES.reduce((s, [from, to]) => s.replace(from, to), text);
}
/** Notes in the parts files, sentence by sentence. */
export function sayNote(text: string): string {
  if (current === 'en') return text;
  return text.split(/(?<=\.) /).map((s) => { const rule = NOTES.find(([from]) => from.test(s)); return rule ? s.replace(rule[0], rule[1]) : s; }).join('');
}
/** "a, b and c" */
export function list(names: string[], last: 'and' | 'or' = 'and'): string {
  if (current === 'zh') return last === 'or' ? names.join(' 或 ') : names.join('、');
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} ${last} ${names.at(-1)}` : names[0] ?? '';
}
