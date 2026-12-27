// Shared building blocks for graphics cards. A card is built facing the viewer: x runs from the
// port bracket to the far end, y from the slot contacts to the outer edge, z from the back plate
// (0) to the fans (T). Every design draws on these parts and adds its own outline and details.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Gpu } from '../../types.ts';
import { M, Shelf, boxes, cyl, geo, label, mat, mesh } from '../kit.ts';
import { type Area, band, circle, cut, extrude, join, poly, rect } from '../shapes.ts';

export interface Size { L: number; H: number; T: number }
type Ctx = CanvasRenderingContext2D;

const paints = new Shelf<THREE.Texture>();
/** Picture drawn in millimetres, y down. */
export function picture(key: string, w: number, h: number, scale: number, draw: (g: Ctx) => void): THREE.Texture {
  return paints.get(key, () => {
    const c = document.createElement('canvas');
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    const g = c.getContext('2d')!;
    g.scale(scale, scale);
    draw(g);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });
}
/** Text at a point, optionally turned and slanted. */
export function write(g: Ctx, text: string, x: number, y: number, size: number, color: string, o: { turn?: number; slant?: number; weight?: number; align?: CanvasTextAlign } = {}): void {
  g.save();
  g.translate(x, y);
  g.rotate(((o.turn ?? 0) * Math.PI) / 180);
  g.transform(1, 0, -(o.slant ?? 0), 1, 0, 0);
  g.font = `${o.weight ?? 700} ${size}px "Saira Variable", sans-serif`;
  g.textAlign = o.align ?? 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, 0, 0);
  g.restore();
}
const flat = (tex: THREE.Texture, glow = 0): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({
  map: tex, transparent: true, depthWrite: false, roughness: 0.5, metalness: 0.1, ...(glow ? { emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: glow } : { color: 0xc4c4c4 }),
});
const looks = new Shelf<THREE.MeshStandardMaterial>();
/** A material and the picture on it, which is kept under the same key. */
export const look = (key: string, make: (picture: THREE.Texture) => THREE.MeshStandardMaterial, w: number, h: number, scale: number, draw: (g: Ctx) => void): THREE.MeshStandardMaterial => {
  const map = picture(key, w, h, scale, draw);
  return looks.get(key, () => make(map));
};

export class Card {
  readonly g = new THREE.Group();
  readonly key: string;
  readonly s: Size;
  constructor(design: string, s: Size) {
    this.s = s;
    this.key = `${design}:${s.L}:${s.H}:${s.T.toFixed(1)}`;
  }
  add(...o: THREE.Object3D[]): void { this.g.add(...o); }

  /** Panel with this outline, from z0 to z1. */
  panel(id: string, area: () => Area, z0: number, z1: number, m: THREE.Material, bevel = 0.8): void {
    this.add(mesh(geo(`${this.key}/${id}`, () => extrude(area(), z0, z1, bevel)), m));
  }
  /** Panel seen from the outer long edge: the outline is in x and z, and it fills y0 to y1. */
  edge(id: string, area: () => Area, y0: number, y1: number, m: THREE.Material, bevel = 0.8): void {
    this.add(mesh(geo(`${this.key}/${id}`, () => extrude(area(), -y1, -y0, bevel).rotateX(Math.PI / 2)), m));
  }
  /** Panel seen from the far or bracket end: the outline is in y and z, and it fills x0 to x1. */
  end(id: string, area: () => Area, x0: number, x1: number, m: THREE.Material, bevel = 0.8): void {
    this.add(mesh(geo(`${this.key}/${id}`, () => extrude(area(), x0, x1, bevel).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)))), m));
  }
  /** Printing on the back plate. The picture is seen from behind with the slot contacts at the top, as in the photos. */
  back(id: string, z: number, draw: (g: Ctx) => void, glow = 0): void {
    const { L, H } = this.s;
    const p = mesh(geo(`plane:${L}:${H}`, () => new THREE.PlaneGeometry(L, H)), look(`${this.key}/back/${id}`, (t) => flat(t, glow), L, H, 5, draw), L / 2, H / 2, z);
    p.rotation.x = Math.PI;
    p.castShadow = false;
    this.add(p);
  }
  /** Printing on the fan side, y down from the outer edge. */
  front(id: string, z: number, draw: (g: Ctx) => void): void {
    const { L, H } = this.s;
    const p = mesh(geo(`plane:${L}:${H}`, () => new THREE.PlaneGeometry(L, H)), look(`${this.key}/front/${id}`, (t) => flat(t), L, H, 5, draw), L / 2, H / 2, z);
    p.castShadow = false;
    this.add(p);
  }
  /** Words on the outer long edge, the side that shows through a case window. */
  edgeText(text: string, x: number, z: number, w: number, h: number, y = this.s.H + 0.25, o: Parameters<typeof label>[3] = { color: '#ffffff', glow: 0.5, weight: 700 }): void {
    const t = label(text, w, h, o);
    t.rotation.x = -Math.PI / 2;
    t.position.set(x, y, z);
    this.add(t);
  }
  /** Stack of cooling fins between two points, with heat pipes running through it. */
  heatsink(x0: number, x1: number, z0: number, z1: number, o: { y0?: number; y1?: number; pitch?: number; m?: THREE.Material; pipes?: number; pipe?: THREE.Material } = {}): void {
    const y0 = o.y0 ?? 6, y1 = o.y1 ?? this.s.H - 5, pitch = o.pitch ?? 2.1;
    const n = Math.round((x1 - x0) / pitch);
    this.add(boxes(`sink:${x0}:${x1}:${y0}:${y1}:${z0}:${z1}:${n}`, () => Array.from({ length: n }, (_, i) => [0.45, y1 - y0, z1 - z0, x0 + ((x1 - x0) * (i + 0.5)) / n, (y0 + y1) / 2, (z0 + z1) / 2]), o.m ?? mat(0x747a80, 0.62, 0.55)));
    const pipes = o.pipes ?? 5;
    for (let i = 0; i < pipes; i++) this.add(cyl(3, x1 - x0 + 5, o.pipe ?? M.silver, 'x', (x0 + x1) / 2, y0 + ((y1 - y0) * (i + 0.7)) / (pipes + 0.4), z1 - 6, 14));
  }
  /** Circuit board with its slot contacts. */
  board(x1: number, y1 = this.s.H - 8, z = 3, x0 = 3): void {
    this.panel('pcb', () => cut(join(rect(x0, 4, x1, y1), rect(48, -4, 136, 6), poly([[138, 6], [138, -1], [145, -1], [145, 6]])), rect(61.2, -5, 63.4, 3)), z, z + 1.6, mat(0x12191b, 0.55, 0.15), 0);
    this.add(boxes('contacts', () => Array.from({ length: 82 }, (_, i) => i).filter((i) => i !== 11 && i !== 12).map((i) => [0.7, 6.2, 1.9, 49.6 + i * 1.04, -0.6, z + 0.8]), M.gold));
  }
  /** Port bracket with the card's real outputs. */
  bracket(p: Gpu, m: THREE.Material = mat(0x868d94, 0.58, 0.65), o: { vents?: boolean } = {}): void {
    const T = Math.min(this.s.T, Math.max(38, Math.round(p.slots) * 20.3 - 3));
    const ports = (p.details?.outputs ?? ['1 × HDMI', '3 × DisplayPort']).flatMap((t) => {
      const [, n = '1', kind = ''] = /^(\d+) × (.*)$/.exec(t) ?? [];
      return Array.from({ length: Number(n) }, () => (/HDMI/.test(kind) ? 'hdmi' : /USB/.test(kind) ? 'usb' : /DVI/.test(kind) ? 'dvi' : 'dp'));
    }).slice(0, 5);
    const wide = { hdmi: 15.5, dp: 16.5, usb: 9.5, dvi: 38 };
    const total = ports.reduce((a, k) => a + wide[k as 'dp'] + 5, -5);
    let y = 56 + total / 2;
    const at = ports.map((k) => { const w = wide[k as 'dp'], c = y - w / 2; y -= w + 5; return [k, c, w] as const; });
    const id = ports.join('');
    this.end(`bracket:${id}`, () => {
      const plate = join(rect(2, 0, 112, T, 2), rect(-9, 3, 3, 16, 2), rect(-9, T - 16, 3, T - 4, 2));
      const holes = at.map(([, c, w]) => rect(c - w / 2, 7, c + w / 2, 13.5, 0.8));
      const slots = o.vents === false ? [] : Array.from({ length: 11 }, (_, i) => rect(17 + i * 7.6, 22, 21.6 + i * 7.6, T - 9, 1));
      return cut(plate, ...holes, ...(T > 34 ? slots : []));
    }, -1.6, -0.4, m, 0);
    // The bent tab that is screwed to the case
    this.edge('tab', () => cut(rect(-12, 1, -0.4, T - 2, 1.5), circle(-7, 10, 2.2, 20), ...(T > 34 ? [circle(-7, 30, 2.2, 20)] : [])), 111, 112.2, m, 0);
    for (const [k, c, w] of at) {
      this.add(boxes(`port:${k}:${c.toFixed(1)}`, () => [[11, w - 0.6, 5.9, 5, c, 10.2]], M.rubber));
      this.add(boxes(`tongue:${k}:${c.toFixed(1)}`, () => [[1.2, w - 5, 1.4, -0.9, c, 10.4]], k === 'usb' ? M.steel : M.darkSteel));
      this.end(`rim:${k}:${c.toFixed(1)}`, () => cut(rect(c - w / 2 - 0.4, 6.6, c + w / 2 + 0.4, 13.9, 1), rect(c - w / 2 + 0.6, 7.6, c + w / 2 - 0.6, 12.9, 0.6)), -1.9, -1.2, M.steel, 0);
    }
    if (T > 34) this.add(boxes(`dark:${T.toFixed(1)}`, () => [[1, 92, T - 28, 2, 58, 21 + (T - 30) / 2]], M.rubber));
  }
  /** Steel cross that clamps the cooler to the chip, as seen on the back. */
  clamp(x: number, y: number, m: THREE.Material = mat(0x9a958f, 0.22, 0.95), size = 1): void {
    const r = 24 * size, a = 13.5 * size;
    this.panel('clamp', () => cut(join(rect(x - 21 * size, y - 21 * size, x + 21 * size, y + 21 * size, 6), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([u, v]) => [band([[x + u! * a, y + v! * a], [x + u! * r * 1.17, y + v! * r * 1.17]], 7), circle(x + u! * r * 1.17, y + v! * r * 1.17, 4.6, 28)])), rect(x - 14.5 * size, y - 14.5 * size, x + 14.5 * size, y + 14.5 * size, 3)), -1.8, -0.1, m, 0.5);
    for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) this.add(cyl(4.9, 0.8, M.copper, 'z', x + u! * r * 1.17, y + v! * r * 1.17, -0.3, 24), cyl(2.6, 2, M.steel, 'z', x + u! * r * 1.17, y + v! * r * 1.17, -1.8, 18));
    const back = look('chipback', (map) => new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.2, map }), 30, 30, 12, (g) => {
      g.fillStyle = '#20241f'; g.fillRect(0, 0, 30, 30);
      for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) if ((i * 7 + j * 13) % 5) { g.fillStyle = (i + j) % 3 ? '#8d8878' : '#5e5a50'; g.fillRect(2.2 + i, 2.2 + j, 0.5, 0.3); }
      for (const [a, b] of [[8, 6], [16, 6], [8, 13], [16, 13], [8, 20], [16, 20]] as const) { g.fillStyle = '#20241f'; g.fillRect(a - 1, b - 1, 7, 6); g.fillStyle = '#b98a6b'; g.fillRect(a, b, 5, 1.2); g.fillRect(a, b + 2.4, 5, 1.2); }
    });
    const plane = mesh(geo('plane:30', () => new THREE.PlaneGeometry(30, 30)), back, x, y, -0.15);
    plane.scale.setScalar(size);
    plane.rotation.x = Math.PI;
    this.add(plane);
  }
  /** Screw heads. dir 1 faces the fans, -1 faces the back. */
  screws(points: [number, number][], z: number, dir: 1 | -1, m: THREE.Material = mat(0x8a8272, 0.35, 0.85), r = 2.3): void {
    this.add(mesh(geo(`${this.key}/screws:${z}:${points.join()}`, () => mergeGeometries(points.map(([x, y]) => new THREE.CylinderGeometry(r, r, 1.2, 18).rotateX(Math.PI / 2).translate(x, y, z + dir * 0.4)))), m));
    this.add(boxes(`${this.key}/cross:${z}:${points.join()}`, () => points.flatMap(([x, y]) => [[r * 1.1, 0.5, 0.2, x, y, z + dir * 1.02], [0.5, r * 1.1, 0.2, x, y, z + dir * 1.02]]), M.rubber));
  }
  /** Power sockets on the outer edge, opening away from the slot. */
  power(p: Gpu, x: number, z: number, y = this.s.H - 11): void {
    const kinds: [number, number][] = [
      ...Array.from({ length: p.connectors.pcie16 }, (): [number, number] => [21, 6]),
      ...Array.from({ length: p.connectors.pcie8 }, (): [number, number] => [18.5, 4]),
      ...Array.from({ length: p.connectors.pcie6 ?? 0 }, (): [number, number] => [14, 3]),
    ];
    kinds.forEach(([w, pins], i) => {
      const cx = x + i * 20.5;
      this.edge(`plug:${w}:${i}:${x}`, () => cut(rect(cx - w / 2, z - 5, cx + w / 2, z + 5, 0.8), ...Array.from({ length: pins }, (_, k) => k).flatMap((k) => [-1, 1].map((s) => rect(cx - w / 2 + 1 + (k * (w - 2)) / pins + 0.35, z + s * 2.2 - 1.6, cx - w / 2 + 1 + ((k + 1) * (w - 2)) / pins - 0.35, z + s * 2.2 + 1.6)))), y - 6, y + 8, M.plastic, 0);
      this.add(boxes(`pins:${cx}:${z}:${y}:${pins}`, () => Array.from({ length: pins }, (_, k) => k).flatMap((k) => [-1, 1].map((s) => [0.8, 11, 0.8, cx - w / 2 + 1 + ((k + 0.5) * (w - 2)) / pins, y - 1, z + s * 2.2] as [number, number, number, number, number, number])), M.steel));
    });
  }
}

export interface FanLook {
  blades: number;
  /** How far a blade bends along its length, in radians. Negative bends the other way. */
  sweep: number;
  /** Hub radius as a share of the fan. */
  hub: number;
  /** Blade width as a share of the space for one blade. */
  chord?: number;
  blade: THREE.Material;
  /** Outer ring that joins the blade tips. */
  ring?: THREE.Material;
  depth?: number;
  hubMaterial?: THREE.Material;
  /** Picture on the hub, in a square of 2 x 2 around the centre. */
  cap?: { key: string; draw: (g: Ctx) => void };
}

/** Axial fan with curved, twisted blades. Faces +z with its top at z = 0. */
export function axial(r: number, o: FanLook): THREE.Group {
  const g = new THREE.Group();
  const hub = r * o.hub, depth = o.depth ?? 11, chord = o.chord ?? 0.78;
  g.add(mesh(geo(`axial:${r.toFixed(1)}:${o.blades}:${o.sweep}:${o.hub}:${chord}:${depth}`, () => {
    const pos: number[] = [], idx: number[] = [];
    const R = 12, C = 6, dir = Math.sign(o.sweep) || 1;
    for (let b = 0; b < o.blades; b++) {
      const start = pos.length / 3;
      for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++) {
        const f = i / R, t = j / C, rad = hub * 0.96 + (r - hub * 0.96) * f;
        const width = ((Math.PI * 2) / o.blades) * chord * (1.0 + 0.28 * Math.sin(f * Math.PI) - 0.12 * f);
        const a = (b / o.blades) * Math.PI * 2 + o.sweep * Math.pow(f, 1.35) + (t - 0.5) * width;
        const lean = (t - 0.5) * dir;
        pos.push(Math.cos(a) * rad, Math.sin(a) * rad, -depth / 2 - 1 + lean * depth * (0.95 - 0.3 * f) + Math.sin(t * Math.PI) * depth * 0.16);
      }
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
        const p = start + i * (C + 1) + j, q = p + C + 1;
        idx.push(p, q, p + 1, q, q + 1, p + 1);
      }
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bg.setIndex(idx);
    bg.computeVertexNormals();
    return bg;
  }), o.blade));
  const lathe = geo(`hub:${hub.toFixed(2)}:${depth}`, () => new THREE.LatheGeometry([[0, 0], [hub - 1, 0], [hub - 0.3, -0.3], [hub, -1], [hub, -depth]].reverse().map(([x, y]) => new THREE.Vector2(x!, y!)), 48).rotateX(Math.PI / 2));
  g.add(mesh(lathe, o.hubMaterial ?? o.blade));
  if (o.ring) g.add(mesh(geo(`tipring:${r.toFixed(1)}`, () => new THREE.LatheGeometry([[r - 1, -8], [r, -8], [r, -2], [r - 1, -2], [r - 1, -8]].map(([x, y]) => new THREE.Vector2(x!, y!)), 72).rotateX(Math.PI / 2)), o.ring));
  if (o.cap) {
    const cap = o.cap;
    const face = mesh(geo(`cap:${hub.toFixed(2)}`, () => new THREE.CircleGeometry(hub - 0.8, 48)), look(`cap:${cap.key}`, (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.32, metalness: 0.55 }), 2, 2, 128, (c) => { c.translate(1, 1); cap.draw(c); }), 0, 0, 0.15);
    face.castShadow = false;
    g.add(face);
  }
  g.userData.spin = true;
  return g;
}

/** Light catching a round, brushed metal cap. */
export function spun(g: Ctx, light: string, dark: string): void {
  const c = g.createConicGradient(0.5, 0, 0);
  for (let i = 0; i <= 8; i++) c.addColorStop(i / 8, i % 2 ? dark : light);
  g.fillStyle = c;
  g.fillRect(-1, -1, 2, 2);
}
