// Builds a graphics card from a short description. Positions are percentages read off a photo:
// x from the port bracket (0) to the far end (100), y from the outer edge (0) to the slot (100).
// On the back plate the photo has the slot contacts at the top, so y runs from the slot (0) to the outer edge (100).
import * as THREE from 'three';
import type { Gpu } from '../../types.ts';
import { mat } from '../kit.ts';
import { type Area, type Pt, band, circle, cut, join, keep, poly, rect } from '../shapes.ts';
import { Card, axial, spun, write } from './frame.ts';

type Ctx = CanvasRenderingContext2D;
/** Corners as "x,y x,y,r ...", where r rounds a corner in millimetres. */
export type Corners = string;
/** A colour. Prefix "m" for bare metal, "s" for satin metal, "g" for gloss, "*" for light, "~" for clear plastic; no prefix is painted plastic. */
export type Paint = string;
export type Print = [text: string, x: number, y: number, size: number, color: string, o?: { turn?: number; slant?: number; weight?: number; align?: CanvasTextAlign }];
export interface Piece { at: Corners | Corners[]; m: Paint; up?: number; over?: boolean; rim?: number }
export interface Cap { bg?: string; spun?: [light: string, dark: string]; text?: string; color?: string; size?: number; draw?: (g: Ctx) => void; key?: string; ring?: string }
export interface Look {
  /** Height in millimetres from slot to outer edge. */
  h?: number;
  shell: Paint;
  outline?: Corners;
  round?: number;
  /** How far the front shroud reaches back, in millimetres. */
  deep?: number;
  /** Closed sides: the shroud wraps the long edge down to the back plate. */
  closed?: boolean;
  pieces?: Piece[];
  /** Grooves: lines of a given width in millimetres. */
  grooves?: { at: Corners[]; w: number; m?: Paint }[];
  ribs?: { at: Corners; angle: number; pitch: number; m: Paint };
  prints?: Print[];
  lines?: { at: Corners[]; w: number; color: string }[];
  draw?: (g: Ctx, L: number, H: number) => void;
  fans: {
    /** Fans on the front, when some sit on the back. */ n?: number; /** Centre of a fan on the back, in percent. */ rear?: number; /** Ring around the fan on the back. */ rearRim?: Paint;
    x?: number[]; y?: number; r?: number | number[]; blades?: number; sweep?: number; hub?: number; chord?: number;
    m?: string; ring?: boolean; same?: boolean; cap?: Cap; mid?: Cap; hubm?: Paint;
    rim?: { m: Paint; w: number; up?: number };
  };
  edge?: { text?: string; x: number; w: number; h?: number; color?: string; glow?: number }[];
  edgeLight?: { from: number; to: number; m: Paint };
  plugAt?: number;
  back?: {
    m: Paint; windows?: Corners[]; slats?: { angle: number; pitch: number; bar?: number }; pieces?: Piece[]; prints?: Print[];
    clamp?: [x: number, y: number] | null; clampm?: Paint; lines?: { at: Corners[]; w: number; color: string }[]; grooves?: { at: Corners[]; w: number }[]; draw?: (g: Ctx, L: number, H: number) => void; outline?: Corners;
  };
  end?: { m: Paint; w: number };
  sink?: Paint;
  bracket?: Paint;
}

const NAMED: Record<string, number> = {
  black: 0x1b1d20, ink: 0x101113, dark: 0x2f3237, grey: 0x4a4d52, mid: 0x6b6f75, silver: 0x8f949a, light: 0xa9aeb3, white: 0xb9bdc1,
  red: 0xb01e26, blue: 0x1d56c4, green: 0x5e9a1c, gold: 0xa88446, copper: 0x9a5f3e, pink: 0xc87a98, teal: 0x2a8f92, purple: 0x5c3a8c, yellow: 0xc9a11f, orange: 0xc4591c,
};
const colour = (s: string): number => NAMED[s] ?? parseInt(s, 16);
/** Dark paints lose their shape on screen, so they are drawn a little lighter than they are. */
const lift = (c: number): number => { const v = [c >> 16, (c >> 8) & 255, c & 255], top = Math.max(...v), f = top < 110 ? 1.55 - (top / 110) * 0.55 : 1; return v.reduce((a, x) => (a << 8) | Math.min(255, Math.round(x * f)), 0); };
export function paint(p: Paint): THREE.MeshStandardMaterial {
  const k = p[0]!, c = colour('ms*~g'.includes(k) && !(p in NAMED) ? p.slice(1).replace(/^:/, '') : p);
  if (p in NAMED) return mat(lift(c), 0.6, 0.2);
  if (k === 'm') return mat(c, 0.38, 0.8);
  if (k === 's') return mat(lift(c), 0.52, 0.4);
  if (k === 'g') return mat(c, 0.16, 0.2);
  if (k === '*') return mat(c, 0.4, 0, { emissive: c, emissiveIntensity: 0.75 });
  if (k === '~') return mat(c, 0.12, 0.1, { transparent: true, opacity: 0.45 });
  return mat(lift(c), 0.6, 0.2);
}

function capOf(c: Cap | undefined): { key: string; draw: (g: Ctx) => void } | undefined {
  if (!c) return undefined;
  const key = c.key ?? JSON.stringify([c.bg, c.spun, c.text, c.color, c.size, c.ring]);
  return { key, draw: (g) => {
    if (c.spun) spun(g, c.spun[0], c.spun[1]); else { g.fillStyle = c.bg ?? '#1a1c1f'; g.fillRect(-1, -1, 2, 2); }
    if (c.ring) { g.strokeStyle = c.ring; g.lineWidth = 0.06; g.beginPath(); g.arc(0, 0, 0.84, 0, 7); g.stroke(); }
    if (c.text) write(g, c.text, 0, 0.02, c.size ?? 0.5, c.color ?? '#b9bdc1', { weight: 700 });
    c.draw?.(g);
  } };
}

export function styled(p: Gpu, design: string, k: Look): Card {
  const L = p.lengthMm, H = k.h ?? 130, T = Math.max(37, p.slots * 20.3 - 3.5);
  // Shared designs name the right family of chip.
  const family = p.chip.includes('Arc') ? 'ARC' : p.chip.includes('Radeon') ? 'RADEON' : 'GEFORCE RTX', say = (t: string): string => (t === 'GEFORCE RTX' || t === 'RADEON' ? family : t);
  const c = new Card(design + family[0], { L, H, T });
  const parse = (s: Corners, back = false): Pt[] => s.trim().split(/\s+/).map((t) => { const [x, y, r = 0] = t.split(',').map(Number); return [(x! / 100) * L, back ? (y! / 100) * H : H - (y! / 100) * H, r]; });
  const area = (s: Corners | Corners[], back = false): Area => join(...(Array.isArray(s) ? s : [s]).map((t) => poly(parse(t, back))));
  const flat = (s: Corners, back = false): [number, number][] => parse(s, back).map(([x, y]) => [x, y]);
  const n = k.fans.n ?? Math.min(3, p.fans), endW = k.end?.w ?? 0;

  // Fans
  const xs = k.fans.x && k.fans.x.length === n ? k.fans.x.map((x) => (x / 100) * L) : Array.from({ length: n }, (_, i) => 3 + (L - endW - 6) * ((i + 0.5) / n));
  const cy = H - ((k.fans.y ?? 50) / 100) * H;
  const near = n > 1 ? Math.min(...xs.slice(1).map((x, i) => x - xs[i]!)) : L - 12;
  const most = Math.min(near / 2 - 1.4, H / 2 - 4, xs[0]! - 3, L - endW - xs.at(-1)! - 3);
  const wanted = k.fans.r ?? 48;
  const rs = xs.map((_, i) => Math.min(Array.isArray(wanted) ? wanted[i] ?? wanted[0]! : wanted, n === 1 ? H / 2 - 5 : most));
  const holes = (e: number): Area[] => xs.map((x, i) => circle(x, cy, rs[i]! + e, 96));

  // Shroud
  const deep = Math.min(k.deep ?? 18, T - 14);
  const shape = (): Area => cut(k.outline ? area(k.outline) : rect(0, 0, L, H, k.round ?? 4), ...(endW ? [rect(L - endW, -20, L + 20, H + 20)] : []));
  c.panel('shell', () => cut(shape(), ...holes(0.8)), T - deep, T - 1.8, paint(k.shell), 1.3);
  if (k.closed) c.panel('wrap', () => cut(shape(), rect(4, 4, L - endW - 4, H - 4)), 1.9, T - deep + 0.6, paint(k.shell), 0.6);
  else c.panel('skirt', () => cut(shape(), rect(5, 5, L - endW - 5, H - 5)), Math.max(T - deep - 9, 8), T - deep + 0.6, paint(k.shell), 0.9);
  (k.pieces ?? []).forEach((q, i) => c.panel(`piece${i}`, () => {
    const a = keep(area(q.at), shape());
    return q.over ? a : cut(a, ...holes(q.rim ?? 2));
  }, T - 2.4, T - 1.8 + (q.up ?? 1), paint(q.m), Math.min(0.5, (q.up ?? 1) * 0.4)));
  if (k.ribs) { const b = k.ribs; c.panel('ribs', () => cut(keep(keep(area(b.at), shape()), stripes(L, H, b.angle, b.pitch, b.pitch * 0.5)), ...holes(3)), T - 2.2, T - 0.9, paint(b.m), 0); }
  (k.grooves ?? []).forEach((q, i) => c.panel(`groove${i}`, () => cut(keep(join(...q.at.map((s) => band(flat(s), q.w))), shape()), ...holes(1.5)), T - 2, T - 1.55, paint(q.m ?? 'ink'), 0));
  if (k.prints?.length || k.lines?.length || k.draw) c.front('print', T + 0.25, (g) => {
    for (const l of k.lines ?? []) for (const s of l.at) { g.strokeStyle = l.color; g.lineWidth = l.w; g.beginPath(); s.trim().split(/\s+/).forEach((t, i) => { const [x, y] = t.split(',').map(Number); if (i) g.lineTo((x! / 100) * L, (y! / 100) * H); else g.moveTo((x! / 100) * L, (y! / 100) * H); }); g.stroke(); }
    k.draw?.(g, L, H);
    // Printed only on the shroud, never across the fan openings.
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < xs.length; i++) { g.beginPath(); g.arc(xs[i]!, H - cy, rs[i]! + 1.2, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over';
    for (const [t, x, y, size, color, o] of k.prints ?? []) write(g, say(t), (x / 100) * L, (y / 100) * H, size, color, o); });
  if (k.end) c.panel('end', () => cut(k.outline ? area(k.outline) : rect(0, 0, L, H, k.round ?? 4), rect(-20, -20, L - endW + 0.3, H + 20)), 2, T - 1, paint(k.end.m), 0.8);

  // Outer edge: a flat lip that carries the lit name
  const z = T - deep / 2 - 2;
  for (const e of k.edge ?? []) if (e.text) c.edgeText(say(e.text), (e.x / 100) * L, z, Math.min(e.w, L * 0.7), e.h ?? 9, H + 0.3, { color: e.color ?? '#f2f4f6', glow: e.glow ?? 0.5, weight: 700 });
  if (k.edgeLight) { const e = k.edgeLight; c.edge('light', () => rect((e.from / 100) * L, z - 3, (e.to / 100) * L, z + 3, 1), H - 1, H + 0.7, paint(e.m), 0.3); }

  // Inside
  const white = p.color === 'white';
  c.heatsink(6, L - endW - 5, 7, Math.max(T - 17, 14), { y1: H - 4, m: k.sink ? paint(k.sink) : mat(0x74787d, 0.5, 0.75) });
  // The circuit board stops where the openings in the back plate begin, so air and light pass through.
  const first = Math.min(100, ...(k.back?.windows ?? []).flatMap((w) => w.trim().split(/\s+/).map((t) => Number(t.split(',')[0]))).filter((x) => x > 52));
  const boardEnd = Math.min(L - endW - 6, Math.max(165, L * 0.74), Math.max(150, (first / 100) * L - 2));
  c.board(boardEnd, Math.min(H - 6, 122));
  c.power(p, ((k.plugAt ?? 64) / 100) * L, 13, H - 12);

  const rearX = k.fans.rear ? (k.fans.rear / 100) * L : p.fans > 3 ? xs.at(-1)! : 0, rearR = Math.min(rs.at(-1)!, H / 2 - 9);
  const f = k.fans, blade = mat(colour(f.m ?? (white ? 'white' : 'black')), 0.5, 0.12, { side: 2 }), sweep = f.sweep ?? 0.9;
  xs.forEach((x, i) => {
    const r = rs[i]!, middle = n === 3 && i === 1, turnAround = !f.same && (n === 3 ? middle : i === 1);
    const cap = capOf(middle && f.mid ? f.mid : f.cap ?? { bg: '#1a1c1f' })!;
    const fan = axial(r, { blades: f.blades ?? 9, sweep: turnAround ? sweep : -sweep, hub: f.hub ?? 0.32, chord: (f.chord ?? 0.8) + 0.12, blade, depth: 11, ...(f.ring === false ? {} : { ring: blade }), hubMaterial: f.hubm ? paint(f.hubm) : blade, cap });
    fan.position.set(x, cy, T - 3.4);
    c.add(fan);
    if (f.rim) { const m = f.rim; c.panel(`rim${i}`, () => cut(circle(x, cy, r + 0.8 + m.w, 96), circle(x, cy, r + 0.8, 96)), T - 2.4, T - 1.2 + (m.up ?? 0.6), paint(m.m), 0.3); }
  });
  if (rearX) {
    const r = rearR, x = rearX;
    const fan = axial(r, { blades: f.blades ?? 9, sweep, hub: f.hub ?? 0.32, chord: 0.8, blade, ring: blade, depth: 8, ...(f.hubm ? { hubMaterial: paint(f.hubm) } : {}), cap: capOf(f.cap ?? {})! });
    fan.rotation.x = Math.PI;
    fan.position.set(x, cy, 0.8);
    c.add(fan);
    if (f.rearRim) c.panel('rearRim', () => cut(circle(x, cy, r + 6, 96), circle(x, cy, r + 1.2, 96)), -1, 0.4, paint(f.rearRim), 0.3);
  }

  // Back plate
  const b = k.back ?? { m: k.shell };
  const shapeB = (): Area => cut(b.outline ? area(b.outline, true) : k.outline ? shape() : rect(0, 1, L - endW, H - 0.6, k.round ?? 3));
  const cl = b.clamp === null || rearX && !b.clamp ? null : [((b.clamp?.[0] ?? 31) / 100) * L, ((b.clamp?.[1] ?? 47) / 100) * H] as const;
  const open = (): Area => (b.windows?.length ? area(b.windows, true) : []);
  const rear = rearX ? [circle(rearX, cy, rearR + 1.2, 96)] : [];
  const box = cl ? [rect(cl[0] - 16.5, cl[1] - 16.5, cl[0] + 16.5, cl[1] + 16.5)] : [];
  c.panel('plate', () => {
    const base = cut(shapeB(), open(), ...box, ...rear);
    return b.slats && b.windows?.length ? join(base, keep(open(), stripes(L, H, b.slats.angle, b.slats.pitch, b.slats.bar ?? b.slats.pitch * 0.42))) : base;
  }, 0, 1.8, paint(b.m), 0.45);
  (b.pieces ?? []).forEach((q, i) => c.panel(`bpiece${i}`, () => cut(keep(area(q.at, true), shapeB()), open(), ...box, ...rear), -(q.up ?? 0.7), 0.2, paint(q.m), 0.25));
  (b.grooves ?? []).forEach((q, i) => c.panel(`bgroove${i}`, () => cut(keep(join(...q.at.map((s) => band(flat(s, true), q.w))), shapeB()), open(), ...box, ...rear), -0.12, 0.1, paint('ink'), 0));
  if (b.prints?.length || b.lines?.length || b.draw) c.back('print', -((b.pieces ?? []).reduce((a, q) => Math.max(a, q.up ?? 0.7), 0) + 0.25), (g) => {
    for (const l of b.lines ?? []) for (const s of l.at) { g.strokeStyle = l.color; g.lineWidth = l.w; g.beginPath(); flat(s, true).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
    b.draw?.(g, L, H);
    for (const [t, x, y, size, color, o] of b.prints ?? []) write(g, say(t), (x / 100) * L, (y / 100) * H, size, color, o);
  });
  if (cl) c.clamp(cl[0], cl[1], b.clampm ? paint(b.clampm) : mat(0x85817b, 0.3, 0.9), 0.92);
  c.screws([[7, 8], [L * 0.45, 7], [boardEnd - 8, 8], [7, H - 9], [boardEnd - 8, H - 10]], 0, -1, undefined, 1.8);
  c.bracket(p, k.bracket ? paint(k.bracket) : undefined);
  return c;
}

/** Parallel bars that fill the card's area at an angle. */
function stripes(L: number, H: number, angle: number, pitch: number, width: number): Area {
  const a = (angle * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a), reach = Math.hypot(L, H) / 2 + 5, n = Math.ceil(reach / pitch);
  return join(...Array.from({ length: n * 2 + 1 }, (_, i) => {
    const o = (i - n) * pitch, x = L / 2 - dy * o, y = H / 2 + dx * o;
    return band([[x - dx * reach, y - dy * reach], [x + dx * reach, y + dy * reach]], width);
  }));
}

export interface Design { name: RegExp; chip?: RegExp; fits?: (p: Gpu) => boolean; key: string; look: Look }
/** Slanted bars side by side, such as the light strips on many cards. */
export const slashes = (x: number, y0: number, y1: number, w: number, step: number, n: number, lean: number): Corners[] =>
  Array.from({ length: n }, (_, i) => `${x + i * step},${y1} ${x + i * step + w},${y1} ${x + i * step + w + lean},${y0} ${x + i * step + lean},${y0}`);
export const block = (x0: number, y0: number, x1: number, y1: number, r = 0): Corners => `${x0},${y0},${r} ${x1},${y0},${r} ${x1},${y1},${r} ${x0},${y1},${r}`;
