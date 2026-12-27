// Small drawing board shared by the detailed models: solids from outlines, prints and rows of boxes.
import * as THREE from 'three';
import { look } from './gpu/frame.ts';
import { boxes, geo, mesh } from './kit.ts';
import { type Area, type Pt, band, extrude, join, poly } from './shapes.ts';

export type Ctx = CanvasRenderingContext2D;
export type Quad = [w: number, h: number, d: number, x: number, y: number, z: number];

/** Everything lies in XY with y pointing down in the numbers, as on a drawing, and rises along z. */
export class Plan {
  readonly g = new THREE.Group();
  readonly key: string;
  constructor(key: string) { this.key = key; }
  at(s: string): Pt[] { return s.trim().split(/\s+/).map((t) => { const [x, y, r = 0] = t.split(',').map(Number); return [x!, -y!, r]; }); }
  /** Outlines from "x,y[,rounding]" corners. */
  area(...s: string[]): Area { return join(...s.map((t) => poly(this.at(t)))); }
  line(s: string, w: number): Area { return band(this.at(s).map(([x, y]) => [x, y]), w); }
  add(...o: THREE.Object3D[]): void { this.g.add(...o); }
  solid(id: string, area: () => Area, from: number, to: number, m: THREE.Material, bevel = 0.8): THREE.Mesh {
    const o = mesh(geo(`${this.key}:${id}`, () => extrude(area(), from, to, bevel)), m);
    this.g.add(o);
    return o;
  }
  /** Picture of w x h millimetres centred on x, y. */
  print(id: string, x: number, y: number, w: number, h: number, z: number, draw: (g: Ctx) => void, o: { glow?: boolean; scale?: number; solid?: boolean; metal?: boolean } = {}): THREE.Mesh {
    const m = look(`${this.key}:${id}`, (map) => new THREE.MeshStandardMaterial({ map, transparent: !o.solid, depthWrite: !!o.solid, roughness: o.metal ? 0.4 : 0.75, metalness: o.metal ? 0.6 : 0, ...(o.glow ? { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 1 } : { color: 0xc8c8c8 }) }), w, h, o.scale ?? 6, draw);
    const p = mesh(geo(`plane:${w}:${h}`, () => new THREE.PlaneGeometry(w, h)), m, x, -y, z);
    p.castShadow = false;
    this.g.add(p);
    return p;
  }
  many(id: string, list: () => Quad[], m: THREE.Material): void { if (list().length) this.g.add(boxes(`${this.key}:${id}`, list, m)); }
}
