// Power supplies, one look per product line.
import * as THREE from 'three';
import type { Psu } from '../types.ts';
import { cog, dragon, falcon, shield, stamp, type Art } from './gpu/art.ts';
import { rogEye, tufMark } from './gpu/asus.ts';
import { axial, write } from './gpu/frame.ts';
import { M, RGB, mat } from './kit.ts';
import { Plan, type Ctx } from './plan.ts';
import { type Area, bake, band, circle, cut, join, keep, poly, rect } from './shapes.ts';

const black = mat(0x1f2124, 0.62, 0.3), satin = mat(0x2a2c30, 0.45, 0.6), white = mat(0xc4c9ce, 0.5, 0.15), silver = mat(0xb2b8bd, 0.32, 0.85), grey = mat(0x5a6067, 0.4, 0.75), red = mat(0x9c2a30, 0.5, 0.3), gold = mat(0xb08a4a, 0.32, 0.85), blade = mat(0x202327, 0.6, 0.1, { side: THREE.DoubleSide });
type Grille = 'rings' | 'hex' | 'slash' | 'bars' | 'dots' | 'tri' | 'rays' | 'square';
type Draw = (g: Ctx, w: number, h: number) => void;
interface Look {
  body?: THREE.MeshStandardMaterial; grille?: Grille; fanMark?: [Art | string, string]; frame?: THREE.MeshStandardMaterial;
  /** Long sides: title, line under it, raised plates and artwork. Plates use percentages. */
  title: [text: string, color: string, size?: number]; sub?: [string, string]; mark?: [Art, string]; plates?: { at: string; m: THREE.MeshStandardMaterial; up?: number }[]; art?: Draw; screen?: boolean; light?: boolean; ribs?: boolean;
}
const ink = '#c4c8cc', soft = '#8b9096', dark = '#3a3e43';
const slash = (c: string, x0: number, w0: number, n = 1, gap = 0.08, lean = 0.25): Draw => (g, w, h) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const x = (x0 + i * gap) * w, l = lean * h; g.beginPath(); g.moveTo(x + l, 0); g.lineTo(x + w0 * w + l, 0); g.lineTo(x + w0 * w - l, h); g.lineTo(x - l, h); g.fill(); } };
const strip = (c: string, x: number, y: number, ww: number, hh: number): Draw => (g, w, h) => { g.fillStyle = c; g.fillRect(x * w, y * h, ww * w, hh * h); };
const both = (...d: Draw[]): Draw => (g, w, h) => d.forEach((f) => f(g, w, h));
const tail = (s: string, r: RegExp): string => r.exec(s)?.[0] ?? '';

const LINES: [RegExp, (p: Psu) => Look][] = [
  [/ROG Thor/, () => ({ body: satin, grille: 'slash', fanMark: [rogEye, '#d2d5d8'], title: ['THOR', ink, 26], sub: ['REPUBLIC OF GAMERS', soft], mark: [rogEye, '#d2d5d8'], plates: [{ at: '0,0 34,0 22,100 0,100', m: grey, up: 1.4 }], screen: true, light: true })],
  [/ROG Loki/, (p) => ({ body: p.color === 'silver' ? silver : p.color === 'white' ? white : satin, grille: 'slash', fanMark: [rogEye, '#d2d5d8'], title: ['LOKI', p.color === 'black' ? ink : dark, 22], sub: ['ROG', p.color === 'black' ? soft : '#6a7077'], mark: [rogEye, p.color === 'black' ? '#d2d5d8' : dark], light: true })],
  [/ROG Strix/, (p) => ({ grille: 'slash', fanMark: [rogEye, '#d2d5d8'], title: ['STRIX', ink, 26], sub: ['REPUBLIC OF GAMERS', soft], mark: [rogEye, /Aura/.test(p.name) ? '#d070e0' : '#d2d5d8'], plates: [{ at: '0,0 30,0 18,100 0,100', m: grey, up: 1 }], art: slash('#33373c', 0.62, 0.05, 4), light: /Aura/.test(p.name) })],
  [/TUF/, () => ({ grille: 'hex', fanMark: [tufMark, '#d2d5d8'], title: ['TUF GAMING', ink, 17], mark: [tufMark, '#d2d5d8'], plates: [{ at: '4,10 14,10 20,30 20,70 14,90 4,90', m: grey, up: 1 }, { at: '96,10 86,10 80,30 80,70 86,90 96,90', m: grey, up: 1 }], art: strip('#e39a1c', 0.26, 0.82, 0.48, 0.03) })],
  [/ASUS Prime/, () => ({ body: white, grille: 'rays', title: ['PRIME', dark, 24], sub: ['ASUS', '#6a7077'], art: both(slash('#8d949b', 0.7, 0.012, 6, 0.04), slash('#d2d5d8', 0.02, 0.1)) })],
  [/AX1600i/, () => ({ body: satin, grille: 'square', title: ['AX1600i', ink, 24], sub: ['CORSAIR', soft], plates: [{ at: '0,34 100,34 100,42 0,42', m: grey, up: 0.4 }] })],
  [/HX\d/, () => ({ body: satin, grille: 'tri', title: ['HX', ink, 30], sub: ['CORSAIR', soft], art: slash('#33373c', 0.55, 0.07, 3, 0.12) })],
  [/RM\d+x/, () => ({ grille: 'tri', title: ['RMx', ink, 30], sub: ['CORSAIR', soft], art: slash('#2e3136', 0.55, 0.07, 3, 0.12) })],
  [/RM\d+e/, () => ({ grille: 'dots', title: ['RMe', ink, 30], sub: ['CORSAIR', soft], art: slash('#d8c03a', 0.88, 0.02) })],
  [/Corsair SF/, () => ({ body: satin, grille: 'tri', title: ['SF', ink, 26], sub: ['CORSAIR', soft], art: slash('#33373c', 0.55, 0.07, 3, 0.12) })],
  [/Corsair/, (p) => ({ grille: 'rings', title: [tail(p.name, /CX\d+M?/) || 'CX', ink, 24], sub: ['CORSAIR', soft], art: both(strip('#2f6a4a', 0, 0.8, 1, 0.2)) })],
  [/be quiet.*Dark Power/, () => ({ body: satin, grille: 'rays', title: ['be quiet!', ink, 18], sub: ['DARK POWER', soft], ribs: true, fanMark: ['be quiet!', soft] })],
  [/be quiet.*Straight/, () => ({ body: satin, grille: 'rays', title: ['be quiet!', ink, 18], sub: ['STRAIGHT POWER 12', soft], fanMark: ['be quiet!', soft], plates: [{ at: '0,84 100,84 100,100 0,100', m: grey, up: 0.4 }] })],
  [/be quiet/, (p) => ({ grille: 'rings', title: ['be quiet!', ink, 18], sub: [(tail(p.name, /(Pure|System) Power \d+( M)?|Power Zone 2|SFX L Power/) || 'POWER').toUpperCase(), soft], fanMark: ['be quiet!', soft], art: strip('#c86a2a', 0, 0.94, 1, 0.03) })],
  [/Prime (PX|TX)/, (p) => ({ body: satin, grille: 'hex', title: ['PRIME', ink, 24], sub: [/TX/.test(p.name) ? 'TITANIUM' : 'PLATINUM', /TX/.test(p.name) ? '#8ab0c8' : '#b4b9be'], plates: [{ at: '0,0 100,0 100,14 0,14', m: silver, up: 0.6 }] })],
  [/Vertex/, (p) => ({ body: satin, grille: 'hex', title: ['VERTEX', ink, 22], sub: [/PX/.test(p.name) ? 'PLATINUM' : 'GOLD', /PX/.test(p.name) ? '#b4b9be' : '#c9a468'], plates: [{ at: '0,60 30,60 44,100 0,100', m: grey, up: 0.6 }] })],
  [/Seasonic/, (p) => { const w = p.color === 'white'; return { grille: 'hex', title: [/Core/.test(p.name) ? 'CORE' : /S12/.test(p.name) ? 'S12III' : 'FOCUS', w ? dark : ink, 24], sub: ['seasonic', w ? '#6a7077' : soft], art: /S12/.test(p.name) ? strip('#a86a3a', 0, 0.86, 1, 0.05) : strip('#c9a468', 0, 0.86, 1, 0.04) }; }],
  [/MEG/, () => ({ body: satin, grille: 'bars', title: ['MEG', '#c9a876', 28], sub: ['Ai1600T', soft], mark: [shield(dragon), '#c9a876'], plates: [{ at: '0,0 100,0 100,10 0,10', m: gold, up: 0.5 }] })],
  [/MPG/, () => ({ grille: 'hex', title: ['MPG', ink, 28], sub: ['MSI', soft], mark: [shield(dragon), '#d2d5d8'], art: slash('#3a3e43', 0.6, 0.05, 4) })],
  [/MSI/, (p) => ({ grille: /GN|BN|BE/.test(p.name) ? 'rings' : 'hex', title: ['MAG', ink, 28], sub: [tail(p.name, /A\d+\w+/), soft], mark: [shield(dragon), '#d2d5d8'], art: slash(/BN|BE/.test(p.name) ? '#5a4030' : '#3a3e43', 0.62, 0.08, 2, 0.14) })],
  [/Aorus/, () => ({ grille: 'hex', fanMark: [falcon, ink], title: ['AORUS', ink, 24], mark: [falcon, '#e6e8ea'], art: slash('#e8702a', 0.7, 0.012, 2, 0.03) })],
  [/Gigabyte/, (p) => ({ grille: 'rings', title: [/UD/.test(p.name) ? 'ULTRA DURABLE' : 'GIGABYTE', ink, 14], sub: [tail(p.name, /(P|UD)[-\w]*\d*\w*/), soft], art: slash('#33373c', 0.66, 0.04, 4) })],
  [/Taichi/, () => ({ body: satin, grille: 'rays', title: ['TAICHI', '#c9a468', 24], mark: [cog, '#b08a55'], plates: [{ at: '0,0 100,0 100,8 0,8', m: gold, up: 0.5 }], light: true })],
  [/Steel Legend/, () => ({ body: grey, grille: 'square', title: ['STEEL LEGEND', '#d8dadc', 15], art: (g, w, h) => { for (let i = 0; i < 26; i++) { g.fillStyle = ['#ffffff18', '#00000028', '#ffffff10'][i % 3]!; const x = (i * 37) % w, y = (i * 23) % h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y - 5); g.lineTo(x + 21, y + 4); g.lineTo(x + 8, y + 10); g.fill(); } } })],
  [/Phantom Gaming/, () => ({ grille: 'slash', title: ['PHANTOM GAMING', ink, 14], sub: ['PG', '#c8343c'], art: slash('#c8343c', 0.8, 0.012, 3, 0.04) })],
  [/ASRock/, () => ({ grille: 'rings', title: ['CHALLENGER', ink, 17], sub: ['ASRock', soft], art: slash('#33373c', 0.66, 0.05, 3, 0.1) })],
  [/Cybercore|Fusion/, (p) => ({ body: satin, grille: 'tri', title: ['XPG', ink, 30], sub: [/Fusion/.test(p.name) ? 'FUSION' : 'CYBERCORE', '#c0454c'], plates: [{ at: '0,70 40,70 52,100 0,100', m: red, up: 0.5 }] })],
  [/ADATA/, () => ({ grille: 'rings', title: ['XPG', ink, 30], sub: ['PYLON', '#c0454c'], art: slash('#c0303a', 0.72, 0.014, 2, 0.04) })],
  [/Signature/, () => ({ body: satin, grille: 'hex', title: ['SIGNATURE', ink, 18], sub: ['ANTEC', soft], plates: [{ at: '0,0 100,0 100,10 0,10', m: silver, up: 0.5 }] })],
  [/Antec/, (p) => ({ grille: 'hex', title: ['ANTEC', ink, 24], sub: [/High/.test(p.name) ? 'HIGH CURRENT GAMER' : /NE/.test(p.name) ? 'NEOECO' : 'GSK', '#c9a468'], art: slash('#33373c', 0.68, 0.03, 4) })],
  [/XG850|V1300|V750|V850|V SFX/, (p) => ({ body: satin, grille: /XG/.test(p.name) ? 'rays' : 'hex', title: [/XG/.test(p.name) ? 'XG' : 'V', ink, 34], sub: ['COOLER MASTER', soft], light: /XG/.test(p.name), plates: [{ at: '0,0 8,0 8,100 0,100', m: grey, up: 0.6 }] })],
  [/Cooler Master/, (p) => ({ grille: 'hex', title: ['MWE', ink, 28], sub: [/Bronze/.test(p.name) ? 'BRONZE' : 'GOLD', /Bronze/.test(p.name) ? '#b07a4a' : '#c9a468'], art: slash('#33373c', 0.66, 0.05, 3, 0.1) })],
  [/EVGA/, (p) => ({ grille: 'square', title: ['EVGA', ink, 28], sub: [/BR/.test(p.name) ? 'BRONZE' : /GQ/.test(p.name) ? 'GQ' : `SuperNOVA ${tail(p.name, /[GP][T+\d]\b|G\+/)}`, soft], plates: [{ at: '0,0 100,0 100,6 0,6', m: grey, up: 0.4 }] })],
  [/FSP/, (p) => ({ body: satin, grille: 'hex', title: [/Dagger/.test(p.name) ? 'DAGGER' : 'HYDRO', ink, 22], sub: ['FSP', soft], art: slash(/GE/.test(p.name) ? '#c0303a' : '#5a8ac8', 0.7, 0.03, 2, 0.08) })],
  [/Fractal/, () => ({ grille: 'dots', title: ['Ion', ink, 28], sub: ['FRACTAL DESIGN', soft] })],
  [/Lian Li Edge/, () => ({ body: satin, grille: 'dots', title: ['EDGE', ink, 26], sub: ['LIAN LI', soft], plates: [{ at: '78,0 100,0 100,100 78,100', m: grey, up: 0.8 }] })],
  [/Lian Li/, (p) => ({ grille: 'dots', title: ['LIAN LI', p.color === 'white' ? dark : ink, 18], sub: ['SP', p.color === 'white' ? '#6a7077' : soft] })],
  [/Montech/, (p) => ({ grille: 'hex', title: [/Titan/.test(p.name) ? 'TITAN' : /Century/.test(p.name) ? 'CENTURY' : 'APX', p.color === 'white' ? dark : ink, 24], sub: ['MONTECH', p.color === 'white' ? '#6a7077' : soft], art: strip('#c9a468', 0, 0.9, 1, 0.03) })],
  [/NZXT/, (p) => ({ grille: 'dots', title: ['NZXT', ink, 26], sub: [tail(p.name, /[CE]\d+/), '#9a7ad0'] })],
  [/SilverStone/, (p) => ({ body: satin, grille: 'rings', title: ['SilverStone', ink, 16], sub: [(tail(p.name, /HELA|Hela|Zeus|DA|SX|Strider/) || '').toUpperCase(), '#8ab0c8'], art: strip('#3a5a7a', 0, 0.86, 1, 0.05) })],
  [/Super Flower/, (p) => ({ body: satin, grille: 'rays', title: [/Zillion/.test(p.name) ? 'ZILLION' : 'LEADEX', ink, 22], sub: ['SUPER FLOWER', soft], art: slash('#4a4e54', 0.66, 0.012, 8, 0.03) })],
  [/Toughpower/, (p) => { const w = p.color === 'white'; return { grille: 'tri', title: ['TOUGHPOWER', w ? dark : ink, 16], sub: ['Thermaltake', w ? '#6a7077' : soft], plates: [{ at: '0,0 100,0 100,8 0,8', m: w ? silver : grey, up: 0.5 }], art: slash('#c0303a', 0.84, 0.014, 2, 0.04) }; }],
  [/Thermaltake/, () => ({ grille: 'rings', title: ['SMART', ink, 24], sub: ['Thermaltake', soft], art: slash('#c0303a', 0.8, 0.02) })],
];
/** Whether a power supply line has a look of its own. */
export const psuLook = (p: Psu): boolean => LINES.some(([r]) => r.test(p.name));

/** Openings of the fan grille, inside a circle of radius r. */
function openings(kind: Grille, r: number): Area {
  const inside = circle(0, 0, r, 64), all: Area[] = [], at = (step: number, f: (x: number, y: number) => Area, row = step): void => { for (let j = -Math.ceil(r / row); j <= Math.ceil(r / row); j++) for (let i = -Math.ceil(r / step); i <= Math.ceil(r / step); i++) { const x = i * step + (j % 2 ? step / 2 : 0), y = j * row; if (Math.hypot(x, y) < r + step * 0.3) all.push(f(x, y)); } };
  if (kind === 'hex') at(10.4, (x, y) => poly([0, 1, 2, 3, 4, 5].map((i): [number, number] => [x + 5.3 * Math.sin((i * Math.PI) / 3), y + 5.3 * Math.cos((i * Math.PI) / 3)])), 9);
  if (kind === 'dots') at(7.6, (x, y) => circle(x, y, 2.9, 10), 6.6);
  if (kind === 'square') for (let x = -r; x < r; x += 9.6) for (let y = -r; y < r; y += 9.6) all.push(rect(x + 0.8, y + 0.8, x + 8.8, y + 8.8, 1));
  if (kind === 'tri') at(15, (x, y) => join(poly([[x - 6, y - 4.6], [x + 6, y - 4.6], [x, y + 5.4]]), poly([[x + 1.8, y + 5.4], [x + 13, y + 5.4], [x + 7.5, y - 4]])), 12);
  if (kind === 'slash') for (let i = -9; i <= 9; i++) for (let j = -3; j <= 3; j++) all.push(band([[i * 9 + j * 11 - 7, j * 25 - 10 + (i % 2) * 7], [i * 9 + j * 11 + 5, j * 25 + 9 + (i % 2) * 7]], 5));
  if (kind === 'bars') for (let y = -r; y < r; y += 7) all.push(rect(-r, y + 1, r, y + 5.6, 1));
  if (kind === 'rays') for (let k = 0; k < 3; k++) { const r0 = r * [0.3, 0.55, 0.79][k]!, r1 = r * [0.52, 0.76, 0.99][k]!, n = [12, 20, 28][k]!; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + k * 0.2, b = a + 0.22; all.push(band([[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(b) * r1, Math.sin(b) * r1]], (Math.PI * (r0 + r1)) / n * 0.62)); } }
  return keep(join(...all), inside);
}

/** Power supply: length along x, mains at -x, cable sockets at +x, fan facing down. */
export function psuModel(p: Psu): THREE.Group {
  const k: Look = LINES.find(([r]) => r.test(p.name))?.[1](p) ?? { grille: 'hex', title: [p.brand.toUpperCase(), p.color === 'white' ? dark : ink, 18] };
  const [H, W] = p.formFactor === 'ATX' ? [86, 150] : [63.5, 125], L = p.lengthMm, pale = ['white', 'silver'].includes(p.color), m = k.body ?? (p.color === 'white' ? white : p.color === 'silver' ? silver : black), out = new THREE.Group(), still = new THREE.Group();
  const face = (id: string, x: THREE.Vector3, y: THREE.Vector3, at: THREE.Vector3): Plan => { const q = new Plan(`psu:${p.id}:${id}`); q.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))); q.g.position.copy(at); still.add(q.g); return q; };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), r = Math.min(L - 16, W - 16, p.formFactor === 'ATX' ? 132 : 90) / 2;
  // Five closed sides; the sixth carries the fan
  const top = face('top', V(1, 0, 0), V(0, 0, -1), V(0, H / 2, 0));
  top.solid('t', () => rect(-L / 2, -W / 2, L / 2, W / 2, 1.5), -1.6, 0, m, 0.6);
  const under = face('under', V(1, 0, 0), V(0, 0, 1), V(0, -H / 2, 0));
  under.solid('u', () => cut(rect(-L / 2, -W / 2, L / 2, W / 2, 1.5), k.grille === 'rings' ? circle(0, 0, r, 72) : openings(k.grille ?? 'hex', r)), -1.6, 0, m, 0.2);
  if (k.grille === 'rings') { // Round wire guard, screwed on
    under.solid('wire', () => join(...[1, 0.86, 0.72, 0.58, 0.44, 0.3].map((f) => cut(circle(0, 0, r * f + 1, 72), circle(0, 0, r * f - 1, 72))), circle(0, 0, r * 0.16, 32), ...[0, 1, 2, 3].map((i) => { const a = (i * Math.PI) / 2 + Math.PI / 4; return band([[0, 0], [Math.cos(a) * (r + 6), Math.sin(a) * (r + 6)]], 2); }), ...[0, 1, 2, 3].map((i) => { const a = (i * Math.PI) / 2 + Math.PI / 4; return circle(Math.cos(a) * (r + 5), Math.sin(a) * (r + 5), 3.4, 16); })), 0.6, 2.6, M.darkSteel, 0.5);
  } else if (k.fanMark || k.grille === 'rays') under.solid('badge', () => circle(0, 0, r * 0.26, 40), 0, 1.4, m, 0.4);
  if (k.fanMark) under.print('badge2', 0, 0, r * 0.46, r * 0.46, 2.8, (g) => { const s = r * 0.23, [a, c] = k.fanMark!; if (typeof a === 'string') write(g, a, s, s, s * 0.36, c, { weight: 700 }); else stamp(g, a, s, s, s * 0.7, c); });
  if (k.light) under.solid('halo', () => cut(circle(0, 0, r + 2, 72), circle(0, 0, r + 0.6, 72)), -0.2, 0.7, RGB[1]!, 0);
  const spin = axial(r - 2, { blades: 9, sweep: 0.5, hub: 0.3, chord: 0.86, blade, depth: 12 }); spin.rotation.x = Math.PI / 2; spin.position.y = -H / 2 + 4; out.add(spin);
  const dim = face('inside', V(1, 0, 0), V(0, 0, 1), V(0, -H / 2 + 20, 0)); dim.solid('i', () => rect(-L / 2 + 2, -W / 2 + 2, L / 2 - 2, W / 2 - 2), -1, 0, M.rubber, 0);
  // Long sides
  for (const s of [1, -1]) {
    const q = face('side', V(s, 0, 0), V(0, 1, 0), V(0, 0, s * (W / 2)));
    q.solid('s', () => { const a = rect(-L / 2, -H / 2, L / 2, H / 2, 1.5); return k.ribs ? cut(a, ...Array.from({ length: 6 }, (_, i) => rect(-L / 2 + 4, H / 2 - 8 - i * 4, L / 2 - 4, H / 2 - 6.4 - i * 4))) : a; }, -1.6, 0, m, 0.5);
    for (const [i, t] of (k.plates ?? []).entries()) q.solid(`p${i}`, () => keep(poly(t.at.split(' ').map((c): [number, number] => { const [x, y] = c.split(',').map(Number); return [(x! / 100 - 0.5) * (L - 4), (0.5 - y! / 100) * (H - 4)]; })), rect(-L / 2, -H / 2, L / 2, H / 2)), -0.4, t.up ?? 0.6, t.m, 0.3);
    q.print('art', 0, 0, L - 4, H - 4, 0.25, (g) => k.art?.(g, L - 4, H - 4));
    q.print('text', 0, 0, L - 4, H - 4, 1.7, (g) => {
      const w = L - 4, h = H - 4, x = k.mark ? w * 0.6 : w * 0.5, size = Math.min(k.title[2] ?? 22, (w * (k.mark ? 1.05 : 1.45)) / k.title[0].length);
      if (k.mark) stamp(g, k.mark[0], w * 0.2, h * 0.44, h * 0.2, k.mark[1]);
      write(g, k.title[0], x, h * 0.4, size, k.title[1], { weight: 800 }); if (k.sub) write(g, k.sub[0], x, h * 0.4 + size * 0.78 + 3, Math.min(8, (w * 1.1) / k.sub[0].length), k.sub[1], { weight: 700 });
      write(g, `${p.wattageW} W`, 6, h * 0.86, 9, k.title[1], { weight: 700, align: 'left' });
    });
    if (k.screen) { q.solid('scr', () => rect(L / 2 - 46, -H / 2 + 5, L / 2 - 10, -H / 2 + 21, 2), -0.4, 1, M.rubber, 0.3); q.print('watts', L / 2 - 28, H / 2 - 13, 32, 14, 1.2, (g) => write(g, `${p.wattageW}W`, 16, 7, 9, '#e8f2ff', { weight: 700 }), { glow: true }); }
  }
  // Rear: holes for the air, mains socket and switch
  const rear = face('rear', V(0, 0, 1), V(0, 1, 0), V(-L / 2, 0, 0)), low = H / 2 - 17;
  rear.solid('r', () => { const holes: Area[] = []; for (let j = 0; j * 7.4 < H - 12; j++) for (let i = 0; i * 8.4 < W - 12; i++) { const x = -W / 2 + 9 + i * 8.4 + (j % 2) * 4.2, y = -H / 2 + 8 + j * 7.4; if (x < W / 2 - 6 && !(x < -W / 2 + 74 && y > low - 20)) holes.push(poly([0, 1, 2, 3, 4, 5].map((n): [number, number] => [x + 3.8 * Math.sin((n * Math.PI) / 3), y + 3.8 * Math.cos((n * Math.PI) / 3)]))); } return cut(rect(-W / 2, -H / 2, W / 2, H / 2, 1.5), join(...holes)); }, -1.6, 0, m, 0);
  rear.solid('mains', () => cut(rect(-W / 2 + 10, low - 13, -W / 2 + 40, low + 11, 3), poly([[-W / 2 + 14, low - 9], [-W / 2 + 36, low - 9], [-W / 2 + 36, low + 3], [-W / 2 + 32, low + 7], [-W / 2 + 18, low + 7], [-W / 2 + 14, low + 3]])), 0, 1.8, M.plastic, 0.4);
  rear.many('blades', () => [[2, 7, 7, -W / 2 + 19, low - 3, -2], [2, 7, 7, -W / 2 + 31, low - 3, -2], [2, 7, 7, -W / 2 + 25, low + 1, -2]], M.steel);
  rear.solid('switch', () => rect(-W / 2 + 50, low - 10, -W / 2 + 64, low + 9, 1.5), 0, 2.4, M.plastic, 0.6); rear.print('io', -W / 2 + 57, -low, 10, 16, 2.6, (g) => { write(g, 'I', 5, 4, 5, '#d2d5d8'); write(g, 'O', 5, 12, 5, '#d2d5d8'); });
  // Front: cable sockets, or the fixed cables
  const front = face('front', V(0, 0, -1), V(0, 1, 0), V(L / 2, 0, 0));
  front.solid('f', () => rect(-W / 2, -H / 2, W / 2, H / 2, 1.5), -1.6, 0, m, 0.5);
  if (p.modular) {
    const row = (y: number, list: [n: number, label: string][]): void => { const total = list.reduce((a, [n]) => a + n * 4.2 + 5, -5); let x = -Math.min(total, W - 12) / 2; const f = Math.min(1, (W - 12) / total);
      list.forEach(([n, name], i) => { const w = n * 4.2 * f, cx = x + w / 2; x += w + 5 * f; front.solid(`s${y}:${i}`, () => cut(rect(cx - w / 2, y - 5.4, cx + w / 2, y + 5.4, 0.8), ...Array.from({ length: n * 2 }, (_, j) => { const a = cx - w / 2 + ((j % n) + 0.5) * (w / n), b = y + (j < n ? -2.4 : 2.4); return rect(a - 1.4 * f, b - 1.5, a + 1.4 * f, b + 1.5); })), 0, 3, M.plastic, 0.3); front.print(`l${y}:${i}`, cx, -(y + 8.4), 24, 4.6, 0.3, (g) => write(g, name, 12, 2.3, 3, pale ? dark : soft)); }); };
    const sockets = Math.min(5, Math.max(2, p.connectors.pcie8 + 1)), wide = p.formFactor === 'ATX';
    row(H * 0.24, [[wide ? 9 : 5, 'MOTHERBOARD'], [5, 'MOTHERBOARD'], ...(wide ? [[3, 'SATA'], [3, 'SATA'], [3, 'SATA']] as [number, string][] : [[3, 'SATA'], [3, 'SATA']] as [number, string][])]);
    row(-H * 0.18, [...Array.from({ length: sockets }, (): [number, string] => [4, 'CPU / PCIe']), ...Array.from({ length: Math.min(2, p.connectors.pcie16) }, (): [number, string] => [6, '12V-2x6'])]);
  } else {
    front.solid('grommet', () => cut(circle(W * 0.2, 6, 15, 32), circle(W * 0.2, 6, 11, 32)), 0, 3, M.rubber, 0.8);
    for (let i = 0; i < 9; i++) front.solid(`w${i}`, () => circle(W * 0.2 + Math.cos(i * 0.785) * (i ? 6.4 : 0), 6 + Math.sin(i * 0.785) * (i ? 6.4 : 0), 2.8, 12), 0, 34 + (i % 3) * 5, i % 4 === 1 ? mat(0x2a2d31, 0.8, 0) : M.rubber, 0.8);
  }
  // Data sticker on top
  top.print('sticker', 0, 0, L * 0.84, W * 0.72, 0.15, (g) => {
    const w = L * 0.84, h = W * 0.72, c = pale ? dark : '#a4a9ae'; g.strokeStyle = c; g.lineWidth = 0.4; g.strokeRect(1, 1, w - 2, h - 2);
    write(g, p.name.toUpperCase(), w / 2, 11, Math.min(9, (w * 1.6) / p.name.length), pale ? dark : ink, { weight: 800 }); write(g, `${p.efficiency}   ${p.formFactor}`, w / 2, 22, 5.4, c);
    write(g, `${p.wattageW} W`, w / 2, h * 0.52, 22, pale ? dark : ink, { weight: 800 });
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(6, h * 0.7 + i * 5); g.lineTo(w - 6, h * 0.7 + i * 5); g.stroke(); } for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(6 + (i * (w - 12)) / 5, h * 0.7); g.lineTo(6 + (i * (w - 12)) / 5, h * 0.7 + 25); g.stroke(); }
  }, { scale: 5 });
  out.add(bake(still));
  return out;
}
