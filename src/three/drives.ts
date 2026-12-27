// Drives, one look per product line. They lie in XY with the label facing +z.
import * as THREE from 'three';
import type { Storage } from '../types.ts';
import { dragon, falcon, shield, stamp } from './gpu/art.ts';
import { write } from './gpu/frame.ts';
import { M, box, cyl, mat, rotor } from './kit.ts';
import { Plan, type Ctx } from './plan.ts';
import { bake, circle, cut, join, poly, rect } from './shapes.ts';

const black = mat(0x24272b, 0.42, 0.65), matte = mat(0x1b1d20, 0.6, 0.2), silver = mat(0xb2b8bd, 0.32, 0.85), grey = mat(0x5d646b, 0.38, 0.8), gold = mat(0xb08a4a, 0.32, 0.85), chip = mat(0x101214, 0.5, 0.1);
type Draw = (g: Ctx, w: number, h: number) => void;
const fill = (c: string): Draw => (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
const fade = (a: string, b: string, up = false): Draw => (g, w, h) => { const l = g.createLinearGradient(0, up ? h : 0, up ? 0 : w, 0); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(0, 0, w, h); };
const both = (...d: Draw[]): Draw => (g, w, h) => d.forEach((f) => f(g, w, h));
const slash = (c: string, x0: number, x1: number, n = 1, lean = 6): Draw => (g, w, h) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const o = i * ((x1 - x0) * 1.6 * w); g.beginPath(); g.moveTo(x0 * w + o + lean, 0); g.lineTo(x1 * w + o + lean, 0); g.lineTo(x1 * w + o - lean, h); g.lineTo(x0 * w + o - lean, h); g.fill(); } };
const strip = (c: string, x: number, y: number, ww: number, hh: number): Draw => (g, w, h) => { g.fillStyle = c; g.fillRect(x * w, y * h, ww * w, hh * h); };

interface Stick {
  long?: number; pcb?: number; paint?: Draw; name?: [string, string, number?]; side?: [string, string]; bare?: boolean; twoSided?: boolean;
  /** Heatsink: thin foil, a grooved plate, tall fins, or one with a fan. */
  sink?: 'foil' | 'plate' | 'fins' | 'tower' | 'fan'; metal?: THREE.MeshStandardMaterial; art?: Draw;
}
const M2: [RegExp, (s: Storage) => Stick][] = [
  [/Samsung.*(990 PRO|9100|980 PRO)/, (s) => ({ pcb: 0x141619, paint: both(fill('#17191c'), strip('#c0303a', 0.02, 0.1, 0.012, 0.8)), name: ['SAMSUNG', '#e6e8ea', 6.6], side: [/9100/.test(s.name) ? '9100 PRO' : /990/.test(s.name) ? '990 PRO' : '980 PRO', '#b4b9be'] })],
  [/Samsung.*Plus/, (s) => ({ pcb: 0x141619, paint: both(fill('#17191c'), strip(/990/.test(s.name) ? '#8b9096' : '#c86a3a', 0.02, 0.1, 0.012, 0.8)), name: ['SAMSUNG', '#e6e8ea', 6.6], side: [/990/.test(s.name) ? '990 EVO Plus' : '970 EVO Plus', '#b4b9be'] })],
  [/WD Black/, (s) => ({ long: /770M/.test(s.name) ? 30 : 80, pcb: 0x141619, paint: both(fill('#1a1c1f'), slash('#33373c', 0.55, 0.62, 3)), name: ['WD_BLACK', '#e6e8ea', 6], side: [/SN\w+/.exec(s.name)![0], '#d86a2a'], ...(/850P/.test(s.name) ? { sink: 'plate' as const, metal: black } : {}) })],
  [/WD (Blue|Green|Red)/, (s) => { const c = /Blue/.test(s.name) ? '#2a6ab8' : /Green/.test(s.name) ? '#3a9a4a' : '#b83038'; return { pcb: /Blue/.test(s.name) ? 0x1f4a7a : /Green/.test(s.name) ? 0x1f5a2a : 0x6a2028, paint: both(fill('#d2d5d8'), strip(c, 0, 0, 0.26, 1)), name: ['WD', '#ffffff', 8], side: [/SN\w+/.exec(s.name)![0], c] }; }],
  [/SanDisk/, (s) => ({ long: /7100M/.test(s.name) ? 30 : 80, pcb: 0x17191c, paint: both(fade('#1b1d20', '#2f3237'), slash('#c0303a', 0.86, 0.92)), name: ['SANDISK', '#e6e8ea', 5.4], side: [/GX PRO/.test(s.name) ? 'GX PRO' : /GX/.test(s.name) ? 'OPTIMUS GX' : /Extreme/.test(s.name) ? 'EXTREME' : 'OPTIMUS', '#d0b070'] })],
  [/Crucial/, (s) => { const t = /[TPE]\d{3,}|P\d/.exec(s.name)![0], top = /T7/.test(t); return { pcb: 0x141619, paint: top ? both(fill('#15171a'), slash('#8a7a5c', 0.56, 0.575), slash('#4a4e54', 0.6, 0.72)) : /P/.test(t) ? both(fade('#1b2430', '#2f5a80'), slash('#ffffff22', 0.5, 0.6)) : fade('#1b1d20', '#4a4e54'), name: ['crucial', '#f0f2f4', 7], side: [t, top ? '#c9b48a' : '#ffffff'] }; }],
  [/MP700 PRO SE/, () => ({ sink: 'fins', metal: black, name: ['MP700 PRO SE', '#b4b9be', 5] })],
  [/MP700/, () => ({ pcb: 0x141619, paint: both(fill('#16181b'), slash('#3a3e44', 0.6, 0.66, 2)), name: ['CORSAIR', '#e6e8ea', 6], side: ['MP700', '#d8c03a'] })],
  [/MP600 PRO XT/, () => ({ sink: 'tower', metal: matte, name: ['MP600 PRO XT', '#b4b9be', 4.6] })],
  [/MP600 PRO LPX/, () => ({ sink: 'plate', metal: black, name: ['CORSAIR', '#b4b9be', 5], side: ['LPX', '#8b9096'] })],
  [/MP600/, (s) => ({ long: /MINI/.test(s.name) ? 30 : /Micro/.test(s.name) ? 42 : 80, pcb: 0x141619, paint: both(fill('#16181b'), slash(/Elite/.test(s.name) ? '#5a6067' : '#d8c03a', 0.72, 0.74)), name: ['CORSAIR', '#e6e8ea', 6], side: ['MP600', '#b4b9be'] })],
  [/Aorus/, (s) => ({ pcb: 0x141619, sink: /7300/.test(s.name) ? 'plate' : undefined, metal: black, paint: both(fill('#1a1c1f'), slash('#e8702a', 0.7, 0.72)), name: ['AORUS', '#e6e8ea', 8], art: (g, w, h) => stamp(g, falcon, w * 0.84, h / 2, 6.4, '#c9ccd0') })],
  [/Renegade G5|KC3000/, (s) => ({ pcb: 0x141619, sink: 'foil', metal: grey, paint: both(fade('#2a2d31', '#4a4f55'), /Fury/.test(s.name) ? slash('#8a9096', 0.62, 0.68, 2) : strip('#c0303a', 0, 0.8, 1, 0.06)), name: [/Fury/.test(s.name) ? 'FURY' : 'KINGSTON', '#e6e8ea', 7], side: [/Fury/.test(s.name) ? 'RENEGADE G5' : 'KC3000', '#c9ccd0'] })],
  [/Kingston/, (s) => ({ pcb: 0x1b4a6a, paint: both(fill('#d6d9dc'), strip('#b83038', 0, 0, 0.03, 1)), name: ['Kingston', '#b83038', 7], side: [/NV\d/.exec(s.name)?.[0] ?? 'NVMe', '#3a3e43'] })],
  [/FireCuda X1070/, () => ({ pcb: 0x141619, paint: both(fill('#15171a'), slash('#3aa8c8', 0.6, 0.62)), name: ['SEAGATE', '#e6e8ea', 6], side: ['X1070', '#c9ccd0'] })],
  [/FireCuda/, () => ({ pcb: 0x141619, paint: both(fade('#17191c', '#2a2d31'), slash('#d8702a', 0.56, 0.58), slash('#8b9096', 0.6, 0.61)), name: ['FIRECUDA', '#e6e8ea', 6.4], side: ['530', '#d8702a'] })],
  [/Spatium/, (s) => ({ pcb: 0x141619, ...(/M480/.test(s.name) ? { sink: 'foil' as const, metal: grey } : {}), paint: both(fade('#1b1d20', '#33373c'), slash('#8b9096', 0.62, 0.625, 4)), name: ['SPATIUM', '#e6e8ea', 6.4], side: [/M\d+/.exec(s.name)?.[0] ?? '', '#c9ccd0'], art: (g, w, h) => stamp(g, shield(dragon), w * 0.9, h / 2, 5.6, '#c9ccd0') })],
  [/Gammix|Mars/, (s) => ({ sink: 'plate', metal: /Mars/.test(s.name) ? grey : black, name: ['XPG', '#d2d5d8', 9], side: [/S70/.test(s.name) ? 'S70 BLADE' : 'MARS 980', '#c0454c'], art: slash('#a82a32', 0.4, 0.43, 2) })],
  [/ADATA/, (s) => ({ pcb: 0x141619, sink: /960/.test(s.name) ? 'plate' : 'foil', metal: /960|710/.test(s.name) ? grey : /900/.test(s.name) ? gold : grey, paint: both(fade('#4a4f55', '#7d8288'), slash('#c9a468', 0.5, 0.51), slash('#ffffff33', 0.7, 0.8)), name: ['LEGEND', '#f0f2f4', 7.4], side: [/\d{3}/.exec(s.name)![0], '#ffffff'] })],
  [/Acer/, () => ({ pcb: 0x141619, sink: 'foil', metal: black, paint: both(fade('#1a2a30', '#1a1c1f'), slash('#5ab8c0', 0.62, 0.635)), name: ['PREDATOR', '#5ab8c0', 6], side: ['GM7', '#e6e8ea'] })],
  [/Lexar/, (s) => ({ pcb: 0x141619, sink: /1090|990|790|7A1/.test(s.name) ? 'foil' : undefined, metal: black, paint: /1090|990|790/.test(s.name) ? both(fill('#17191c'), strip('#b08a4a', 0, 0.86, 1, 0.06)) : both(fade('#1f3a6a', '#2f6ab0'), slash('#ffffff22', 0.6, 0.7)), name: ['Lexar', '#f0f2f4', 8], side: [/N[MQ]\w+/.exec(s.name)![0], '#d2d5d8'] })],
  [/PNY/, (s) => ({ pcb: 0x141619, paint: both(fill('#1a1c1f'), slash('#b83038', 0.02, 0.05), slash('#4a4e54', 0.7, 0.75)), name: ['PNY', '#e6e8ea', 9], side: [/CS\d+/.exec(s.name)![0], '#c9ccd0'] })],
  [/Patriot/, (s) => ({ pcb: 0x141619, sink: /VP43|PV5/.test(s.name) ? 'foil' : undefined, metal: black, paint: /VP|PV/.test(s.name) ? both(fill('#17191c'), slash('#b83038', 0.7, 0.72)) : both(fade('#1f2a3a', '#3a5a7a'), slash('#ffffff22', 0.6, 0.66)), name: [/VP|PV/.test(s.name) ? 'VIPER' : 'PATRIOT', '#e6e8ea', 7], side: [/(P\d+|VP\d+|PV\d+)/.exec(s.name)![0], '#c9ccd0'] })],
  [/CARDEA/, () => ({ sink: 'fins', metal: black, name: ['CARDEA A440', '#b4b9be', 5] })],
  [/GC PRO/, () => ({ pcb: 0x141619, sink: 'foil', metal: black, paint: both(fill('#16181b'), slash('#8b6ac0', 0.6, 0.63)), name: ['T-FORCE', '#e6e8ea', 6.4], side: ['GC PRO', '#b49ae0'] })],
  [/TeamGroup/, (s) => ({ long: /MP44S/.test(s.name) ? 30 : 80, pcb: 0x141619, sink: /G70|MP44 /.test(s.name) ? 'foil' : undefined, metal: black, paint: /G50|G70|Z44/.test(s.name) ? both(fill('#17191c'), slash('#b83038', 0.64, 0.66)) : both(fade('#24272b', '#4a4f55'), strip('#c86a2a', 0, 0.84, 0.4, 0.06)), name: [/G50|G70|Z44/.test(s.name) ? 'T-FORCE' : 'TEAM', '#e6e8ea', 7], side: [/(MP\w+|G\d+|NV\d+|Z\w+)/.exec(s.name)![0], '#c9ccd0'] })],
  [/Silicon Power/, (s) => ({ pcb: 0x141619, sink: /XS70/.test(s.name) ? 'plate' : undefined, metal: grey, paint: both(fade('#2a3a5a', '#1b1d20'), slash('#5a8ac8', 0.62, 0.64)), name: ['SP', '#e6e8ea', 10], side: [/(XS\d+|US\d+|UD\d+|ED\d+|P34\w+)/.exec(s.name)![0], '#c9ccd0'] })],
  [/Klevv/, (s) => ({ pcb: 0x141619, sink: /G /.test(s.name) ? 'foil' : undefined, metal: grey, paint: both(fill('#1a1c1f'), slash('#5a6067', 0.6, 0.7, 2)), name: ['KLEVV', '#e6e8ea', 7.4], side: [/C\w+/.exec(s.name.replace('Cras ', ''))![0], '#c9ccd0'] })],
  [/Colorful/, () => ({ pcb: 0x141619, paint: fade('#5a3a8a', '#2a6ab0'), name: ['COLORFUL', '#f0f2f4', 6], side: ['CN700', '#ffffff'] })],
];
/** Colours of 2.5-inch drives: body, accent, ink. */
const SSD: [RegExp, [body: THREE.MeshStandardMaterial, accent: string, ink: string, style: 'plain' | 'corner' | 'label' | 'slash']][] = [
  [/Samsung 870 EVO/, [matte, '#8b9096', '#e6e8ea', 'corner']], [/Samsung/, [grey, '#5a4a8a', '#e6e8ea', 'corner']], [/BX500/, [matte, '#2a7ab8', '#e6e8ea', 'label']], [/MX500/, [silver, '#2a7ab8', '#2a2d31', 'label']], [/A400/, [mat(0x3f454b, 0.5, 0.4), '#b83038', '#e6e8ea', 'label']], [/KC600/, [black, '#b83038', '#e6e8ea', 'label']],
  [/WD Blue/, [matte, '#2a6ab8', '#e6e8ea', 'label']], [/WD Red/, [matte, '#b83038', '#e6e8ea', 'label']], [/SanDisk/, [matte, '#c0303a', '#e6e8ea', 'slash']], [/Lexar/, [matte, '#2f6ab0', '#e6e8ea', 'slash']], [/Spatium/, [black, '#8b9096', '#e6e8ea', 'slash']], [/PNY/, [matte, '#b83038', '#e6e8ea', 'label']], [/Patriot/, [matte, '#5a8ab0', '#e6e8ea', 'slash']], [/Vulcan/, [mat(0x33373c, 0.45, 0.6), '#b83038', '#e6e8ea', 'slash']], [/TeamGroup/, [matte, '#c86a2a', '#e6e8ea', 'label']], [/Silicon/, [matte, '#5a8ac8', '#e6e8ea', 'slash']], [/SU6/, [matte, '#c86a2a', '#e6e8ea', 'label']],
];
/** Label colours of hard drives. */
const HDD: [RegExp, [bg: string, accent: string, title: string]][] = [
  [/BarraCuda/, ['#dfe3e6', '#3a9a4a', 'BARRACUDA']], [/Exos/, ['#dfe3e6', '#3aa8a0', 'EXOS']], [/IronWolf Pro/, ['#dfe3e6', '#a82a32', 'IRONWOLF PRO']], [/IronWolf/, ['#dfe3e6', '#c0383f', 'IRONWOLF']], [/SkyHawk/, ['#dfe3e6', '#2a7ab8', 'SKYHAWK']],
  [/N300/, ['#e4e7ea', '#c86a2a', 'N300']], [/X300/, ['#e4e7ea', '#b83038', 'X300']], [/WD Black/, ['#1b1d20', '#8b9096', 'BLACK']], [/WD Blue/, ['#2a6ab8', '#ffffff', 'BLUE']], [/WD Gold/, ['#b8964a', '#ffffff', 'GOLD']], [/WD Purple/, ['#6a3a98', '#ffffff', 'PURPLE']], [/WD Red/, ['#b83038', '#ffffff', 'RED']],
];
/** Whether a drive line has a look of its own. */
export const driveLook = (s: Storage): boolean => (s.formFactor === 'M.2' ? M2 : s.formFactor === '2.5-inch' ? SSD : HDD).some(([r]) => r.test(s.name));
const sizeOf = (s: Storage): string => (s.capacityGB >= 1000 ? `${s.capacityGB / 1000} TB` : `${s.capacityGB} GB`);

/** Drive lying in XY, label facing +z, centred. */
export function storageModel(s: Storage): THREE.Group {
  const g = new THREE.Group(), p = new Plan(`drive:${s.id}`), size = sizeOf(s), extra = new THREE.Group();
  if (s.formFactor === 'M.2') {
    const k: Stick = M2.find(([r]) => r.test(s.name))?.[1](s) ?? { pcb: 0x141619, paint: fade('#1f2a3a', '#3a5a7a'), name: [s.brand.toUpperCase(), '#f0f2f4', 7], side: ['NVMe', '#d2d5d8'] };
    const L = k.long ?? 80, x0 = -40, x1 = x0 + L;
    p.solid('pcb', () => cut(rect(x0, -11, x1, 11), circle(x1, 0, 1.8, 20), rect(x0 - 1, 4.4, x0 + 3.6, 5.9)), -0.4, 0.4, mat(k.pcb ?? 0x141619, 0.55, 0.1), 0);
    p.many('gold', () => Array.from({ length: 33 }, (_, i) => -9 + i * 0.56).filter((y) => y < 4 || y > 6.3).map((y) => [3, 0.36, 0.9, x0 + 1.6, y, 0]), M.gold);
    // Controller, memory chips and small parts
    const chips: [number, number, number][] = L > 60 ? [[x0 + 15, 12, 12], [x0 + 28, 8, 11], [x0 + 45, 14, 18], [x0 + 64, 14, 18]] : L > 35 ? [[x0 + 13, 10, 10], [x0 + 29, 13, 18]] : [[x0 + 11, 9, 9], [x0 + 21, 11, 15]];
    p.many('chips', () => chips.map(([x, w, h]) => [w, h, 1.1, x, 0, 0.95]), chip);
    p.many('under', () => chips.slice(-2).map(([x, w, h]) => [w, h, 1, x, 0, -0.9]), chip);
    p.many('tiny', () => Array.from({ length: 16 }, (_, i) => [1.2, 0.7, 0.5, x0 + 7 + (i % 2) * 1.8, -8 + i, 0.6]), mat(0x8d8060, 0.5, 0.3));
    const start = x0 + 6, w = x1 - 3 - start, cx = start + w / 2, small = L < 60;
    const words = (q: Ctx, W: number, H: number, y = H / 2): void => { if (small) { write(q, k.name![0], W / 2, H * 0.34, Math.min(k.name![2] ?? 6, (W * 1.3) / k.name![0].length), k.name![1], { weight: 800 }); write(q, `${k.side?.[0] ?? ''} ${size}`, W / 2, H * 0.68, 3, k.side?.[1] ?? '#d2d5d8'); return; } write(q, k.name![0], 4, y, k.name![2] ?? 7, k.name![1], { weight: 800, align: 'left' }); if (k.side) write(q, k.side[0], W * 0.97, H * 0.36, k.side[0].length > 8 ? 4 : 5.4, k.side[1], { weight: 700, align: 'right' }); write(q, size, W * 0.97, H * 0.72, 3.6, k.side?.[1] ?? '#c9ccd0', { align: 'right' }); };
    if (!k.sink || k.sink === 'foil') {
      if (k.sink) p.solid('foil', () => rect(start, -10.6, start + w, 10.6, 0.8), 1.5, 2.1, k.metal ?? grey, 0.2);
      p.print('label', cx, 0, w, 20.6, k.sink ? 2.2 : 1.62, (q) => { (k.paint ?? fill('#1b1d20'))(q, w, 20.6); k.art?.(q, w, 20.6); words(q, w, 20.6); }, { solid: true });
    } else {
      const m = k.metal ?? black, base = 3.2;
      p.solid('tray', () => rect(start - 2, -11.6, start + w + 1, 11.6, 1), -2, base, m, 0.6);
      if (k.sink === 'plate') p.solid('top', () => cut(rect(start - 2, -11.6, start + w + 1, 11.6, 1), ...Array.from({ length: 5 }, (_, i) => rect(start + w * 0.5, -8.6 + i * 4, start + w * 0.68, -7.4 + i * 4))), base - 0.4, base + 3.4, m, 0.25);
      if (k.sink === 'fins') p.solid('top', () => cut(rect(start - 2, -11.6, start + w + 1, 11.6, 1), ...Array.from({ length: 12 }, (_, i) => rect(start + 2 + i * (w / 12), -12, start + 4.6 + i * (w / 12), 6))), base - 0.4, base + 9, m, 0.4);
      if (k.sink === 'tower') p.solid('top', () => join(...Array.from({ length: 7 }, (_, i) => rect(start - 2, -11.4 + i * 3.6, start + w + 1, -10 + i * 3.6))), base - 0.4, base + 12, m, 0.3);
      if (k.sink === 'fan') { const f = rotor(9, 9, 4, matte); f.position.set(cx, 0, base + 5); extra.add(f); }
      const z = base + (k.sink === 'plate' ? 3.45 : k.sink === 'fins' ? 9.05 : 12.1);
      if (k.sink === 'plate') p.print('label', cx, 0, w, 21, z + 0.1, (q) => { k.art?.(q, w, 21); words(q, w, 21); });
      else p.print('label', cx, k.sink === 'fins' ? -9 : 0, w * 0.8, 5, z + 0.1, (q) => write(q, k.name![0], w * 0.4, 2.5, 4.2, k.name![1], { weight: 800 }));
    }
    g.add(bake(p.g), extra);
    return g;
  }
  if (s.formFactor === '2.5-inch') {
    const [m, accent, ink, style] = SSD.find(([r]) => r.test(s.name))?.[1] ?? [matte, '#5a8ab0', '#e6e8ea', 'label' as const], model = s.name.replace(`${s.brand} `, '').replace(/ [\d.]+ ?[TG]B$/, '');
    p.solid('case', () => rect(-50, -34.9, 50, 34.9, 3), -3.4, 3.4, m, 0.9);
    p.solid('lid', () => rect(-47.5, -33, 48.5, 33, 2), 3, 3.7, m, 0.3);
    p.many('plug', () => [[5, 41, 4, -48.6, -8, 0]], M.rubber);
    p.many('contacts', () => [...Array.from({ length: 15 }, (_, i): [number, number, number, number, number, number] => [2.4, 0.8, 0.5, -50.4, -26 + i * 1.27, 0.4]), ...Array.from({ length: 7 }, (_, i): [number, number, number, number, number, number] => [2.4, 0.8, 0.5, -50.4, -2 + i * 1.27, 0.4])], M.gold);
    for (const x of [-36, 40.6]) for (const y of [-1, 1]) p.add(cyl(1.6, 0.6, M.darkSteel, 'y', x, y * 34.8, 0, 16));
    p.print('face', 0.5, 0, 95, 65, 3.82, (q) => {
      if (style === 'label') { q.fillStyle = accent; q.fillRect(0, 48, 95, 9); q.fillStyle = '#ffffff10'; q.fillRect(0, 0, 95, 48); }
      if (style === 'slash') { slash(accent, 0.66, 0.7, 2, 14)(q, 95, 65); }
      if (style === 'corner') { q.fillStyle = accent; q.fillRect(80, 8, 8, 8); }
      write(q, s.brand === 'WD' ? 'WD' : s.brand.toUpperCase(), 7, 18, Math.min(13, 110 / s.brand.length), ink, { weight: 800, align: 'left' }); write(q, model, 7, 32, Math.min(8, 110 / model.length), ink, { weight: 600, align: 'left' });
      write(q, `${size}   SATA SSD`, 7, style === 'label' ? 52.6 : 54, 5.4, style === 'label' ? '#ffffff' : ink, { align: 'left' });
    });
    g.add(bake(p.g));
    return g;
  }
  // 3.5-inch hard drive
  const [bg, accent, title] = HDD.find(([r]) => r.test(s.name))?.[1] ?? ['#dfe3e6', '#3a6a9a', s.brand.toUpperCase()], dark = bg !== '#dfe3e6' && bg !== '#e4e7ea', cast = mat(0x8d9399, 0.42, 0.8), sealed = s.capacityGB >= 8000;
  p.solid('body', () => cut(rect(-73.5, -50.8, 73.5, 50.8, 3), ...[-1, 1].flatMap((y) => [-44, 32].map((x) => rect(x - 9, y * 50.8 - 2.4, x + 9, y * 50.8 + 2.4, 1)))), -12, 9, cast, 1.2);
  p.solid('lid', () => rect(-71, -48.6, 71, 48.6, sealed ? 6 : 4), 8.6, 11.6, M.steel, 0.9);
  // Raised area over the platters, the arm's end and the screws
  p.solid('dome', () => (sealed ? rect(-66, -44, 66, 44, 8) : join(circle(18, 0, 45, 72), poly([[-64, -40, 10], [-20, -44, 8], [20, -44, 8], [20, 44, 8], [-20, 44, 8], [-64, 34, 10]]))), 11.4, 12.8, M.steel, 0.6);
  p.solid('spindle', () => cut(circle(18, 0, 11, 40), circle(18, 0, 9.4, 40)), 12.6, 13.3, cast, 0.2);
  for (const [x, y] of [[-66, -44], [0, -46.4], [66, -44], [-66, 44], [0, 46.4], [66, 44], [-67, 0]] as const) p.add(cyl(2.4, 1.2, M.darkSteel, 'z', x, y, 12, 6));
  p.many('board', () => [[126, 92, 1.4, 4, 0, -12.6]], mat(0x1f4a38, 0.6, 0.1));
  p.many('boardchips', () => [[16, 16, 1.6, -30, 10, -14], [12, 9, 1.6, -8, -16, -14], [10, 14, 1.6, 16, 14, -14], [20, 6, 1.6, 40, -10, -14]], chip);
  p.add(box(5, 34, 6, M.rubber, -72.6, -22, -7), box(1.4, 30, 1, M.gold, -75.2, -22, -6.4));
  p.print('label', 12, 0, 92, 76, 13.45, (q) => {
    q.fillStyle = bg; q.beginPath(); q.roundRect(0, 0, 92, 76, 3); q.fill();
    const text = dark ? '#ffffff' : '#26303a'; q.fillStyle = dark ? '#ffffff22' : accent; q.fillRect(0, 0, 92, dark ? 1.4 : 24);
    write(q, dark ? 'WD' : s.brand.toUpperCase(), 5, 12, 11, '#ffffff', { weight: 800, align: 'left' });
    write(q, title, 5, 35, Math.min(11, 72 / title.length), dark ? accent : accent, { weight: 800, align: 'left' });
    write(q, size, 87, 35, 11, text, { weight: 700, align: 'right' }); write(q, `${s.details?.rpm ?? 7200} rpm   SATA`, 5, 48, 5, text, { align: 'left' });
    q.fillStyle = dark ? '#ffffff' : '#101214'; for (let i = 0; i < 40; i++) if ((i * 7) % 3) q.fillRect(5 + i * 1.2, 58, 0.7, 11);
    q.strokeStyle = text; q.lineWidth = 0.4; q.strokeRect(62, 54, 25, 17); for (let i = 0; i < 4; i++) q.fillRect(64, 57 + i * 3.4, 14 + ((i * 5) % 7), 0.8);
  });
  g.add(bake(p.g));
  return g;
}
