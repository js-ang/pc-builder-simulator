// One builder per kind of part. Sizes come from the parts files.
import * as THREE from 'three';
import type { BoardSize, Cooler, Cpu, Fan, Gpu, Motherboard, Psu, Ram, Storage } from '../types.ts';
import { M, RGB, body, box, boxes, circuit, cyl, fanModel, fins, geo, label, mat, mesh, plate, rotor } from './kit.ts';

/** Brand and product line, such as "ASUS ROG Strix" or "Colorful iGame". */
const lineOf = (p: { name: string; brand: string }): string => {
  const words = p.name.split(' ');
  const line = words.findIndex((w) => /^(ROG|TUF|iGame|CVN|Aorus|MAG|MPG|MEG)$/i.test(w));
  return line > 0 ? words.slice(0, line + 1).join(' ') : p.brand;
};

export const BOARD_MM: Record<BoardSize, [w: number, h: number]> = { 'E-ATX': [277, 305], ATX: [244, 305], 'Micro-ATX': [244, 244], 'Mini-ITX': [170, 170] };
/** Socket centre and first graphics slot, measured from the board's top corner at the rear. */
export const SOCKET_AT = { x: 92, y: -82 };
export const SLOT_Y = -163;
export const ramSlotX = (slots: number, i: number) => 152 + i * (slots > 2 ? 9.5 : 10);
export function m2At(f: BoardSize, i: number): [x: number, y: number, z: number] {
  if (f === 'Mini-ITX') return [98, -141, 6 + i * 7];
  return i === 0 ? [92, -143, 6] : f === 'Micro-ATX' ? [118, -186 - (i - 1) * 24, 6] : [112, -192 - (i - 1) * 32, 6];
}

/** Processor, lying in XY with the metal lid towards +z. */
export function cpuModel(c: Cpu): THREE.Group {
  const g = new THREE.Group();
  const intel = c.socket.startsWith('LGA');
  const [w, h] = intel ? [37.5, 45] : [40, 40];
  g.add(box(w, h, 1.4, mat(0x1f5a43, 0.6, 0.1), 0, 0, 0.7));
  if (c.socket === 'AM5') {
    // AM5 lids have cut-outs around the edge with small parts between them.
    g.add(box(32, 32, 2.6, M.steel, 0, 0, 2.7, 0.8));
    for (const s of [-1, 1]) for (const p of [-10, 10]) {
      g.add(box(8, 5, 2.6, M.steel, p, s * 17, 2.7, 0.6), box(5, 8, 2.6, M.steel, s * 17, p, 2.7, 0.6));
    }
    g.add(boxes('am5caps', () => [-1, 1].flatMap((s) => [-3, -1, 1, 3].flatMap((i) => [[1.2, 2, 0.9, i, s * 18, 1.8], [2, 1.2, 0.9, s * 18, i, 1.8]] as [number, number, number, number, number, number][])), M.gold));
  } else if (intel) {
    g.add(box(w - 1.5, h - 7, 1.2, M.steel, 0, 0, 2, 0.5), box(28.5, h - 9, 1.8, M.steel, 0, 0, 3.2, 0.7));
  } else g.add(box(37, 37, 2.8, M.steel, 0, 0, 2.7, 1));
  const [first, ...rest] = c.name.split(' ');
  const text = label(`${first}\n${rest.join(' ')}\n${c.cores} cores`, 25, 13, { color: '#4a535c', weight: 500 });
  text.position.z = intel ? 4.15 : 4.05;
  g.add(text);
  // Contacts on the underside
  g.add(boxes(`pads:${w}`, () => Array.from({ length: 15 * 17 }, (_, i) => [1.1, 1.1, 0.3, ((i % 15) - 7) * 2.3, (Math.floor(i / 15) - 8) * 2.3, -0.1]), M.gold));
  return g;
}

/** Motherboard in XY, facing +z. Origin is the top corner at the rear of the case. */
export function boardModel(b: Motherboard): THREE.Group {
  const g = new THREE.Group();
  const [w, h] = BOARD_MM[b.formFactor];
  const light = b.color === 'white' || b.color === 'silver';
  const sink = light ? M.silver : mat(0x59636e, 0.4, 0.65);
  const pcb = light ? mat(0xcfd5da, 0.6, 0.1) : M.pcb;
  const { x: sx, y: sy } = SOCKET_AT;
  const face = mesh(new THREE.PlaneGeometry(w, h), circuit(light ? '#cfd5da' : '#232c36', light ? '#b4bcc4' : '#36434f', w, h), w / 2, -h / 2, 1.7);
  face.castShadow = false;
  g.add(face, box(w, h, 1.6, pcb, w / 2, -h / 2, 0.8));
  // Socket
  const intel = b.socket.startsWith('LGA');
  g.add(box(58, 66, 4, M.darkSteel, sx, sy, 3.6, 1.5), box(intel ? 40 : 42, intel ? 47 : 42, 1, M.plastic, sx, sy, 5.8));
  g.add(boxes(`pins:${intel}`, () => Array.from({ length: 256 }, (_, i) => [1, 1, 0.6, ((i % 16) - 7.5) * 2.2, (Math.floor(i / 16) - 7.5) * 2.2, 0]), M.gold));
  g.children.at(-1)!.position.set(sx, sy, 6.5);
  g.add(cyl(1.2, 56, M.steel, 'y', sx + 32, sy, 5));
  // Power stage heatsinks and rear connector cover
  g.add(box(26, 108, 34, sink, 17, -64, 18.6, 3), box(20, 96, 22, sink, 45, -62, 12.6, 2), fins(18, 92, 5, 'y', 6, sink, 45, -62, 25));
  g.add(box(82, 18, 22, sink, sx, -16, 12.6, 2), fins(78, 16, 5, 'x', 6, sink, sx, -16, 25));
  g.add(boxes('io', () => [[14, 34, 22, 3, -30, 12], [14, 30, 18, 3, -66, 10], [14, 26, 26, 3, -100, 14], [14, 16, 12, 3, -126, 8]], M.steel));
  const name = label(b.chipset.replace(/^(AMD|Intel) /, ''), 44, 13, { color: light ? '#3a434c' : '#c9d3dc', weight: 700 });
  name.rotation.z = Math.PI / 2;
  name.position.set(17, -64, 35.8);
  g.add(name);
  // Memory slots
  for (let i = 0; i < b.memorySlots; i++) g.add(box(6.5, 142, 7, i % 2 ? M.plastic : mat(0x434d58, 0.6, 0.1), ramSlotX(b.memorySlots, i), sy, 5), box(7.4, 5, 11, M.steel, ramSlotX(b.memorySlots, i), sy + 71, 6));
  // Power sockets
  g.add(box(9, 52, 12, M.plastic, Math.min(w - 6, 236), -96, 7.5), box(34, 9, 12, M.plastic, 46, -5, 7.5));
  // Expansion slots
  const slots = b.formFactor === 'Mini-ITX' ? [SLOT_Y] : b.formFactor === 'Micro-ATX' ? [SLOT_Y, SLOT_Y - 61] : [SLOT_Y, SLOT_Y - 61, SLOT_Y - 122];
  slots.forEach((y, i) => g.add(box(89, 7, 10, i ? M.plastic : M.steel, 98, y, 6.5), box(85, 2, 10.6, M.rubber, 98, y, 6.5)));
  // M.2 covers
  for (let i = 0; i < b.m2Slots; i++) {
    const [x, y] = m2At(b.formFactor, i);
    if (y - 11 > -h && !(b.formFactor === 'Mini-ITX' && i)) g.add(box(i ? 104 : 88, 21, 2, sink, x, y, 2.8, 0.8));
  }
  // Chipset heatsink and SATA ports
  if (b.formFactor !== 'Mini-ITX') {
    g.add(box(56, 52, 9, sink, 200, -h + 62, 6, 2));
    const t = label(lineOf(b), 48, 12, { color: light ? '#3a434c' : '#aab6c1', weight: 700 });
    t.position.set(200, -h + 62, 10.7);
    g.add(t);
  }
  for (let i = 0; i < Math.ceil(b.sataPorts / 2); i++) g.add(box(12, 14, 14, M.plastic, w - 6, -h + (b.formFactor === 'Mini-ITX' ? 12 : 104) + i * 17, 8.6));
  // Small parts
  g.add(boxes(`caps:${b.formFactor}`, () => Array.from({ length: 42 }, (_, i) => {
    const x = 28 + ((i * 53) % (w - 40)), y = -128 - ((i * 37) % Math.max(20, h - 138));
    return [3 + (i % 3), 3 + ((i * 7) % 4), 2 + (i % 2), x, y, 2.4];
  }), light ? M.darkSteel : mat(0x7b8691, 0.45, 0.5)));
  g.add(boxes(`caps2:${b.formFactor}`, () => Array.from({ length: 10 }, (_, i) => [6, 6, 8, 60 + i * 8.4, -29, 5.6]), M.darkSteel));
  return g;
}

/** One memory stick standing on its slot: length along y, height along +z. */
export function ramStick(r: Ram): THREE.Group {
  const g = new THREE.Group();
  const h = r.rgb ? 44 : r.name.includes('LPX') || r.name.includes('Flare') ? 33 : 38;
  const shell = r.name.includes('Trident') ? M.silver : body(r.color);
  g.add(box(1.4, 133, 28, M.pcb, 0, 0, 15), box(0.9, 127, 4, M.gold, 0, 0, 2.6));
  g.add(box(7, 133.4, h - 11, shell, 0, 0, 6 + (h - 11) / 2, 1.2));
  g.add(boxes(`grooves:${h}`, () => [-48, -36, 36, 48].flatMap((y) => [[7.5, 3, h - 18, 0, y, h / 2 + 1]] as [number, number, number, number, number, number][]), M.darkSteel));
  if (r.rgb) for (let i = 0; i < 6; i++) g.add(box(5.6, 21.8, 5.4, RGB[i]!, 0, -55.3 + i * 22.1, h - 2.7, 1.6));
  else g.add(box(7.4, 128, 3, shell, 0, 0, h - 3.5, 1));
  for (const s of [-1, 1]) {
    const t = label(`${r.brand}  ${r.memoryType}-${r.speedMTs}`, 62, 9, { color: shell === M.silver ? '#2b3138' : '#dbe3ea' });
    t.rotation.set(Math.PI / 2, (s * Math.PI) / 2, 0, 'YXZ');
    t.rotation.set(0, 0, 0);
    t.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, s, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(s, 0, 0)));
    t.position.set(s * 3.95, 0, h / 2 + 2);
    g.add(t);
  }
  return g;
}

/**
 * Graphics card as it sits in a case: length along +x from the rear bracket, height along +z
 * from the slot, thickness down from y = 0, fans facing down.
 */
export function gpuModel(p: Gpu): THREE.Group {
  const g = new THREE.Group();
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

/** Air cooler or liquid cooler pump, sitting on the processor and rising along +z. */
export function coolerTop(c: Cooler): THREE.Group {
  const g = new THREE.Group();
  if (c.kind === 'Liquid') {
    const shell = c.color === 'white' ? M.white : M.black;
    g.add(cyl(33, 6, M.copper, 'z', 0, 0, 3), box(74, 74, 10, M.darkSteel, 0, 0, 11, 3), cyl(35, 34, shell, 'z', 0, 0, 32, 48));
    if (/LCD|Ryujin|Panorama|Kraken/.test(c.name)) {
      g.add(cyl(32, 2, M.rubber, 'z', 0, 0, 49.5, 48));
      const face = label(lineOf(c), 50, 26, { color: '#ffffff', glow: 1.6, weight: 600 });
      face.position.z = 51;
      g.add(face, mesh(geo('lcdring', () => new THREE.TorusGeometry(31, 1.4, 8, 64)), RGB[1]!, 0, 0, 50.4));
    } else {
      g.add(mesh(geo('pumpring', () => new THREE.TorusGeometry(30, 1.6, 8, 64)), c.rgb ? RGB[1]! : M.steel, 0, 0, 49));
      const face = label(lineOf(c), 44, 12, { color: c.color === 'white' ? '#3a434c' : '#e3e9ee' });
      face.position.z = 49.3;
      g.add(face);
    }
    return g;
  }
  const h = c.heightMm!, f = c.fanSizeMm;
  const metal = c.color === 'black' || c.color === 'grey' ? M.blackFins : M.fins;
  const pipe = c.color === 'black' ? M.darkSteel : M.copper;
  g.add(box(42, 42, 9, M.copper, 0, 0, 4.5, 1), box(90, 18, 5, M.darkSteel, 0, 0, 11, 1));
  if (h < 75) {
    // Low-profile: flat fins with the fan on top
    const deep = h - 17 - 14;
    g.add(fins(f, f, deep, 'x', 2.6, metal, 0, 0, 14 + deep / 2));
    for (const y of [-24, -8, 8, 24]) g.add(cyl(3, f * 0.95, pipe, 'x', 0, y, 11.5));
    const fan = fanModel(f, { color: c.color, rgb: c.rgb, depth: 15 });
    fan.position.z = h - 8;
    g.add(fan);
    return g;
  }
  const towers = c.fans > 1 ? [-33, 33] : [0];
  const deep = c.fans > 1 ? 40 : 50, from = 42, tall = h - 6 - from;
  for (const x of towers) {
    g.add(fins(deep, 122, tall, 'z', 2.6, metal, x, 0, from + tall / 2));
    g.add(box(deep, 122, 3, c.color === 'black' ? M.black : M.steel, x, 0, h - 4.5, 1));
    for (const y of [-42, -25, -8, 8, 25, 42]) {
      g.add(cyl(3, h - 14, pipe, 'z', x, y, 8 + (h - 14) / 2), cyl(3.6, 5, pipe, 'z', x, y, h - 1.5));
    }
  }
  g.add(box(c.fans > 1 ? 72 : 20, 92, 7, pipe, 0, 0, 11, 3));
  const name = label(lineOf(c), 58, 14, c.color === 'black' ? { bg: '#23292f', color: '#d7dfe6' } : { bg: '#aeb5bb', color: '#2b333b' });
  name.position.set(towers.at(-1)!, 0, h + 1.4);
  name.rotation.z = Math.PI / 2;
  g.add(name);
  for (const x of c.fans > 1 ? [0, 66] : c.fans ? [38] : []) {
    const fan = fanModel(f, { color: c.color === 'grey' ? 'grey' : c.color, rgb: c.rgb });
    fan.rotation.y = Math.PI / 2;
    fan.position.set(x, 0, Math.max(f / 2 + 36, h - f / 2 - 6));
    g.add(fan);
  }
  return g;
}

/** Radiator with fans. Long side along x, fans on the +z face. Hose ends are at -x. */
export function radiatorModel(c: Cooler): THREE.Group {
  const g = new THREE.Group();
  const L = c.radiatorMm!, fan = L % 140 === 0 ? 140 : 120, n = L / fan;
  const shell = c.color === 'white' ? M.white : M.black;
  g.add(fins(L - 6, fan - 12, 22, 'x', 3.2, c.color === 'white' ? M.silver : M.blackFins, 0, 0, 0));
  g.add(boxes(`radframe:${L}`, () => [[L + 6, 6, 27, 0, fan / 2 - 3, 0], [L + 6, 6, 27, 0, -fan / 2 + 3, 0], [16, fan, 27, -L / 2 - 8, 0, 0], [12, fan, 27, L / 2 + 6, 0, 0]], shell));
  for (const y of [-20, 20]) g.add(cyl(7, 14, M.darkSteel, 'z', -L / 2 - 8, y, 18));
  for (let i = 0; i < n; i++) {
    const f = fanModel(fan, { rgb: c.rgb, color: c.color });
    f.position.set(-L / 2 + fan * (i + 0.5), 0, 13.5 + 12.5);
    g.add(f);
  }
  return g;
}

/** Power supply: length along x, sockets at -x, fan facing down. */
export function psuModel(p: Psu): THREE.Group {
  const g = new THREE.Group();
  const [h, w] = p.formFactor === 'ATX' ? [86, 150] : [63.5, 125];
  const L = p.lengthMm, shell = body(p.color);
  g.add(box(L, h, w, shell, 0, 0, 0, 2));
  const r = Math.min(L, w) / 2 - 9;
  g.add(cyl(r, 1.4, M.rubber, 'y', 0, -h / 2, 0, 48));
  const blades = new THREE.Group();
  blades.add(rotor(r - 3, 7, 4, mat(0x2a3037, 0.6, 0.1, { side: THREE.DoubleSide })));
  blades.rotation.x = Math.PI / 2;
  blades.position.y = -h / 2 - 1.5;
  g.add(blades);
  for (const k of [1, 0.75, 0.5, 0.25]) {
    const ring = mesh(geo(`grill:${(r * k).toFixed(1)}`, () => new THREE.TorusGeometry(r * k, 0.9, 6, 48)), M.darkSteel, 0, -h / 2 - 5, 0);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
  }
  // Mains socket and switch at the rear, cable sockets at the front
  g.add(box(3, 24, 30, M.rubber, -L / 2, 0, -w / 2 + 28), box(3, 16, 22, M.plastic, -L / 2, 0, -w / 2 + 62));
  g.add(fins(2, h - 14, w - 86, 'y', 5, M.darkSteel, -L / 2, 0, 34));
  if (p.modular) g.add(boxes(`mod:${L}:${w}:${h}`, () => [0, 1].flatMap((row) => [0, 1, 2, 3, 4].map((i) => [3, 12, 18, L / 2, row * 22 - 10, -w / 2 + 20 + i * ((w - 40) / 4)] as [number, number, number, number, number, number])), M.rubber));
  else for (const z of [-6, 0, 6]) g.add(cyl(4, 40, M.rubber, 'x', L / 2 + 18, 8, z));
  const dark = shell !== M.white;
  for (const s of [1, -1]) {
    const t = label(`${lineOf(p)}\n${p.wattageW} W`, L * 0.7, h * 0.5, { color: dark ? '#dbe3ea' : '#39424b', weight: 700 });
    t.position.set(0, 0, s * (w / 2 + 0.4));
    if (s < 0) t.rotation.y = Math.PI;
    g.add(t);
  }
  const top = label(`${p.wattageW} W  ${p.efficiency}`, L * 0.8, 22, { color: dark ? '#aab6c1' : '#39424b' });
  top.rotation.x = -Math.PI / 2;
  top.position.y = h / 2 + 0.3;
  g.add(top);
  return g;
}

/** Drive lying in XY, label facing +z, centred. */
export function storageModel(s: Storage): THREE.Group {
  const g = new THREE.Group();
  const size = s.capacityGB >= 1000 ? `${s.capacityGB / 1000} TB` : `${s.capacityGB} GB`;
  if (s.formFactor === 'M.2') {
    g.add(box(80, 22, 0.9, mat(0x16201d, 0.6, 0.1)), box(4, 19, 0.95, M.gold, -40, 0, 0));
    g.add(box(14, 13, 1.4, M.steel, -24, 0, 1.1, 0.3), box(16, 14, 1.5, M.plastic, 4, 0, 1.1, 0.3), box(16, 14, 1.5, M.plastic, 26, 0, 1.1, 0.3), box(8, 10, 1.2, M.plastic, -11, 0, 1, 0.3));
    const t = label(`${s.brand}\n${s.name.replace(`${s.brand} `, '')}`, 62, 18, { bg: '#1c232b', color: '#eef3f7' });
    t.position.set(5, 0, 2);
    g.add(t);
    return g;
  }
  if (s.formFactor === '2.5-inch') {
    g.add(box(100, 70, 7, M.black, 0, 0, 0, 1.5), box(4, 42, 4, M.rubber, -49, -8, 0));
    const t = label(`${s.brand}\n${size}\nSolid state drive`, 78, 50, { bg: '#27313b', color: '#eef3f7' });
    t.position.set(2, 0, 3.6);
    g.add(t);
    return g;
  }
  g.add(box(147, 101, 24, M.steel, 0, 0, 0, 2), box(128, 92, 2, M.silver, 4, 0, 12.4, 0.8));
  g.add(cyl(10, 1, M.darkSteel, 'z', -22, 0, 13.6), box(140, 94, 2, mat(0x1f5a43, 0.6, 0.1), 0, 0, -12.4), box(4, 42, 6, M.rubber, -73, -20, -6));
  const t = label(`${s.brand}\n${size}\nHard drive`, 72, 66, { bg: '#e6ebef', color: '#26303a' });
  t.position.set(28, 0, 13.6);
  g.add(t);
  return g;
}

export const caseFan = (f: Fan) => fanModel(f.sizeMm, { rgb: f.rgb, color: f.color });
