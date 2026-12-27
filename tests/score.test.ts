import { describe, expect, it } from 'vitest';
import { PARTS, settings } from '../src/data.ts';
import { checkBuild } from '../src/rules/compat.ts';
import { scoreBuild, totalUSD } from '../src/rules/score.ts';
import type { Build } from '../src/types.ts';
import { goodBuild, part } from './helpers.ts';

const score = (b: Build) => scoreBuild(b, checkBuild(b), settings);
const ready = (b: Build) => {
  const r = score(b);
  if (r.state !== 'ready') throw new Error(`score is ${r.state}`);
  return { ...r, task: (id: string) => r.tasks.find((t) => t.id === id)! };
};

describe('score', () => {
  it('lists what is missing', () => expect(score(goodBuild({ gpu: undefined, storage: [] }))).toEqual({ state: 'incomplete', missing: ['gpu', 'storage'] }));
  it('hides the score while parts conflict', () => expect(score(goodBuild({ motherboard: part('motherboard', 'Z890') }))).toEqual({ state: 'conflict', errors: 1 }));
  it('does not need case fans', () => expect(score(goodBuild()).state).toBe('ready'));

  it("matches the published result for the test site's own setup", () => {
    // The published card results were measured with a 9800X3D, so that pairing must not be limited.
    const r = ready(goodBuild({ gpu: part('gpu', 'RTX 5090') }));
    expect(r.task('g1080').figure).toBe('204 fps');
    expect(r.task('g2160').figure).toBe('111 fps');
    expect(r.task('g2160').rating).toBeCloseTo(100, 1);
  });
  it('lets a slow processor limit a fast card', () => {
    const r = ready(goodBuild({ cpu: part('cpu', 'AMD Ryzen 5 7600X'), gpu: part('gpu', 'RTX 5090') }));
    expect(r.task('g1080').figure).toBe('141 fps');
    expect(r.task('g1080').heldBack).toContain('204 fps');
    expect(r.task('g2160').heldBack).toBeUndefined();
  });
  it('gives faster parts higher scores', () => {
    const cards = ['RTX 4060 Ventus', 'RTX 5070', 'RTX 5080', 'RTX 5090'].map((n) => ready(goodBuild({ gpu: part('gpu', n) })).overall);
    expect(cards).toEqual([...cards].sort((a, b) => a - b));
    expect(new Set(cards).size).toBe(4);
  });
  it('lowers ratings for little memory or a hard drive only, never raises them for more', () => {
    const base = ready(goodBuild());
    const low = ready(goodBuild({ ram: { part: part('ram', 'Flare X5 16GB'), qty: 1 } }));
    const lots = ready(goodBuild({ ram: { part: part('ram', 'Flare X5 96GB'), qty: 1 } }));
    const hdd = ready(goodBuild({ storage: [{ part: part('storage', 'BarraCuda 4TB'), qty: 1 }] }));
    expect(low.task('video').rating!).toBeCloseTo(base.task('video').rating! * 0.85, 5);
    expect(low.task('g1440').rating).toBe(base.task('g1440').rating);
    expect(lots.overall).toBe(base.overall);
    expect(hdd.task('office').heldBack).toContain('hard drive');
  });
  it('says so when a benchmark is missing, instead of guessing', () => {
    const r = ready(goodBuild({ gpu: part('gpu', 'RTX 4060 Ventus') }));
    expect(r.task('ai')).toMatchObject({ rating: null, verdict: 'No benchmark yet' });
    const cpu = part('cpu', '9800X3D');
    expect(score(goodBuild({ cpu: { ...cpu, name: 'New chip', bench: { ...cpu.bench, gaming: null } } }))).toMatchObject({ state: 'no-benchmark', missing: ['gaming result for the New chip'] });
  });
  it('works for every processor and graphics chip in the lists', () => {
    const chips = [...new Map(PARTS.gpu.map((g) => [`${g.chip} ${g.vramGB}`, g])).values()];
    const known = (b: { gaming: number | null; singleCore: number | null; multiCore: number | null }) => b.gaming !== null && b.singleCore !== null && b.multiCore !== null;
    for (const cpu of PARTS.cpu) for (const gpu of chips) {
      const r = scoreBuild(goodBuild({ cpu, gpu }), [], settings);
      expect(r.state, `${cpu.name} with ${gpu.name}`).toBe(known(cpu.bench) ? 'ready' : 'no-benchmark');
      if (r.state === 'ready') { expect(r.overall).toBeGreaterThan(5); expect(r.overall).toBeLessThanOrEqual(100); }
    }
  });
  it('adds up prices with quantities', () => {
    const b: Build = { storage: [{ part: part('storage', '990 PRO 1TB'), qty: 2 }], fan: [], cpu: part('cpu', '9600X') };
    expect(totalUSD(b)).toBeCloseTo(154.99 * 2 + 170, 2);
  });
});
