import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkAll, checkPart } from '../scripts/check-data.ts';
import { PARTS } from '../src/data.ts';

describe('parts files', () => {
  it('have no mistakes', () => expect(checkAll(path.join(import.meta.dirname, '..', 'data'))).toEqual([]));
  it('hold at least 100 parts, for both brands and memory types', () => {
    const total = Object.values(PARTS).reduce((n, l) => n + l.length, 0);
    expect(total).toBeGreaterThanOrEqual(100);
    expect(new Set(PARTS.motherboard.map((m) => `${m.socket} ${m.memoryType}`))).toEqual(new Set(['AM5 DDR5', 'AM4 DDR4', 'LGA1851 DDR5', 'LGA1700 DDR5', 'LGA1700 DDR4']));
  });
  it('list the same fan positions per side as in total', () => {
    for (const c of PARTS.case.filter((x) => x.fanSides)) for (const size of ['120', '140']) {
      expect(Object.values(c.fanSides!).reduce((n, s) => n + (s[size] ?? 0), 0), `${c.name} ${size}`).toBe(c.fanMounts[size] ?? 0);
    }
  });
  it('give every card the results and price of its chip', () => {
    for (const g of PARTS.gpu) { expect(g.bench.fps1080, g.name).toBeGreaterThan(0); expect(g.priceUSD, g.name).toBeGreaterThan(0); expect(g.vramType, g.name).toMatch(/^GDDR/); }
  });
  it('cover the lines asked for', () => {
    const tuf = new Set(PARTS.gpu.filter((g) => g.brand === 'ASUS' && g.line === 'TUF Gaming').map((g) => g.chip));
    for (const n of ['3050', '3060', '3060 Ti', '3070', '3070 Ti', '3080', '3080 Ti', '3090', '3090 Ti', '4060 Ti', '4070', '4070 SUPER', '4070 Ti', '4070 Ti SUPER', '4080', '4080 SUPER', '4090', '5060', '5060 Ti', '5070', '5070 Ti', '5080', '5090']) expect(tuf, n).toContain(`GeForce RTX ${n}`);
    expect(PARTS.case.filter((c) => c.line === 'ROG').length).toBeGreaterThanOrEqual(20);
  });
  it('explain mistakes clearly', () => {
    const cpu = structuredClone(PARTS.cpu[0]!) as unknown as Record<string, unknown>;
    expect(checkPart('cpu', { ...cpu, socket: 'LGA 1851' })[0]).toContain('no spaces');
    expect(checkPart('cpu', { ...cpu, priceUSD: '300' })[0]).toBe('"priceUSD" must be a number above 0');
    expect(checkPart('cpu', { ...cpu, sokcet: 'AM5' })[0]).toContain('not a known field');
    const { cores: _cores, ...noCores } = cpu;
    expect(checkPart('cpu', noCores)).toEqual(['"cores" is missing']);
  });
});
