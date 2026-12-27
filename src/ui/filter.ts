// Menus and search for the parts lists.
import type { AnyPart, Category, Gpu, Motherboard } from '../types.ts';
import { BRANDS, WORDS } from '../zh.ts';

export interface Filter { search: string; maker: string; kind: string }

// Chinese and Latin words are split, so "华硕4070" finds the same cards as "asus 4070".
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9.\u4e00-\u9fff]+/g, ' ').replace(/([\u4e00-\u9fff])(?=[a-z0-9])|([a-z0-9])(?=[\u4e00-\u9fff])/g, '$1$2 ').trim();
const extra = (part: AnyPart) => ['socket', 'chipset', 'chip', 'memoryType', 'formFactor', 'kind'].map((k) => { const v = (part as unknown as Record<string, unknown>)[k] ?? ''; return `${v} ${WORDS[v as string] ?? ''}`; }).join(' ');

/** Every word must appear. "4070ti" and "4070 ti" find the same cards. */
export function matches(part: AnyPart, search: string): boolean {
  const text = plain(`${part.name} ${part.brand} ${part.line ?? ''} ${BRANDS[part.brand] ?? ''} ${extra(part)}`);
  const joined = text.replaceAll(' ', '');
  return plain(search).split(' ').every((w) => text.includes(w) || (/\d/.test(w) && /[a-z]/.test(w) && joined.includes(w)));
}

/** The second menu: chips for graphics cards, sockets for motherboards. */
export const kindOf = (c: Category, part: AnyPart): string => (c === 'gpu' ? (part as Gpu).chip : c === 'motherboard' ? (part as Motherboard).socket : '');
export const lineOf = (part: AnyPart): string => (part.line ? `${part.brand} ${part.line}` : part.brand);

/** Compares two parts by price. An empty order keeps the list as it is. */
export function byPrice(order: string): (a: AnyPart, b: AnyPart) => number {
  return (a, b) => (order === 'low' ? a.priceUSD - b.priceUSD : order === 'high' ? b.priceUSD - a.priceUSD : 0);
}

export function shown(c: Category, part: AnyPart, f: Filter): boolean {
  return (!f.maker || f.maker === part.brand || (c === 'gpu' && f.maker === lineOf(part))) && (!f.kind || f.kind === kindOf(c, part)) && matches(part, f.search);
}
