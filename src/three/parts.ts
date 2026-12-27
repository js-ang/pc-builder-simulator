// One builder per kind of part. Sizes come from the parts files.
import * as THREE from 'three';
import type { Fan, Gpu } from '../types.ts';
import { fan } from './fans.ts';
import { realCard } from './gpu/index.ts';
import { M, body, box, boxes, cyl, fins, geo, label, mat, mesh, plate, rotor } from './kit.ts';

/**
 * Graphics card as it sits in a case: length along +x from the rear bracket, height along +z
 * from the slot, thickness down from y = 0, fans facing down.
 */
export function gpuModel(p: Gpu): THREE.Group {
  const g = new THREE.Group();
  const real = realCard(p);
  if (real) return g.add(real);
  const L = p.lengthMm, T = Math.max(36, p.slots * 20.3 - 4), H = L > 300 ? 140 : L > 230 ? 126 : 118;
  const shell = body(p.color);
  const trim = shell === M.white ? M.silver : mat(0x3a424b, 0.4, 0.7);
  // Shroud with fan openings, facing down
  // A fourth fan sits on the back plate and blows through the far end of the card.
  const below = Math.min(3, p.fans);
  const span = (L - 14) / below;
  const r = Math.min(H - 14, span - 5) / 2;
  const at = Array.from({ length: below }, (_, i) => 7 + span * (i + 0.5) - L / 2);
  const shroud = mesh(plate(`gpu${below}:${r.toFixed(1)}`, L - 4, H, T - 9, at.map((x) => [x, 0, r]), 9), shell, L / 2 + 2, -7, H / 2 + 4);
  shroud.rotation.x = Math.PI / 2;
  g.add(shroud);
  g.add(fins(L - 16, T - 24, H - 10, 'x', 3.4, M.fins, L / 2 + 2, -14 - (T - 24) / 2, H / 2 + 4));
  for (const x of at) {
    const fan = new THREE.Group();
    const blades = rotor(r - 1.5, 11, 9, mat(shell === M.white ? 0xd4dade : 0x262c33, 0.5, 0.1, { side: THREE.DoubleSide }));
    fan.add(blades, cyl(r * 0.2, 1, M.steel, 'z', 0, 0, 5));
    fan.rotation.x = Math.PI / 2;
    fan.position.set(L / 2 + 2 + x, -T + 5, H / 2 + 4);
    g.add(fan);
    g.add(mesh(geo(`gring:${r.toFixed(1)}`, () => new THREE.TorusGeometry(r + 0.6, 1.1, 8, 60)), trim, L / 2 + 2 + x, -T + 2, H / 2 + 4));
    g.children.at(-1)!.rotation.x = Math.PI / 2;
  }
  // Circuit board, back plate, slot contacts and bracket
  g.add(box(L * 0.8, 1.6, H - 8, mat(0x14251f, 0.7, 0.1), L * 0.4 + 4, -5, H / 2 + 4), box(L - 6, 2, H - 2, trim, L / 2 + 3, -1, H / 2 + 4, 0.8));
  g.add(box(84, 1.6, 9, M.gold, 92, -5, 0.5));
  g.add(box(1.4, T, 112, M.steel, 0, -T / 2, 60));
  g.add(boxes('ports', () => [22, 44, 66, 88].map((z) => [3, 6, 16, -1, -8, z]), M.rubber));
  // Lit name on the long edge that shows through the side window
  const text = label(p.chip, Math.min(120, L * 0.5), 13, shell === M.white ? { color: '#2b333b', weight: 700 } : { color: '#ffffff', glow: 1.25, weight: 700 });
  text.position.set(L * 0.5, -T / 2 + 2, H + 4.4);
  g.add(text);
  const maker = p.name.split(/ (?=GeForce|Radeon|Arc )/)[0]!;
  const back = label(`${maker}\n${p.chip}`, Math.min(150, L * 0.45), 40, { color: shell === M.white ? '#4a535c' : '#b7c2cc', weight: 700 });
  back.rotation.x = -Math.PI / 2;
  back.position.set(p.fans > 3 ? L * 0.34 : L / 2, 0.2, H / 2 + 4);
  g.add(back);
  if (p.fans > 3) {
    const fan = new THREE.Group();
    fan.add(cyl(r, 1, M.rubber, 'z', 0, 0, 0, 48), rotor(r - 1.5, 11, 5, mat(0x3a424b, 0.5, 0.1, { side: THREE.DoubleSide })), cyl(r * 0.2, 1, M.steel, 'z', 0, 0, 4));
    fan.add(mesh(geo(`gring:${r.toFixed(1)}`, () => new THREE.TorusGeometry(r + 0.6, 1.1, 8, 60)), M.steel, 0, 0, 2));
    fan.rotation.x = -Math.PI / 2;
    fan.position.set(L / 2 + 2 + at.at(-1)!, 0.6, H / 2 + 4);
    g.add(fan);
  }
  // Power sockets
  const plugX = L * 0.68;
  if (p.connectors.pcie16) g.add(box(21, 8, 6, M.rubber, plugX, -9, H + 4));
  for (let i = 0; i < p.connectors.pcie8; i++) g.add(box(19, 8, 6, M.rubber, plugX - i * 21, -9, H + 4));
  for (let i = 0; i < (p.connectors.pcie6 ?? 0); i++) g.add(box(14, 8, 6, M.rubber, plugX - p.connectors.pcie8 * 21 - i * 16, -9, H + 4));
  return g;
}

export const caseFan = (f: Fan) => fan(f.name, f.sizeMm, { rgb: f.rgb, color: f.color });
