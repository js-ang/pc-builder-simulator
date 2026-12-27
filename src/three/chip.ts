// Processors: the lid shape, edges and underside follow each socket.
import * as THREE from 'three';
import type { Cpu } from '../types.ts';
import { write } from './gpu/frame.ts';
import { M, mat } from './kit.ts';
import { Plan, type Quad } from './plan.ts';
import { type Area, bake, circle, cut, join, poly, rect } from './shapes.ts';

const lid = mat(0xb4b9be, 0.3, 0.92), edge = mat(0x9aa0a6, 0.36, 0.9), part = mat(0x9a8d6a, 0.45, 0.4), dark = mat(0x15171a, 0.5, 0.1);

/** Lid of an AM5 processor, with its cut-outs all around. */
const am5 = (): Area => cut(rect(-19, -19, 19, 19, 1.4), ...([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([x, y]) => (x ? rect(x * 19 - 3.6, -6, x * 19 + 3.6, 6, 1) : rect(-6, y * 19 - 3.6, 6, y * 19 + 3.6, 1))),
  ...[-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [circle(x * 19, y * 12.8, 2, 20), circle(x * 12.8, y * 19, 2, 20)])));

/** Processor, lying in XY with the metal lid towards +z. */
export function cpuModel(c: Cpu): THREE.Group {
  const p = new Plan(`cpu:${c.id}`), kind = c.socket, intel = kind.startsWith('LGA'), [w, h] = intel ? [37.5, 45] : [40, 40], new1851 = kind === 'LGA1851';
  const board = intel ? mat(new1851 ? 0x1f4a3a : 0x2a5a40, 0.55, 0.1) : mat(kind === 'AM4' ? 0x1f4a34 : 0x23503c, 0.55, 0.1);
  p.solid('board', () => (intel ? cut(rect(-w / 2, -h / 2, w / 2, h / 2, 0.8), ...[-1, 1].flatMap((s) => [rect(s * (w / 2) - 1, 11, s * (w / 2) + 1, 13.4), rect(s * (w / 2) - 1, -13.4, s * (w / 2) + 1, -11)])) : rect(-w / 2, -h / 2, w / 2, h / 2, 0.8)), 0, 1.3, board, 0.1);
  // Gold corner that shows which way round it goes in
  p.solid('corner', () => { const x = -w / 2, y = -h / 2; return poly([[x + 0.8, y + 0.8], [x + 3.6, y + 0.8], [x + 0.8, y + 3.6]]); }, 1.2, 1.45, M.gold, 0);
  let top = 4;
  if (kind === 'AM5') {
    p.solid('lid', am5, 1.6, 4, lid, 0.5);
    p.many('caps', () => [-1, 1].flatMap((s) => [-4, -2.4, -0.8, 0.8, 2.4, 4].flatMap((i): Quad[] => [[1, 1.7, 0.8, i, s * 17.6, 1.7], [1.7, 1, 0.8, s * 17.6, i, 1.7]])), part);
  } else if (intel) {
    // A wide foot with ears for the socket's clamp, then the raised face
    p.solid('foot', () => join(rect(-15.4, -19.6, 15.4, 19.6, 1.2), rect(-17.6, -9.5, 17.6, 9.5, 1.4), ...(new1851 ? [rect(-17.6, 12, 17.6, 17, 1)] : [])), 1.3, 2.6, edge, 0.4);
    p.solid('lid', () => (new1851 ? cut(rect(-14.6, -18.6, 14.6, 18.6, 1.6), rect(-16, -2, -13.6, 2, 0.6), rect(13.6, -2, 16, 2, 0.6)) : rect(-14.4, -18.4, 14.4, 18.4, 2)), 2.4, 4.4, lid, 0.6); top = 4.4;
    p.many('caps', () => Array.from({ length: 12 }, (_, i): Quad => [0.9, 1.5, 0.7, (i % 6) * 2 - 5, i < 6 ? 21.1 : -21.1, 1.6]), part);
  } else p.solid('lid', () => rect(-18.7, -18.7, 18.7, 18.7, 1.6), 1.3, 4, lid, 0.7);
  // Laser marking on the lid
  const [a, b] = intel ? [27, 34] : [28, 28], model = c.name.replace(/^(AMD|Intel) /, '');
  p.print('mark', 0, 0, a, b, top + 0.05, (g) => {
    const ink = '#4c5359', mid = a / 2;
    if (intel) {
      write(g, 'intel', mid, 5, 6, ink, { weight: 700 });
      const [family, ...rest] = model.includes('Ultra') ? [model.replace(/ \d{3}\w*.*$/, ''), /\d{3}\w*.*$/.exec(model)![0]] : [model.split('-')[0]!, model.split('-')[1]!];
      write(g, family!.toUpperCase(), mid, 12.4, 3.4, ink, { weight: 600 }); write(g, rest.join(' '), mid, 17.4, 5, ink, { weight: 800 }); write(g, `${c.baseGHz} GHz`, mid, 22.4, 2.8, ink);
    } else {
      write(g, 'AMD', mid - 2, 4, 4.4, ink, { weight: 800 }); g.strokeStyle = ink; g.lineWidth = 0.9; g.beginPath(); g.moveTo(mid + 5, 2); g.lineTo(mid + 8, 2); g.lineTo(mid + 8, 5.4); g.stroke();
      const tier = model.replace(/ (\d{4}\w*)$/, ''), number = /\d{4}\w*$/.exec(model)?.[0] ?? '';
      write(g, 'RYZEN', mid, 10.4, 5.6, ink, { weight: 800 }); write(g, `${tier.replace('Ryzen ', '')}   ${number}`, mid, 16, 3.8, ink, { weight: 700 }); write(g, `${c.cores} cores  ${c.threads} threads`, mid, 20.2, 2.1, ink);
    }
    // Square code that machines read
    g.fillStyle = ink; const s = intel ? 6 : 4.6, x0 = intel ? mid - 3 : 2, y0 = b - s - 1; for (let i = 0; i < 100; i++) if ((i * 37 + ((i * i) % 11)) % 5 < 3 || i % 10 === 0 || i > 89) g.fillRect(x0 + ((i % 10) * s) / 10, y0 + (Math.floor(i / 10) * s) / 10, s / 10, s / 10);
  }, { scale: 26 });
  // Underside: pins on AM4, flat gold pads on the others, small parts in the middle
  if (kind === 'AM4') p.many('pins', () => Array.from({ length: 39 * 39 }, (_, i) => [i % 39, Math.floor(i / 39)] as const).filter(([x, y]) => !(Math.abs(x - 19) < 6 && Math.abs(y - 19) < 6) && !((x < 2 || x > 36) && (y < 2 || y > 36))).map(([x, y]): Quad => [0.45, 0.45, 2.2, (x - 19) * 1, (y - 19) * 1, -1.1]), M.gold);
  else p.many('pads', () => { const nx = intel ? 22 : 26, ny = intel ? 28 : 26, sx = (w - 3) / nx, sy = (h - 3) / ny; return Array.from({ length: nx * ny }, (_, i) => [i % nx, Math.floor(i / nx)] as const).filter(([x, y]) => !(Math.abs(x - (nx - 1) / 2) < nx * 0.2 && Math.abs(y - (ny - 1) / 2) < ny * 0.17)).map(([x, y]): Quad => [sx * 0.66, sy * 0.66, 0.16, (x - (nx - 1) / 2) * sx, (y - (ny - 1) / 2) * sy, -0.04]); }, M.gold);
  if (kind !== 'AM4') p.many('underparts', () => Array.from({ length: 30 }, (_, i): Quad => [0.8, 1.5, 0.7, ((i % 6) - 2.5) * 2, (Math.floor(i / 6) - 2) * 2.2, -0.35]), dark);
  return bake(p.g);
}
