// Flat outlines that can be joined, cut and turned into solid panels. Millimetres, y up.
import clipping, { type MultiPolygon } from 'polygon-clipping';
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export type Area = MultiPolygon;
/** A corner. The optional third number rounds it. */
export type Pt = [x: number, y: number, round?: number];

/** Outline through these corners. */
export function poly(points: Pt[]): Area {
  const out: [number, number][] = [];
  points.forEach(([x, y, r = 0], i) => {
    const [ax, ay] = points[(i + points.length - 1) % points.length]!, [bx, by] = points[(i + 1) % points.length]!;
    const la = Math.hypot(ax - x, ay - y), lb = Math.hypot(bx - x, by - y);
    const ux = (ax - x) / la, uy = (ay - y) / la, vx = (bx - x) / lb, vy = (by - y) / lb;
    const half = Math.acos(Math.max(-1, Math.min(1, ux * vx + uy * vy))) / 2;
    const back = Math.min(r / Math.tan(half), la * 0.49, lb * 0.49);
    if (!r || !(back > 0.01)) { out.push([x, y]); return; }
    const p = [x + ux * back, y + uy * back], q = [x + vx * back, y + vy * back];
    const n = Math.max(3, Math.min(14, Math.round(r / 1.2)));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      out.push([(1 - t) ** 2 * p[0]! + 2 * t * (1 - t) * x + t * t * q[0]!, (1 - t) ** 2 * p[1]! + 2 * t * (1 - t) * y + t * t * q[1]!]);
    }
  });
  return [[out]];
}
export const rect = (x0: number, y0: number, x1: number, y1: number, r = 0): Area => poly([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]]);
export const circle = (x: number, y: number, r: number, n = 72): Area =>
  [[Array.from({ length: n }, (_, i): [number, number] => [x + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r])]];
/** Line of a given width with square ends. */
export function band(points: [number, number][], width: number): Area {
  const parts = points.slice(1).map(([bx, by], i) => {
    const [ax, ay] = points[i]!;
    const l = Math.hypot(bx - ax, by - ay), dx = ((bx - ax) / l) * width / 2, dy = ((by - ay) / l) * width / 2;
    const e = i < points.length - 2 ? 0.5 : 0;
    return poly([[ax - dy, ay + dx], [bx - dy + dx * e, by + dx + dy * e], [bx + dy + dx * e, by - dx + dy * e], [ax + dy, ay - dx]]);
  });
  return join(...parts);
}

/** The clipping library can stumble over corners that almost touch, so a failed try is repeated on a slightly coarser grid. */
function safely(run: (areas: Area[]) => Area, areas: Area[]): Area {
  for (const step of [0, 0.001, 0.01, 0.037]) {
    try { return run(step ? areas.map((a) => a.map((p) => p.map((r) => r.map(([x, y]): [number, number] => [Math.round(x / step) * step, Math.round(y / step) * step])))) : areas); } catch (e) { if (step === 0.037) throw e; }
  }
  return [];
}
export const join = (...all: Area[]): Area => (all.length ? safely(([a, ...rest]) => clipping.union(a!, ...rest), all) : []);
export const cut = (from: Area, ...away: Area[]): Area => safely(([a, ...rest]) => clipping.difference(a!, ...rest), [from, ...away]);
export const keep = (a: Area, inside: Area): Area => safely(([x, y]) => clipping.intersection(x!, y!), [a, inside]);
export const move = (a: Area, f: (x: number, y: number) => [number, number]): Area => a.map((p) => p.map((r) => r.map(([x, y]) => f(x, y))));
/** Turns by an angle in degrees around a point. */
export function turn(a: Area, deg: number, cx = 0, cy = 0): Area {
  const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
  return move(a, (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
}

const toPath = (ring: [number, number][]): THREE.Vector2[] => {
  const v = ring.map(([x, y]) => new THREE.Vector2(x, y));
  if (v.length > 1 && v[0]!.distanceTo(v.at(-1)!) < 1e-6) v.pop();
  return v;
};

const ringSize = (r: [number, number][]): number => Math.abs(r.reduce((a, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]!; return a + x * v - u * y; }, 0) / 2);
/** Surface of the front face of a panel, used to notice a bevel that closed a hole. */
function faceSize(g: THREE.BufferGeometry, z: number): number {
  const p = g.attributes.position!;
  let a = 0;
  for (let i = 0; i < p.count; i += 3) {
    if ([0, 1, 2].some((k) => Math.abs(p.getZ(i + k) - z) > 1e-3)) continue;
    a += Math.abs((p.getX(i + 1) - p.getX(i)) * (p.getY(i + 2) - p.getY(i)) - (p.getX(i + 2) - p.getX(i)) * (p.getY(i + 1) - p.getY(i))) / 2;
  }
  return a;
}

/** Solid panel from z0 to z1 with softened edges, so the light catches its outline. */
export function extrude(area: Area, z0: number, z1: number, bevel = 0): THREE.BufferGeometry {
  const parts = area.map((p) => {
    const s = new THREE.Shape(toPath(p[0]!));
    s.holes.push(...p.slice(1).map((r) => new THREE.Path(toPath(r))));
    const size = ringSize(p[0]!) - p.slice(1).reduce((a, r) => a + ringSize(r), 0);
    // A wall thinner than its own bevel would fold over, so use a smaller bevel there.
    for (let b = Math.min(bevel, (z1 - z0) * 0.45); b > 0.12; b /= 2) {
      const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - b * 2, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 2 }).translate(0, 0, z0 + b);
      if (faceSize(g, z1) <= size * 1.001) return g;
      g.dispose();
    }
    return new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0);
  });
  if (!parts.length) return new THREE.BufferGeometry();
  return toCreasedNormals(mergeGeometries(parts), 0.55);
}

/** Fills an outline on a canvas that is already scaled to millimetres. */
export function fillArea(g: CanvasRenderingContext2D, a: Area, style: string | CanvasGradient): void {
  g.fillStyle = style;
  g.beginPath();
  for (const p of a) for (const r of p) r.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill('evenodd');
}

/** Joins all still pieces that share a material, so a detailed model draws about as fast as a simple one. */
export function bake(root: THREE.Object3D): THREE.Group {
  const out = new THREE.Group();
  const groups = new Map<string, { m: THREE.Material; shadow: boolean; parts: THREE.BufferGeometry[] }>();
  root.updateMatrixWorld(true);
  const visit = (o: THREE.Object3D): void => {
    if (o.userData.spin) { out.attach(o.clone()); return; }
    if (o instanceof THREE.Mesh && o.geometry.attributes.position) {
      const m = o.material as THREE.Material;
      const key = `${m.uuid}:${o.castShadow}`;
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()) as THREE.BufferGeometry;
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
      const group = groups.get(key) ?? { m, shadow: o.castShadow, parts: [] };
      group.parts.push(g.applyMatrix4(o.matrixWorld));
      groups.set(key, group);
    }
    for (const c of [...o.children]) visit(c);
  };
  visit(root);
  for (const { m, shadow, parts } of groups.values()) {
    const o = new THREE.Mesh(mergeGeometries(parts), m);
    for (const p of parts) p.dispose();
    o.castShadow = shadow;
    o.receiveShadow = true;
    o.userData.own = true; // Made for this model only, so the stage frees it afterwards.
    out.add(o);
  }
  return out;
}
