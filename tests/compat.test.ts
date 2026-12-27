import { describe, expect, it } from 'vitest';
import { PARTS } from '../src/data.ts';
import { bestFanPlan, fanPlan, checkBuild, estimatedPowerW } from '../src/rules/compat.ts';
import type { Build } from '../src/types.ts';
import { goodBuild, part } from './helpers.ts';

const errors = (b: Build) => checkBuild(b).filter((i) => i.level === 'error').map((i) => i.code);
const all = (b: Build) => checkBuild(b).map((i) => `${i.level}:${i.code}`);

describe('compatibility', () => {
  it('accepts a matching build', () => expect(all(goodBuild())).toEqual([]));
  it('accepts an empty build', () => expect(all({ storage: [], fan: [] })).toEqual([]));

  it('rejects an AMD processor on an Intel board', () => {
    const issue = checkBuild(goodBuild({ motherboard: part('motherboard', 'MSI MAG Z890') })).find((i) => i.code === 'socket')!;
    expect(issue.level).toBe('error');
    expect(issue.parts).toEqual(['cpu', 'motherboard']);
    expect(issue.fix).toContain('AM5');
    expect(issue.fix).toContain('LGA1851');
  });
  it('rejects DDR4 in DDR5 slots, and DDR5 in DDR4 slots', () => {
    expect(errors(goodBuild({ ram: { part: part('ram', 'Vengeance LPX 32GB'), qty: 1 } }))).toEqual(['memory-type']);
    expect(errors(goodBuild({ cpu: part('cpu', '5800X3D'), motherboard: part('motherboard', 'B550-F') }))).toEqual(['memory-type']);
  });
  it('checks memory against the processor while no board is chosen', () => {
    expect(errors(goodBuild({ motherboard: undefined, ram: { part: part('ram', 'Vengeance LPX 32GB'), qty: 1 } }))).toEqual(['memory-cpu']);
  });
  it('allows either memory type on Intel 14th gen, set by the board', () => {
    const cpu = part('cpu', '14600K');
    expect(errors(goodBuild({ cpu, motherboard: part('motherboard', 'B760-Plus WiFi D4'), ram: { part: part('ram', 'Vengeance LPX 32GB'), qty: 1 } }))).toEqual([]);
    expect(errors(goodBuild({ cpu, motherboard: part('motherboard', 'Z790 Tomahawk') }))).toEqual([]);
  });
  it('counts memory sticks and capacity', () => {
    expect(errors(goodBuild({ ram: { part: part('ram', 'Vengeance 32GB'), qty: 3 } }))).toEqual(['memory-slots']);
    expect(errors(goodBuild({ ram: { part: part('ram', 'Flare X5 96GB'), qty: 2 } }))).toEqual([]);
    expect(errors(goodBuild({ ram: { part: { ...part('ram', 'Flare X5 96GB'), gbPerStick: 96 }, qty: 2 } }))).toEqual(['memory-max']);
  });
  it('counts M.2 slots, SATA ports and drive mounts', () => {
    const m2 = part('storage', '990 PRO 2TB'), hdd = part('storage', 'BarraCuda 4TB'), ssd = part('storage', 'BX500');
    expect(errors(goodBuild({ storage: [{ part: m2, qty: 3 }] }))).toEqual([]);
    expect(errors(goodBuild({ storage: [{ part: m2, qty: 4 }] }))).toEqual(['m2-slots']);
    expect(errors(goodBuild({ storage: [{ part: hdd, qty: 3 }] }))).toEqual(['bays-35']);
    expect(errors(goodBuild({ storage: [{ part: hdd, qty: 2 }, { part: ssd, qty: 2 }] }))).toEqual([]);
    expect(errors(goodBuild({ storage: [{ part: hdd, qty: 2 }, { part: ssd, qty: 3 }] }))).toEqual(['sata-ports', 'bays-25']);
  });
  it('checks board, card, power supply and cooler against the case', () => {
    const terra = errors(goodBuild({ case: part('case', 'Terra') }));
    expect(terra).toEqual(['board-size', 'psu-size', 'cooler-height']);
    expect(errors(goodBuild({ case: part('case', 'Lancool 207'), gpu: { ...part('gpu', 'RTX 5070 Ti'), lengthMm: 376 } }))).toEqual(['gpu-length']);
    expect(errors(goodBuild({ case: part('case', 'Lancool 207'), gpu: { ...part('gpu', 'RTX 5070 Ti'), lengthMm: 375 } }))).toEqual([]);
    expect(errors(goodBuild({ case: part('case', 'Lancool 207'), psu: { ...part('psu', 'RM1000e'), lengthMm: 170 } }))).toEqual(['psu-length']);
  });
  it('finds a place for radiators', () => {
    const cooler = part('cooler', 'FX360');
    expect(errors(goodBuild({ cooler }))).toEqual([]);
    expect(errors(goodBuild({ cooler, case: part('case', 'Q300L'), motherboard: part('motherboard', 'B850M') }))).toEqual(['radiator']);
    expect(all(goodBuild({ cooler, case: part('case', 'Fractal Design North'), gpu: part('gpu', 'Dual GeForce RTX 5070') }))).toEqual([]);
    expect(all(goodBuild({ cooler, case: part('case', 'Fractal Design North'), gpu: part('gpu', 'RTX 5080') }))).toEqual(['warning:radiator-gpu']);
  });
  it('warns when a basic motherboard gets a strong processor', () => {
    const has = (cpu: string, motherboard: string) => all({ cpu: part('cpu', cpu), motherboard: part('motherboard', motherboard), storage: [], fan: [] }).includes('warning:board-power');
    expect(has('9950X', 'MSI Pro A620M-E')).toBe(true);
    expect(has('Ryzen 5 9600X', 'MSI Pro A620M-E')).toBe(false);
    expect(has('9950X', 'Gigabyte A620M Gaming X')).toBe(false);
    expect(has('9950X', 'ASUS TUF Gaming B850-Plus WiFi')).toBe(false);
    expect(has('i9-14900K', 'ASRock B760M-HDV/M.2')).toBe(true);
    expect(has('i9-14900K', 'MSI MAG B760 Tomahawk WiFi')).toBe(false);
    expect(has('i9-14900K', 'MSI Pro A620M-E')).toBe(false); // the socket conflict says it all
  });
  it('compares cooler ratings with processor power', () => {
    const hot = goodBuild({ cpu: part('cpu', '14900K'), motherboard: part('motherboard', 'Z790 Tomahawk') });
    expect(all({ ...hot, cooler: part('cooler', 'Pure Rock LP') })).toEqual(['warning:cooler-power']);
    expect(all({ ...hot, cooler: part('cooler', 'AK400') })).toContain('warning:cooler-power');
    expect(all({ ...hot, cooler: part('cooler', 'FX360') })).toEqual([]);
    // No official rating: judged by size
    expect(all({ ...hot, cooler: part('cooler', 'NH-U12S redux') })).toEqual(['warning:cooler-power']);
    expect(all({ ...hot, cooler: part('cooler', 'NH-L9x65') })).toEqual(['warning:cooler-power']);
    expect(checkBuild({ ...hot, cooler: part('cooler', 'NH-L9x65') })[0]!.title).toContain('likely to overheat');
    expect(all({ ...hot, cooler: part('cooler', 'NZXT Kraken 360') })).toEqual([]);
    expect(all(goodBuild({ cooler: part('cooler', 'NH-U12S redux') }))).toEqual([]);
    expect(errors(goodBuild({ cpu: part('cpu', '265K'), motherboard: part('motherboard', 'Z890'), cooler: part('cooler', 'Pure Rock LP') }))).toEqual(['cooler-socket']);
  });
  it('checks watts and plugs', () => {
    expect(estimatedPowerW(goodBuild())).toBe(162 + 300 + 75);
    expect(errors(goodBuild({ psu: part('psu', 'A550BN'), gpu: part('gpu', 'RTX 5090') }))).toEqual(['psu-watts', 'gpu-plug']);
    expect(all(goodBuild({ psu: part('psu', 'A650GL') }))).toEqual(['warning:gpu-adapter']);
    expect(all(goodBuild({ psu: part('psu', 'A550BN') }))).toEqual(['error:gpu-plug', 'warning:psu-headroom']);
    expect(errors(goodBuild({ psu: part('psu', 'SF750'), gpu: { ...part('gpu', '7900 XTX'), connectors: { pcie8: 3, pcie16: 0 } } }))).toEqual(['gpu-plug']);
    expect(all(goodBuild({ psu: part('psu', 'SF750') }))).toEqual(['warning:psu-bracket']);
    // The SF750 has two 8-pin plugs. A 6-pin socket takes one of them.
    const withSix = (pcie8: number) => errors(goodBuild({ psu: part('psu', 'SF750'), gpu: { ...part('gpu', 'RTX 5070 Ti'), connectors: { pcie8, pcie16: 0, pcie6: 1 } } }));
    expect([withSix(1), withSix(2)]).toEqual([[], ['gpu-plug']]);
  });
  it('counts case fans, including the ones already fitted', () => {
    const north = part('case', 'Fractal Design North'), p12 = part('fan', 'P12 Pro');
    expect(all(goodBuild({ case: north, fan: [{ part: p12, qty: 3 }] }))).toEqual([]);
    expect(errors(goodBuild({ case: north, fan: [{ part: p12, qty: 5 }] }))).toEqual(['fan-count']);
    expect(errors(goodBuild({ case: { ...north, fanMounts: { 120: 6, 140: 0 }, fanSides: undefined, includedFans: {} }, fan: [{ part: part('fan', 'RS140'), qty: 1 }] }))).toEqual(['fan-size']);
    expect(all(goodBuild({ case: north, cooler: part('cooler', 'Nautilus 240'), fan: [{ part: p12, qty: 3 }] }))).toContain('warning:fan-radiator');
  });
  it('knows which sides of the case are still free', () => {
    const tf120 = part('fan', 'TF120'), p12 = part('fan', 'P12 Pro'), hyperion = part('case', 'Hyperion');
    const ryujin = part('cooler', 'Ryujin');
    expect(errors(goodBuild({ case: part('case', 'Lancool 207'), fan: [{ part: tf120, qty: 1 }] }))).toEqual([]);
    expect(errors(goodBuild({ case: part('case', 'GT302'), cooler: undefined, fan: [{ part: tf120, qty: 1 }] }))).toEqual([]);
    expect(errors(goodBuild({ case: part('case', 'GT302'), cooler: undefined, fan: [{ part: p12, qty: 4 }] }))).toEqual(['fan-count']);
    expect(all(goodBuild({ case: hyperion, cooler: ryujin, fan: [{ part: tf120, qty: 1 }] }))).toEqual([]);
    expect(all(goodBuild({ case: hyperion, cooler: ryujin, fan: [{ part: tf120, qty: 2 }] }))).toContain('warning:fan-radiator');
    expect(fanPlan(hyperion, { 140: 4, 120: 3 }, { mount: 'top', sizeMm: 360 })).toMatchObject({ front: { 140: 3 }, rear: { 140: 1 }, side: { 120: 3 } });
    expect(errors(goodBuild({ case: hyperion, fan: [{ part: tf120, qty: 3 }] }))).toEqual(['fan-count']);
  });
  it('knows when a radiator leaves less room for other parts', () => {
    const cooler = part('cooler', 'TH120 V2'), terra = part('case', 'Terra'), short = PARTS.gpu.find((g) => g.lengthMm <= 200)!, long = part('gpu', 'TUF Gaming GeForce RTX 4070');
    const codes = (change: Parameters<typeof goodBuild>[0]) => checkBuild(goodBuild({ case: terra, cooler, fan: [], ...change })).map((i) => i.code);
    expect(codes({ gpu: short })).not.toContain('radiator-gpu-length');
    expect(codes({ gpu: long })).toContain('radiator-gpu-length');
    expect(codes({ gpu: long, cooler: undefined })).not.toContain('radiator-gpu-length');
    const small = PARTS.storage.find((s) => s.formFactor === '2.5-inch')!;
    expect(codes({ gpu: short, storage: [{ part: small, qty: 1 }] })).toContain('radiator-drives');
  });
  it("says when a radiator takes the place of the case's own fans", () => {
    const gt301 = part('case', 'GT301');
    expect(all(goodBuild({ case: gt301, cooler: PARTS.cooler.find((c) => c.radiatorMm === 360)!, fan: [] }))).toContain('warning:own-fans-radiator');
    expect(all(goodBuild({ case: gt301, fan: [] }))).not.toContain('warning:own-fans-radiator');
  });
  it('keeps the fans that fit when others have no place', () => {
    const red = part('case', 'EVA-02'), tl = part('fan', 'Lian Li Uni Fan TL 120 (3-pack)');
    const radiator = { mount: 'top' as const, sizeMm: 360 };
    const count = (qty: number) => Object.values(bestFanPlan(red, [{ part: tl, qty }], radiator)).reduce((n, s) => n + (s['120'] ?? 0), 0);
    expect([count(1), count(2), count(8)]).toEqual([3, 3, 3]);
  });
});
