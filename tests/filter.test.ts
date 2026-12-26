import { describe, expect, it } from 'vitest';
import { PARTS } from '../src/data.ts';
import type { Category } from '../src/types.ts';
import { type Filter, byPrice, kindOf, lineOf, shown } from '../src/ui/filter.ts';

const find = (c: Category, f: Partial<Filter>) => PARTS[c].filter((p) => shown(c, p, { search: '', maker: '', kind: '', ...f }));

describe('menus and search', () => {
  it('show everything at first', () => expect(find('gpu', {})).toHaveLength(PARTS.gpu.length));
  it('find a card by line and chip', () => {
    const hits = find('gpu', { search: 'tuf 4070' });
    expect(hits.length).toBeGreaterThan(0);
    for (const p of hits) expect(p.name).toMatch(/TUF.*4070/);
  });
  it('ignore capitals, dashes and missing spaces', () => {
    expect(find('gpu', { search: 'TUF 4070ti' })).toEqual(find('gpu', { search: 'tuf 4070 Ti' }));
    expect(find('motherboard', { search: 'strix b650e f' }).some((p) => p.name.includes('B650E-F'))).toBe(true);
    expect(find('gpu', { search: 'no such card' })).toEqual([]);
  });
  it('combine brand, line and chip', () => {
    const asus = find('gpu', { maker: 'ASUS' }), tuf = find('gpu', { maker: 'ASUS TUF Gaming' });
    expect(tuf.length).toBeLessThan(asus.length);
    expect(tuf.every((p) => lineOf(p) === 'ASUS TUF Gaming')).toBe(true);
    const one = find('gpu', { maker: 'ASUS TUF Gaming', kind: 'GeForce RTX 5090' });
    expect(one.length).toBeGreaterThan(0);
    expect(one.every((p) => kindOf('gpu', p) === 'GeForce RTX 5090')).toBe(true);
  });
  it('sort by price both ways', () => {
    const prices = (order: string) => [...PARTS.gpu].sort(byPrice(order)).map((p) => p.priceUSD);
    const low = prices('low');
    expect(low.every((p, i) => !i || p >= low[i - 1]!)).toBe(true);
    expect(prices('high')).toEqual([...low].reverse());
    expect([...PARTS.gpu].sort(byPrice(''))).toEqual(PARTS.gpu);
  });
  it('filter boards by socket', () => expect(new Set(find('motherboard', { kind: 'AM5' }).map((p) => kindOf('motherboard', p)))).toEqual(new Set(['AM5'])));
});
