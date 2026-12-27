import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CATEGORIES, PARTS, oneOf, settings } from '../src/data.ts';
import { say, sayNote, setLang } from '../src/i18n.ts';
import { checkBuild } from '../src/rules/compat.ts';
import { scoreBuild } from '../src/rules/score.ts';
import { benchmarks, priceBasis, specs, summary } from '../src/ui/describe.ts';
import { shown } from '../src/ui/filter.ts';
import { TERMS } from '../src/ui/terms.ts';
import { TERMS_ZH } from '../src/ui/terms.zh.ts';
import type { AnyPart, Category } from '../src/types.ts';

const all = CATEGORIES.flatMap(({ id }) => (PARTS[id] as AnyPart[]).map((p) => ({ c: id as Category, p })));
/** Words that are the same in Chinese: names, units, standards and file terms. */
const SAME = new Set(`amd intel nvidia geforce radeon arc ryzen core ultra uhd graphics xe rtx gtx rx zen arrow lake raptor alder refresh ada lovelace blackwell ampere turing navi rdna battlemage alchemist
  atx mini itx micro sfx sff tfx ghz mhz mb kb gb tb gbps cfm rpm iops ram rom usb sata pcie nvme hdmi displayport thunderbolt type wi fi bluetooth argb rgb pwm cl xmp expo eps molex plus cybenetics standard tlc qlc hmb dram cmr smr nand slc
  blender premiere pro fps llama tokens cuda tensor ai xmx infinity cache realtek bios flashback cmos ddr gddr lga am kg mm cm db dba mts ps nm open data hardware tom's notebookcheck computerbase dnews cronox asus btf super ti xt xtx gre oc gb/s mb/s mt/s
  alc cas dvi vga lpddr lpg vega map mas rts cad marvell tenafe hosin rainierpc rainierqx shasta polaris pascal presto phoenix elpis piccolo mkx metis wd sandisk`.split(/\s+/));
const words = (s: string) => (s.match(/[A-Za-z][A-Za-z']{2,}/g) ?? []).map((w) => w.toLowerCase());
const english = (s: string, ...names: string[]) => { const known = new Set(names.flatMap(words)); return words(s).filter((w) => !SAME.has(w) && !known.has(w)); };
const numbers = (s: string) => (s.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(\.\d+)?/g) ?? []).sort();

beforeAll(() => setLang('zh'));
afterAll(() => setLang('en'));

describe('Chinese', () => {
  it('has every lesson, with as many levels as the English one', () => {
    for (const [key, en] of Object.entries(TERMS)) {
      const zh = TERMS_ZH[key as keyof typeof TERMS];
      expect(zh.levels.length, key).toBe(en.levels.length);
      expect(zh.text.length, key).toBeGreaterThan(70);
    }
  });
  it('keeps the figures of the lesson levels', () => {
    const wrong = Object.entries(TERMS).flatMap(([key, en]) => en.levels.flatMap(([k, v], i) => {
      const [zk, zv] = TERMS_ZH[key as keyof typeof TERMS].levels[i]!;
      const a = numbers(`${k} ${v}`), b = numbers(`${zk} ${zv}`);
      return a.join() === b.join() ? [] : [`${key}: ${k} ${v} | ${zk} ${zv}`];
    }));
    expect(wrong).toEqual([]);
  });
  // Skipped on GitHub: a new part with an unknown text shows it in English and must not stop the site from updating.
  it.skipIf(process.env.CI)('translates every label, value and note of every part', () => {
    const left = new Map<string, string>();
    const look = (s: string, p: AnyPart) => { const w = english(s, p.name, p.brand, 'chip' in p ? p.chip : ''); if (w.length) left.set(w.join(' '), s); };
    for (const { c, p } of all) {
      look(summary(c, p), p);
      for (const g of specs(c, p)) for (const r of g.rows) for (const s of [g.title, r.label, ...r.lines.map((l) => (typeof l === 'string' ? l : l.text))]) look(s, p);
      for (const m of benchmarks(c, p)) { look(m.label, p); if (m.value) look(m.value, p); }
      look(priceBasis(p), p);
      if (p.specNote) look(sayNote(p.specNote), p);
      if ('bench' in p && p.bench.note) look(sayNote(p.bench.note), p);
      look(oneOf(c), p);
    }
    expect(Object.fromEntries(left)).toEqual({});
  });
  it('translates error messages and scores', () => {
    let seed = 7;
    const any = <T>(a: T[]): T => a[(seed = (seed * 48271) % 2147483647) % a.length]!;
    const left = new Set<string>(), codes = new Set<string>();
    for (let i = 0; i < 4000; i++) {
      const b = { case: any(PARTS.case), cpu: any(PARTS.cpu), motherboard: any(PARTS.motherboard), gpu: any(PARTS.gpu), cooler: any(PARTS.cooler), psu: any(PARTS.psu), ram: { part: any(PARTS.ram), qty: 1 + (i % 5) }, storage: [{ part: any(PARTS.storage), qty: 1 + (i % 9) }], fan: [{ part: any(PARTS.fan), qty: 1 + (i % 6) }] };
      const names = [b.case, b.cpu, b.motherboard, b.gpu, b.cooler, b.psu, b.ram.part].map((p) => p.name);
      const issues = checkBuild(b);
      for (const x of issues) { codes.add(x.code); for (const s of [x.title, x.fix]) for (const w of english(s, ...names)) left.add(`${w}: ${s}`); }
      const r = scoreBuild(b, [], settings);
      if ('tasks' in r) for (const k of r.tasks) for (const w of english([k.group, k.label, k.verdict, k.heldBack ?? ''].join(' '))) left.add(w);
      if (r.state === 'no-benchmark') for (const m of r.missing) for (const w of english(m, ...names)) left.add(w);
    }
    expect([...left]).toEqual([]);
    expect(codes.size).toBeGreaterThan(20);
  });
  it('finds parts by Chinese and by English words', () => {
    const find = (c: Category, search: string) => (PARTS[c] as AnyPart[]).filter((p) => shown(c, p, { search, maker: '', kind: '' })).map((p) => p.id);
    expect(find('gpu', '华硕4070')).toEqual(find('gpu', 'asus 4070'));
    expect(find('gpu', '华硕 4070').length).toBeGreaterThan(0);
    expect(find('psu', '海韵').length).toBe(PARTS.psu.filter((p) => p.brand === 'Seasonic').length);
    expect(find('gpu', '没有这个')).toEqual([]);
  });
  it('leaves an unknown text of future parts in English', () => {
    expect(say('Brand new thing')).toBe('Brand new thing');
    expect(sayNote('Brand new thing. Out of stock.')).toContain('缺货');
  });
});
