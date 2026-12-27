// NVIDIA Founders Edition cards.
import type { Gpu } from '../../types.ts';
import { M, box, boxes, mat } from '../kit.ts';
import { type Area, type Pt, circle, cut, join, poly, rect } from '../shapes.ts';
import { Card, axial, spun, write } from './frame.ts';

/** RTX 50: two fans that both blow straight through, with an X in the middle. */
export function founders50(p: Gpu): Card {
  const L = p.lengthMm, big = L > 280, H = big ? 137 : 112, T = 40, mid = L / 2, cy = H / 2;
  const c = new Card('fe50', { L, H, T });
  const body = mat(0x4a4b4f, 0.36, 0.82), panel = mat(0x33353a, 0.5, 0.7), dark = mat(0x15171a, 0.55, 0.3);
  const r = big ? 58 : 46, spread = big ? 54 : 38;
  const fx = r + 5.5;
  const zone = (inset: number): Area => {
    const e = 3.4 + inset, tip = mid - 9.5 - inset * 1.4, up = tip - spread;
    const left: Pt[] = [[e, e, 15], [up, e, 12], [tip, cy, 5], [up, H - e, 12], [e, H - e, 15]];
    return join(poly(left), poly(left.map(([x, y, k]): Pt => [L - x, y, k]).reverse()));
  };
  const wedge = (): Area => {
    const w = spread + 1, t: Pt[] = [[mid - w - 1, H + 1], [mid + w + 1, H + 1], [mid + 3, cy + 10, 7], [mid - 3, cy + 10, 7]];
    return join(poly(t), poly(t.map(([x, y, k]): Pt => [x, H - y, k]).reverse()));
  };
  c.panel('body', () => cut(rect(0, 0, L, H, 17), zone(0), wedge()), 0, T, body, 1.4);
  c.panel('wedge', () => cut(wedge(), rect(-1, -9, L + 1, 1.6), rect(-1, H - 1.6, L + 1, H + 9)), 0.7, T - 0.9, panel, 0.6);
  // Face around each fan
  const fans: [number, number][] = [[fx, cy], [L - fx, cy]];
  c.panel('face', () => cut(zone(-0.4), ...fans.map(([x, y]) => circle(x, y, r + 1.4, 96))), T - 6, T - 1.6, dark, 0.7);
  c.panel('lip', () => cut(join(...fans.map(([x, y]) => circle(x, y, r + 2.8, 96))), ...fans.map(([x, y]) => circle(x, y, r + 0.6, 96))), T - 5, T - 0.8, mat(0x101113, 0.35, 0.4), 0.5);
  const black = mat(0x15161a, 0.42, 0.65);
  for (const s of [0, 1]) c.heatsink(s ? mid + 12 : 4, s ? L - 4 : mid - 12, 1.8, T - 16, { y0: 5, y1: H - 5, pitch: 2.5, m: black, pipes: 0 });
  c.add(box(L - 20, H - 14, 1, M.rubber, mid, cy, T - 17));
  const blade = mat(0x2b2d32, 0.42, 0.25, { side: 2 });
  fans.forEach(([x, y], i) => {
    const f = axial(r - 0.6, { blades: 7, sweep: i ? 0.95 : -0.95, hub: 0.345, chord: 0.86, blade, depth: 13, hubMaterial: mat(0x1b1c20, 0.35, 0.6), cap: { key: 'fe', draw: (g) => { spun(g, '#8d9198', '#2b2d32'); g.fillStyle = 'rgba(22,24,28,.62)'; g.fillRect(-1, -1, 2, 2); } } });
    f.position.set(x, y, T - 3.6);
    c.add(f);
  });
  // Outer edge: long slots, the slanted power socket and the lit name
  c.edge('recess', () => rect(mid - spread + 4, 6, mid + spread - 4, T - 6, 2), H - 1.7, H - 1.2, panel, 0);
  c.add(boxes(`fe50slots:${L}`, () => [T * 0.36, T * 0.64].map((z) => [big ? 56 : 42, 1.2, 3.2, mid - (big ? 14 : 12), H - 1.3, z]), M.rubber));
  c.add(box(24, 3, 15, M.rubber, mid + (big ? 34 : 23), H - 2, T / 2, 1));
  c.power(p, mid + (big ? 34 : 23), T / 2, H - 13);
  c.edgeText('GEFORCE RTX', L - (big ? 48 : 41), T / 2, big ? 62 : 50, big ? 9 : 7.5, H + 0.2, { color: '#d9dde2', glow: 0.55, weight: 500 });
  c.back('name', -0.12, (g) => write(g, p.chip.replace('GeForce ', ''), mid - (big ? 22 : 15), cy + (big ? 38 : 31), big ? 9 : 7.5, '#b9bcc2', { turn: big ? -50 : -55, weight: 400 }));
  c.board(mid + 42, H - 12, T / 2 - 4, Math.min(48, mid - 42));
  c.bracket(p, mat(0x3a3d42, 0.45, 0.75), { vents: false });
  return c;
}
