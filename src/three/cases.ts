// Outer shells of the cases, one look per product. Positions on a face are percentages:
// front: from the glass side (0) to the other side (100), top (0) to bottom (100)
// side:  from the rear (0) to the front (100), top (0) to bottom (100)
// top:   from the rear (0) to the front (100), far side (0) to the glass side (100)
import * as THREE from 'three';
import { dragonShield, stamp, type Art } from './gpu/art.ts';
import { rogEye, tufMark } from './gpu/asus.ts';
import { picture, write } from './gpu/frame.ts';
import { M, RGB, body, box, boxes, cyl, geo, glass, mat, mesh, smokedGlass } from './kit.ts';
import { type Area, type Pt, band, circle, cut, extrude, join, keep, poly, rect } from './shapes.ts';

type Ctx = CanvasRenderingContext2D;
type Face = 'front' | 'side' | 'top' | 'rear' | 'far';
type Corners = string;
export interface Room { D: number; W: number; H: number; shroud: number; boardZ: number; origin: THREE.Vector3; midZ: number }
export interface CaseInfo { name?: string; color?: string; psuPosition: string; front: string; fanMounts?: unknown; details?: { sidePanel?: string } }

export type Mesh = 'dots' | 'hex' | 'grid' | 'slash' | 'tri' | 'fine' | 'lines' | 'why';
const nets = new Map<string, THREE.MeshStandardMaterial>();
/** Sheet with real-looking holes. size is the width of one repeat in millimetres. */
export function net(kind: Mesh, color: number, w: number, h: number, size: number): THREE.MeshStandardMaterial {
  const key = `${kind}:${color}:${Math.round(w)}:${Math.round(h)}:${size}`;
  let m = nets.get(key);
  if (m) return m;
  const c = document.createElement('canvas');
  const tall = kind === 'hex' || kind === 'tri' ? Math.sqrt(3) : 1;
  c.width = 128; c.height = Math.round(128 * tall);
  const g = c.getContext('2d')!, S = 128, V = c.height;
  g.fillStyle = '#fff'; g.fillRect(0, 0, S, V); g.fillStyle = '#000';
  const hole = (x: number, y: number, r: number, n: number, a = 0): void => { g.beginPath(); for (let i = 0; i < n; i++) g.lineTo(x + r * Math.cos((i / n) * Math.PI * 2 + a), y + r * Math.sin((i / n) * Math.PI * 2 + a)); g.fill(); };
  const wrap = (f: (x: number, y: number) => void, spots: [number, number][]): void => { for (const [x, y] of spots) for (const dx of [-S, 0, S]) for (const dy of [-V, 0, V]) f(x + dx, y + dy); };
  if (kind === 'dots' || kind === 'fine') wrap((x, y) => hole(x, y, kind === 'fine' ? 34 : 30, 20), [[32, 32], [96, 96]]);
  if (kind === 'hex') wrap((x, y) => hole(x, y, 60, 6, Math.PI / 6), [[64, 0], [0, V / 2]]);
  if (kind === 'grid') g.fillRect(12, 12, 104, 104);
  if (kind === 'lines') g.fillRect(0, 34, S, 60);
  if (kind === 'slash') wrap((x, y) => { g.beginPath(); g.moveTo(x - 46, y - 58); g.lineTo(x - 10, y - 58); g.lineTo(x + 46, y + 58); g.lineTo(x + 10, y + 58); g.fill(); }, [[64, 64]]);
  if (kind === 'tri') wrap((x, y) => { hole(x, y - 18, 46, 3, Math.PI / 6 + Math.PI); hole(x + 64, y + 18, 46, 3, Math.PI / 6); }, [[0, V * 0.25], [64, V * 0.75]]);
  if (kind === 'why') wrap((x, y) => { g.lineWidth = 15; g.lineCap = 'round'; for (const a of [90, 210, 330]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 * Math.cos((a * Math.PI) / 180), y + 30 * Math.sin((a * Math.PI) / 180)); g.stroke(); } }, [[32, 32], [96, 96]]);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(w / size, h / (size * tall));
  m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.4, alphaMap: t, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false });
  nets.set(key, m);
  return m;
}

export class Cabinet {
  readonly g = new THREE.Group();
  readonly L: Room;
  readonly key: string;
  readonly paint: THREE.MeshStandardMaterial;
  readonly hex: number;
  constructor(id: string, L: Room, color: string) {
    this.L = L; this.key = `case:${id}:${L.D}:${L.W}:${L.H}`;
    this.paint = body(color); this.hex = this.paint.color.getHex();
  }
  add(...o: THREE.Object3D[]): void { this.g.add(...o); }
  size(f: Face): [number, number] { const { D, W, H } = this.L; return f === 'top' ? [D, W] : f === 'side' || f === 'far' ? [D, H] : [W, H]; }
  /** Corners in percent to a flat outline in millimetres around the middle of the face. */
  at(f: Face, s: Corners): Pt[] { const [w, h] = this.size(f); return s.trim().split(/\s+/).map((t) => { const [x, y, r = 0] = t.split(',').map(Number); return [(x! / 100 - 0.5) * w, (0.5 - y! / 100) * h, r]; }); }
  area(f: Face, ...s: Corners[]): Area { return join(...s.map((t) => poly(this.at(f, t)))); }
  line(f: Face, s: Corners, w: number): Area { return band(this.at(f, s).map(([x, y]) => [x, y]), w); }
  /** Puts something drawn in the XY plane onto a face. d is the distance inward from the face. */
  place<T extends THREE.Object3D>(f: Face, o: T, d: number, u = 0, v = 0): T {
    const { D, W, H } = this.L, X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3();
    const pos = new THREE.Vector3(0, H / 2, 0);
    if (f === 'front') { X.set(0, 0, -1); Z.set(1, 0, 0); pos.x = D / 2 - d; }
    else if (f === 'rear') { X.set(0, 0, 1); Z.set(-1, 0, 0); pos.x = -D / 2 + d; }
    else if (f === 'side') { X.set(1, 0, 0); Z.set(0, 0, 1); pos.z = W / 2 - d; }
    else if (f === 'far') { X.set(-1, 0, 0); Z.set(0, 0, -1); pos.z = -W / 2 + d; }
    else { X.set(1, 0, 0); Y.set(0, 0, -1); Z.set(0, 1, 0); pos.y = H - d; }
    pos.addScaledVector(X, u).addScaledVector(Y, v);
    o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    o.position.copy(pos);
    this.g.add(o);
    return o;
  }
  /** Solid panel on a face, between two depths measured inward from the face. */
  solid(f: Face, id: string, area: () => Area, from: number, to: number, m: THREE.Material = this.paint, bevel = 1): THREE.Mesh {
    return this.place(f, mesh(geo(`${this.key}/${f}/${id}`, () => extrude(area(), -(to - from), 0, bevel)), m), from);
  }
  /** See-through sheet. Clicks reach the parts behind it. */
  sheet(f: Face, id: string, s: Corners, d: number, m: THREE.Material): THREE.Mesh {
    const g = geo(`${this.key}/${f}/sheet/${id}`, () => {
      const p = poly(this.at(f, s))[0]![0]!, shape = new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))));
      const [w, h] = this.size(f), pos = shape.attributes.position!, uv = shape.attributes.uv!;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
      return shape;
    });
    const o = mesh(g, m); o.castShadow = false; o.userData.passThrough = true;
    return this.place(f, o, d);
  }
  net(f: Face, id: string, s: Corners, d: number, kind: Mesh, size: number, color = this.hex): THREE.Mesh { const [w, h] = this.size(f); return this.sheet(f, id, s, d, net(kind, color, w, h, size)); }
  /** Printed or lit picture covering a part of a face, in percent. */
  print(f: Face, id: string, x: number, y: number, w: number, h: number, d: number, draw: (g: Ctx) => void, glow = 0): void {
    const key = `${this.key}/${f}/print/${id}`;
    const tex = picture(key, w, h, 5, draw);
    let m = nets.get(key);
    if (!m) nets.set(key, (m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.6, ...(glow ? { emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: glow } : { color: 0xc4c4c4 }) })));
    const o = mesh(geo(`plane:${w}:${h}`, () => new THREE.PlaneGeometry(w, h)), m); o.castShadow = false;
    const [W, H] = this.size(f);
    this.place(f, o, d, (x / 100 - 0.5) * W, (0.5 - y / 100) * H);
  }
  mark(f: Face, art: Art, x: number, y: number, s: number, d: number, color: string, glow = 0): void { this.print(f, `mark${x}:${y}`, x, y, s * 2.2, s * 2.2, d, (g) => stamp(g, art, s * 1.1, s * 1.1, s, color), glow); }
  text(f: Face, t: string, x: number, y: number, size: number, d: number, color: string, turn = 0, glow = 0): void { const w = t.length * size * 0.8, h = size * 1.3; this.print(f, `text${t}${x}:${y}`, x, y, turn ? h : w, turn ? w : h, d, (g) => write(g, t, (turn ? h : w) / 2, (turn ? w : h) / 2, size, color, { turn, weight: 800 }), glow); }
}

/** Panels every closed case shares: floor, edges, rear wall, tray, power supply cover. */
function core(k: Cabinet, c: CaseInfo, o: { top?: Mesh | null; topSize?: number; feet?: boolean; far?: 'solid' | 'glass' | 'mesh'; side?: 'glass' | 'mesh' | 'tinted' | null; frontPost?: boolean; sideTo?: number; corner?: number; cover?: boolean } = {}): void {
  const { L, paint } = k, { D, W, H } = L, p = c.psuPosition;
  const near = o.corner ?? 0; // how much of the front corner on the glass side is cut away
  k.add(box(D - 8 - near, 6, W - 4, paint, -2 - near / 2, 13, 0, 2));
  if (near) k.add(box(near, 6, W * 0.6, paint, D / 2 - 6 - near / 2, 13, -W * 0.2 + 2));
  if (o.feet !== false) for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(box(50, 10, 24, mat(0x202327, 0.8, 0), x * (D / 2 - 44), 5, z * (W / 2 - 22), 3));
  const rim = boxes(`${k.key}:rim`, () => [
    [D - 6 - near, 8, 8, -2 - near / 2, H - 5, W / 2 - 5], [D - 6, 8, 8, -2, H - 5, -W / 2 + 5], [8, 8, W, -D / 2 + 5, H - 5, 0], [8, 8, near ? W * 0.6 : W, D / 2 - 12, H - 5, near ? -W * 0.2 : 0],
    [8, H - 14, 8, -D / 2 + 5, H / 2 + 5, W / 2 - 5], [8, H - 14, 8, -D / 2 + 5, H / 2 + 5, -W / 2 + 5], [8, H - 14, 8, D / 2 - 12, H / 2 + 5, -W / 2 + 5],
    [D - 6 - near, 8, 6, -2 - near / 2, 18, W / 2 - 4],
    ...(o.frontPost === false ? [] : [[8, H - 14, 8, D / 2 - 12, H / 2 + 5, W / 2 - 5] as [number, number, number, number, number, number]]),
  ], paint);
  rim.userData.frame = true;
  k.add(rim);
  if (o.top !== null) k.net('top', 'vent', '2,4 96,4 96,96 2,96', 3, o.top ?? 'dots', o.topSize ?? 9);
  // Rear wall: fan vent, connector opening, card slots and the power supply opening
  if (p === 'sandwich') k.net('rear', 'vent', '4,4 96,4 96,94 4,94', 2, 'dots', 9);
  else {
    const y = (v: number) => v - H / 2, top = L.origin.y, z = L.boardZ, slots = Math.max(2, Math.min(8, Math.floor((top - 156 - (p === 'bottom' ? 112 : 20)) / 20.3)));
    const fan = Math.min(57, (W / 2 - z - 52) / 2), fz = Math.min(W / 2 - 10 - fan, z + 52 + fan), fy = Math.min(top - 62, H - 12 - fan);
    k.solid('rear', 'wall', () => cut(rect(-W / 2 + 5, y(16), W / 2 - 5, y(H - 8), 2),
      rect(z + 2, y(top - 158), z + 46, y(top - 2)),
      circle(fz, y(fy), fan, 48),
      ...Array.from({ length: slots }, (_, i) => rect(z + 10, y(top - 172 - i * 20.3), z + Math.min(118, W / 2 - z - 16), y(top - 159 - i * 20.3))),
      ...(p === 'bottom' ? [rect(-Math.min(75, W / 2 - 14), y(20), Math.min(75, W / 2 - 14), y(104))] : p === 'behind' ? [rect(-W / 2 + 10, y(24), -W / 2 + 94, y(172))] : [rect(-W / 2 + 14, y(22), -W / 2 + 54, y(44))])), 1, 3, paint, 0.3);
    const vent = mesh(geo(`${k.key}:fanvent`, () => new THREE.CircleGeometry(fan, 40)), net('hex', k.hex, fan * 2, fan * 2, 9)); vent.userData.passThrough = true; vent.castShadow = false;
    k.place('rear', vent, 2, fz, y(fy));
    k.add(boxes(`${k.key}:slots`, () => Array.from({ length: slots }, (_, i) => [1.4, 11, Math.min(118, W / 2 - z - 16) - 10, -D / 2 + 4, top - 165.5 - i * 20.3, z + 10 + (Math.min(118, W / 2 - z - 16) - 10) / 2]), k.hex === M.white.color.getHex() ? M.silver : M.darkSteel));
  }
  // Tray behind the board
  const trayH = p === 'bottom' ? H - L.shroud - 12 : H - 26, trayW = p === 'sandwich' ? 190 : p === 'behind' ? D - 24 : L.origin.x + 252 + D / 2;
  k.add(box(trayW, trayH, 2, paint, -D / 2 + 8 + trayW / 2 - (p === 'behind' ? 0 : 8), H - 10 - trayH / 2, L.boardZ - 8));
  if (p === 'bottom' && o.cover !== false) {
    k.add(box(D - 60, 2, W - 14, paint, -26, L.shroud, 0));
    k.add(boxes(`${k.key}:slits`, () => Array.from({ length: 14 }, (_, i) => [5, 0.8, W * 0.42, -D * 0.02 + i * 11, L.shroud + 1.3, W * 0.1]), mat(0x0c0d0f, 0.9, 0)));
  }
  // Side panels
  const end = o.sideTo ?? 97;
  if (o.side !== null) { if (o.side === 'mesh') k.net('side', 'panel', `1.5,2.5 ${end},2.5 ${end},96 1.5,96`, 1, 'fine', 7); else k.sheet('side', 'panel', `1.5,2 ${end},2 ${end},96 1.5,96`, 1, o.side === 'tinted' ? smokedGlass : glass); }
  if (o.far === 'glass') k.sheet('far', 'panel', '3,2 98.5,2 98.5,96 3,96', 1, smokedGlass);
  else if (o.far === 'mesh') k.net('far', 'panel', '3,2.5 98.5,2.5 98.5,96 3,96', 1, 'fine', 7);
  else k.solid('far', 'panel', () => k.area('far', '3,2,3 98.5,2,3 98.5,96,3 3,96,3'), 0.5, 2.5, paint, 0.5);
}
/** Power button and sockets on the top edge or, for some cases, elsewhere. */
function buttons(k: Cabinet, x = -30, lit = false): void {
  const { D, W, H } = k.L;
  k.add(cyl(6, 2.4, M.steel, 'y', D / 2 + x, H + 0.4, W / 2 - 24), box(9, 1.4, 3.4, M.rubber, D / 2 + x - 20, H - 0.2, W / 2 - 24), box(14, 1.4, 6, M.rubber, D / 2 + x - 38, H - 0.2, W / 2 - 24), box(14, 1.4, 6, M.rubber, D / 2 + x - 58, H - 0.2, W / 2 - 24));
  if (lit) k.add(cyl(7.2, 1, RGB[0]!, 'y', D / 2 + x, H + 0.2, W / 2 - 24));
}

const lit = (c: number, i = 1.3) => mat(0x111111, 0.4, 0, { emissive: c, emissiveIntensity: i });
const pale = (k: Cabinet) => k.hex === M.white.color.getHex() || k.hex === M.silver.color.getHex();
/** Second tone that suits the body colour. */
const second = (k: Cabinet) => (pale(k) ? mat(0xa9afb5, 0.5, 0.25) : mat(0x33373c, 0.5, 0.35));
const third = (k: Cabinet) => (pale(k) ? mat(0x7d8389, 0.5, 0.4) : mat(0x595e64, 0.42, 0.6));
const ink = (k: Cabinet) => (pale(k) ? '#5a5f65' : '#a4a8ac');
const feet = (k: Cabinet, m: THREE.Material, h = 16, long = 120): void => { const { D, W } = k.L; for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(box(long, h, 22, m, x * (D / 2 - long / 2 - 6), h / 2, z * (W / 2 - 16), 4)); };

type Look = (k: Cabinet, c: CaseInfo) => void;
const hasName = (c: CaseInfo, r: RegExp) => r.test(c.name ?? '');

// --- ASUS ROG ---
const cronox: Look = (k, c) => {
  const { D, W, H } = k.L, col = second(k);
  core(k, c, { top: 'slash', topSize: 16, feet: false, frontPost: false, sideTo: 94, far: hasName(c, /Dual TG/) ? 'glass' : 'solid' });
  // Tall column beside the wrap-around glass
  k.solid('front', 'column', () => k.area('front', '73,0 97,0,4 97,100,4 73,100'), 0, 46, col, 2).userData.frame = true;
  k.solid('front', 'columnface', () => k.area('front', '75,1 95,1,3 95,99,3 75,99'), -1.5, 1, k.paint, 0.6);
  k.text('front', 'REPUBLIC OF GAMERS', 85, 56, 33, -2, pale(k) ? '#8b9096' : '#55595f', 90);
  k.mark('front', rogEye, 85, 6, 18, -2, pale(k) ? '#4a4d52' : '#e2e4e6');
  k.solid('front', 'line', () => k.area('front', '75,11 95,10 95,10.7 75,11.7'), -2, 0, M.silver, 0.2);
  k.sheet('front', 'glass', '3,2 73,2 73,97 3,97', 22, glass);
  k.solid('front', 'sill', () => k.area('front', '0,96 74,96 74,100 0,100'), 18, 34, k.paint, 1);
  k.solid('top', 'slab', () => cut(k.area('top', '0,0 97,0 97,100,8 0,100'), k.area('top', '6,10 90,10 90,90 6,90')), -2, 6, k.paint, 1);
  k.solid('top', 'strip', () => k.area('top', '4,26 96,26 96,27.5 4,27.5'), -3, 0, lit(0xf2f4f8), 0.2);
  k.print('side', 'art', 11, 60, D * 0.16, H * 0.2, 2, (g) => { g.fillStyle = 'rgba(200,204,208,0.5)'; for (let y = 0; y < 14; y++) for (let x = 0; x < 9; x++) if ((x * 7 + y * 3) % 5 < 4) { g.beginPath(); g.moveTo(x * 10, y * 9 + 5); g.lineTo(x * 10 + 5, y * 9); g.lineTo(x * 10 + 9, y * 9); g.lineTo(x * 10 + 4, y * 9 + 5); g.fill(); } });
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(box(26, 24, 12, k.paint, x * (D / 2 - 60), 6, z * (W / 2 - 14), 3));
  k.text('side', 'REPUBLIC OF GAMERS', 24, 93, 9, 0.4, '#8b9096');
};
const gr20: Look = (k, c) => {
  const { D, W, H } = k.L, gold = mat(0xa88446, 0.35, 0.8), tray = box(D - 90, H - 120, 3, k.paint, 0, H / 2 + 20, k.L.boardZ - 8);
  void c;
  k.add(tray);
  const ring = () => cut(k.area('side', '6,0 94,0 100,6 100,94 94,100 6,100 0,94 0,6'), k.area('side', '11,7 89,7 93,11 93,86 88,91 12,91 7,86 7,11'));
  for (const [id, from] of [['near', 6], ['back', W - 34]] as const) { k.solid('side', `ring${id}`, ring, from, from + 26, k.paint, 2.5).userData.frame = true; }
  // Bars that join both rings
  for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) k.add(box(26, 26, W - 50, second(k), x * (D / 2 - 24), H / 2 + y * (H / 2 - 26), 0, 4));
  k.solid('side', 'gold', () => join(k.line('side', '20,3.4 78,3.4', 2.4), k.line('side', '96.5,20 96.5,80', 2.4), k.line('side', '3.5,30 3.5,70', 2.4)), 5, 7, gold, 0.2);
  // Low cover and foot plate that leans out to the viewer
  k.add(box(D * 0.7, 62, 60, second(k), -10, 78, k.L.boardZ + 34, 4), box(D, 10, W, k.paint, 0, 5, 0, 3));
  k.solid('side', 'plinth', () => k.area('side', '2,90 98,90 100,97 96,100 4,100 0,97'), -8, 8, k.paint, 2);
  k.mark('side', rogEye, 40, 95, 13, -9, '#c9a468'); k.text('side', 'EDITION 20', 22, 95, 12, -9, '#c9a468'); k.text('side', 'REPUBLIC OF GAMERS', 74, 95, 9, -9, '#c9a468');
  k.print('side', 'art', 34, 57, 190, 40, W / 2 - k.L.boardZ + 6, (g) => { write(g, '06', 22, 20, 22, '#c9a468'); g.fillStyle = '#c9a468'; g.fillRect(44, 19, 66, 1.4); write(g, '∞', 134, 18, 34, '#c9a468'); });
};
const hyperion: Look = (k, c) => {
  const { D, W, H } = k.L, eva = hasName(c, /EVA/), bar = eva ? mat(0x8c1f24, 0.38, 0.6) : pale(k) ? mat(0xb4b9be, 0.4, 0.4) : mat(0x565c63, 0.34, 0.8), glow = lit(eva ? 0xf08020 : 0x2aa0f0), dark = eva ? mat(0x2a2c30, 0.5, 0.4) : second(k);
  core(k, c, { top: 'tri', topSize: 20, feet: false, frontPost: false, sideTo: 88, side: 'tinted' });
  // Dark shell behind the crossed bars
  k.solid('front', 'back', () => cut(k.area('front', '8,3 92,3 96,12 96,88 92,97 8,97 4,88 4,12'), k.area('front', '24,8 76,8 54,40 46,40'), k.area('front', '24,92 76,92 54,60 46,60')), 44, 62, dark, 2);
  k.net('front', 'upper', '24,8 76,8 54,40 46,40', 38, 'tri', 16, dark.color.getHex());
  k.net('front', 'lower', '24,92 76,92 54,60 46,60', 38, 'tri', 16, dark.color.getHex());
  const arm = (id: string, s: Corners) => { k.solid('front', id, () => k.line('front', s, 22), 0, 34, bar, 4).userData.frame = true; };
  arm('a', '3,0 16,9 46,47 46,53 10,97'); arm('b', '97,0 84,9 54,47 54,53 90,97');
  k.solid('front', 'hub', () => k.area('front', '40,44 60,44 58,50 60,56 40,56 42,50'), 4, 36, bar, 3);
  k.solid('front', 'light', () => join(k.line('front', '27,10 73,10', 2.6), k.line('front', '27,90 73,90', 2.6), k.line('front', '26,11 45,39', 2), k.line('front', '74,11 55,39', 2), k.line('front', '26,89 45,61', 2), k.line('front', '74,89 55,61', 2)), 30, 34, glow, 0.2);
  k.mark('front', rogEye, 50, 18, 26, 30, eva ? '#f0a050' : '#5ac0ff', 1);
  // The bars run back along the top as handles and down to the floor
  for (const s of [-1, 1]) {
    k.solid('side', `rail${s}`, () => join(k.line('side', '97,4 88,1.4 10,1.4 3,8 3,34', 18), k.line('side', '97,96 90,98.6 8,98.6 3,94 3,68', 18)), s > 0 ? 0 : W - 16, s > 0 ? 16 : W, bar, 2.5);
    k.solid('side', `edge${s}`, () => k.area('side', '88,6 95,14 95,88 88,94'), s > 0 ? 2 : W - 5, s > 0 ? 5 : W - 2, dark, 0.8);
  }
  k.text('side', 'ROG', 62, 50, 90, 0.4, 'rgba(150,154,160,0.25)');
  k.text('side', 'HYPERION', 78, 92, 13, 0.4, ink(k)); void D; void H;
};
const helios: Look = (k, c) => {
  const { D, W } = k.L, two = hasName(c, /Helios II/), miku = hasName(c, /Miku/), eva = hasName(c, /EVA/), gundam = hasName(c, /Gundam/);
  const frame = miku ? mat(0x3a9f92, 0.45, 0.2) : eva ? mat(0x4d3578, 0.45, 0.3) : pale(k) ? mat(0xb4b9be, 0.36, 0.55) : mat(0x3a3e43, 0.34, 0.8);
  const strap = miku ? mat(0xa8357a, 0.8, 0) : eva ? mat(0x5a9a2c, 0.8, 0) : gundam ? mat(0x2a4aa0, 0.8, 0) : pale(k) ? mat(0x9aa0a6, 0.85, 0) : mat(0x26282c, 0.85, 0);
  core(k, c, { top: 'dots', feet: false, frontPost: false, sideTo: 88, far: 'glass' });
  // Metal frames on both sides wrap the front edge, the top and the foot
  for (const s of [0, 1]) k.solid('side', `frame${s}`, () => cut(k.area('side', '0,0 90,0 100,6 100,96 95,100 0,100'), k.area('side', '-2,5 86,5 88,8 88,92 -2,92')), s ? W - 14 : 0, s ? W : 14, frame, 2).userData.frame = true;
  if (two) {
    k.solid('front', 'panel', () => {
      const slots = join(...Array.from({ length: 17 }, (_, i) => k.line('front', `${8},${2 + i * 6} ${92},${20 + i * 6}`, 9)));
      const gaps = join(...Array.from({ length: 9 }, (_, i) => k.area('front', `${10 + i * 11 + (i % 2) * 3},0 ${14 + i * 11 + (i % 2) * 3},0 ${14 + i * 11 + (i % 2) * 3},100 ${10 + i * 11 + (i % 2) * 3},100`)));
      return cut(k.area('front', '8,2 92,2 92,98 8,98'), cut(keep(slots, k.area('front', '14,8 86,8 86,92 14,92')), gaps, k.area('front', '22,18 78,18 78,38 22,38')));
    }, 10, 14, miku ? mat(0x16403c, 0.5, 0.2) : k.paint, 0.4);
    k.solid('front', 'bar', () => k.line('front', '18,40 82,54', 9), 7, 12, miku ? strap : M.silver, 0.6);
    k.net('front', 'dust', '8,2 92,2 92,98 8,98', 20, 'fine', 5);
    for (const [i, s] of ['10,8 50,92', '50,8 90,92', '50,8 10,92', '90,8 50,92'].entries()) k.solid('top', `strap${i}`, () => k.line('top', s, 20), -9 - (i % 2) * 1.6, -7.6 - (i % 2) * 1.6, i % 2 && miku ? frame : strap, 0.3);
  } else {
    k.sheet('front', 'glass', '8,2 92,2 92,98 8,98', 8, smokedGlass);
    k.solid('front', 'line', () => k.area('front', '40,2 44,2 74,98 70,98'), 10, 12, eva ? lit(0x7fd040) : gundam ? lit(0xf0c040) : RGB[1]!, 0.2);
    k.net('front', 'dust', '8,2 92,2 92,98 8,98', 26, 'slash', 22);
    for (const s of [26, 74]) k.solid('top', `strap${s}`, () => k.line('top', `16,${s} 84,${s}`, 26), -14, -11, strap, 0.6);
    for (const s of [26, 74]) for (const x of [16, 84]) k.solid('top', `clip${s}:${x}`, () => k.line('top', `${x - 3},${s} ${x + 3},${s}`, 30), -15, 2, frame, 1);
  }
  k.mark('front', rogEye, two ? 50 : 28, two ? 28 : 14, 24, two ? 9 : 7, miku ? '#d7f0ec' : gundam ? '#c83038' : ink(k), two ? 0 : 0.5);
  if (miku) { k.text('front', '01', 24, 90, 40, 9, '#e060b0'); k.text('side', 'MIKU 01', 72, 88, 26, 0.4, '#3ac0b0'); }
  if (eva) k.text('side', 'EVA-01', 74, 88, 26, 0.4, '#7fd040'); if (gundam) k.text('side', 'RX-78-2', 74, 88, 24, 0.4, '#c83038');
  k.solid('side', 'sole', () => k.area('side', '20,97 78,97 76,100 22,100'), 2, W - 2, second(k), 1); void D;
};
const z11: Look = (k, c) => {
  const { W } = k.L;
  core(k, c, { top: 'slash', topSize: 14, feet: false, frontPost: false, sideTo: 96, side: 'tinted', far: 'glass' });
  k.sheet('front', 'glass', '22,3 97,3 97,97 6,97 6,42 22,30', 3, smokedGlass);
  k.solid('front', 'plate', () => k.area('front', '3,0 34,0 34,14 22,32 12,40 3,40'), 0, 16, mat(0x55595f, 0.35, 0.8), 2).userData.frame = true;
  k.solid('front', 'spine', () => k.area('front', '3,41 11,41 11,97 3,97'), 2, 12, k.paint, 1);
  k.text('front', 'ROG', 15, 17, 22, -0.5, '#c050d8', 90, 0.8); k.mark('front', rogEye, 84, 84, 14, 1.5, '#6a5cf0', 0.9);
  k.solid('front', 'lines', () => join(k.line('front', '40,8 70,24 70,60', 0.8), k.line('front', '30,60 60,78 60,94', 0.8)), 2, 3, third(k), 0);
  for (const [i, s] of ['0,0 16,0 16,3 4,8 4,14 0,14', '100,0 84,0 84,3 96,8 96,14 100,14', '0,100 16,100 16,97 4,92 4,86 0,86', '100,100 84,100 84,97 96,92 96,86 100,86'].entries()) for (const f of [0, 1]) k.solid('side', `guard${i}${f}`, () => k.area('side', s), f ? W - 16 : -2, f ? W + 2 : 16, second(k), 2.5);
};
// --- ASUS TUF ---
const gt301: Look = (k, c) => {
  const { D, H, W } = k.L, trim = hasName(c, /Zaku/) ? mat(0x35502f, 0.55, 0.1) : hasName(c, /Pink/) ? mat(0xb87a94, 0.55, 0.1) : second(k), dark = mat(0x1d1f22, 0.6, 0.2);
  core(k, c, { frontPost: false, feet: false, sideTo: 90 });
  k.net('front', 'mesh', '18,14 82,14 82,90 18,90', 14, 'hex', 15, trim.color.getHex());
  k.solid('front', 'rim', () => cut(k.area('front', '3,0 97,0 97,100 3,100'), k.area('front', '18,14 82,14 82,90 18,90')), 10, 40, k.paint, 2).userData.frame = true;
  k.solid('front', 'cap', () => k.area('front', '10,2 90,2 76,13 24,13'), 2, 14, trim, 2);
  k.solid('front', 'chin', () => k.area('front', '24,91 76,91 90,98 10,98'), 4, 14, trim, 2);
  for (const s of ['4,2 14,14 14,34 9,40 9,62 14,68 14,90 4,98 3,98 3,2', '96,2 86,14 86,34 91,40 91,62 86,68 86,90 96,98 97,98 97,2']) k.solid('front', `cheek${s[0]}${s[1]}`, () => k.area('front', s), 0, 14, dark, 2);
  k.solid('front', 'belt', () => join(k.line('front', '16,24 86,40', 18), k.line('front', '16,62 86,40', 26), k.line('front', '16,62 86,84', 18)), 4, 12, dark, 1);
  k.print('front', 'name', 51, 51, 150, 100, 3, (g) => write(g, 'TUF GAMING', 75, 50, 21, '#a4a8ac', { turn: -33, weight: 800 }));
  k.mark('front', tufMark, 50, 7.4, 13, 1.4, ink(k));
  k.add(box(30, 56, 16, dark, D / 2 - 60, H * 0.62, -W / 2 - 7, 4));
  feet(k, dark, 14, 90); buttons(k, -62);
};
const gt302: Look = (k, c) => {
  core(k, c, { top: 'grid', topSize: 8, feet: false, frontPost: false, sideTo: 95 });
  k.net('front', 'mesh', '13,8 87,8 87,97 13,97', 5, 'grid', 13);
  k.solid('front', 'rim', () => cut(k.area('front', '2,0 98,0 98,100 2,100'), k.area('front', '13,8 87,8 87,97 13,97')), 0, 26, second(k), 2).userData.frame = true;
  k.solid('front', 'post', () => k.area('front', '88,1 97,1 97,99 88,99'), -3, 2, k.paint, 1);
  k.text('front', 'TUF GAMING', 92.5, 80, 9, -3.5, ink(k), 90); k.mark('front', tufMark, 92.5, 95, 7, -3.5, ink(k));
  for (let i = 0; i < 4; i++) k.solid('front', `io${i}`, () => k.area('front', `${30 + i * 9},3 ${35 + i * 9},3 ${35 + i * 9},4.6 ${30 + i * 9},4.6`), -0.6, 1, M.rubber, 0.2);
  feet(k, k.paint, 14, 110);
};
const gt501: Look = (k, c) => {
  const slayer = hasName(c, /Demon/), grey = slayer ? mat(0xb08a2c, 0.5, 0.3) : pale(k) ? mat(0xaab0b6, 0.7, 0.1) : mat(0x43474c, 0.75, 0.15), dark = slayer ? mat(0x2a2320, 0.6, 0.2) : pale(k) ? second(k) : mat(0x1f2124, 0.6, 0.2), { W } = k.L;
  core(k, c, { frontPost: false, feet: false, sideTo: 80 });
  k.solid('front', 'face', () => k.area('front', '18,6 82,6 92,12 92,88 82,95 18,95 8,88 8,12'), 0, 30, grey, 6);
  k.solid('front', 'rim', () => k.area('front', '14,0 86,0 98,8 98,92 86,100 14,100 2,92 2,8'), 14, 60, dark, 4).userData.frame = true;
  k.mark('front', tufMark, 50, 26, 22, -0.4, slayer ? '#2a2320' : ink(k));
  if (slayer) { k.text('front', '鬼滅', 50, 60, 44, -0.4, '#7a2a20', 90); }
  for (const s of [0, 1]) {
    k.solid('side', `flank${s}`, () => cut(k.area('side', '80,1 92,3 97,9 97,92 90,99 76,99'), k.area('side', '82,10 90,12 91,84 80,88')), s ? W - 6 : 0, s ? W : 6, dark, 1.5);
    k.sheet('side', `flankmesh${s}`, '82,10 90,12 91,84 80,88', s ? W - 3 : 3, net('hex', grey.color.getHex(), k.L.D, k.L.H, 9));
    k.solid('top', `handle${s}`, () => k.line('top', `22,${s ? 10 : 90} 78,${s ? 10 : 90}`, 22), -13, -8, mat(slayer ? 0x7a2a20 : 0x34373b, 0.95, 0), 1);
  }
  k.solid('front', 'sockets', () => k.area('front', '36,1.4 64,1.4 62,4.4 38,4.4'), 12, 18, M.rubber, 0.6); feet(k, dark, 16, 130);
};
const gt502: Look = (k, c) => {
  const { D, W, H } = k.L, handle = second(k), horizon = hasName(c, /Horizon/);
  core(k, c, { top: 'dots', feet: false, frontPost: false, sideTo: horizon ? 97 : 99, far: 'mesh' });
  k.sheet('front', 'glass', '2,3 62,3 62,96 2,96', 3, glass);
  k.solid('front', 'column', () => k.area('front', '63,2,3 97,2,6 97,97,6 63,97,3'), 0, 22, k.paint, 2).userData.frame = true;
  k.solid('front', 'groove', () => k.line('front', '69,4 69,95', 1.4), -0.3, 1, mat(0x0f1012, 0.8, 0), 0);
  k.text('front', 'TUF GAMING', 86, 34, 40, -0.6, pale(k) ? '#969ca2' : '#4a4d51', 90); k.mark('front', tufMark, 86, 86, 15, -0.6, horizon ? '#e08a2a' : ink(k), horizon ? 0.6 : 0);
  for (let i = 0; i < 4; i++) k.solid('front', `io${i}`, () => k.area('front', `65,${10 + i * 5} 67.4,${10 + i * 5} 67.4,${13 + i * 5} 65,${13 + i * 5}`), -0.6, 1, M.rubber, 0.2);
  if (!horizon) k.solid('side', 'post', () => k.area('side', '98,2 100,2 100,97 98,97'), 0, 6, k.paint, 0.6);
  for (const z of [-1, 1]) { k.add(box(D * 0.62, 7, 20, handle, 0, H + 8, z * (W / 2 - 22), 3)); for (const x of [-1, 1]) k.add(box(26, 14, 22, handle, x * D * 0.3, H + 3, z * (W / 2 - 22), 3)); }
  for (const [id, y] of [['crown', 0], ['base', 96]] as const) for (const back of [0, 1]) k.solid('side', `${id}${back}`, () => k.area('side', `0,${y} 100,${y} 100,${y + 2.5} 0,${y + 2.5}`), back ? W - 12 : -1, back ? W + 1 : 12, second(k), 1);
  for (const x of [-1, 0, 1]) for (const z of [-1, 1]) k.solid('side', `foot${x}${z}`, () => k.area('side', `${50 + x * 40 - 5},98 ${50 + x * 40 + 5},98 ${50 + x * 40 + 3.4},101.4 ${50 + x * 40 - 3.4},101.4`), z > 0 ? 6 : W - 30, z > 0 ? 30 : W - 6, second(k), 1);
};

// --- Other makers. Drawn from general knowledge of each design. ---
const north: Look = (k, c) => {
  const { D, W, H } = k.L, brass = mat(0xa88446, 0.35, 0.85), n = Math.round((W - 30) / 13.5);
  core(k, c, { top: 'fine', topSize: 6, feet: false, frontPost: false, sideTo: 95 });
  k.net('front', 'mesh', '6,5 94,5 94,96 6,96', 12, 'fine', 6);
  k.solid('front', 'rim', () => cut(k.area('front', '2,1,6 98,1,6 98,98,6 2,98,6'), k.area('front', '6.5,4,3 93.5,4,3 93.5,95,3 6.5,95,3')), 0, 22, k.paint, 1.5).userData.frame = true;
  k.add(mesh(geo(`${k.key}:slats`, () => extrude(join(...Array.from({ length: n }, (_, i) => rect(-(W - 30) / 2 + (i + 0.18) * ((W - 30) / n), -(H * 0.45) + 4, -(W - 30) / 2 + (i + 0.78) * ((W - 30) / n), H * 0.46 - 4, 2.5))), -8, 0, 1.2)), M.wood));
  k.place('front', k.g.children.pop()!, 1, 0, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(cyl(11, 12, brass, 'y', x * (D / 2 - 40), 6, z * (W / 2 - 30)));
  k.solid('top', 'strip', () => k.area('top', '88,8 96,8 96,92 88,92'), -0.6, 1, k.paint, 0.4); k.add(cyl(6, 2.4, brass, 'y', D / 2 - 34, H + 0.6, 30), box(6, 1.4, 14, M.rubber, D / 2 - 34, H + 0.4, 0), box(6, 1.4, 14, M.rubber, D / 2 - 34, H + 0.4, -22));
  k.solid('rear', 'tab', () => k.area('rear', '44,2 56,2 56,9 44,9'), -1.4, 1, mat(0x6b4a2c, 0.9, 0), 0.4);
};
const terra: Look = (k, c) => {
  const { D, H, W } = k.L, metal = mat(0x3a3e43, 0.4, 0.75);
  core(k, c, { top: null, side: null, far: 'solid', feet: false, frontPost: false });
  for (const s of [0, 1]) k.solid('side', `panel${s}`, () => cut(k.area('side', '0,3,3 100,3,3 100,94,3 0,94,3'), ...Array.from({ length: 21 }, (_, i) => k.area('side', `${10 + i * 3.8},14,1.4 ${12 + i * 3.8},14,1.4 ${12 + i * 3.8},46,1.4 ${10 + i * 3.8},46,1.4`)), ...Array.from({ length: 21 }, (_, i) => k.area('side', `${10 + i * 3.8},54,1.4 ${12 + i * 3.8},54,1.4 ${12 + i * 3.8},84,1.4 ${10 + i * 3.8},84,1.4`))), s ? W - 3 : 0, s ? W : 3, metal, 0.6).userData[s ? 'solid' : 'passThrough'] = true;
  k.solid('front', 'plate', () => k.area('front', '1,3,3 99,3,3 99,66,1 1,66,1'), 0, 4, metal, 0.8).userData.frame = true;
  k.solid('front', 'wood', () => k.area('front', '1,67 99,67 99,94,3 1,94,3'), 0, 7, M.wood, 1.2);
  k.solid('top', 'lid', () => cut(k.area('top', '0,0 100,0 100,100 0,100'), ...Array.from({ length: 26 }, (_, i) => k.area('top', `${12 + i * 3},14,1 ${13.6 + i * 3},14,1 ${13.6 + i * 3},86,1 ${12 + i * 3},86,1`))), 2, 5, metal, 0.6);
  for (const x of [-1, 1]) k.add(box(16, 8, W - 30, M.rubber, x * (D / 2 - 36), 6, 0, 2));
  k.solid('front', 'port', () => k.area('front', '44,78 56,78 56,83 44,83'), -0.6, 1, M.rubber, 0.3); void H;
};
const a3: Look = (k, c) => {
  core(k, c, { top: 'fine', topSize: 6, side: 'mesh', far: 'mesh', frontPost: false });
  k.solid('front', 'plate', () => cut(k.area('front', '1,2,3 99,2,3 99,96,3 1,96,3'), k.area('front', '6,5,2 94,5,2 94,80,2 6,80,2')), 0, 6, k.paint, 1).userData.frame = true;
  k.net('front', 'mesh', '6,5 94,5 94,80 6,80', 3, 'fine', 6); k.text('front', 'LIAN LI', 50, 90, 9, -0.4, ink(k));
};
const meshFront = (kind: Mesh, size: number, o: { open?: Corners; rim?: number; chin?: string; color?: 'second'; extra?: Look; top?: Mesh } = {}): Look => (k, c) => {
  const open = o.open ?? '6,4,4 94,4,4 94,92,4 6,92,4';
  core(k, c, { top: o.top ?? 'dots', frontPost: false, sideTo: 95 });
  k.net('front', 'mesh', open, 6, kind, size, o.color ? second(k).color.getHex() : k.hex);
  k.solid('front', 'rim', () => cut(k.area('front', '1,0.6,5 99,0.6,5 99,97.6,5 1,97.6,5'), k.area('front', open)), 0, 26, k.paint, 1.8).userData.frame = true;
  if (o.chin) k.text('front', o.chin, 50, 95, 9, -0.4, ink(k));
  buttons(k); o.extra?.(k, c);
};
const panorama = (o: { column?: [number, number]; curve?: boolean; name?: string; extra?: Look; far?: 'mesh' | 'solid'; tint?: boolean } = {}): Look => (k, c) => {
  core(k, c, { frontPost: false, sideTo: o.curve ? 94 : 99, far: o.far ?? (c.psuPosition === 'behind' ? 'mesh' : 'solid') });
  const { D, W, H } = k.L, [a, b] = o.column ?? [99, 100], from = o.curve ? 10 : 1;
  k.sheet('front', 'glass', `${from},3 ${a},3 ${a},96 ${from},96`, 2, glass);
  if (o.curve) {
    const r = W * 0.1, pane = mesh(geo(`${k.key}:bend`, () => new THREE.CylinderGeometry(r, r, H * 0.93, 16, 1, true, 0, Math.PI / 2)), glass, D / 2 - 2 - r, H * 0.505, W / 2 - 1 - r);
    pane.castShadow = false; pane.userData.passThrough = true; k.add(pane);
  }
  if (b > a && a < 98) k.solid('front', 'column', () => k.area('front', `${a},1.4,3 ${b},1.4,3 ${b},97,3 ${a},97,3`), 0, 18, k.paint, 1.6).userData.frame = true;
  k.solid('front', 'sill', () => join(k.area('front', '0.6,0.6 99.4,0.6 99.4,3 0.6,3'), k.area('front', '0.6,96 99.4,96 99.4,98 0.6,98')), o.curve ? 12 : 0, 24, k.paint, 1);
  if (o.name) k.text('front', o.name, 50, 97, 7, -0.3, ink(k));
  buttons(k); o.extra?.(k, c);
};
const o11: Look = panorama({ column: [88, 99], extra: (k) => { const { D, W, H } = k.L; k.solid('front', 'trim', () => k.area('front', '89.5,3 97.5,3 97.5,95 89.5,95'), -1, 1, third(k), 0.6); k.text('front', 'LIAN LI', 93.5, 88, 8, -1.6, ink(k), 90); k.add(boxes(`${k.key}:vents`, () => Array.from({ length: 16 }, (_, i) => [3, 1, W * 0.5, -D * 0.34 + i * 20, H - 1, 20]), M.rubber)); } });
const y60: Look = (k, c) => {
  core(k, c, { frontPost: false, sideTo: 80, far: 'mesh', feet: false, corner: k.L.D * 0.2 });
  const { D, W, H } = k.L, black = mat(0x1b1d20, 0.5, 0.2);
  k.sheet('front', 'glass', '32,3 86,3 86,94 32,94', 2, glass);
  // Pane across the corner
  const x0 = D * 0.3, x1 = D / 2 - 2, z0 = W / 2 - 1, z1 = W * 0.18, len = Math.hypot(x1 - x0, z0 - z1), pane = mesh(geo(`plane:${len}:${H * 0.91}`, () => new THREE.PlaneGeometry(len, H * 0.91)), glass, (x0 + x1) / 2, H * 0.515, (z0 + z1) / 2);
  pane.rotation.y = Math.atan2(z0 - z1, x1 - x0); pane.castShadow = false; pane.userData.passThrough = true; k.add(pane);
  k.solid('front', 'column', () => k.area('front', '86,1 99,1,4 99,97,4 86,97'), 0, 20, k.paint, 2).userData.frame = true;
  for (const [y, h] of [[H - 5, 10], [18, 14]] as const) { const p = mesh(geo(`${k.key}:lip${h}`, () => extrude(cut(poly([[-D / 2, -W / 2], [D / 2, -W / 2, 6], [D / 2, z1 - 0], [x0, W / 2], [-D / 2, W / 2]]), poly([[-D / 2 + 12, -W / 2 + 12], [D / 2 - 12, -W / 2 + 12], [D / 2 - 12, z1 - 8], [x0 - 6, W / 2 - 12], [-D / 2 + 12, W / 2 - 12]])), -h / 2, h / 2, 1.5)), k.paint, 0, y, 0); p.rotation.x = Math.PI / 2; p.userData.frame = true; k.add(p); }
  k.text('front', 'HYTE', 92.5, 92, 11, -0.6, ink(k), 90); k.add(box(D * 0.7, 10, W * 0.7, black, -D * 0.1, 5, 0, 3)); buttons(k, -D * 0.24);
};
const flux: Look = meshFront('fine', 6, { open: '8,12,4 92,12,4 92,95,4 8,95,4', extra: (k) => { k.solid('front', 'wood', () => k.area('front', '4,3,3 96,3,3 96,9.6,2 4,9.6,2'), -3, 4, mat(0x5e3d26, 0.6, 0), 1.2); k.solid('front', 'keel', () => k.area('front', '49,12 51,12 51,95 49,95'), 2, 9, third(k), 0.6); k.text('front', 'ANTEC', 50, 6.4, 9, -3.5, '#c9b79a'); } });
const dx500: Look = meshFront('fine', 6, { extra: (k) => { for (const s of ['12,8 14,8 22,50 14,88 12,88 20,50', '88,8 86,8 78,50 86,88 88,88 80,50']) k.solid('front', `led${s[0]}`, () => k.area('front', s), -0.5, 6, RGB[s[0] === '1' ? 0 : 3]!, 0.4); k.text('front', 'be quiet!', 50, 95, 9, -0.4, ink(k)); } });
const l216: Look = meshFront('fine', 7, { open: '7,3,3 93,3,3 93,94,3 7,94,3', chin: 'LANCOOL 216', extra: (k) => { k.solid('front', 'cross', () => k.area('front', '7,48 93,48 93,49.4 7,49.4'), 3, 8, second(k), 0.4); for (const s of ['3,3 5.4,3 5.4,94 3,94', '94.6,3 97,3 97,94 94.6,94']) k.solid('front', `led${s[0]}`, () => k.area('front', s), -0.5, 2, RGB[s[0] === '3' ? 0 : 3]!, 0.3); } });
const l207: Look = meshFront('fine', 6, { open: '5,3,4 95,3,4 95,72,4 5,72,4', extra: (k) => { k.net('front', 'low', '5,75 95,75 95,95 5,95', -0.4, 'slash', 12, second(k).color.getHex()); k.text('front', 'LANCOOL 207', 50, 73.7, 6, -0.4, ink(k)); } });
const h5: Look = meshFront('fine', 6, { open: '5,3,5 95,3,5 95,95,5 5,95,5', top: 'fine', extra: (k) => { k.net('far', 'cpuvent', '70,30 92,30 92,90 70,90', 0, 'fine', 6, second(k).color.getHex()); } });
const frame4000: Look = meshFront('why', 15, { open: '5,3,4 95,3,4 95,95,4 5,95,4', top: 'why', chin: 'CORSAIR' });
const q300: Look = (k, c) => { core(k, c, { top: null }); const dark = second(k).color.getHex(); k.net('front', 'mesh', '3,3 97,3 97,95 3,95', 2, 'tri', 26, dark); k.net('front', 'dust', '3,3 97,3 97,95 3,95', 5, 'fine', 5); k.net('top', 'filter', '3,4 97,4 97,96 3,96', 1, 'tri', 26, dark); k.solid('side', 'knobs', () => join(...[8, 92].flatMap((x) => [8, 90].map((y) => circle((x / 100 - 0.5) * k.L.D, (0.5 - y / 100) * k.L.H, 7, 24)))), -4, 1, M.darkSteel, 1); k.solid('far', 'io', () => k.area('far', '4,30,3 10,30,3 10,64,3 4,64,3'), -4, 0, M.plastic, 1); };
const ch560: Look = meshFront('grid', 11, { open: '6,3,4 94,3,4 94,95,4 6,95,4', chin: 'DEEPCOOL', color: 'second', top: 'grid' });
const nv5: Look = panorama({ column: [97, 99.4], extra: (k) => { k.solid('side', 'glow', () => k.area('side', '4,78.4 96,78.4 96,79.2 4,79.2'), 2, 4, RGB[1]!, 0.2); k.solid('side', 'glow2', () => k.area('side', '96,20 97,20 97,79.2 96,79.2'), 2, 4, RGB[2]!, 0.2); k.solid('side', 'apron', () => k.area('side', '0,80 100,80 100,97 0,97'), 1.5, 4, k.paint, 0.5); } });
const king95: Look = panorama({ curve: true, column: [88, 99], extra: (k) => { k.text('front', 'MONTECH', 93.5, 84, 9, -0.6, ink(k), 90); } });
const h9: Look = panorama({ column: [84, 99], extra: (k) => { k.net('front', 'mesh', '86,4 97,4 97,94 86,94', -0.4, 'fine', 6, second(k).color.getHex()); } });
const c3500: Look = panorama({ column: [97, 99.4], extra: (k) => { k.net('side', 'low', '4,82 96,82 96,95 4,95', 0.4, 'why', 13); } });
void dragonShield;

const LOOKS: [RegExp, Look][] = [
  [/Cronox/, cronox], [/GR20/, gr20], [/Hyperion/, hyperion], [/Helios/, helios], [/Z11/, z11], [/GT301/, gt301], [/GT302/, gt302], [/GT501/, gt501], [/GT502/, gt502],
  [/North/, north], [/Terra/, terra], [/A3-mATX/, a3], [/Lancool 207/, l207], [/Lancool 216/, l216], [/O11/, o11], [/H5 Flow/, h5], [/H9 Flow/, h9], [/4000D/, frame4000], [/3500X/, c3500], [/Q300L/, q300], [/Flux/, flux], [/Y60/, y60], [/King 95/, king95], [/NV5/, nv5], [/500DX/, dx500], [/CH560/, ch560],
];
/** How much further in the front fans sit, behind a deep front panel. */
export const frontDepth = (name?: string): number => (/Hyperion/.test(name ?? '') ? 46 : /GT501/.test(name ?? '') ? 34 : 0);
/** Whether a case has a look of its own. */
export const caseLook = (name: string): boolean => LOOKS.some(([r]) => r.test(name));
/** The empty case. Cases added later without a look of their own get one that suits their kind of front. */
export function caseModel(c: CaseInfo, L: Room): THREE.Group {
  const k = new Cabinet((c.name ?? 'case').replace(/\W+/g, '-'), L, c.color ?? 'black');
  const look = LOOKS.find(([r]) => r.test(c.name ?? ''))?.[1] ?? (c.front === 'wood' ? north : c.front === 'sff' ? terra : c.front === 'open' ? gr20 : c.front === 'glass' ? panorama({ column: [97, 99.4] }) : meshFront('fine', 6));
  look(k, c);
  return k.g;
}
