// Memory sticks, one look per product line.
// Positions on the heat spreader are percentages: x along the stick, y from its top edge (0) to its bottom edge (100).
import * as THREE from 'three';
import type { Ram } from '../types.ts';
import { stamp, type Art } from './gpu/art.ts';
import { write } from './gpu/frame.ts';
import { M, RGB, mat } from './kit.ts';
import { Plan, type Ctx } from './plan.ts';
import { type Area, type Pt, band, bake, cut, join, keep, poly, rect } from './shapes.ts';

const LONG = 133.35, FROM = 5.5;
interface Look {
  high?: number; bare?: string; // colour of the circuit board when there is no heat spreader
  metal?: THREE.MeshStandardMaterial; shape?: string; cuts?: string[]; grooves?: [string, number][];
  parts?: { at: string[]; m: THREE.MeshStandardMaterial; up?: number }[];
  light?: string; crystal?: boolean; dots?: number;
  text?: [text: string, x: number, y: number, size: number, color: string, slant?: number][]; mark?: [Art, number, number, number, string]; draw?: (g: Ctx, w: number, h: number) => void;
}
const black = mat(0x24272b, 0.45, 0.6), matte = mat(0x1c1e21, 0.65, 0.25), silver = mat(0xb2b8bd, 0.3, 0.85), chrome = mat(0xc9cdd1, 0.12, 0.95), white = mat(0xc4c9ce, 0.5, 0.15), red = mat(0x9c2a30, 0.45, 0.4), gun = mat(0x454a50, 0.36, 0.8), piano = mat(0x0b0c0e, 0.12, 0.3), gold = mat(0xb08a4a, 0.3, 0.85);
const ink = '#b4b9be', soft = '#7d8288';
const teeth = (n: number, y0: number, y1: number, share = 0.6): string => { const s = 100 / n; return Array.from({ length: n }, (_, i) => `${i * s},${y1} ${i * s + s * (1 - share) * 0.5},${y0} ${i * s + s * (1 + share) * 0.5},${y0} ${(i + 1) * s},${y1}`).join(' '); };
const bar = '1.5,0,2 98.5,0,2 98.5,20 1.5,20';

const LINES: [RegExp, (r: Ram) => Look][] = [
  [/Standard|ValueRAM|Premier|Performance|Elite \d|Aegis/, (r) => ({ bare: /Kingston|Crucial/.test(r.brand) ? '#1f4a35' : /Aegis/.test(r.name) ? '#17191c' : '#1c3f30', text: [[r.brand.toUpperCase(), 50, 40, 6, /Aegis/.test(r.name) ? '#d2484e' : '#2a2d31']] })],
  [/Classic/, () => ({ high: 32, metal: mat(0x2b2d30, 0.6, 0.3), text: [['T-CREATE', 50, 45, 8, ink], ['CLASSIC', 50, 72, 4, soft]] })],
  [/T-Create Expert/, () => ({ high: 32, metal: mat(0x2b2d30, 0.6, 0.3), grooves: [['8,0 8,100', 1], ['92,0 92,100', 1]], parts: [{ at: ['8.8,46 91.2,46 91.2,49 8.8,49'], m: gold, up: 0.3 }], text: [['T-CREATE', 28, 28, 7, '#c9a468'], ['EXPERT', 78, 74, 6, soft]] })],
  [/Dominator Titanium/, (r) => ({ high: 56, metal: black, shape: '0,16 3,12 97,12 100,16 100,100 0,100', parts: [{ at: ['1,0,2 99,0,2 99,20 1,20'], m: gun, up: 0.8 }, { at: Array.from({ length: 9 }, (_, i) => `${4 + i * 10.6},3 ${11 + i * 10.6},3 ${9 + i * 10.6},17 ${2 + i * 10.6},17`), m: piano, up: 1.2 }], dots: r.rgb ? 11 : 0, grooves: [['0,28 100,28', 1.2], ['62,30 74,100', 1.4]], text: [['DOMINATOR', 32, 52, 8, ink], ['TITANIUM', 32, 72, 5, soft], ['CORSAIR', 86, 62, 5, soft]] })],
  [/Dominator/, (r) => ({ high: 55, metal: black, parts: [{ at: ['0,0,2 100,0,2 100,22 0,22'], m: gun, up: 0.8 }, { at: Array.from({ length: 14 }, (_, i) => `${3 + i * 6.8},24 ${6 + i * 6.8},24 ${6 + i * 6.8},40 ${3 + i * 6.8},40`), m: gun, up: 0.4 }], dots: r.rgb ? 12 : 0, text: [['DOMINATOR', 50, 62, 9, ink], ['CORSAIR', 50, 11, 4, ink]] })],
  [/LPX/, () => ({ high: 33.5, metal: black, shape: `0,100 0,14 ${teeth(9, 0, 14)} 100,14 100,100`, grooves: [['0,34 28,34 34,46 66,46 72,34 100,34', 1.2], ['10,34 10,100', 1], ['90,34 90,100', 1]], text: [['VENGEANCE', 50, 66, 8, ink], ['LPX', 50, 86, 4, soft]] })],
  [/Vengeance RGB Pro/, () => ({ high: 51, metal: black, light: bar, shape: '0,22 100,22 100,100 0,100', cuts: Array.from({ length: 6 }, (_, i) => `${8 + i * 4},30 ${10 + i * 4},30 ${14 + i * 4},42 ${12 + i * 4},42`), grooves: [['40,22 48,60 100,60', 1.4]], text: [['VENGEANCE', 28, 68, 8, ink], ['RGB PRO', 76, 40, 6, ink], ['CORSAIR', 76, 80, 5, soft]] })],
  [/Vengeance RGB RS/, () => ({ high: 45, metal: black, light: '1.5,0,2 98.5,0,2 98.5,16 1.5,16', shape: '0,18 100,18 100,100 0,100', grooves: [['0,46 60,46 68,18', 1.2]], text: [['VENGEANCE', 32, 72, 8, ink], ['RGB RS', 82, 72, 6, soft]] })],
  [/Vengeance/, (r) => ({ high: r.rgb ? 44 : 35, metal: matte, ...(r.rgb ? { light: '2,0 98,0 94,20 60,20 56,26 44,26 40,20 6,20' } : {}), shape: r.rgb ? '0,8 4,22 39,22 43,28 57,28 61,22 96,22 100,8 100,100 0,100' : '0,8 8,0 92,0 100,8 100,100 0,100', parts: [{ at: ['4,40 22,40 14,92 4,92', '96,40 78,40 86,92 96,92'], m: black, up: 0.5 }], grooves: [['24,40 16,96', 1], ['76,40 84,96', 1]], text: [['VENGEANCE', 50, 60, 8, ink], ['CORSAIR', 50, 84, 4.4, soft]] })],
  [/Crucial Pro/, (r) => ({ high: 34.8, metal: matte, shape: '0,6 6,0 94,0 100,6 100,100 0,100', parts: [{ at: ['0,40 26,0 34,0 8,100 0,100', '40,0 58,0 32,100 14,100'], m: black, up: 0.5 }, { at: ['64,0 82,0 56,100 38,100', '88,0 94,0 100,6 80,100 62,100'], m: gun, up: 0.4 }], text: [['crucial', 24, 60, 9, ink], [/Overclock/.test(r.name) ? 'PRO OC' : 'PRO', 80, 60, 8, ink]] })],
  [/Trident Z5? ?Royal|Royal/, (r) => ({ high: 44, metal: chrome, light: '0,0 8,4 92,4 100,0 100,24 0,24', crystal: true, shape: '0,26 100,26 100,100 0,100', grooves: [['0,40 34,40 44,54 100,54', 1], [/Z5/.test(r.name) ? '56,54 68,100' : '0,84 100,84', 1]], text: [['TRIDENT Z', 28, 66, 8, '#33373c'], [/Neo/.test(r.name) ? 'ROYAL NEO' : 'ROYAL', 78, 78, 6, '#4a4e54'], ['G.SKILL', 80, 40, 5, '#4a4e54']] })],
  [/Trident Z5/, (r) => ({ high: r.rgb ? 44 : 42, metal: black, ...(r.rgb ? { light: '0,6 30,0 70,0 100,6 100,18 0,18' } : {}), shape: r.rgb ? '0,20 100,20 100,100 0,100' : '0,8 30,0 70,0 100,8 100,100 0,100', parts: [{ at: ['0,52 44,52 54,34 100,34 100,46 60,46 50,64 0,64'], m: piano, up: 0.5 }, { at: [/Neo/.test(r.name) ? '64,58 100,58 100,100 74,100' : '0,74 40,74 46,100 0,100'], m: silver, up: 0.3 }], text: [['TRIDENT Z5', 24, 38, 7.4, ink, 0.15], [/NeoX/.test(r.name) ? 'NEO X' : /Neo/.test(r.name) ? 'NEO' : 'DDR5', 84, 78, 7, /Neo/.test(r.name) ? '#33373c' : ink, 0.15], ['G.SKILL', 82, 40, 4.6, ink]] })],
  [/Trident Z/, (r) => ({ high: 44, metal: /Neo/.test(r.name) ? black : r.color === 'silver' ? silver : black, ...(r.rgb ? { light: bar } : {}), shape: `0,100 0,24 3,${r.rgb ? 22 : 0} 30,${r.rgb ? 22 : 0} 34,${r.rgb ? 26 : 9} 66,${r.rgb ? 26 : 9} 70,${r.rgb ? 22 : 0} 97,${r.rgb ? 22 : 0} 100,24 100,100`, parts: [{ at: [/Neo/.test(r.name) ? '56,30 100,30 100,100 40,100' : '0,82 100,82 100,100 0,100'], m: /Neo/.test(r.name) ? silver : r.color === 'silver' ? black : gun, up: 0.4 }, ...(r.rgb || /Neo/.test(r.name) ? [] : [{ at: ['34,0 66,0 64,8 36,8'], m: red, up: 0.6 }])], grooves: [['0,34 100,34', 0.9], ['0,40 100,40', 0.7]], text: [['TRIDENT Z', 26, 62, 8, r.color === 'silver' && !/Neo/.test(r.name) ? '#33373c' : ink, 0.15], [/Neo/.test(r.name) ? 'NEO' : 'G.SKILL', 82, 62, 7, /Neo/.test(r.name) || r.color === 'silver' ? '#33373c' : ink]] })],
  [/Ripjaws M5/, (r) => ({ high: 42, metal: matte, light: '1,0,1 99,0,1 99,16 1,16', shape: '0,18 100,18 100,100 0,100', parts: [{ at: ['0,60 30,60 40,80 100,80 100,100 0,100'], m: /Neo/.test(r.name) ? silver : black, up: 0.4 }], grooves: [['0,30 100,30', 0.8]], text: [['RIPJAWS', 30, 45, 9, ink, 0.2], [/Neo/.test(r.name) ? 'M5 NEO' : 'M5 RGB', 82, 55, 6, soft, 0.2]] })],
  [/Ripjaws S5|Flare X5/, (r) => ({ high: 33, metal: matte, shape: '0,10 4,0 96,0 100,10 100,100 0,100', parts: [{ at: ['0,72 36,72 44,56 100,56 100,64 48,64 40,82 0,82'], m: /Flare/.test(r.name) ? gun : black, up: 0.4 }], text: [[/Flare/.test(r.name) ? 'FLARE X5' : 'RIPJAWS S5', 28, 38, 8, ink, 0.2], ['G.SKILL', 82, 34, 5, soft]] })],
  [/Ripjaws V/, () => ({ high: 42, metal: mat(0x1d1f22, 0.45, 0.5), shape: '0,100 0,30 6,10 22,10 26,0 40,0 44,10 56,10 60,0 74,0 78,10 94,10 100,30 100,100', cuts: ['12,20 20,20 24,34 16,34', '80,20 88,20 84,34 76,34'], grooves: [['0,44 30,44 38,60 62,60 70,44 100,44', 1.2]], text: [['RIPJAWS V', 50, 34, 8, ink, 0.2], ['G.SKILL', 50, 82, 5.4, soft]] })],
  [/Flare X/, () => ({ high: 40, metal: matte, shape: '0,20 14,0 40,8 60,0 86,0 100,20 100,100 0,100', grooves: [['0,40 100,24', 1.2]], text: [['FLARE X', 36, 62, 10, ink, 0.2], ['G.SKILL', 84, 76, 5, soft]] })],
  [/Fury Beast/, (r) => ({ high: r.details?.heightMm ?? (r.rgb ? 42 : 34), metal: matte, ...(r.rgb ? { light: '3,0 97,0 100,8 100,18 0,18 0,8' } : {}), shape: r.rgb ? '0,20 100,20 100,100 0,100' : '0,10 10,10 13,0 87,0 90,10 100,10 100,100 0,100', parts: [{ at: ['4,34 20,34 26,48 26,90 4,90', '96,34 80,34 74,48 74,90 96,90'], m: black, up: 0.5 }], text: [['FURY', 50, 52, 12, ink, 0.1], [/DDR5/.test(r.name) ? 'BEAST DDR5' : 'BEAST', 50, 82, 4.6, soft]] })],
  [/Fury Renegade/, (r) => ({ high: r.details?.heightMm ?? 42, metal: black, ...(r.rgb ? { light: '4,0 96,0 100,16 0,16' } : {}), shape: r.rgb ? '0,18 100,18 100,100 0,100' : '0,20 12,20 18,0 82,0 88,20 100,20 100,100 0,100', parts: [{ at: ['0,40 24,40 36,62 30,100 0,100', '100,40 76,40 64,62 70,100 100,100'], m: silver, up: 0.5 }], text: [['FURY', 50, 46, 10, ink, 0.1], ['RENEGADE', 50, 82, 5, soft]] })],
  [/Delta Alpha|Delta/, (r) => ({ high: r.details?.heightMm ?? 48, metal: matte, light: '0,16 14,0 86,0 100,16 100,26 58,26 50,38 42,26 0,26', shape: '0,28 41,28 50,41 59,28 100,28 100,100 0,100', parts: [{ at: ['0,42 28,42 44,70 34,100 0,100', '100,42 72,42 56,70 66,100 100,100'], m: black, up: 0.5 }], text: [['T-FORCE', 18, 66, 6.4, ink], [/Alpha/.test(r.name) ? 'DELTA α' : 'DELTA', 82, 66, 6.4, ink]] })],
  [/Vulcan/, (r) => ({ high: 33, metal: /Z/.test(r.name) ? gun : black, shape: '0,16 10,16 16,0 84,0 90,16 100,16 100,100 0,100', cuts: ['20,14 30,14 26,28 16,28', '80,14 70,14 74,28 84,28'], grooves: [['0,44 34,44 42,64 58,64 66,44 100,44', 1]], text: [['T-FORCE', 50, 40, 6.4, ink], ['VULCAN', 50, 82, 5.4, soft]] })],
  [/Xtreem/, () => ({ high: 48.8, metal: black, shape: `0,100 0,12 ${teeth(12, 0, 12, 0.5)} 100,12 100,100`, parts: [{ at: ['0,30 100,30 100,38 0,38'], m: piano, up: 0.4 }], text: [['XTREEM', 50, 62, 11, ink], ['T-FORCE', 50, 86, 5, soft]] })],
  [/Viper Venom/, (r) => ({ high: 43, metal: matte, ...(r.rgb ? { light: bar } : {}), shape: '0,14 24,14 32,0 68,0 76,14 100,14 100,100 0,100', parts: [{ at: ['0,40 26,40 34,56 34,64 24,50 0,50', '100,40 74,40 66,56 66,64 76,50 100,50'], m: red, up: 0.4 }], text: [['VIPER', 50, 52, 11, ink, 0.15], ['VENOM', 50, 82, 6, '#c0454c']] })],
  [/Viper Steel/, (r) => ({ high: 44, metal: gun, ...(r.rgb ? { light: bar } : {}), shape: r.rgb ? '0,22 100,22 100,100 0,100' : '0,10 20,10 26,0 74,0 80,10 100,10 100,100 0,100', grooves: [['0,30 24,30 34,50 34,100', 1.2], ['100,30 76,30 66,50 66,100', 1.2]], text: [['VIPER', 50, 56, 11, '#d2d5d8', 0.15], ['STEEL', 50, 84, 5, '#a4a9ae']] })],
  [/Viper Xtreme/, () => ({ high: 45, metal: black, shape: '0,18 18,0 82,0 100,18 100,100 0,100', parts: [{ at: ['8,24 36,24 26,100 0,100 0,44', '92,24 64,24 74,100 100,100 100,44'], m: gun, up: 0.5 }], text: [['VIPER', 50, 44, 9, ink, 0.15], ['XTREME 5', 50, 80, 5, '#c0454c']] })],
  [/Viper/, () => ({ high: 38, metal: matte, shape: '0,8 8,0 92,0 100,8 100,100 0,100', grooves: [['0,70 40,70 50,40 100,40', 1.4]], text: [['VIPER', 26, 40, 10, ink, 0.15], ['ELITE', 80, 70, 7, soft]] })],
  [/Spectrix D35|Spectrix/, (r) => ({ high: r.details?.heightMm ?? 46, metal: matte, light: /D41/.test(r.name) ? '0,10 40,0 60,14 100,0 100,24 60,30 40,20 0,30' : '0,0 100,0 100,14 0,14', shape: /D41/.test(r.name) ? '0,32 40,23 60,33 100,27 100,100 0,100' : '0,16 100,16 100,100 0,100', parts: [{ at: ['0,74 60,48 60,58 0,86'], m: red, up: 0.4 }], text: [['XPG', 80, 68, 12, ink]] })],
  [/XPG/, () => ({ high: 34, metal: matte, shape: '0,8 6,0 94,0 100,8 100,100 0,100', parts: [{ at: ['0,70 50,30 56,30 6,100 0,100'], m: red, up: 0.4 }], text: [['XPG', 76, 50, 12, ink]] })],
  [/Pallas/, () => ({ high: 42, metal: black, shape: '0,12 30,12 38,0 62,0 70,12 100,12 100,100 0,100', parts: [{ at: ['0,30 30,30 44,100 0,100', '100,30 70,30 56,100 100,100'], m: gun, up: 0.5 }], text: [['PREDATOR', 50, 30, 7, '#5ab8c0'], ['PALLAS II', 82, 72, 5, ink]] })],
  [/Klevv Cras/, () => ({ high: 44, metal: matte, light: '0,14 50,0 100,14 100,24 50,14 0,24', shape: '0,27 50,17 100,27 100,100 0,100', grooves: [['0,48 100,48', 0.8]], text: [['KLEVV', 24, 68, 9, ink], ['CRAS V', 80, 68, 7, soft]] })],
  [/Klevv/, (r) => ({ high: r.rgb ? 40 : 34, metal: /Urbane/.test(r.name) ? white : matte, ...(r.rgb ? { light: '0,0,2 100,0,2 100,16 0,16' } : {}), shape: r.rgb ? '0,18 100,18 100,100 0,100' : '0,0,2 100,0,2 100,100 0,100', parts: /Bolt/.test(r.name) ? [{ at: ['40,0 62,0 50,40 64,40 36,100 44,56 32,56'], m: gun, up: 0.4 }] : [], text: [['KLEVV', 20, 60, 9, /Urbane/.test(r.name) ? '#5a6067' : ink]] })],
  [/Thor/, (r) => ({ high: r.rgb ? 44 : 38, metal: matte, ...(r.rgb ? { light: bar } : {}), shape: r.rgb ? '0,22 100,22 100,100 0,100' : '0,20 16,0 84,0 100,20 100,100 0,100', parts: [{ at: ['30,30 70,30 62,100 38,100'], m: gun, up: 0.5 }], text: [['THOR', 50, 62, 11, ink], ['LEXAR', 15, 74, 5.4, soft]] })],
  [/XLR8/, (r) => ({ high: r.rgb ? 48 : 38, metal: black, ...(r.rgb ? { light: '0,8 20,0 80,0 100,8 100,24 0,24' } : {}), shape: r.rgb ? '0,26 100,26 100,100 0,100' : '0,12 12,0 88,0 100,12 100,100 0,100', parts: [{ at: ['0,40 22,40 30,70 0,70', '100,40 78,40 70,70 100,70'], m: red, up: 0.4 }], text: [['XLR8', 50, 56, 13, ink, 0.15], ['PNY', 50, 86, 5, soft]] })],
  [/XPower/, (r) => ({ high: r.details?.heightMm ?? 40, metal: /Storm/.test(r.name) ? gun : matte, ...(r.rgb ? { light: '0,0 100,0 100,16 0,16' } : {}), shape: r.rgb ? '0,18 100,18 100,100 0,100' : '0,10 34,10 40,0 60,0 66,10 100,10 100,100 0,100', grooves: Array.from({ length: 5 }, (_, i): [string, number] => [`${4 + i * 5},30 ${16 + i * 5},90`, 1.4]), text: [['XPOWER', 66, 48, 10, ink, 0.15], [(/(Pulse|Storm|Zenith|Turbine)/.exec(r.name)?.[1] ?? '').toUpperCase(), 74, 78, 5.4, soft]] })],
  [/Manta/, (r) => ({ high: 46, metal: /XSky/.test(r.name) ? white : black, ...(r.rgb ? { light: /XFinity/.test(r.name) ? '0,0 100,0 100,26 0,26' : '0,10 50,0 100,10 100,22 0,22' } : {}), shape: r.rgb ? '0,28 100,28 100,100 0,100' : '0,10 50,0 100,10 100,100 0,100', grooves: [['0,56 40,56 50,80 100,80', 1]], text: [['V-COLOR', 22, 42, 7, /XSky/.test(r.name) ? '#5a6067' : ink], ['MANTA', 80, 60, 8, /XSky/.test(r.name) ? '#5a6067' : ink]] })],
  [/Orion/, () => ({ high: 36, metal: gun, shape: '0,14 12,0 88,0 100,14 100,100 0,100', parts: [{ at: ['20,24 80,24 80,34 20,34'], m: red, up: 0.4 }], text: [['GeIL', 24, 64, 10, ink], ['ORION', 78, 64, 8, ink]] })],
  [/Silicon Power/, () => ({ bare: '#1c3f30', text: [['SP', 50, 40, 8, '#2a2d31']] })],
];
/** Whether a memory line has a look of its own. */
export const ramLook = (r: Ram): boolean => LINES.some(([x]) => x.test(r.name));

/** One memory stick standing on its slot: length along y, height along +z. */
export function ramStick(r: Ram): THREE.Group {
  const k: Look = LINES.find(([x]) => x.test(r.name))?.[1](r) ?? { high: r.rgb ? 44 : 36, metal: r.color === 'white' ? white : black, ...(r.rgb ? { light: bar } : {}), shape: r.rgb ? '0,22 100,22 100,100 0,100' : '0,0,2 100,0,2 100,100 0,100', text: [[r.brand.toUpperCase(), 50, 60, 9, ink]] };
  const h = r.details?.heightMm && !k.bare ? r.details.heightMm : k.high ?? 31.25, H = h - FROM, g = new THREE.Group(), p = new Plan(`ram:${r.brand}:${r.name.replace(/\d+GB.*$/, '')}:${r.memoryType}:${h}`), five = r.memoryType === 'DDR5';
  const at = (s: string): Pt[] => s.trim().split(/\s+/).map((t) => { const [x, y, c = 0] = t.split(',').map(Number); return [(x! / 100 - 0.5) * LONG, FROM + (1 - y! / 100) * H, c]; });
  const area = (...s: string[]): Area => join(...s.map((t) => poly(at(t))));
  // Circuit board with its key notch and gold contacts
  const key = five ? 1.5 : 5.2, board = Math.min(31.25, h - 1);
  p.solid('pcb', () => cut(rect(-LONG / 2, 0, LONG / 2, board, 0.6), rect(key - 1, -1, key + 1, 4)), -0.65, 0.65, mat(k.bare ? parseInt(k.bare.slice(1), 16) : 0x15171a, 0.6, 0.1), 0);
  for (const s of [-1, 1]) p.many(`pins${s}`, () => Array.from({ length: 72 }, (_, i) => -LONG / 2 + 4 + i * 1.76).filter((x) => Math.abs(x - key) > 1.8).map((x) => [1.2, 3.2, 0.12, x, 2, s * 0.7]), M.gold);
  if (k.bare) {
    const chip = mat(0x101214, 0.5, 0.1);
    p.many('chips', () => Array.from({ length: 8 }, (_, i) => [five ? 10 : 9, five ? 9 : 12, 1, -LONG / 2 + 13 + i * 14.4 + (i > 3 ? 7 : 0), 17, 1.2]), chip);
    if (five) p.many('power', () => [[7, 6, 1, 0, 23, 1.2]], chip);
    p.many('small', () => Array.from({ length: 46 }, (_, i) => [1.2, 0.8, 0.6, -LONG / 2 + 6 + i * 2.7, 8.4, 0.95]), mat(0x8d8060, 0.5, 0.3));
    p.print('label', -24, -20, 52, 17, 1.8, (q) => { q.fillStyle = '#d6d9dc'; q.fillRect(0, 0, 52, 17); for (const [t, x, y, s, c] of k.text ?? []) write(q, t, (x / 100) * 52, (y / 100) * 17 - 1, s, c, { weight: 800 }); write(q, `${r.memoryType}-${r.speedMTs}  ${r.gbPerStick} GB`, 26, 12.4, 3.6, '#3a3e43'); });
  } else for (const s of [0, 1]) {
    // The same heat spreader on both sides, turned round
    const q = new Plan(`${p.key}:side`), metal = k.metal!;
    q.solid('shell', () => { let a = area(k.shape ?? '0,0,2 100,0,2 100,100 0,100'); if (k.cuts) a = cut(a, area(...k.cuts)); return a; }, 0.9, 2.8, metal, 0.5);
    q.solid('skin', () => { let a = area(k.shape ?? '0,0,2 100,0,2 100,100 0,100'); if (k.cuts) a = cut(a, area(...k.cuts)); for (const [t, w] of k.grooves ?? []) a = cut(a, band(at(t).map(([x, y]) => [x, y]), w)); return a; }, 2.6, 3.3, metal, 0.25);
    for (const [i, part] of (k.parts ?? []).entries()) q.solid(`part${i}`, () => keep(area(...part.at), rect(-LONG / 2, FROM, LONG / 2, h)), 2.8, 3.3 + (part.up ?? 0.4), part.m, 0.2);
    if (k.dots) for (let i = 0; i < k.dots; i++) q.solid(`dot${i}`, () => { const x = -LONG / 2 + ((i + 0.5) * LONG) / k.dots!, y = h - H * 0.1; return poly([[x - 2.6, y - 1.4], [x + 2, y - 1.4], [x + 2.6, y + 1.4], [x - 2, y + 1.4]]); }, 3.9, 4.6, RGB[i % 6]!, 0.1);
    if (k.text) q.print('text', 0, -(FROM + H / 2), LONG, H, 3.95, (c) => { k.draw?.(c, LONG, H); for (const [t, x, y, size, colour, slant] of k.text!) write(c, t, (x / 100) * LONG, (y / 100) * H, size * 0.82, colour, { weight: 800, slant: slant ?? 0 }); if (k.mark) stamp(c, k.mark[0], (k.mark[1] / 100) * LONG, (k.mark[2] / 100) * H, k.mark[3], k.mark[4]); });
    q.g.rotation.y = s * Math.PI; g.add(q.g);
  }
  if (k.light) {
    // Diffuser along the top edge, in segments so the colours can run along it
    const all = area(k.light), n = 6;
    for (let i = 0; i < n; i++) p.solid(`light${i}`, () => { const a = keep(all, rect(-LONG / 2 + (i * LONG) / n, 0, -LONG / 2 + ((i + 1) * LONG) / n, h + 2)); return k.crystal ? a : a; }, -2.5, 2.5, RGB[i]!, 0.4);
    if (k.crystal) p.many('crystal', () => Array.from({ length: 34 }, (_, i) => [3, H * 0.17, 6.2, -LONG / 2 + 4 + i * 3.8, h - H * 0.13, 0]), mat(0xdfe8f2, 0.08, 0.1, { transparent: true, opacity: 0.45 }));
  }
  g.add(p.g);
  const turned = new THREE.Group();
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
  turned.add(g);
  return bake(turned);
}
