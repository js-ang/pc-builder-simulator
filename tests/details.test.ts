import { describe, expect, it } from 'vitest';
import { checkPart } from '../scripts/check-data.ts';
import { PARTS } from '../src/data.ts';
import type { AnyPart, Category } from '../src/types.ts';
import { type SpecGroup, benchmarks, specs } from '../src/ui/describe.ts';
import { TERMS } from '../src/ui/terms.ts';

const all = (Object.keys(PARTS) as Category[]).flatMap((c) => (PARTS[c] as AnyPart[]).map((p) => ({ c, p, groups: specs(c, p) })));
const find = (groups: SpecGroup[], label: string) => groups.flatMap((g) => g.rows).find((r) => r.label === label);
const text = (groups: SpecGroup[], label: string) => find(groups, label)?.lines.map((l) => (typeof l === 'string' ? l : l.text)).join('; ');
const of = (c: Category, name: string) => specs(c, (PARTS[c] as AnyPart[]).find((p) => p.name === name)!);

describe('details panel', () => {
  it('never shows broken values', () => {
    for (const { p, groups } of all) for (const r of groups.flatMap((g) => g.rows)) {
      const t = r.lines.map((l) => (typeof l === 'string' ? l : l.text)).join(' ');
      expect(t.trim(), `${p.name}: ${r.label}`).not.toBe('');
      expect(t, `${p.name}: ${r.label}`).not.toMatch(/undefined|null|NaN|object|\?\?\?/);
    }
  });
  it('shows the details that were asked for', () => {
    for (const p of PARTS.cpu) for (const label of ['Base clock', 'Boost clock', 'L1 cache', 'L2 cache', 'L3 cache']) expect(find(specs('cpu', p), label)?.missing, `${p.name}: ${label}`).toBeUndefined();
    for (const p of PARTS.storage) for (const label of p.kind === 'HDD' ? ['Spin speed', 'Recording', 'Cache'] : ['Flash type', 'DRAM cache', 'Random read', 'Random write', 'Endurance']) expect(find(specs('storage', p), label), `${p.name}: ${label}`).toBeDefined();
    for (const p of PARTS.gpu) expect(find(specs('gpu', p), p.chip.startsWith('GeForce') ? 'CUDA cores' : p.chip.startsWith('Radeon') ? 'Stream processors' : 'Shader units')?.missing, p.name).toBeUndefined();
  });
  it('matches known parts', () => {
    expect(text(of('cpu', 'AMD Ryzen 7 9800X3D'), 'L3 cache')).toBe('96 MB');
    expect(text(of('storage', 'Samsung 990 PRO 2TB'), 'Random read')).toBe('1,400,000 IOPS');
    expect(text(of('storage', 'Samsung 990 PRO 2TB'), 'Flash type')).toBe('TLC');
    const rtx = PARTS.gpu.find((g) => g.chip === 'GeForce RTX 5090')!;
    expect(text(specs('gpu', rtx), 'CUDA cores')).toBe('21,760');
    expect(text(specs('gpu', rtx), 'Bandwidth')).toBe('1,792 GB/s');
  });
  it('says so when nobody published a figure', () => {
    const p = PARTS.storage.find((s) => s.kind !== 'HDD' && !s.details?.iopsRead)!;
    expect(find(specs('storage', p), 'Random read')).toMatchObject({ lines: ['Not published'], missing: true });
  });
  it('uses every lesson, and each one teaches', () => {
    const used = new Set(all.flatMap(({ c, p, groups }) => [...groups.flatMap((g) => g.rows.flatMap((r) => [r.term, ...r.lines.map((l) => (typeof l === 'string' ? undefined : l.term))])), ...benchmarks(c, p).map((b) => b.term)]));
    for (const [key, l] of Object.entries(TERMS)) {
      expect(used, key).toContain(key);
      expect(l.text.split(/\s+/).length, `${key} is too short`).toBeGreaterThanOrEqual(45);
      expect(l.levels.length, key).toBeGreaterThanOrEqual(2);
    }
  });
  it('catches a misspelled detail', () => {
    const cpu = { ...PARTS.cpu[0]!, details: { l3MB: 32, l4MB: 1 } } as unknown as Record<string, unknown>;
    expect(checkPart('cpu', cpu)[0]).toContain('"l4MB" is not a known field');
    expect(checkPart('cpu', { ...cpu, details: { l3MB: '32' } })[0]).toContain('"l3MB" must be a number');
  });
});
