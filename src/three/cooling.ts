// Air coolers, pumps and radiators, one look per product line. They sit on the processor and rise along +z.
import * as THREE from 'three';
import type { Cooler } from '../types.ts';
import { dragon, falcon, shield, stamp, type Art } from './gpu/art.ts';
import { rogEye, tufMark } from './gpu/asus.ts';
import { write } from './gpu/frame.ts';
import { fan } from './fans.ts';
import { M, RGB, box, boxes, cyl, fins, geo, mat, mesh, tube } from './kit.ts';
import { Plan, type Ctx } from './plan.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type Area, bake, band, circle, cut, extrude, join, poly, rect } from './shapes.ts';

const alu = mat(0xb4babf, 0.32, 0.9), nickel = mat(0xc6cacd, 0.18, 0.95), darkAlu = mat(0x34383d, 0.38, 0.8), black = mat(0x1e2023, 0.5, 0.35), brushed = mat(0x2b2e32, 0.34, 0.8), white = mat(0xc4c9ce, 0.5, 0.1), gloss = mat(0x0c0d0f, 0.12, 0.3);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// --- Air coolers ---
interface Air {
  kind?: 'tower' | 'flat' | 'c' | 'passive' | 'puck'; towers?: 1 | 2; pair?: boolean; deep?: number; wide?: number; pipes?: number; fan?: string;
  edge?: 'flat' | 'wave' | 'step' | 'bow'; metal?: THREE.MeshStandardMaterial; pipe?: THREE.MeshStandardMaterial;
  cover?: 'none' | 'plate' | 'cap' | 'grid' | 'frame'; coverMetal?: THREE.MeshStandardMaterial; text?: [string, string, number?]; art?: (g: Ctx, w: number, h: number) => void; light?: boolean; mark?: [Art, string];
}
const noctua = (c: Cooler): boolean => !/chromax/.test(c.name);
const AIR: [RegExp, (c: Cooler) => Air][] = [
  [/NH-P1/, () => ({ kind: 'passive', metal: alu, pipe: nickel, text: ['noctua', '#6a7077', 13] })],
  [/NH-L9|NH-L12|Shuriken|AXP|IS-|Pure Rock LP/, (c) => ({ kind: 'flat', metal: /Noctua|Scythe/.test(c.name) ? alu : undefined, pipe: /Noctua|Scythe/.test(c.name) ? nickel : undefined })],
  [/NH-C14|Dark Rock TF|Shadow Rock LP/, (c) => ({ kind: 'c', pipes: 6, metal: /Noctua/.test(c.name) ? alu : darkAlu, pipe: /Noctua/.test(c.name) ? nickel : undefined, text: /quiet/.test(c.name) ? ['be quiet!', '#a4a9ae'] : undefined })],
  [/Alpine/, () => ({ kind: 'puck' })],
  [/NH-D15|NH-D12L|NH-D9L/, (c) => ({ towers: 2, deep: 42, wide: /D9L/.test(c.name) ? 95 : /D12L/.test(c.name) ? 125 : 150, pipes: /D15/.test(c.name) ? (/G2/.test(c.name) ? 8 : 6) : /D9L/.test(c.name) ? 4 : 5, edge: 'wave', metal: noctua(c) ? alu : darkAlu, pipe: noctua(c) ? nickel : darkAlu, text: ['noctua', noctua(c) ? '#7d8288' : '#5a5f65', 14] })],
  [/NH-U/, (c) => ({ towers: 1, pair: c.fans > 1, deep: /U12A/.test(c.name) ? 58 : /U14S/.test(c.name) ? 52 : 45, wide: /U14/.test(c.name) ? 150 : /U9/.test(c.name) ? 95 : 125, pipes: /U12A/.test(c.name) ? 7 : /U14/.test(c.name) ? 6 : 5, edge: 'wave', metal: noctua(c) ? alu : darkAlu, pipe: noctua(c) ? nickel : darkAlu, text: ['noctua', noctua(c) ? '#7d8288' : '#5a5f65', 14] })],
  [/Freezer/, (c) => ({ towers: 1, pair: c.fans > 1, deep: 50, pipes: 4, edge: 'step', cover: /34|7 X/.test(c.name) ? 'none' : 'plate', text: ['ARCTIC', '#8b9096', 13] })],
  [/Hyper 6|MA620/, (c) => ({ towers: 2, pipes: 6, edge: 'step', cover: 'plate', coverMetal: brushed, text: ['COOLER MASTER', '#8b9096', 8], light: /Halo|MA620/.test(c.name) })],
  [/MA610/, () => ({ towers: 1, pair: true, deep: 58, pipes: 6, cover: 'cap', text: ['CM', '#a4a9ae', 18], light: true })],
  [/Hyper 212/, (c) => ({ towers: 1, deep: 48, pipes: 4, edge: 'bow', cover: /Edition|Halo|3DHP|Pro/.test(c.name) ? 'plate' : 'none', coverMetal: brushed, metal: /Spectrum/.test(c.name) ? alu : undefined, pipe: /Spectrum/.test(c.name) ? M.copper : undefined, text: ['HYPER 212', '#a4a9ae', 11] })],
  [/A500/, () => ({ towers: 1, deep: 56, pipes: 4, cover: 'cap', coverMetal: brushed, text: ['CORSAIR', '#a4a9ae', 13] })],
  [/AK\d/, (c) => ({ towers: c.fans > 1 ? 2 : 1, pipes: c.fans > 1 ? 6 : 4, cover: 'grid', edge: 'flat', text: ['DEEPCOOL', '#6a7077', 8] })],
  [/FROZN|SE-/, (c) => ({ towers: c.fans > 1 ? 2 : 1, deep: /Slim/.test(c.name) ? 38 : 48, pipes: /A720/.test(c.name) ? 7 : c.fans > 1 ? 6 : 4, edge: 'step', cover: /FROZN/.test(c.name) ? 'plate' : 'none', text: [/FROZN/.test(c.name) ? 'FROZN' : 'ID-COOLING', '#8b9096', 12] })],
  [/Montech/, () => ({ towers: 2, pipes: 6, edge: 'flat', cover: 'plate', coverMetal: brushed, text: ['METAL', '#a4a9ae', 13] })],
  [/NZXT/, () => ({ towers: 1, deep: 48, pipes: 4, cover: 'cap', coverMetal: black, text: ['NZXT', '#8b9096', 16] })],
  [/Fuma/, () => ({ towers: 2, deep: 40, pipes: 6, edge: 'wave', metal: alu, pipe: nickel, cover: 'plate', coverMetal: black, text: ['SCYTHE', '#a4a9ae', 11] })],
  [/Scythe/, (c) => ({ towers: 1, pair: c.fans > 1, deep: 56, pipes: 6, edge: 'wave', metal: alu, pipe: nickel, cover: 'plate', coverMetal: black, text: ['SCYTHE', '#a4a9ae', 11] })],
  [/Royal Pretor|Frost Commander/, () => ({ towers: 2, pipes: 6, edge: 'bow', cover: 'plate', coverMetal: brushed, text: ['THERMALRIGHT', '#c9a468', 8] })],
  [/Peerless Assassin|Phantom Spirit|Burst|Assassin/, (c) => ({ towers: /Peerless|Phantom/.test(c.name) ? 2 : 1, wide: / 90 /.test(c.name) ? 95 : 125, pipes: /Phantom/.test(c.name) ? 7 : /Peerless/.test(c.name) ? (/ 90 /.test(c.name) ? 4 : 6) : /Burst/.test(c.name) ? 4 : 5, edge: 'bow', cover: /EVO/.test(c.name) ? 'plate' : 'none', coverMetal: brushed, ...(/Black|White|EVO/i.test(c.name) || c.color === 'white' ? {} : { metal: alu, pipe: nickel }), text: ['THERMALRIGHT', '#8b9096', 8] })],
  [/Astria/, (c) => ({ towers: c.fans > 1 ? 2 : 1, pipes: c.fans > 1 ? 6 : 5, cover: 'cap', coverMetal: black, light: true, text: ['ASTRIA', '#c9ccd0', 13] })],
  [/Toughair/, (c) => ({ towers: /710/.test(c.name) ? 2 : 1, pair: /510/.test(c.name), deep: /110/.test(c.name) ? 46 : 50, pipes: /710/.test(c.name) ? 7 : 4, edge: 'step', cover: 'plate', coverMetal: brushed, text: ['TOUGHAIR', '#a4a9ae', 11] })],
  [/UX200/, () => ({ towers: 1, pipes: 4, edge: 'flat', metal: undefined, text: ['TT', '#8b9096', 18] })],
  [/Dark Rock (Pro|Elite)/, (c) => ({ towers: 2, deep: 44, wide: 136, pipes: 7, edge: 'wave', cover: 'cap', coverMetal: brushed, light: /Elite/.test(c.name), text: ['be quiet!', '#a4a9ae', 13] })],
  [/Dark Rock/, (c) => ({ towers: 1, deep: /Slim/.test(c.name) ? 44 : 60, pipes: 6, edge: 'wave', cover: 'cap', coverMetal: brushed, text: ['be quiet!', '#a4a9ae', 13] })],
  [/Shadow Rock/, () => ({ towers: 1, deep: 60, pipes: 5, edge: 'wave', metal: alu, cover: 'plate', coverMetal: brushed, text: ['be quiet!', '#a4a9ae', 13] })],
  [/Pure Rock/, (c) => ({ towers: /Pro 3/.test(c.name) ? 2 : 1, deep: 46, pipes: /Slim/.test(c.name) ? 3 : /Pro 3/.test(c.name) ? 6 : 4, edge: 'step', cover: 'plate', coverMetal: c.color === 'silver' ? alu : brushed, text: ['be quiet!', c.color === 'silver' ? '#5a6067' : '#a4a9ae', 12], light: /LX/.test(c.name) })],
];
/** Stack of thin fins with a real outline, joined into one shape. */
function stack(key: string, area: () => Area, z0: number, z1: number, pitch: number, m: THREE.Material): THREE.Mesh {
  return mesh(geo(`stack:${key}:${z0}:${z1}`, () => { const n = Math.max(2, Math.round((z1 - z0) / pitch)), one = extrude(area(), 0, 0.6, 0); return mergeGeometries(Array.from({ length: n }, (_, i) => one.clone().translate(0, 0, z0 + ((z1 - z0) * (i + 0.5)) / n))); }), m);
}
/** Outline of one fin: x along the airflow, y across. */
function fin(deep: number, wide: number, edge: Air['edge']): Area {
  const a = deep / 2, b = wide / 2, side: [number, number][] = [];
  const n = edge === 'wave' ? 14 : edge === 'step' ? 4 : 1;
  if (edge === 'bow') side.push([a - 5, -b], [a, -b + 12], [a, -14], [a - 7, 0], [a, 14], [a, b - 12], [a - 5, b]);
  else if (edge === 'step') side.push([a - 6, -b], [a - 6, -b + 10], [a, -b + 16], [a, -18], [a - 6, -12], [a - 6, 12], [a, 18], [a, b - 16], [a - 6, b - 10], [a - 6, b]);
  else if (edge === 'wave') for (let i = 0; i <= n; i++) side.push([a - (i % 2 ? 0 : 5), -b + (wide * i) / n]);
  else side.push([a, -b], [a, b]);
  return poly([...side, ...side.slice().reverse().map(([x, y]): [number, number] => [-x, y])]);
}
function mountingBase(g: THREE.Group, pipes: number, pipeM: THREE.Material, plateM: THREE.Material): void {
  g.add(box(44, 42, 4, M.copper, 0, 0, 2, 0.6), box(42, 42, 9, plateM, 0, 0, 8.5, 1), box(14, 96, 3, M.steel, 0, 0, 14.5, 0.8));
  for (const s of [-1, 1]) g.add(cyl(4, 9, M.darkSteel, 'z', 0, s * 41, 15, 20), cyl(2.2, 3, M.steel, 'z', 0, s * 41, 20.5, 6));
  void pipes; void pipeM;
}
function airCooler(c: Cooler): THREE.Group {
  const k = AIR.find(([r]) => r.test(c.name))?.[1](c) ?? { towers: c.fans > 1 ? 2 : 1, cover: 'plate' as const, text: [c.brand, '#8b9096', 11] as [string, string, number] };
  const still = new THREE.Group(), out = new THREE.Group(), h = c.heightMm!, f = c.fanSizeMm || 120, pale = c.color === 'white', key = `air:${c.id}`;
  const metal = k.metal ?? (pale ? white : c.color === 'silver' ? alu : darkAlu), pipe = k.pipe ?? (pale ? white : c.color === 'silver' ? nickel : metal === alu ? nickel : brushed), cover = k.coverMetal ?? (pale ? white : black), p = new Plan(key);
  const makeFan = (depth?: number): THREE.Group => fan(k.fan ?? c.name, f, { rgb: c.rgb, color: c.color, ...(depth ? { depth } : {}) });
  const put = (o: THREE.Object3D, x: number, y: number, z: number, sideways = true): void => { if (sideways) o.rotation.y = Math.PI / 2; o.position.set(x, y, z); out.add(o); };
  still.add(p.g);
  if (k.kind === 'puck') {
    // Small round cooler with fins spreading from the middle
    const top = h - 26;
    still.add(mesh(geo(`${key}:rays`, () => extrude(join(circle(0, 0, 20, 40), ...Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2, r = 46 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)), 0.78); return band([[Math.cos(a) * 16, Math.sin(a) * 16], [Math.cos(a) * r, Math.sin(a) * r]], 1.5); })), 6, top, 0)), metal), box(38, 38, 6, metal, 0, 0, 3, 1), box(20, 100, 4, M.plastic, 0, 0, 9, 1));
    put(fan(c.name, Math.min(f, 100), { color: c.color }), 0, 0, h - 13, false);
  } else if (k.kind === 'flat' || k.kind === 'c') {
    const ccc = k.kind === 'c', fd = ccc ? 25 : h > 60 ? 25 : 15, n = k.pipes ?? 4, under = c.fans > 1, from = ccc ? h - fd - 42 : 16, to = h - fd - 1, w = Math.max(f, ccc ? 130 : 92);
    mountingBase(still, n, pipe, metal);
    still.add(fins(w, w, to - from, 'x', 2.1, metal, 0, 0, (from + to) / 2));
    for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * (ccc ? 17 : 15); still.add(tube([V(12, y * 0.4, 9), V(-20, y * 0.5, 9), V(-w / 2 - (ccc ? 9 : 3), y * 0.8, (from + 9) / 2 + 2), V(-w / 2 + 10, y, from + 5), V(w / 2 - 4, y, from + 5)], 3, pipe)); }
    if (k.text) p.print('t', w / 2 - 20, 0, 14, 60, to + 0.4, (g) => write(g, k.text![0], 7, 30, 9, k.text![1], { turn: 90 }));
    put(makeFan(fd), 0, 0, h - fd / 2, false);
    if (under) put(makeFan(25), 0, 0, from - 13, false);
  } else if (k.kind === 'passive') {
    mountingBase(still, 6, pipe, metal);
    for (let i = 0; i < 13; i++) still.add(box(2.2, 150, h - 46, metal, (i - 6) * 11.5, 0, 42 + (h - 46) / 2, 0.8));
    for (const y of [-52, -31, -10, 10, 31, 52]) still.add(cyl(3, 148, pipe, 'x', 0, y, h - 30 - Math.abs(y) * 0.5), cyl(3, 148, pipe, 'x', 0, y, 74));
    for (const y of [-20, -7, 7, 20]) for (const s of [-1, 1]) still.add(tube([V(0, y, 9), V(s * 40, y, 12), V(s * 76, y * 1.6, 40), V(s * 74, y * 1.6, 74)], 3, pipe));
    p.print('t', 0, 0, 90, 20, h - 3, (g) => write(g, k.text![0], 45, 10, 13, '#6a7077'));
  } else {
    const two = k.towers === 2, deep = two ? k.deep ?? 40 : k.deep ?? 50, wide = k.wide ?? 125, xs = two ? [-33, 33] : [0], from = 42, lid = k.cover && k.cover !== 'none' ? (k.cover === 'plate' ? 3 : 9) : 0, top = h - (lid ? lid : 5), n = k.pipes ?? 5;
    mountingBase(still, n, pipe, metal);
    for (const [ti, x] of xs.entries()) {
      const fo = stack(`${deep}:${wide}:${k.edge ?? 'flat'}`, () => fin(deep, wide, k.edge ?? 'flat'), from, top, 2.3, metal); fo.position.x = x; still.add(fo);
      for (let i = 0; i < n; i++) {
        const y = (i - (n - 1) / 2) * ((wide - 26) / (n - 1)), o = (i % 2 ? 1 : -1) * deep * 0.16, zt = lid ? top : h - 1;
        still.add(tube([V(x * 0.1, y * 0.28, 9), V(x * 0.55 + o * 0.5, y * 0.5, 15), V(x + o, y * 0.92, 30), V(x + o, y, 44)], 3, pipe), cyl(3, zt - 44, pipe, 'z', x + o, y, 44 + (zt - 44) / 2, 16));
        if (!lid) still.add(cyl(2, 2, pipe, 'z', x + o, y, h - 0.4, 12));
      }
      const q = new Plan(`${key}:${ti}`); q.g.position.x = x; still.add(q.g);
      if (lid) {
        const a = deep / 2 + (k.cover === 'plate' ? 0 : 0.8), b = wide / 2 + 0.8;
        q.solid('lid', () => (k.cover === 'cap' ? poly([[-a, -b + 5], [-a + 5, -b], [a - 5, -b], [a, -b + 5], [a, b - 5], [a - 5, b], [-a + 5, b], [-a, b - 5]]) : rect(-a, -b, a, b, 2)), top, h, cover, k.cover === 'plate' ? 0.6 : 1.6);
        if (k.cover === 'grid') q.many('grid', () => { const nx = Math.floor((deep - 6) / 9), ny = Math.floor((wide - 6) / 9); return Array.from({ length: nx * ny }, (_, i) => { const ix = i % nx, iy = Math.floor(i / nx); return [7.6, 7.6, (ix + iy) % 2 ? 1.6 : 0.8, (ix - (nx - 1) / 2) * 9, (iy - (ny - 1) / 2) * 9, h + 0.3]; }); }, cover);
        if (k.light) q.solid('ring', () => cut(rect(-a + 4, -b + 6, a - 4, b - 6, 2), rect(-a + 5.6, -b + 7.6, a - 5.6, b - 7.6, 1)), h - 0.3, h + 0.6, RGB[ti * 2]!, 0.1);
        if (k.cover === 'cap' && !k.light) q.solid('trim', () => cut(rect(-a + 4, -b + 6, a - 4, b - 6, 2), rect(-a + 5, -b + 7, a - 5, b - 7, 1)), h - 0.3, h + 0.4, mat(0x767c83, 0.3, 0.9), 0.1);
      }
      if (k.text && (ti === xs.length - 1 || !lid)) { const [t, colour, size = 12] = k.text; q.print('name', k.cover === 'grid' ? 0 : 0, 0, 22, wide * 0.84, h + (k.cover === 'grid' ? 1.6 : lid ? 0.7 : -3), (g) => write(g, t, 11, wide * 0.42, size, colour, { turn: 90, weight: 700 })); }
    }
    const z = Math.max(f / 2 + 18, h - f / 2 - 6), spots = two ? (c.fans > 1 ? [0, 33 + deep / 2 + 13] : [0]) : k.pair ? [deep / 2 + 13, -deep / 2 - 13] : c.fans ? [deep / 2 + 13] : [];
    for (const x of spots) {
      put(makeFan(two && x === 0 ? Math.min(25, 66 - deep) : undefined), x, 0, z);
      // Wire clips that hold the fan
      if (x) for (const s of [-1, 1]) still.add(tube([V(x + Math.sign(x) * 12, s * (f / 2 - 8), z + f / 2 - 14), V(x, s * (f / 2 + 2), z + f / 2 - 26), V(x, s * (f / 2 + 2), z - f / 2 + 26), V(x + Math.sign(x) * 12, s * (f / 2 - 8), z - f / 2 + 14)], 0.7, M.steel));
    }
  }
  out.add(bake(still));
  return out;
}

// --- Liquid coolers ---
interface Pump {
  shape?: 'round' | 'square' | 'soft' | 'octa' | 'tall' | 'panorama' | 'arctic' | 'slab'; size?: number; high?: number; metal?: THREE.MeshStandardMaterial;
  face?: 'screen' | 'mirror' | 'glass' | 'ribs' | 'brushed' | 'matrix' | 'plain' | 'rugged'; ring?: boolean; band?: boolean;
  text?: [string, string, number?]; mark?: [Art, string]; glow?: boolean; round?: boolean; fan?: string;
}
const PUMPS: [RegExp, (c: Cooler) => Pump][] = [
  [/ARCTIC/, (c) => ({ shape: 'arctic', face: 'plain', text: ['ARCTIC', '#8b9096', 9], ring: c.rgb && /Pro/.test(c.name) })],
  [/Prime LC/, (c) => ({ shape: 'soft', face: /LCD/.test(c.name) ? 'screen' : 'matrix', text: ['ASUS', '#59d8ff', 11], glow: true })],
  [/ProArt/, () => ({ shape: 'square', face: 'ribs', text: ['ProArt', '#c9a468', 8] })],
  [/Ryujin/, () => ({ shape: 'tall', size: 88, high: 74, face: 'screen', mark: [rogEye, '#ff4a5a'], glow: true })],
  [/Ryuo/, () => ({ shape: 'soft', size: 78, high: 52, face: 'matrix', mark: [rogEye, '#ffffff'], glow: true })],
  [/Strix LC/, (c) => ({ shape: /III/.test(c.name) ? 'round' : 'soft', size: 78, face: /LCD/.test(c.name) ? 'screen' : /III/.test(c.name) ? 'mirror' : 'glass', round: true, mark: [rogEye, c.rgb ? '#ff5ad0' : '#d2d5d8'], glow: c.rgb, ring: c.rgb && !/III/.test(c.name) })],
  [/TUF/, () => ({ shape: 'octa', size: 80, face: 'rugged', mark: [tufMark, '#7ae05a'], glow: true })],
  [/Atmos/, () => ({ shape: 'soft', size: 76, face: 'brushed', text: ['CM', '#a4a9ae', 20], ring: true })],
  [/Ion/, () => ({ shape: 'round', size: 80, face: 'screen', round: true, text: ['COOLER MASTER', '#ffffff', 6], glow: true })],
  [/Cooler Master/, (c) => ({ shape: /Flux/.test(c.name) ? 'round' : 'soft', size: 74, face: 'mirror', text: ['CM', '#c9ccd0', 18], ring: c.rgb })],
  [/Nautilus/, (c) => ({ shape: 'soft', size: 72, high: 40, face: c.details?.screen ? 'screen' : 'plain', text: ['CORSAIR', c.color === 'white' ? '#6a7077' : '#a4a9ae', 9] })],
  [/Titan/, (c) => ({ shape: 'soft', size: 76, face: /LCD/.test(c.name) ? 'screen' : 'plain', round: true, text: ['CORSAIR', '#c9ccd0', 9], ring: !/LCD/.test(c.name), glow: true })],
  [/Corsair/, (c) => ({ shape: 'octa', size: 76, face: /LCD/.test(c.name) ? 'screen' : 'mirror', round: /LCD/.test(c.name), text: ['CORSAIR', '#c9ccd0', 9], ring: true })],
  [/LS720/, () => ({ shape: 'square', size: 76, face: 'mirror', text: ['DEEPCOOL', '#c9ccd0', 8], ring: true })],
  [/Fractal/, (c) => ({ shape: 'round', size: 72, face: 'glass', text: ['F', '#c9ccd0', 26], ring: c.rgb })],
  [/Gigabyte/, (c) => ({ shape: 'round', size: 80, face: /Aorus/.test(c.name) ? 'screen' : 'plain', round: true, mark: [falcon, /Aorus/.test(c.name) ? '#ff8a3a' : '#8b9096'], glow: true })],
  [/HYTE/, () => ({ shape: 'slab', size: 78, face: 'screen', text: ['HYTE', '#ffffff', 16], glow: true })],
  [/ID-COOLING DX/, () => ({ shape: 'square', size: 74, face: 'brushed', text: ['ID-COOLING', '#a4a9ae', 8] })],
  [/ID-COOLING/, (c) => ({ shape: /SL|INF/.test(c.name) ? 'soft' : 'round', size: 74, face: /INF|SL/.test(c.name) ? 'mirror' : 'glass', text: ['ID-COOLING', '#c9ccd0', 8] })],
  [/HydroShift|Hydroshift/, () => ({ shape: 'soft', size: 82, high: 56, face: 'screen', round: true, text: ['LIAN LI', '#ffffff', 11], glow: true })],
  [/Galahad II LCD/, () => ({ shape: 'square', size: 78, high: 58, face: 'screen', round: true, text: ['LIAN LI', '#ffffff', 11], glow: true })],
  [/Galahad/, (c) => ({ shape: /Lite/.test(c.name) ? 'round' : 'square', size: 76, face: /Lite/.test(c.name) ? 'glass' : 'mirror', text: ['LIAN LI', '#c9ccd0', 9], ring: c.rgb })],
  [/MEG CoreLiquid/, () => ({ shape: 'soft', size: 84, high: 60, face: 'screen', mark: [shield(dragon), '#ffffff'], glow: true })],
  [/MSI/, (c) => ({ shape: /240R|360R|A1|E2|E3/.test(c.name) ? 'round' : 'soft', size: 78, face: c.details?.screen ? 'screen' : /I2|I3|A1/.test(c.name) ? 'mirror' : 'glass', mark: [shield(dragon), '#d2d5d8'], glow: !!c.details?.screen, ring: c.rgb })],
  [/HyperFlow/, () => ({ shape: 'square', size: 74, face: 'glass', text: ['MONTECH', '#c9ccd0', 9] })],
  [/Kraken 120/, () => ({ shape: 'round', size: 72, face: 'mirror', text: ['NZXT', '#c9ccd0', 14] })],
  [/Kraken/, (c) => ({ shape: /Elite/.test(c.name) ? 'round' : 'soft', size: /Elite/.test(c.name) ? 80 : 74, face: 'screen', round: /Elite/.test(c.name), text: ['NZXT', '#ffffff', 14], glow: true })],
  [/Phanteks/, () => ({ shape: 'soft', size: 76, face: 'mirror', text: ['PHANTEKS', '#c9ccd0', 8] })],
  [/Panorama/, () => ({ shape: 'panorama', size: 78, text: ['TRYX', '#ffffff', 20], glow: true })],
  [/Grand Vision/, () => ({ shape: 'panorama', size: 74, text: ['THERMALRIGHT', '#ffffff', 9], glow: true })],
  [/Warframe|Core Vision|Mjolnir/, () => ({ shape: 'tall', size: 82, high: 62, face: 'screen', text: ['THERMALRIGHT', '#ffffff', 8], glow: true })],
  [/Aqua Elite/, (c) => ({ shape: 'round', size: 72, face: 'mirror', text: ['TR', '#c9ccd0', 18], ring: c.rgb })],
  [/Thermalright/, (c) => ({ shape: 'square', size: 74, face: 'mirror', text: ['THERMALRIGHT', '#c9ccd0', 7], ring: c.rgb })],
  [/Toughliquid|Ultra/, () => ({ shape: 'round', size: 80, face: 'screen', round: true, text: ['TT', '#ffffff', 22], glow: true })],
  [/Thermaltake/, (c) => ({ shape: 'round', size: 72, face: 'glass', text: ['TT', '#c9ccd0', 22], ring: c.rgb })],
  [/Silent Loop/, () => ({ shape: 'round', size: 76, face: 'brushed', text: ['be quiet!', '#a4a9ae', 10] })],
  [/be quiet/, (c) => ({ shape: 'square', size: 74, face: 'brushed', text: ['be quiet!', '#a4a9ae', 10], ring: c.rgb })],
];
/** Whether a cooler has a look of its own. */
export const coolerLook = (c: Cooler): boolean => (c.kind === 'Liquid' ? PUMPS : AIR).some(([r]) => r.test(c.name));

function outlineOf(shape: Pump['shape'], s: number): Area {
  const a = s / 2;
  if (shape === 'round') return circle(0, 0, a, 80);
  if (shape === 'octa') return poly([[-a, -a * 0.62], [-a * 0.62, -a], [a * 0.62, -a], [a, -a * 0.62], [a, a * 0.62], [a * 0.62, a], [-a * 0.62, a], [-a, a * 0.62]]);
  return rect(-a, -a, a, a, shape === 'soft' ? s * 0.24 : 5);
}
/** Picture on a small screen: the maker's name in a ring of light. */
function screenArt(k: Pump, w: number, h: number): (g: Ctx) => void {
  return (g) => {
    const cx = w / 2, cy = h / 2, r = Math.min(w, h) / 2, bg = g.createRadialGradient(cx, cy, 2, cx, cy, Math.max(w, h) * 0.7);
    bg.addColorStop(0, '#16283c'); bg.addColorStop(1, '#05080d'); g.fillStyle = bg;
    if (k.round) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); } else g.fillRect(0, 0, w, h);
    const s = g.createConicGradient(0, cx, cy); for (let i = 0; i <= 6; i++) s.addColorStop(i / 6, ['#3ac8ff', '#7a6aff', '#ff5ab8', '#ffb03a', '#5ae0a0', '#3ac8ff', '#3ac8ff'][i]!);
    g.strokeStyle = s; g.lineWidth = r * 0.09; g.beginPath(); g.arc(cx, cy, r * 0.82, 0, 7); g.stroke();
    if (k.mark) stamp(g, k.mark[0], cx, cy, r * 0.5, k.mark[1]); else if (k.text) write(g, k.text[0], cx, cy, Math.min(k.text[2] ?? 10, (r * 2.1) / k.text[0].length), k.text[1]);
  };
}
/** The part of a liquid cooler that sits on the processor. */
function pump(c: Cooler, hoses: 1 | -1): THREE.Group {
  const k = PUMPS.find(([r]) => r.test(c.name))?.[1](c) ?? { shape: 'round' as const, face: 'glass' as const, text: [c.brand, '#c9ccd0', 9] as [string, string, number], ring: c.rgb };
  const out = new THREE.Group(), pale = c.color === 'white', m = k.metal ?? (pale ? white : black), s = k.size ?? 74, H = k.high ?? 50, p = new Plan(`pump:${c.id}`), z = H - 1.4, face = k.face ?? 'glass';
  p.add(box(54, 54, 5, M.copper, 0, 0, 2.5, 0.8));
  p.solid('plate', () => cut(join(rect(-33, -33, 33, 33, 6), ...([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([x, y]) => join(band([[x * 24, y * 24], [x * 41, y * 41]], 13), circle(x * 41, y * 41, 7, 24)))), ...([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([x, y]) => circle(x * 41, y * 41, 2.4, 16))), 5, 8, M.darkSteel, 0.4);
  for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) p.add(cyl(4.4, 9, M.steel, 'z', x * 41, y * 41, 12, 20));
  // Fittings where the hoses leave
  for (const y of [-10, 10]) p.add(cyl(7.5, 16, black, 'x', hoses * (s / 2 - 4), y, 26, 24), cyl(6.4, 9, M.steel, 'x', hoses * (s / 2 + 6), y, 26, 24));
  if (k.shape === 'panorama' || k.shape === 'slab') {
    p.solid('body', () => rect(-36, -36, 36, 36, 6), 8, 36, m, 1.6);
    const w = k.shape === 'slab' ? 128 : 150, h = 74, bend = k.shape === 'panorama';
    // Wide screen, folded around the front edge on the Panorama
    p.solid('back', () => rect(-w / 2, -h / 2, w / 2, h / 2, 5), 38, 43, m, 1.2);
    p.print('screen', 0, 0, w - 4, h - 4, 43.2, (g) => { screenArt(k, w - 4, h - 4)(g); }, { glow: true });
    if (bend) { const side = mesh(geo(`plane:${w - 4}:26`, () => new THREE.PlaneGeometry(w - 4, 26)), mat(0x05080d, 0.2, 0.2, { emissive: 0x12283f, emissiveIntensity: 0.6 }), 0, -h / 2 - 0.3, 29); side.rotation.x = Math.PI / 2; p.add(side, box(w, 3, 30, m, 0, -h / 2 + 1.6, 28, 1)); }
    out.add(bake(p.g)); return out;
  }
  if (k.shape === 'arctic') {
    // Long block with a small fan that cools the parts around the socket
    p.solid('body', () => poly([[-38, -50, 10], [38, -50, 10], [38, 48, 10], [-38, 48, 10]]), 8, 40, m, 3);
    p.solid('lid', () => cut(poly([[-35, -47, 8], [35, -47, 8], [35, 45, 8], [-35, 45, 8]]), circle(0, 22, 21, 48)), 38, 45, pale ? white : brushed, 1.8);
    p.print('n', 0, 30, 56, 12, 45.2, (g) => write(g, 'ARCTIC', 28, 6, 10, pale ? '#6a7077' : '#a4a9ae'));
    if (k.ring) p.solid('ring', () => cut(circle(0, 22, 23, 48), circle(0, 22, 21.4, 48)), 44.6, 45.8, RGB[0]!, 0.1);
    out.add(bake(p.g)); const f = fan(c.name, 44, { color: c.color, depth: 10 }); f.position.set(0, 22, 39); f.scale.setScalar(0.92); out.add(f); return out;
  }
  p.solid('body', () => outlineOf(k.shape, s), 8, H - 4, m, 2.4);
  p.solid('waist', () => outlineOf(k.shape, s + 0.8), 17, 19, k.ring ? RGB[3]! : M.darkSteel, 0.3);
  p.solid('lid', () => outlineOf(k.shape, s - 3), H - 5, z, face === 'brushed' ? brushed : face === 'plain' ? m : gloss, 1);
  if (k.ring) p.solid('ring', () => cut(outlineOf(k.shape, s - 5), outlineOf(k.shape, s - 9)), z - 0.3, z + 0.6, RGB[1]!, 0.1);
  const w = s - 10;
  if (face === 'screen') {
    if (k.round) p.add(cyl(w / 2 + 1.6, 1.4, brushed, 'z', 0, 0, z, 64));
    p.print('screen', 0, 0, w, w, z + 0.9, screenArt(k, w, w), { glow: true });
  } else {
    if (face === 'mirror') for (let i = 0; i < 4; i++) p.solid(`depth${i}`, () => cut(outlineOf(k.shape, (w - 6) * (1 - i * 0.2)), outlineOf(k.shape, (w - 6) * (1 - i * 0.2) - 1.6 + i * 0.3)), z + 0.05, z + 0.25, c.rgb ? RGB[i]! : mat(0x7d8288, 0.3, 0.8), 0);
    if (face === 'ribs') p.solid('ribs', () => join(...Array.from({ length: 6 }, (_, i) => rect(-2 + i * 6, -s / 2 + 3, 1.6 + i * 6, s / 2 - 3))), z - 0.4, z + 2, brushed, 0.4);
    if (face === 'ribs') p.solid('strip', () => rect(-8, -s / 2 + 12, -6.6, s / 2 - 12), z, z + 0.4, mat(0x111111, 0.4, 0, { emissive: 0xf4f6f8, emissiveIntensity: 1 }), 0);
    if (face === 'rugged') { p.solid('frame', () => cut(outlineOf('octa', s - 1), rect(-26, -26, 26, 26, 5)), z - 1, z + 3, m, 1); for (const [i, a] of [[1, 0], [-1, 0], [0, 1], [0, -1]].entries()) p.solid(`lug${i}`, () => rect(a[0]! * (s / 2 - 4) - (a[0] ? 6 : 15), a[1]! * (s / 2 - 4) - (a[1] ? 6 : 15), a[0]! * (s / 2 - 4) + (a[0] ? 6 : 15), a[1]! * (s / 2 - 4) + (a[1] ? 6 : 15), 2), 14, z + 4, brushed, 1); }
    p.print('face', 0, 0, w, w, z + (face === 'rugged' ? 0.4 : face === 'ribs' ? 0.3 : 0.5), (g) => {
      if (face === 'matrix') for (let y = 3; y < w; y += 4) for (let x = 3; x < w; x += 4) { g.fillStyle = `hsl(${190 + (x / w) * 110} 80% ${28 + ((x * 7 + y * 3) % 5) * 8}%)`; g.beginPath(); g.arc(x, y, 0.8, 0, 7); g.fill(); }
      if (k.mark) stamp(g, k.mark[0], w / 2, w / 2, w * 0.3, k.mark[1]);
      if (k.text) write(g, k.text[0], face === 'ribs' ? w * 0.25 : w / 2, face === 'ribs' ? w * 0.86 : w / 2, Math.min(k.text[2] ?? 10, (w * 1.4) / k.text[0].length), k.text[1], { weight: 700 });
    }, { glow: !!k.glow });
  }
  out.add(bake(p.g));
  return out;
}

/** Air cooler or liquid cooler pump, sitting on the processor. hoses is the side they leave from. */
export const coolerTop = (c: Cooler, hoses: 1 | -1 = 1): THREE.Group => (c.kind === 'Liquid' ? pump(c, hoses) : airCooler(c));

/** Radiator with fans. Long side along x, fans on the +z face. Hose ends are at -x. */
export function radiatorModel(c: Cooler): THREE.Group {
  const out = new THREE.Group(), g = new THREE.Group(), L = c.radiatorMm!, W = L % 140 === 0 ? 140 : 120, n = L / W, pale = c.color === 'white', m = pale ? white : black, fin = pale ? alu : mat(0x24272b, 0.5, 0.6);
  const x0 = -L / 2, core = L - 2;
  g.add(boxes(`radtubes:${L}:${W}`, () => Array.from({ length: Math.floor((W - 14) / 9) }, (_, i) => [core, 1.6, 20, 0, -W / 2 + 11 + i * 9, 0]), fin));
  // Folded fins between the flat tubes
  g.add(mesh(geo(`radfins:${L}:${W}`, () => { const rows = Math.floor((W - 14) / 9), per = Math.floor(core / 3.2), all: THREE.BufferGeometry[] = []; for (let r = 0; r < rows - 1; r++) for (let i = 0; i < per; i++) { const b = new THREE.BoxGeometry(0.4, 7.6, 18); b.rotateZ(i % 2 ? 0.2 : -0.2); b.translate(-core / 2 + (i + 0.5) * 3.2, -W / 2 + 15.5 + r * 9, 0); all.push(b); } return mergeGeometries(all); }), fin));
  g.add(boxes(`radframe:${L}:${W}`, () => [[L + 2, 6, 27, 0, W / 2 - 3, 0], [L + 2, 6, 27, 0, -W / 2 + 3, 0]], m), box(18, W, 27, m, x0 - 8, 0, 0, 3), box(13, W, 27, m, L / 2 + 6, 0, 0, 3));
  for (const y of [-20, 20]) g.add(cyl(8.5, 5, m, 'z', x0 - 8, y, 15, 24), cyl(6.8, 12, M.steel, 'z', x0 - 8, y, 20, 24));
  const p = new Plan(`rad:${c.brand}:${L}:${pale}`);
  for (const s of [-1, 1]) { const t = p.print(`n${s}`, 0, 0, 90, 14, 0, (q) => write(q, c.brand.toUpperCase(), 45, 7, 12, pale ? '#6a7077' : '#8b9096')); t.rotation.x = -s * Math.PI / 2; t.position.set(0, s * (W / 2 + 0.2), 0); }
  g.add(p.g);
  out.add(bake(g));
  for (let i = 0; i < n; i++) { const f = fan(c.name, W, { rgb: c.rgb, color: c.color, depth: 25 }); f.position.set(x0 + W * (i + 0.5), 0, 13.5 + 12.5); out.add(f); }
  return out;
}
