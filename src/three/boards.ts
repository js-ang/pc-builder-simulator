// Motherboards, one look per product line and generation.
// All positions are millimetres from the board's top corner at the rear: x to the right, y down.
import * as THREE from 'three';
import type { BoardSize, Motherboard } from '../types.ts';
import { cog, dragon, falcon, flame, shield, stamp, type Art } from './gpu/art.ts';
import { rogEye, tufMark } from './gpu/asus.ts';
import { write } from './gpu/frame.ts';
import { Plan, type Ctx, type Quad } from './plan.ts';
import { M, RGB, box, cyl, mat, rotor } from './kit.ts';
import { type Pt, bake, circle, cut, join, poly } from './shapes.ts';


export const BOARD_MM: Record<BoardSize, [w: number, h: number]> = { 'E-ATX': [277, 305], ATX: [244, 305], 'Micro-ATX': [244, 244], 'Mini-ITX': [170, 170] };
/** Socket centre and first graphics slot, measured from the board's top corner at the rear. */
export const SOCKET_AT = { x: 92, y: -82 };
export const SLOT_Y = -163;
export const ramSlotX = (slots: number, i: number) => 152 + i * (slots > 2 ? 9.5 : 10);
/** Drive places: the first above the graphics slot, the rest in pairs between the lower slots. */
export function m2At(f: BoardSize, i: number): [x: number, y: number, z: number] {
  if (f === 'Mini-ITX') return [98, -141, 6 + i * 7];
  const row = [-143, -181, -204, -242, -265, -204][i] ?? -204;
  if (f === 'Micro-ATX' && i > 2) return [98, -204, 6 + (i - 2) * 6];
  return i > 4 ? [98, row, 12] : [i ? 98 : 92, row, 6];
}

/** How a line of boards looks. Colours are 0xRRGGBB, or CSS text where something is printed. */
interface Look {
  pcb?: string; trace?: string;
  /** Prints on the circuit board itself. */
  silk?: (g: Ctx, w: number, h: number, b: Motherboard) => void;
  metal: THREE.MeshStandardMaterial; second?: THREE.MeshStandardMaterial; accent?: THREE.MeshStandardMaterial;
  ink?: string;
  /** Cover over the rear sockets: shape and what is printed on it. */
  io?: 'full' | 'angled' | 'wide' | 'half' | 'none';
  ioText?: [text: string, color: string, size?: number]; ioMark?: [Art, string, number?]; ioDraw?: (g: Ctx) => void; ioLight?: THREE.MeshStandardMaterial; ioGlow?: boolean; ioMetal?: THREE.MeshStandardMaterial;
  /** Coolers around the processor. */
  vrm?: 'blocks' | 'fins' | 'slant' | 'plain' | 'waves' | 'small' | 'single';
  /** Covers over the drives. */
  m2?: 'all' | 'first' | 'slab' | 'none'; m2Text?: string; m2Draw?: (g: Ctx, w: number, h: number) => void; m2Metal?: THREE.MeshStandardMaterial;
  chip?: 'square' | 'cut' | 'slant' | 'hex' | 'round' | 'small' | 'none'; chipMark?: [Art, string, number?]; chipText?: [text: string, color: string, size?: number]; chipDraw?: (g: Ctx) => void; chipFan?: boolean; chipGlow?: boolean; chipMetal?: THREE.MeshStandardMaterial;
  edge?: THREE.MeshStandardMaterial; slots?: 'steel' | 'dark' | 'white'; ram?: 'dark' | 'white' | 'grey' | 'steel';
}

const blackMetal = mat(0x2b2e32, 0.42, 0.65), greyMetal = mat(0x5a6067, 0.4, 0.75), silver = mat(0xaeb4ba, 0.34, 0.8), white = mat(0xc2c6ca, 0.45, 0.25), dark = mat(0x1c1e21, 0.55, 0.3), gunmetal = mat(0x41464c, 0.36, 0.8);
const lit = (c: number, i = 1.1) => mat(0x111111, 0.4, 0, { emissive: c, emissiveIntensity: i });
/** Bundles of thin copper lines, always the same for the same board size. */
function traces(g: Ctx, w: number, h: number, color: string): void {
  let seed = 11;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.strokeStyle = g.fillStyle = color;
  g.lineWidth = 0.35;
  for (let b = 0; b < 60; b++) {
    const x = next() * w, y = next() * h, len = 14 + next() * 56, bend = 6 + next() * 16, n = 3 + Math.floor(next() * 8), across = next() > 0.5, dir = next() > 0.5 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const o = i * 1.3;
      g.beginPath();
      if (across) { g.moveTo(x, y + o); g.lineTo(x + len, y + o); g.lineTo(x + len + bend, y + o + bend * dir); g.lineTo(x + len * 1.6 + bend, y + o + bend * dir); }
      else { g.moveTo(x + o, y); g.lineTo(x + o, y + len); g.lineTo(x + o + bend * dir, y + len + bend); g.lineTo(x + o + bend * dir, y + len * 1.6 + bend); }
      g.stroke();
      g.beginPath(); g.arc(across ? x : x + o, across ? y + o : y, 0.6, 0, 7); g.fill();
    }
  }
}
/** Small printed names next to sockets, plus the outlines printed around parts. */
function silkscreen(g: Ctx, w: number, h: number, color: string, b: Motherboard): void {
  g.strokeStyle = color; g.lineWidth = 0.3;
  let seed = 5;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) { const x = 20 + next() * (w - 40), y = 110 + next() * (h - 116); g.strokeRect(x, y, 2 + next() * 5, 1.4 + next() * 2); }
  write(g, b.name.replace(/^\S+ /, '').toUpperCase(), 98, 156.3, 3.8, color, { weight: 700 });
  write(g, b.memoryType, 185, 8, 4, color, { weight: 700 });
  write(g, 'PCIE_X16', 160, 163, 2.6, color); write(g, 'CPU_FAN', 128, 8, 2.4, color); write(g, 'ATX_PWR', w - 16, 96, 2.4, color, { turn: 90 });
}
const stripes = (color: string, gap: number, wide: number, x0: number, y0: number, x1: number, y1: number, slope = -1) => (g: Ctx): void => {
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); g.strokeStyle = color; g.lineWidth = wide;
  for (let i = -(y1 - y0); i < x1 - x0 + (y1 - y0); i += gap) { g.beginPath(); g.moveTo(x0 + i, slope < 0 ? y1 : y0); g.lineTo(x0 + i + (y1 - y0), slope < 0 ? y0 : y1); g.stroke(); }
  g.restore();
};

/** Socket of the right kind, with its frame and lever. */
function socket(p: Plan, kind: string): void {
  const { x } = SOCKET_AT, y = -SOCKET_AT.y, am4 = kind === 'AM4', lga = kind.startsWith('LGA');
  const [w, h] = lga ? [40, 48] : [42, 42];
  p.solid('sock', () => p.area(`${x - 29},${y - 33},2 ${x + 29},${y - 33},2 ${x + 29},${y + 33},2 ${x - 29},${y + 33},2`), 1.6, 4.6, M.plastic, 0.4);
  if (!am4) {
    p.solid('sockframe', () => cut(p.area(`${x - 26},${y - 34},3 ${x + 26},${y - 34},3 ${x + 26},${y + 34},3 ${x - 26},${y + 34},3`), p.area(`${x - w / 2},${y - h / 2},2 ${x + w / 2},${y - h / 2},2 ${x + w / 2},${y + h / 2},2 ${x - w / 2},${y + h / 2},2`)), 4.8, 7, mat(0x9299a0, 0.36, 0.9), 0.4);
    for (const [i, s] of [-1, 1].entries()) p.solid(`sockscrew${i}`, () => join(circle(x - 18, SOCKET_AT.y + s * 30, 3, 20), circle(x + 18, SOCKET_AT.y + s * 30, 3, 20)), 7, 8.6, M.darkSteel, 0.4);
  }
  p.many('pins', () => Array.from({ length: 18 * 20 }, (_, i) => [0.9, 0.9, 0.6, x + ((i % 18) - 8.5) * 2, SOCKET_AT.y + (Math.floor(i / 18) - 9.5) * (lga ? 2.2 : 2), 5]), M.gold);
  p.g.add(cyl(0.9, am4 ? 52 : 60, M.steel, 'y', x + (am4 ? 26 : 30.5), SOCKET_AT.y, 5.6), cyl(0.9, 9, M.steel, 'x', x + (am4 ? 22 : 27), SOCKET_AT.y + (am4 ? -26 : -30), 5.6));
  // Plastic brackets or screw posts for the cooler
  if (!lga) for (const s of [-1, 1]) p.solid(`bracket${s}`, () => join(p.area(`${x - 34},${y + s * 41 - 4},2 ${x + 34},${y + s * 41 - 4},2 ${x + 34},${y + s * 41 + 4},2 ${x - 34},${y + s * 41 + 4},2`), circle(x - 32, -(y + s * 41), 5.4, 24), circle(x + 32, -(y + s * 41), 5.4, 24)), 1.6, 7, M.plastic, 0.8);
  else p.solid('posts', () => cut(join(...[-1, 1].flatMap((a) => [-1, 1].map((b) => circle(x + a * 39, SOCKET_AT.y + b * 39, 4.4, 24)))), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => circle(x + a * 39, SOCKET_AT.y + b * 39, 2, 16)))), 1.6, 2, M.steel, 0);
}

const VRM_LEFT = '39,30 56,30 56,122 39,122', VRM_TOP = '60,5 128,5 128,25 60,25', VRM_JOINED = '39,5 128,5 128,25 66,25 56,35 56,122 39,122';
const IO: Record<string, string> = {
  full: '1,4,2 37,4,2 37,128,2 1,128,2', angled: '1,4,2 38,4 38,50 30,64 30,112 22,128 1,128,2', wide: '1,4,2 38,4 38,30 46,42 46,96 38,108 38,132 1,132,2', half: '18,4,2 37,4,2 37,128,2 18,128,2',
};
const CHIP: Record<string, string> = {
  square: '172,218,3 230,218,3 230,274,3 172,274,3', cut: '180,214 230,214 236,222 236,264 226,276 172,276 168,270 168,226', slant: '186,212 236,212 236,262 220,278 164,278 164,236', hex: '184,214 220,214 236,232 236,260 220,278 184,278 168,260 168,232',
  round: '172,218,16 230,218,16 230,274,16 172,274,16', small: '184,230,2 220,230,2 220,264,2 184,264,2',
};

function build(b: Motherboard, k: Look): THREE.Group {
  const [w, h] = BOARD_MM[b.formFactor], itx = b.formFactor === 'Mini-ITX', atx = !itx && b.formFactor !== 'Micro-ATX';
  const p = new Plan(`board:${b.id}`), pcb = k.pcb ?? '#17191c', ink = k.ink ?? '#8b9096', light = parseInt(pcb.slice(1, 3), 16) > 120;
  const metal = k.metal, second = k.second ?? metal;
  // Circuit board with its screw holes
  const spots: [number, number][] = itx ? [[6.4, 10.2], [163.6, 33], [6.4, 165], [163.6, 165]] : [[6.4, 33], [6.4, 165.1], [163.8, 10.2], [163.8, 165.1], [w - 8, 10.2], [w - 8, 165.1], ...(atx ? [[6.4, 288], [163.8, 288], [w - 8, 288]] as [number, number][] : [[6.4, 238], [163.8, 238], [w - 8, 238]] as [number, number][])];
  p.solid('pcb', () => cut(p.area(`0,0,2 ${w},0,2 ${w},${h},2 0,${h},2`), ...spots.map(([x, y]) => circle(x, -y, 2, 16))), 0, 1.6, mat(light ? 0xb9bdc1 : 0x17191c, 0.6, 0.1), 0);
  p.print('face', w / 2, h / 2, w, h, 1.68, (g) => {
    g.fillStyle = pcb; g.fillRect(0, 0, w, h);
    traces(g, w, h, k.trace ?? (light ? '#a4a9ae' : '#24272b'));
    k.silk?.(g, w, h, b);
    silkscreen(g, w, h, light ? '#6a6f75' : ink, b);
    for (const [x, y] of spots) { g.fillStyle = '#9ba1a7'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); }
  }, { scale: 4, solid: true });
  socket(p, b.socket);
  // Chokes and capacitors of the power stage
  const choke = mat(0x34373b, 0.5, 0.5), can = k.pcb && light ? silver : mat(0x8d949b, 0.35, 0.8);
  p.many('chokes', () => [...Array.from({ length: 9 }, (_, i): Quad => [6.4, 8, 7, 59.4, -33 - i * 9.6, 5]), ...Array.from({ length: 6 }, (_, i): Quad => [8, 6, 7, 70 + i * 9.6, -30, 5])], choke);
  const cans = new THREE.Group();
  for (let i = 0; i < 6; i++) cans.add(cyl(2.7, 7, can, 'z', 124 + (i % 2) * 7, -38 - Math.floor(i / 2) * 9, 5, 16));
  for (let i = 0; i < 5; i++) cans.add(cyl(2.7, 7, can, 'z', 70 + i * 9, -132, 5, 16));
  if (!itx) for (let i = 0; i < 6; i++) cans.add(cyl(2.5, 7, M.gold, 'z', 13 + (i % 2) * 7, -h + 42 + Math.floor(i / 2) * 8, 5, 16));
  if (!itx) cans.add(cyl(10, 3, M.steel, 'z', 28, atx ? -196 : -188, 4, 32));
  p.g.add(cans);
  // Memory slots with latches
  const ramM = k.ram === 'white' ? white : k.ram === 'grey' ? mat(0x6a7077, 0.5, 0.2) : k.ram === 'steel' ? greyMetal : mat(0x25282c, 0.6, 0.1);
  for (let i = 0; i < b.memorySlots; i++) {
    const x = ramSlotX(b.memorySlots, i);
    p.g.add(box(6.5, 134, 6, i % 2 || k.ram ? ramM : M.plastic, x, SOCKET_AT.y, 4.6, 0.5), box(1.8, 128, 6.4, M.rubber, x, SOCKET_AT.y, 4.7), box(6.6, 6, 14, M.plastic, x, SOCKET_AT.y + 70, 7.5, 1), box(6.6, 5, 7, M.plastic, x, SOCKET_AT.y - 69.5, 5, 1));
  }
  // Power sockets, fan and light headers, USB sockets along the edge
  const plug = (x: number, y: number, cols: number, rows: number, id: string): void => {
    const pw = cols * 4.4 + 1.6, ph = rows * 4.4 + 1.6;
    p.solid(id, () => cut(p.area(`${x - pw / 2},${y - ph / 2},0.8 ${x + pw / 2},${y - ph / 2},0.8 ${x + pw / 2},${y + ph / 2},0.8 ${x - pw / 2},${y + ph / 2},0.8`), ...Array.from({ length: cols * rows }, (_, i) => { const cx = x + ((i % cols) - (cols - 1) / 2) * 4.4, cy = y + (Math.floor(i / cols) - (rows - 1) / 2) * 4.4; return p.area(`${cx - 1.7},${cy - 1.7} ${cx + 1.7},${cy - 1.7} ${cx + 1.7},${cy + 1.7} ${cx - 1.7},${cy + 1.7}`); })), 3, 13, M.plastic, 0.3);
    p.solid(`${id}b`, () => p.area(`${x - pw / 2},${y - ph / 2} ${x + pw / 2},${y - ph / 2} ${x + pw / 2},${y + ph / 2} ${x - pw / 2},${y + ph / 2}`), 1.6, 3.4, M.plastic, 0);
  };
  plug(itx ? w - 6 : Math.min(w - 7, 236), itx ? 76 : 96, 2, 12, 'atx');
  plug(itx ? 144 : 40, itx ? 5 : 7.4, 4, 2, 'eps');
  if (!itx && !['small', 'single'].includes(k.vrm ?? '')) plug(62, 7.4, 4, 2, 'eps2');
  const heads: Quad[] = [];
  for (const [x, y, n] of (itx ? [[136, 12, 4], [150, 164, 5]] : [[134, 5, 4], [146, 5, 4], [w - 5, 30, 4], [w - 5, 50, 4], [60, h - 6, 5], [84, h - 6, 5], [108, h - 6, 5], [200, h - 6, 4]]) as [number, number, number][]) heads.push([n * 2.6, 5.4, 5.6, x, -y, 4.4]);
  p.many('heads', () => heads, light ? white : mat(0x2f3338, 0.7, 0));
  p.many('headpins', () => heads.flatMap(([len,, , x, y]) => Array.from({ length: Math.round(len / 2.6) }, (_, i): Quad => [0.7, 0.7, 7, x - len / 2 + 1.3 + i * 2.6, y, 5.4])), M.gold);
  if (!itx) p.many('front', () => Array.from({ length: 18 }, (_, i): Quad => [0.7, 0.7, 8, w - 38 + (i % 9) * 2.6, -h + 5 + Math.floor(i / 9) * 2.6, 5]), M.gold);
  p.g.add(box(9, 21, 9, M.plastic, itx ? w - 6 : w - 6, itx ? -118 : -142, 6, 0.6));
  // Expansion slots: the first is wrapped in steel on most boards
  const steel = k.slots === 'white' ? white : k.slots === 'dark' ? greyMetal : M.steel;
  (itx ? [SLOT_Y] : atx ? [SLOT_Y, SLOT_Y - 61, SLOT_Y - 122] : [SLOT_Y, SLOT_Y - 61]).forEach((y, i) => {
    const long = i ? 89 : 89;
    p.g.add(box(long, 7.4, 9.5, i ? M.plastic : steel, 98, y, 6.3, 0.5), box(long - 4, 1.8, 10, M.rubber, 98, y, 6.4), box(1.6, 7.6, 10, i ? M.plastic : steel, 70, y, 6.4), box(9, 6, 13, M.plastic, 147, y, 8, 1));
  });
  // SATA sockets, laid flat at the board's edge
  const pairs = Math.ceil(b.sataPorts / 2);
  for (let i = 0; i < pairs; i++) { const y = itx ? -h + 12 + i * 17 : -h + 30 + i * 16; p.g.add(box(13, 14.5, 14, M.plastic, w - 5.5, y, 8.6, 0.6), box(2, 11, 2, M.rubber, w + 0.6, y, 5.6), box(2, 11, 2, M.rubber, w + 0.6, y, 11.6)); }
  // Chips and many small parts
  p.many('chips', () => (itx ? [[9, 9, 1.4, 24, -148, 2.4]] : [[11, 11, 1.4, 26, -h + 70, 2.4], [8, 8, 1.4, 26, -h + 92, 2.4], [6, 9, 1.4, 168, -h + 14, 2.4], [7, 7, 1.4, 46, -h + 16, 2.4], [14, 9, 1.4, 150, -174, 2.4]]) as Quad[], mat(0x0d0e10, 0.45, 0.1));
  p.many('bits', () => Array.from({ length: itx ? 40 : 110 }, (_, i): Quad => { const x = 22 + ((i * 53) % (w - 44)), y = -128 - ((i * 37.7) % Math.max(20, h - 134)); return i % 3 ? [1.6, 0.9, 0.9, x, y, 2] : [2.4, 1.6, 1.2, x, y, 2.1]; }), can);
  // Rear sockets
  p.many('io', () => ([[16, 13, 14, 5, -18, 9], [16, 13, 14, 5, -34, 9], [18, 16, 15, 5, -52, 9], [16, 13, 14, 5, -70, 9], [18, 17, 14, 5, -88, 9], [12, 14, 26, 3, -106, 14], [14, 14, 22, 4, -121, 12]]) as Quad[], M.steel);
  p.many('iohole', () => ([-18, -34, -52, -70, -88, -121] as number[]).flatMap((y): Quad[] => [[1, 10, 4, -3.4, y, 6], [1, 10, 4, -3.4, y, 12]]), M.rubber);
  p.g.add(cyl(3, 10, M.gold, 'x', -3, -102, 8, 12), cyl(3, 10, M.gold, 'x', -3, -110, 8, 12));

  // Rear cover
  const io = k.io ?? 'full';
  if (io !== 'none') {
    const m = k.ioMetal ?? second;
    p.solid('cover', () => p.area(IO[io]!), io === 'half' ? 2 : 24, 34, m, 1.6);
    if (io !== 'half') p.solid('coverwall', () => p.area(io === 'wide' ? '34,4 38,4 38,132 34,132' : io === 'angled' ? '26,112 30,112 30,64 38,50 38,4 34,4 34,48 26,62' : '33,4 37,4 37,128 33,128'), 2, 25, m, 0.4);
    if (k.ioLight) p.solid('coverlight', () => (io === 'angled' ? p.line('5,10 5,122', 2.4) : p.line('4.5,8 4.5,124', 2.4)), 33.6, 34.4, k.ioLight, 0.1);
    if (k.ioDraw && io !== 'half') p.print('ioart', 19, 68, 36, 128, 34.15, k.ioDraw);
    if (k.ioText) p.print('iotext', io === 'half' ? 27 : 21, k.ioMark ? 68 : k.ioDraw ? 54 : 66, 16, 96, 34.2, (g) => write(g, k.ioText![0], 8, 48, k.ioText![2] ?? 13, k.ioText![1], { turn: -90, weight: 800 }), { glow: !!k.ioGlow });
    if (k.ioMark) { const s = k.ioMark[2] ?? 12; p.print('iomark', 19, 16, s * 2.4, s * 2.4, 34.25, (g) => stamp(g, k.ioMark![0], s * 1.2, s * 1.2, s, k.ioMark![1], 0), { glow: !!k.ioGlow }); }
  }
  // Coolers over the power stage
  const v = k.vrm ?? 'plain', tall = 27;
  if (v === 'small' || v === 'single') {
    p.solid('vrml', () => p.area('40,36,1 55,36,1 55,116,1 40,116,1'), 3, 9, metal, 0.4);
    p.solid('vrmlf', () => join(...Array.from({ length: 4 }, (_, i) => p.area(`${40.5 + i * 4},36 ${42.5 + i * 4},36 ${42.5 + i * 4},116 ${40.5 + i * 4},116`))), 9, 20, metal, 0.4);
    if (v === 'small') p.solid('vrmt', () => p.area('66,6,1 124,6,1 124,22,1 66,22,1'), 3, 18, metal, 0.8);
  } else {
    const joined = v !== 'fins', shape = joined ? [VRM_JOINED] : [VRM_LEFT, VRM_TOP];
    p.solid('vrmbase', () => p.area(...shape), 3, tall - 8, metal, 0.6);
    p.solid('vrm', () => {
      const all = p.area(...shape);
      if (v === 'blocks') return cut(all, ...Array.from({ length: 7 }, (_, i) => p.line(`36,${40 + i * 13} 60,${40 + i * 13}`, 1.8)), ...Array.from({ length: 6 }, (_, i) => p.line(`${62 + i * 13},2 ${62 + i * 13},30`, 1.8)), p.line('47.5,34 47.5,126', 1.6), p.line('64,15 130,15', 1.6));
      if (v === 'fins') return cut(all, ...Array.from({ length: 22 }, (_, i) => p.line(`36,${32 + i * 4.2} 60,${32 + i * 4.2}`, 2)), ...Array.from({ length: 16 }, (_, i) => p.line(`${62 + i * 4.2},2 ${62 + i * 4.2},30`, 2)));
      if (v === 'slant') return cut(all, ...Array.from({ length: 6 }, (_, i) => p.line(`34,${58 + i * 13} 62,${44 + i * 13}`, 2)), ...Array.from({ length: 5 }, (_, i) => p.line(`${66 + i * 13},30 ${80 + i * 13},0`, 2)));
      if (v === 'waves') return cut(all, ...Array.from({ length: 3 }, (_, i) => p.line(`${43 + i * 4.6},126 ${43 + i * 4.6},${36 - i * 0}`, 1.2)), ...Array.from({ length: 3 }, (_, i) => p.line(`66,${9 + i * 5} 130,${9 + i * 5}`, 1.2)));
      return all;
    }, tall - 8, tall, metal, 0.8);
    if (k.accent) p.solid('vrmline', () => p.line('57,36 57,120', 1.4), 20, 22, k.accent, 0.2);
  }
  // Drive covers
  const kind = k.m2 ?? 'all', coat = k.m2Metal ?? metal;
  if (kind !== 'none') for (let i = 0; i < (kind === 'first' ? 1 : Math.min(b.m2Slots, itx ? 1 : atx ? 5 : 3)); i++) {
    const [x, y] = m2At(b.formFactor, i), long = i === 0 || itx ? 92 : kind === 'slab' ? 116 : 98, cx = i === 0 || itx ? x : x + (long - 90) / 2 - 2;
    p.solid(`m2${i}`, () => join(p.area(`${cx - long / 2},${-y - 10.4},2 ${cx + long / 2},${-y - 10.4},2 ${cx + long / 2 + (i ? 0 : 0)},${-y + 10.4},2 ${cx - long / 2},${-y + 10.4},2`)), 1.8, 4.4, coat, 0.7);
    p.print(`m2p${i}`, cx, -y, long - 4, 18, 4.5, (g) => { k.m2Draw?.(g, long - 4, 18); write(g, k.m2Text ?? 'M.2', long - 14, 9, 4.6, light || coat === silver || coat === white ? '#5a6067' : ink, { weight: 700, align: 'right' }); });
    p.g.add(cyl(2.4, 1.4, M.steel, 'z', cx + long / 2 - 5, y, 4.8, 16));
  }
  // Bare drive sockets where there is no cover
  if (kind === 'none' || kind === 'first') p.many('m2bare', () => Array.from({ length: Math.min(b.m2Slots, itx ? 1 : 5) }, (_, i): Quad => { const [x, y] = m2At(b.formFactor, i); return [6, 22, 4.4, x - 44, y, 3.8]; }).slice(kind === 'first' ? 1 : 0), M.plastic);
  // Chipset cooler
  const c = k.chip ?? 'square';
  if (!itx && c !== 'none') {
    const cm = k.chipMetal ?? second, shift = 305 - h, top = c === 'small' ? 10 : 9.4;
    p.solid('chip', () => { const a = poly(p.at(CHIP[c]!).map(([x, y, r]): Pt => [x, y + shift, r])); return k.chipFan ? cut(a, circle(200, -246 + shift, 17, 48)) : c === 'small' ? cut(a, ...Array.from({ length: 5 }, (_, i) => p.line(`${188 + i * 6},${228 - shift} ${188 + i * 6},${266 - shift}`, 1.6))) : a; }, 2, top, cm, 1);
    if (k.chipFan) {
      const fan = new THREE.Group(); fan.add(rotor(15.5, 11, 5, mat(0x2a2d31, 0.5, 0.2, { side: THREE.DoubleSide })), cyl(6, 1, M.steel, 'z', 0, 0, 3)); fan.position.set(200, -246 + shift, 5); p.g.add(fan);
      p.solid('chipbase', () => circle(200, -246 + shift, 17, 48), 2, 2.6, dark, 0);
    }
    const cy = 246 - shift;
    if (k.chipDraw) p.print('chipart', 201, cy, 64, 62, top + 0.12, k.chipDraw, { glow: !!k.chipGlow });
    if (k.chipMark && !k.chipFan) { const s = k.chipMark[2] ?? 17; p.print('chipmark', 201, cy - (k.chipText ? 7 : 0), s * 2.4, s * 2.4, top + 0.15, (g) => stamp(g, k.chipMark![0], s * 1.2, s * 1.2, s, k.chipMark![1]), { glow: !!k.chipGlow }); }
    if (k.chipText) p.print('chiptext', 201, cy + (k.chipMark ? 17 : 0), 56, 16, top + 0.18, (g) => write(g, k.chipText![0], 28, 8, k.chipText![2] ?? 8, k.chipText![1], { weight: 800 }));
  }
  if (k.edge) p.solid('edge', () => p.area(`${w - 1.4},${h - 78} ${w + 0.4},${h - 78} ${w + 0.4},${h - 12} ${w - 1.4},${h - 12}`), 0.2, 1.7, k.edge, 0);
  // Joined by material, a detailed board draws about as fast as a plain one.
  return bake(p.g);
}

// --- Looks by maker, line and generation ---
type Make = (b: Motherboard) => Look;
const has = (b: Motherboard, r: RegExp) => r.test(b.name);
const recent = (b: Motherboard) => /[XB]8[4-7]0|Z890|B860|H810/.test(b.chipset + b.name);
const middle = (b: Motherboard) => /X670|B650|A620|Z790|B760/.test(b.chipset + b.name);
const chipName = (b: Motherboard) => b.chipset.replace(/^(AMD|Intel) /, '');
const slashed = (color: string) => (g: Ctx, w: number, h: number) => { stripes(color, 9, 2.2, 0, 120, w, h)(g); };
const dotted = (g: Ctx, color: string, w: number, h: number) => { g.fillStyle = color; for (let y = 2; y < h; y += 3) for (let x = 2; x < w; x += 3) { g.beginPath(); g.arc(x, y, 0.4 + 0.7 * (x / w), 0, 7); g.fill(); } };

const prime: Make = (b) => {
  const show = recent(b) || middle(b), top = has(b, /-A |-Pro/) && show;
  return { metal: silver, second: silver, ink: '#a9afb5', silk: (g, w, h) => { stripes(show ? '#3c4147' : '#9aa0a6', show ? 26 : 5, show ? 3 : 1.6, 60, 120, w, h)(g); stripes('#9aa0a6', show ? 34 : 8, 1.4, 0, 150, w * 0.6, h)(g); },
    io: show && !has(b, /M-[AK]|H810/) ? (top ? 'wide' : 'full') : 'none', ioText: top ? ['PRIME', '#2a2d31', 17] : ['ASUS', '#6a7077', 14], vrm: has(b, /M-[AK]|H810/) ? 'single' : show ? 'slant' : 'small', m2: show ? 'all' : 'first', chip: top ? 'slant' : 'square', chipText: [top ? 'PRIME' : 'ASUS', '#5a6067', 9], chipDraw: stripes('#8b9197', 6, 0.9, 40, 0, 64, 30), ...(top ? { ioLight: RGB[2]!, chipMetal: gunmetal } : {}), slots: 'steel' };
};
const proart: Make = (b) => ({ metal: blackMetal, second: dark, ink: '#a08a5c', accent: mat(0xa88446, 0.35, 0.85), io: 'full', ioMetal: mat(0x4a4540, 0.4, 0.5), ioText: ['ProArt', '#c9a468', 15], vrm: 'waves', m2: 'slab', m2Text: 'Power Up Your Imagination', chip: 'square', slots: 'dark', chipFan: /X570/.test(b.chipset),
  chipDraw: (g) => { g.strokeStyle = '#b8965a'; g.lineWidth = 0.7; g.strokeRect(6, 6, 52, 50); for (const r of [12, 24, 36, 48]) { g.beginPath(); g.arc(6, 56, r, -Math.PI / 2, 0); g.stroke(); } g.beginPath(); g.moveTo(32, 6); g.lineTo(32, 56); g.moveTo(6, 31); g.lineTo(58, 31); g.stroke(); } });
const tuf: Make = (b) => {
  const now = recent(b), mid = middle(b), old = !now && !mid, amber = '#e39a1c', camo = (g: Ctx, w: number, h: number) => { g.fillStyle = '#2b2e32'; for (let i = 0; i < 70; i++) { const x = (i * 71) % w, y = 118 + ((i * 47) % (h - 118)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y - 5); g.lineTo(x + 20, y + 2); g.lineTo(x + 9, y + 9); g.fill(); } };
  return { metal: blackMetal, second: old ? gunmetal : dark, ink: '#80858a', silk: (g, w, h) => { camo(g, w, h); if (old) stripes('#4a4e53', 4, 1, 60, 30, 140, 150)(g); write(g, 'GET TUF GAME TOUGH', 96, 214, 6, '#4f5459', { weight: 800 }); }, io: has(b, /A520/) ? 'none' : old ? 'angled' : 'full', ioText: ['TUF GAMING', old ? '#d8dadc' : '#6e7379', 14], ioMark: old ? [tufMark, '#d8dadc', 11] : undefined, ioDraw: (g) => { g.strokeStyle = amber; g.lineWidth = 1.6; if (old) for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(5 + i * 4, 60); g.lineTo(12 + i * 4, 72); g.stroke(); } else { g.fillStyle = amber; g.fillRect(6, 104, 12, 14); g.fillStyle = '#1a1c1f'; for (let i = 0; i < 4; i++) g.fillRect(7.5, 106 + i * 3, 9, 1.4); } },
    vrm: has(b, /A520|A620/) ? 'small' : old ? 'slant' : 'blocks', m2: old || has(b, /A620/) ? 'first' : 'all', m2Text: 'TUF GAMING', chip: old ? 'cut' : 'square', chipFan: /X570/.test(b.chipset), chipMark: [tufMark, '#d8dadc', 16], chipText: old ? undefined : ['TUF GAMING', amber, 7], edge: has(b, /A520|A620/) ? undefined : lit(0xe08a2a), slots: 'dark' };
};
const strix: Make = (b) => {
  const pale = has(b, /-A |-G |Neo/), now = recent(b), old = !now && !middle(b);
  const m = pale ? (now ? white : silver) : blackMetal;
  return { pcb: pale && now ? '#c3c7cb' : '#15171a', trace: pale && now ? '#afb4b9' : '#22252a', metal: m, second: pale ? m : dark, ink: pale ? '#7d8288' : '#80858a', silk: (g, w, h) => { const c = pale && now ? '#9aa0a6' : '#3a3e44'; stripes(c, 38, 5, 20, 120, w, h)(g); stripes(c, 38, 1, 28, 120, w, h)(g); if (old) write(g, 'REPUBLIC OF GAMERS', 100, 214, 7, '#4f545a', { weight: 800, slant: 0.2 }); },
    io: 'angled', ioText: ['STRIX', pale ? '#6a7077' : '#4a4e54', 20], ioDraw: (g) => { stripes(pale ? '#8d949b' : '#3a3e44', 5, 1.4, 4, 84, 30, 122)(g); }, ioMark: [rogEye, now ? '#d070e0' : old ? '#c060d8' : '#8fd4ff', 13], ioGlow: true, ioLight: now ? RGB[1]! : undefined, vrm: now ? 'slant' : old ? 'slant' : 'waves', m2: old && !has(b, /X570/) ? 'first' : now ? 'slab' : 'all', m2Text: 'ROG STRIX', m2Draw: (g, w, h) => stripes(pale ? '#8d949b' : '#3f444a', 6, 1.2, w * 0.5, 0, w * 0.74, h)(g),
    chip: 'slant', chipMark: [rogEye, pale ? '#4a4e54' : '#c9ccd0', 18], chipDraw: stripes(pale ? '#9aa0a6' : '#33373c', 5, 1, 8, 36, 56, 60), chipFan: /X570/.test(b.chipset), edge: old ? RGB[3]! : undefined, slots: pale ? 'white' : 'dark', ram: pale && now ? 'white' : undefined };
};
const hero: Make = (b) => ({ metal: has(b, /Dark/) ? dark : blackMetal, second: has(b, /Dark/) ? dark : gunmetal, ink: '#80858a', silk: (g, w, h) => { stripes('#2b2e33', 30, 9, 20, 120, w, h)(g); }, io: 'wide', ioText: ['HERO', '#8b9096', 20], ioMark: [rogEye, has(b, /X870E/) ? '#e8505a' : '#ff6a58', 14], ioGlow: true, ioLight: RGB[0]!, ioDraw: (g) => dotted(g, 'rgba(160,166,172,0.35)', 36, 128), vrm: 'waves', m2: 'slab', m2Text: 'REPUBLIC OF GAMERS', m2Draw: (g, w, h) => dotted(g, 'rgba(150,156,162,0.25)', w, h), chip: 'cut', chipMark: [rogEye, '#d2d5d8', 20], chipDraw: (g) => dotted(g, 'rgba(160,166,172,0.3)', 64, 62), slots: 'steel' });

const dragonShield = shield(dragon);
const tomahawk: Make = (b) => {
  const now = recent(b), mid = middle(b), green = '#b6d63c', old = !now && !mid;
  return { metal: old ? mat(0x34373b, 0.5, 0.6) : blackMetal, second: dark, ink: '#8b9096', silk: (g, w, h) => { stripes('#2a2d31', 22, 8, 10, 120, w, h, 1)(g); g.strokeStyle = now ? green : '#4a4e53'; g.lineWidth = 1; g.beginPath(); g.moveTo(24, 176); g.lineTo(60, 212); g.lineTo(150, 212); g.stroke(); }, io: has(b, /Mortar/) ? 'half' : 'full', ioText: [has(b, /Mortar/) ? 'MORTAR' : 'TOMAHAWK', '#a4a9ae', 13], ioDraw: (g) => { g.strokeStyle = now ? green : '#4a4e53'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(4, 26); g.lineTo(14, 16); g.lineTo(30, 16); g.stroke(); stripes('#3a3e43', 5, 2, 4, 104, 34, 124)(g); }, vrm: old ? 'fins' : now ? 'blocks' : 'slant', m2: old ? 'first' : 'all', m2Text: 'M.2 SHIELD FROZR', chip: now ? 'cut' : 'square', chipMark: [dragonShield, '#b9bdc1', 14], chipText: ['MAG', now ? green : '#8b9096', 9], slots: 'steel', edge: old ? RGB[4]! : undefined };
};
const gamingPlus: Make = (b) => { const s = b.color === 'silver' ? silver : blackMetal, red = has(b, /B550-A/) ? '#d0d3d6' : '#c0303a'; return { metal: s, second: s === silver ? silver : dark, ink: '#8b9096', silk: (g, w, h) => { stripes('#2b2e33', 28, 12, 10, 120, w, h, 1)(g); stripes(red, 80, 1.4, 30, 130, w - 40, h - 10, 1)(g); }, io: recent(b) || middle(b) ? 'full' : 'none', ioText: ['GAMING PLUS', s === silver ? '#5a6067' : '#8b9096', 11], ioMark: [dragonShield, s === silver ? '#5a6067' : '#b9bdc1', 10], ioDraw: stripes(red, 60, 1.6, 4, 100, 34, 124), vrm: recent(b) ? 'slant' : 'plain', m2: recent(b) || b.m2Slots > 3 ? 'all' : 'first', chip: 'square', chipMark: [dragonShield, s === silver ? '#5a6067' : '#b9bdc1', 16], slots: 'steel' }; };
const msiPro: Make = (b) => { const m = b.color === 'silver' ? silver : b.color === 'white' ? white : gunmetal, small = has(b, /-E|-B$|A520/); return { pcb: b.color === 'white' ? '#c3c7cb' : '#17191c', metal: m, ink: '#8b9096', silk: (g, w, h) => { stripes(b.color === 'white' ? '#b0b5ba' : '#2c2f34', 16, 5, 10, 130, w, h)(g); }, io: small ? 'none' : recent(b) || /Z790|-S/.test(b.name) ? 'full' : 'half', ioText: ['PRO SERIES', m === gunmetal ? '#a4a9ae' : '#5a6067', 11], vrm: small ? 'single' : 'waves', m2: small ? 'none' : recent(b) ? 'all' : 'first', chip: small ? 'small' : 'square', chipText: small ? undefined : ['PRO', m === gunmetal ? '#a4a9ae' : '#5a6067', 13], chipDraw: small ? undefined : stripes(m === gunmetal ? '#565b61' : '#9aa0a6', 8, 1, 6, 42, 58, 56), slots: 'steel', ram: b.color === 'white' ? 'white' : undefined }; };
const carbon: Make = (b) => { const weave = (g: Ctx, w: number, h: number) => { g.fillStyle = '#2f3237'; for (let y = 0; y < h; y += 2) for (let x = (y / 2) % 2 ? 2 : 0; x < w; x += 4) g.fillRect(x, y, 2, 2); }; return { metal: blackMetal, second: dark, ink: '#80858a', silk: (g, w, h) => stripes('#26292d', 24, 10, 10, 120, w, h, 1)(g), io: 'wide', ioText: ['CARBON', '#b9bdc1', 15], ioDraw: (g) => weave(g, 30, 120), ioMark: [dragonShield, '#e6e8ea', 13], ioGlow: true, ioLight: RGB[0]!, vrm: recent(b) || middle(b) ? 'waves' : 'fins', m2: recent(b) || middle(b) ? 'slab' : 'all', m2Text: 'MPG CARBON', m2Draw: (g, w, h) => { weave(g, w * 0.3, h); }, chip: 'cut', chipDraw: (g) => weave(g, 64, 62), chipMark: [dragonShield, '#c9ccd0', 17], chipFan: /X570/.test(b.chipset), slots: 'steel' }; };
const edgeTi: Make = (b) => { const itx = b.formFactor === 'Mini-ITX', m = b.color === 'silver' ? silver : itx ? gunmetal : silver; return { pcb: recent(b) || has(b, /Ti/) ? '#c3c7cb' : '#1b1d20', trace: recent(b) || has(b, /Ti/) ? '#aeb3b8' : undefined, metal: m, ink: '#7d8288', silk: (g, w, h) => stripes('#8d949b', 30, 2, 10, 120, w, h, 1)(g), io: itx ? 'full' : 'wide', ioText: ['EDGE', '#5a6067', 18], ioMark: [dragonShield, m === silver ? '#4a4e54' : '#c9ccd0', 12], ioLight: itx ? undefined : RGB[2]!, vrm: 'slant', m2: itx ? 'all' : 'slab', m2Text: 'MPG EDGE', chip: 'slant', chipMark: [dragonShield, '#5a6067', 18], slots: 'white', ram: recent(b) ? 'white' : 'grey' }; };
const unify: Make = (b) => ({ metal: mat(0x232528, 0.5, 0.6), second: mat(0x1d1f22, 0.55, 0.5), ink: '#5a5f65', io: 'full', ioText: ['UNIFY', '#6a7077', 16], ioMark: [dragonShield, '#6a7077', 12], vrm: 'fins', m2: 'all', chip: 'square', chipMark: [dragonShield, '#6a7077', 17], chipFan: /X570/.test(b.chipset), slots: 'dark' });
const meg: Make = (b) => { const god = has(b, /Godlike/), gold = mat(0xa88a5a, 0.3, 0.85); return { metal: mat(0x26282b, 0.32, 0.8), second: mat(0x1b1c1f, 0.2, 0.6), accent: gold, ink: '#a08a62', silk: (g, _w, h) => { g.strokeStyle = '#6a5a3c'; g.lineWidth = 0.6; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(20 + i * 3, h); g.lineTo(20 + i * 3, 200); g.lineTo(60 + i * 3, 160); g.stroke(); } }, io: 'wide', ioText: [god ? 'GODLIKE' : 'ACE', '#c9a876', god ? 14 : 20], ioMark: [dragonShield, god ? '#ff8a5a' : '#c9a876', 14], ioGlow: god, ioLight: god ? RGB[0]! : undefined, vrm: 'fins', m2: 'slab', m2Text: 'MEG', m2Metal: mat(0x26282b, 0.32, 0.8), m2Draw: (g, w) => { g.strokeStyle = '#8a7450'; g.lineWidth = 0.7; g.strokeRect(1, 1, w - 2, 16); }, chip: 'cut', chipMark: [dragonShield, '#c9a876', 19], slots: 'dark' }; };

const aorus: Make = (b) => {
  const ice = /Ice/.test(b.name) || ['silver', 'white'].includes(b.color), now = recent(b), old = !now && !middle(b), high = has(b, /Master|Xtreme/), pro = has(b, /Pro|Ultra/), m = ice ? (now ? white : silver) : old ? gunmetal : blackMetal, orange = '#e8702a';
  return { pcb: ice ? '#c6cacd' : '#16181b', trace: ice ? '#b0b5b9' : undefined, metal: m, second: ice ? m : dark, ink: ice ? '#7d8288' : '#80858a', silk: (g, w, h) => { stripes(ice ? '#a9aeb3' : '#2a2d32', 40, 14, 0, 120, w, h)(g); if (old) stripes(orange, 90, 1.4, 20, 130, w - 40, h - 8)(g); },
    io: old && has(b, /Elite/) ? 'half' : high ? 'wide' : pro ? 'angled' : 'full', ioText: [has(b, /Xtreme/) ? 'XTREME' : has(b, /Master/) ? 'MASTER' : 'AORUS', ice ? '#6a7077' : '#9ba1a7', 17], ioMark: high || pro ? [falcon, ice ? '#5a6067' : '#e6e8ea', 13] : undefined, ioGlow: high, ioLight: high || (pro && !old) ? RGB[2]! : undefined, ioDraw: stripes(ice ? '#a0a6ac' : '#3a3e43', 7, 2.2, 4, 96, 34, 124),
    vrm: high || (old && pro) ? 'fins' : now ? 'waves' : 'slant', m2: high ? 'slab' : old && !has(b, /X570/) ? 'first' : 'all', m2Text: 'AORUS', m2Draw: (g, w, h) => stripes(ice ? '#a0a6ac' : '#3a3e43', 7, 2, 2, 0, w * 0.22, h)(g), chip: high ? 'cut' : now ? 'slant' : 'square', chipMark: [falcon, ice ? '#5a6067' : '#c9ccd0', 19], chipFan: /X570/.test(b.chipset), edge: old ? RGB[3]! : undefined, slots: ice ? 'white' : 'steel', ram: ice ? 'white' : undefined };
};
const aero: Make = (b) => ({ pcb: '#c6cacd', trace: '#b2b7bb', metal: white, second: white, ink: '#7d8288', io: 'full', ioText: ['AERO', '#7d8288', 20], ioDraw: (g) => { const c = g.createLinearGradient(0, 100, 36, 128); c.addColorStop(0, '#6fb8c8'); c.addColorStop(1, '#c89ac8'); g.fillStyle = c; g.fillRect(4, 114, 28, 5); }, vrm: 'waves', m2: 'slab', m2Text: 'CREATE', chip: 'square', chipText: ['AERO', '#7d8288', 14], chipDraw: (g) => { const c = g.createLinearGradient(0, 0, 64, 0); c.addColorStop(0, '#6fb8c8'); c.addColorStop(1, '#c89ac8'); g.fillStyle = c; g.fillRect(8, 48, 48, 3); }, slots: 'white', ram: 'white', edge: has(b, /Z790|B650/) ? undefined : RGB[2]! });
const gigabyte: Make = (b) => { // Gaming X, Eagle, UD, DS3H, D3HP, K
  const gaming = has(b, /Gaming/), eagle = has(b, /Eagle/), pale = ['silver', 'white', 'grey'].includes(b.color), m = b.color === 'grey' ? mat(0x787e85, 0.42, 0.65) : pale ? silver : gunmetal, bare = has(b, /DS3H|D3HP| K$|UD|A620M|H810/);
  return { metal: m, second: pale ? m : blackMetal, ink: '#8b9096', silk: (g, w, h) => { stripes(gaming ? '#30343a' : '#2a2d32', gaming ? 34 : 20, gaming ? 12 : 3, 0, 125, w, h, eagle ? 1 : -1)(g); if (eagle) stripes('#4c6f8a', 60, 1.4, 20, 130, w - 40, h - 8, 1)(g); }, io: bare ? 'none' : recent(b) || middle(b) ? 'full' : 'half', ioText: [gaming ? 'GAMING' : eagle ? 'EAGLE' : 'GIGABYTE', pale ? '#4a4e54' : '#a4a9ae', 14], ioDraw: stripes(pale ? '#8d949b' : '#565b61', 7, 2, 4, 100, 34, 124, eagle ? 1 : -1), vrm: has(b, / K$|A620M|H810|A520/) ? 'single' : bare ? 'small' : gaming ? 'slant' : 'plain', m2: bare && !recent(b) ? 'none' : 'first', chip: bare ? 'small' : gaming ? 'slant' : 'square', chipFan: false, chipText: bare ? undefined : [gaming ? 'GAMING X' : eagle ? 'EAGLE' : 'GIGABYTE', pale ? '#4a4e54' : '#a4a9ae', 9], chipDraw: bare ? undefined : stripes(pale ? '#8d949b' : '#565b61', 7, 1.2, 8, 46, 58, 58), slots: 'steel' };
};

const proRs: Make = (b) => { const a = has(b, /Pro-A/), bare = has(b, /HDV/), m = b.color === 'silver' || b.color === 'white' ? silver : gunmetal; return { metal: m, second: m, ink: '#a4a9ae', silk: (g, w, h) => { stripes('#8d949b', 46, 3, 20, 120, w, h)(g); stripes('#565b61', 46, 10, 34, 120, w, h)(g); }, io: bare ? 'none' : recent(b) || middle(b) ? 'full' : 'half', ioText: [a ? 'PRO-A' : 'PRO RS', '#5a6067', 15], ioDraw: stripes('#8d949b', 9, 3, 4, 96, 34, 124), vrm: bare ? 'single' : 'plain', m2: bare ? 'first' : 'all', m2Text: 'ASRock', chip: bare ? 'small' : 'square', chipText: bare ? undefined : ['ASRock', '#5a6067', 11], slots: 'steel' }; };
const steelLegend: Make = (b) => { const pale = b.color === 'white' || b.color === 'silver', camo = (g: Ctx, w: number, h: number, y0 = 110) => { for (let i = 0; i < 90; i++) { g.fillStyle = ['#8d949b', '#5a6067', '#b9bdc1'][i % 3]!; const x = (i * 67) % w, y = y0 + ((i * 43) % (h - y0)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12, y - 4); g.lineTo(x + 18, y + 3); g.lineTo(x + 7, y + 8); g.fill(); } }; return { pcb: b.color === 'white' ? '#c3c7cb' : '#1b1d20', metal: pale ? silver : greyMetal, second: pale ? (b.color === 'white' ? white : silver) : gunmetal, ink: '#8b9096', silk: (g, w, h) => camo(g, w, h), io: 'full', ioText: ['STEEL LEGEND', '#5a6067', 13], ioDraw: (g) => { g.globalAlpha = 0.35; camo(g, 36, 128, 90); }, ioLight: middle(b) || recent(b) ? RGB[2]! : undefined, vrm: recent(b) || middle(b) ? 'slant' : 'plain', m2: 'all', m2Text: 'STEEL LEGEND', chip: 'hex', chipDraw: (g) => { stamp(g, cog, 32, 31, 24, '#6a7077'); }, chipText: ['SL', '#c9ccd0', 14], chipFan: /X570/.test(b.chipset), edge: RGB[3]!, slots: 'steel', ram: b.color === 'white' ? 'white' : undefined }; };
const phantom: Make = (b) => { const nova = has(b, /Nova/), light = has(b, /Lightning/), rip = has(b, /Riptide/), c = nova ? '#b06ad8' : light ? '#d8dadc' : rip ? '#c9ccd0' : '#c8343c', m = b.color === 'silver' ? silver : blackMetal; return { metal: m, second: m === silver ? silver : gunmetal, ink: '#8b9096', silk: (g, w, h) => { stripes('#2a2d32', 30, 12, 0, 120, w, h, 1)(g); stripes(c, 64, 2, 20, 125, w - 30, h - 6, 1)(g); }, io: middle(b) || recent(b) ? (nova ? 'wide' : 'full') : 'half', ioText: [nova ? 'NOVA' : light ? 'LIGHTNING' : rip ? 'RIPTIDE' : 'PHANTOM', m === silver ? '#4a4e54' : c, 14], ioDraw: stripes(c, 12, 1.6, 4, 100, 34, 124, 1), ioLight: nova ? RGB[1]! : undefined, vrm: nova ? 'waves' : 'slant', m2: b.m2Slots > 2 ? 'all' : 'first', m2Text: 'PHANTOM GAMING', chip: nova ? 'cut' : 'slant', chipText: ['PG', m === silver ? '#4a4e54' : c, 20], chipFan: /X570/.test(b.chipset), edge: nova ? RGB[1]! : undefined, slots: 'steel' }; };
const taichi: Make = (b) => { const carrara = has(b, /Carrara/), ocf = has(b, /OCF/), brass = '#b08a55', marble = (g: Ctx, w: number, h: number) => { g.strokeStyle = 'rgba(110,115,122,0.55)'; for (let i = 0; i < 14; i++) { g.lineWidth = 0.4 + (i % 3) * 0.5; g.beginPath(); g.moveTo((i * 37) % w, 0); g.bezierCurveTo((i * 53) % w, h * 0.3, (i * 29) % w, h * 0.6, (i * 71) % w, h); g.stroke(); } }; return { pcb: carrara ? '#c9ccce' : '#17181a', trace: carrara ? '#babec1' : undefined, metal: carrara ? white : blackMetal, second: carrara ? white : gunmetal, accent: mat(0xa8804a, 0.32, 0.85), ink: carrara ? '#7d8288' : '#a08a62', silk: (g, w, h) => { if (carrara) marble(g, w, h); stamp(g, cog, 60, 230, 44, carrara ? '#b4b8bc' : '#2c2a27'); stamp(g, cog, 128, 268, 28, carrara ? '#b4b8bc' : '#2c2a27'); }, io: 'wide', ioText: [ocf ? 'OC FORMULA' : 'TAICHI', carrara ? '#6a7077' : ocf ? '#d8c03a' : brass, ocf ? 13 : 17], ioDraw: (g) => { if (carrara) marble(g, 36, 128); stamp(g, cog, 18, 112, 13, brass); }, ioMark: [cog, brass, 12], ioLight: RGB[0]!, vrm: 'waves', m2: 'slab', m2Text: 'TAICHI', m2Draw: (g, w, h) => { if (carrara) marble(g, w, h); stamp(g, cog, 12, 9, 7, brass); }, chip: 'hex', chipDraw: (g) => { if (carrara) marble(g, 64, 62); stamp(g, cog, 32, 31, 25, brass); stamp(g, cog, 32, 31, 13, carrara ? '#8d949b' : '#565b61'); }, slots: carrara ? 'white' : 'steel', edge: RGB[2]!, ram: carrara ? 'white' : undefined }; };
const liveMixer: Make = (b) => ({ metal: b.color === 'silver' ? silver : gunmetal, second: mat(0x3c4046, 0.5, 0.4), ink: '#a4a9ae', silk: (g, w, h) => { const c = ['#c86a2a', '#6a4aa0', '#3a8a98', '#c8a03a']; for (let i = 0; i < 26; i++) { g.fillStyle = c[i % 4]!; g.save(); g.translate((i * 61) % w, 125 + ((i * 41) % (h - 130))); g.rotate(-0.6); g.fillRect(0, 0, 26, 4 + (i % 3) * 2); g.restore(); } }, io: 'full', ioText: ['LIVE MIXER', '#d8dadc', 14], ioDraw: (g) => { for (const [i, c] of ['#c86a2a', '#6a4aa0', '#3a8a98'].entries()) { g.fillStyle = c; g.fillRect(6 + i * 8, 104 - i * 5, 5, 18 + i * 5); } }, vrm: 'plain', m2: 'all', m2Text: 'LIVE MIXER', chip: 'round', chipDraw: (g) => { for (const [i, c] of ['#c86a2a', '#6a4aa0', '#3a8a98', '#c8a03a'].entries()) { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(32, 31, 10 + i * 4, i, i + 3.4); g.stroke(); } }, slots: 'steel' });
const colorful: Make = (b) => { const cvn = has(b, /CVN/); return { pcb: '#c6cacd', trace: '#b4b8bc', metal: white, ink: '#7d8288', silk: (g, w, h) => stripes(cvn ? '#8fb4d0' : '#c8a0d0', 40, 3, 10, 120, w, h, 1)(g), io: 'full', ioText: [cvn ? 'CVN' : 'iGame', '#5a7f9c', 18], ioLight: cvn ? undefined : RGB[1]!, ioDraw: stripes(cvn ? '#8fb4d0' : '#c8a0d0', 8, 2, 4, 98, 34, 124, 1), vrm: 'slant', m2: 'all', m2Text: cvn ? 'GAMING FROZEN' : 'ULTRA', chip: 'slant', chipMark: cvn ? undefined : [flame, '#8a90a8', 17], chipText: cvn ? ['CVN', '#5a7f9c', 16] : undefined, slots: 'white', ram: 'white' }; };
const biostar: Make = (b) => ({ metal: b.color === 'silver' ? silver : gunmetal, ink: '#8b9096', silk: slashed('#2c2f34'), io: b.color === 'silver' ? 'full' : 'none', ioText: ['BIOSTAR', '#5a6067', 13], vrm: b.color === 'silver' ? 'plain' : 'single', m2: b.color === 'silver' ? 'all' : 'none', chip: b.color === 'silver' ? 'square' : 'small', chipText: b.color === 'silver' ? ['SILVER', '#5a6067', 10] : undefined });
const nzxt: Make = (b) => { const m = b.color === 'white' ? mat(0xc9ccd0, 0.6, 0.05) : mat(0x2a2c30, 0.65, 0.1); return { pcb: b.color === 'white' ? '#c3c7cb' : '#17191c', metal: m, ink: '#7d8288', io: 'full', ioText: ['NZXT', b.color === 'white' ? '#7d8288' : '#8b9096', 16], vrm: 'plain', m2: 'slab', m2Text: '', chip: 'square', chipText: [chipName(b), b.color === 'white' ? '#7d8288' : '#8b9096', 12], slots: 'dark', ram: b.color === 'white' ? 'white' : undefined }; };
const plain: Make = (b) => ({ metal: ['white', 'silver'].includes(b.color) ? silver : gunmetal, ink: '#8b9096', ioText: [b.brand, '#8b9096', 13], chipText: [chipName(b), '#8b9096', 11] });

const LOOKS: Record<string, [RegExp, Make, string][]> = {
  ASUS: [[/ROG Strix/, strix, 'strix'], [/ROG/, hero, 'hero'], [/TUF/, tuf, 'tuf'], [/ProArt/, proart, 'proart'], [/Prime/, prime, 'prime']],
  MSI: [[/MAG/, tomahawk, 'mag'], [/Unify/, unify, 'unify'], [/MEG/, meg, 'meg'], [/Carbon/, carbon, 'carbon'], [/Edge/, edgeTi, 'edge'], [/Gaming Plus|-A Pro/, gamingPlus, 'gaming-plus'], [/Pro/, msiPro, 'pro']],
  Gigabyte: [[/Aorus/, aorus, 'aorus'], [/Aero/, aero, 'aero'], [/./, gigabyte, 'gigabyte']],
  ASRock: [[/Steel Legend/, steelLegend, 'steel-legend'], [/Taichi/, taichi, 'taichi'], [/LiveMixer/, liveMixer, 'livemixer'], [/Phantom|PG|Riptide|Lightning|Nova/, phantom, 'phantom'], [/./, proRs, 'pro-rs']],
  Colorful: [[/./, colorful, 'colorful']], Biostar: [[/./, biostar, 'biostar']], NZXT: [[/./, nzxt, 'nzxt']],
};
/** Name of the look a board uses, or null when it falls back to the plain one. */
export const boardLook = (b: Motherboard): string | null => LOOKS[b.brand]?.find(([r]) => r.test(b.name))?.[2] ?? null;
/** Motherboard in XY, facing +z. Origin is the top corner at the rear of the case. */
export const boardModel = (b: Motherboard): THREE.Group => build(b, (LOOKS[b.brand]?.find(([r]) => r.test(b.name))?.[1] ?? plain)(b));
