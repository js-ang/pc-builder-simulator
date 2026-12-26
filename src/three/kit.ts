// Shared shapes and materials. Everything is modelled in millimetres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const geometries = new Map<string, THREE.BufferGeometry>();
/** Builds a geometry once and reuses it. */
export function geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geometries.get(key);
  if (!g) geometries.set(key, (g = make()));
  return g as T;
}

const materials = new Map<string, THREE.MeshStandardMaterial>();
export function mat(color: number, rough = 0.55, metal = 0.2, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  const key = `${color}:${rough}:${metal}:${JSON.stringify(extra)}`;
  let m = materials.get(key);
  if (!m) materials.set(key, (m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra })));
  return m;
}

export const M = {
  steel: mat(0xb9c1c9, 0.32, 0.95),
  darkSteel: mat(0x3a424b, 0.42, 0.8),
  black: mat(0x1b1f24, 0.5, 0.35),
  plastic: mat(0x14171b, 0.72, 0.05),
  rubber: mat(0x101215, 0.9, 0),
  fins: mat(0xa9b1b8, 0.38, 0.9),
  blackFins: mat(0x2a2f35, 0.45, 0.75),
  copper: mat(0xc47a4a, 0.3, 0.95),
  gold: mat(0xd9b25a, 0.3, 0.95),
  pcb: mat(0x222a33, 0.6, 0.1),
  white: mat(0xc4c9ce, 0.5, 0.05),
  silver: mat(0xc7cdd3, 0.35, 0.75),
  wood: mat(0x8a5a35, 0.6, 0),
};

const PAINT: Record<string, number> = { red: 0xa3262c, purple: 0x5b3d86, pink: 0xd993ae, green: 0x4d6b45, yellow: 0xd0a43a };

/** Body colour for a part's colour name in the data files. */
export function body(color: string): THREE.MeshStandardMaterial {
  if (color === 'white') return M.white;
  if (color === 'silver') return M.silver;
  if (color === 'grey' || color === 'gray') return mat(0x565f69, 0.45, 0.55);
  return color in PAINT ? mat(PAINT[color]!, 0.5, 0.1) : M.black;
}

/** Lit materials whose colour drifts through the rainbow. The stage updates them each frame. */
export const RGB: THREE.MeshStandardMaterial[] = Array.from({ length: 6 }, () =>
  new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, emissiveIntensity: 1.9, roughness: 0.4 }));
export function setRgbTime(t: number): void {
  RGB.forEach((m, i) => {
    const c = m.emissive.setHSL((t * 0.045 + 0.5 + i * 0.07) % 1, 0.95, 0.55);
    // Yellow and green look far brighter than blue, so even them out.
    m.emissiveIntensity = 0.95 / (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b + 0.28);
  });
}
setRgbTime(0);

export function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}

/** Box centred on x, y, z. r rounds the corners. */
export function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0): THREE.Mesh {
  const g = geo(`box:${w}:${h}:${d}:${r}`, () => (r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d)));
  return mesh(g, m, x, y, z);
}

export function cyl(r: number, h: number, m: THREE.Material, axis: 'x' | 'y' | 'z', x = 0, y = 0, z = 0, seg = 32): THREE.Mesh {
  const o = mesh(geo(`cyl:${r}:${h}:${seg}`, () => new THREE.CylinderGeometry(r, r, h, seg)), m, x, y, z);
  if (axis === 'x') o.rotation.z = Math.PI / 2;
  if (axis === 'z') o.rotation.x = Math.PI / 2;
  return o;
}

/** Many small boxes joined into one mesh. */
export function boxes(key: string, list: () => [w: number, h: number, d: number, x: number, y: number, z: number][], m: THREE.Material): THREE.Mesh {
  return mesh(geo(`many:${key}`, () => mergeGeometries(list().map(([w, h, d, x, y, z]) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)))), m);
}

/** Stack of thin fins filling w x h x d, stacked along one axis. */
export function fins(w: number, h: number, d: number, axis: 'x' | 'y' | 'z', pitch: number, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const span = { x: w, y: h, z: d }[axis];
  const n = Math.max(2, Math.round(span / pitch));
  const o = boxes(`fins:${w}:${h}:${d}:${axis}:${n}`, () => Array.from({ length: n }, (_, i) => {
    const p = -span / 2 + (span * (i + 0.5)) / n;
    const t = (span / n) * 0.35;
    return axis === 'x' ? [t, h, d, p, 0, 0] : axis === 'y' ? [w, t, d, 0, p, 0] : [w, h, t, 0, 0, p];
  }), m);
  o.position.set(x, y, z);
  return o;
}

const textures = new Map<string, THREE.Texture>();
/** Flat printed label, facing +z. */
export function label(text: string, w: number, h: number, o: { color?: string; bg?: string; glow?: number; weight?: number; align?: 'left' | 'center' } = {}): THREE.Mesh {
  const key = `${text}:${w}:${h}:${JSON.stringify(o)}`;
  let tex = textures.get(key);
  if (!tex) {
    const c = document.createElement('canvas');
    const s = Math.min(8, 1024 / w);
    c.width = Math.round(w * s);
    c.height = Math.round(h * s);
    const g = c.getContext('2d')!;
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, c.width, c.height); }
    g.fillStyle = o.color ?? '#dfe6ec';
    g.textBaseline = 'middle';
    g.textAlign = o.align ?? 'center';
    const lines = text.split('\n');
    let size = (c.height / lines.length) * 0.78;
    const font = () => { g.font = `${o.weight ?? 600} ${size}px "Saira Variable", sans-serif`; };
    font();
    const widest = Math.max(...lines.map((l) => g.measureText(l).width));
    if (widest > c.width * 0.94) { size *= (c.width * 0.94) / widest; font(); }
    lines.forEach((l, i) => g.fillText(l, o.align === 'left' ? c.width * 0.03 : c.width / 2, (c.height * (i + 0.5)) / lines.length));
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    textures.set(key, tex);
  }
  const m = o.glow
    ? new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: o.glow, transparent: true, roughness: 0.6 })
    : new THREE.MeshStandardMaterial({ map: tex, color: 0xb4b4b4, transparent: true, roughness: 0.75 });
  const p = mesh(geo(`plane:${w}:${h}`, () => new THREE.PlaneGeometry(w, h)), m);
  p.castShadow = false;
  return p;
}

const boards = new Map<string, THREE.MeshStandardMaterial>();
/** Circuit board with faint copper traces. */
export function circuit(base: string, trace: string, w: number, h: number): THREE.MeshStandardMaterial {
  const key = `${base}:${w}:${h}`;
  let m = boards.get(key);
  if (m) return m;
  const c = document.createElement('canvas');
  c.width = w * 4;
  c.height = h * 4;
  const g = c.getContext('2d')!;
  g.fillStyle = base;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = g.fillStyle = trace;
  g.lineWidth = 2;
  // Bundles of parallel lines with one 45 degree bend. A fixed sequence keeps every board identical.
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let b = 0; b < 46; b++) {
    const x = next() * c.width, y = next() * c.height, len = 80 + next() * 260, bend = 30 + next() * 70, n = 3 + Math.floor(next() * 7), flat = next() > 0.5, dir = next() > 0.5 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const o = i * 7;
      g.beginPath();
      if (flat) { g.moveTo(x, y + o); g.lineTo(x + len, y + o); g.lineTo(x + len + bend, y + o + bend * dir); g.lineTo(x + len * 1.6 + bend, y + o + bend * dir); }
      else { g.moveTo(x + o, y); g.lineTo(x + o, y + len); g.lineTo(x + o + bend * dir, y + len + bend); g.lineTo(x + o + bend * dir, y + len * 1.6 + bend); }
      g.stroke();
      g.beginPath();
      g.arc(flat ? x : x + o, flat ? y + o : y, 3, 0, 7);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  boards.set(key, (m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.15 })));
  return m;
}

let holes: THREE.Texture | null = null;
/** Perforated sheet metal. */
export function perforated(color: number, w: number, h: number): THREE.MeshStandardMaterial {
  if (!holes) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#000';
    for (const [x, y] of [[16, 16], [48, 48]] as const) { g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); }
    holes = new THREE.CanvasTexture(c);
    holes.wrapS = holes.wrapT = THREE.RepeatWrapping;
  }
  const key = `holes:${w}:${h}`;
  let t = textures.get(key);
  if (!t) { t = holes.clone(); t.repeat.set(w / 7, h / 7); t.anisotropy = 8; textures.set(key, t); }
  return new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.5, alphaMap: t, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
}

export const glass = new THREE.MeshPhysicalMaterial({
  color: 0x05080c, transparent: true, opacity: 0.1, roughness: 0.03, metalness: 0, depthWrite: false, envMapIntensity: 3, specularIntensity: 0.3, side: THREE.DoubleSide,
});
export const smokedGlass = new THREE.MeshPhysicalMaterial({
  color: 0x05080c, transparent: true, opacity: 0.4, specularIntensity: 0.3, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false,
});

/** Flat plate with round holes, lying in XY and extruded towards +z. */
export function plate(key: string, w: number, h: number, depth: number, holeList: [x: number, y: number, r: number][], corner = 3): THREE.BufferGeometry {
  return geo(`plate:${key}:${w}:${h}:${depth}`, () => {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2, r = corner;
    s.moveTo(x + r, y).lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r).lineTo(x + w, y + h - r)
      .quadraticCurveTo(x + w, y + h, x + w - r, y + h).lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r).lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
    for (const [hx, hy, hr] of holeList) s.holes.push(new THREE.Path().absarc(hx, hy, hr, 0, Math.PI * 2, true));
    return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 40 });
  });
}

/** Curved fan blades and hub, turning around z. */
export function rotor(radius: number, blades: number, depth: number, m: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const hub = radius * 0.32;
  const bladeGeo = geo(`blades:${radius}:${blades}:${depth}`, () => {
    const pos: number[] = [], idx: number[] = [];
    const R = 7, C = 5, arc = ((Math.PI * 2) / blades) * 0.82;
    for (let b = 0; b < blades; b++) {
      const start = pos.length / 3;
      for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++) {
        const f = i / R, t = j / C, r = hub * 0.95 + (radius - hub * 0.95) * f;
        const a = (b / blades) * Math.PI * 2 + (t - 0.5) * arc * (1.05 - 0.25 * f) + f * 0.55;
        pos.push(Math.cos(a) * r, Math.sin(a) * r, (t - 0.5) * depth * (1 - 0.35 * f) + Math.sin(t * Math.PI) * depth * 0.1);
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
  });
  g.add(mesh(bladeGeo, m), cyl(hub, depth * 0.95, m, 'z'));
  g.userData.spin = true;
  return g;
}

const bladeMat = (c: number, o = 1) => mat(c, 0.55, 0.05, o < 1 ? { side: THREE.DoubleSide, transparent: true, opacity: o } : { side: THREE.DoubleSide });

/** Square cooling fan, 25 mm deep, facing +z. */
export function fanModel(size: number, o: { rgb?: boolean; color?: string; depth?: number } = {}): THREE.Group {
  const g = new THREE.Group();
  const d = o.depth ?? 25, r = size / 2 - 3.5, light = o.color === 'white';
  const frame = o.color === 'grey' ? mat(0x7d7468, 0.65, 0.05) : light ? M.white : M.plastic;
  const holesAt = size / 2 - 7.5;
  const f = mesh(plate(`fan${size}`, size, size, d, [[0, 0, r], ...([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([x, y]) => [x * holesAt, y * holesAt, 2.4] as [number, number, number])], 8), frame);
  f.position.z = -d / 2;
  const blades = rotor(r - 1.5, o.rgb ? 9 : 7, d * 0.62, o.rgb ? bladeMat(0xdfe8f0, 0.5) : o.color === 'grey' ? bladeMat(0x4b382c) : light ? bladeMat(0xe8ebee) : bladeMat(0x22272d));
  blades.position.z = 1.5;
  g.add(f, blades);
  g.add(boxes(`struts:${size}:${d}`, () => [[size - 10, 4, 3, 0, 0, -d / 2 + 2], [4, size - 10, 3, 0, 0, -d / 2 + 2]], frame));
  g.add(cyl(size * 0.17, 4, frame, 'z', 0, 0, -d / 2 + 2.5));
  if (o.rgb) {
    const ring = geo(`ring:${size}`, () => new THREE.TorusGeometry(r - 0.5, 1.7, 10, 72));
    g.add(mesh(ring, RGB[0]!, 0, 0, d / 2), mesh(ring, RGB[2]!, 0, 0, -d / 2 + 1));
    g.add(cyl(size * 0.09, 1, RGB[4]!, 'z', 0, 0, d * 0.31 + 2));
  }
  return g;
}

export function tube(points: THREE.Vector3[], r: number, m: THREE.Material): THREE.Mesh {
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'centripetal'), 48, r, 12), m);
}

/** Dashed-looking outline that stands in for a part not chosen yet. */
export function ghost(w: number, h: number, d: number, x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  const b = geo(`box:${w}:${h}:${d}:0`, () => new THREE.BoxGeometry(w, h, d));
  const edges = new THREE.LineSegments(geo(`edge:${w}:${h}:${d}`, () => new THREE.EdgesGeometry(b)), ghostLine);
  const fill = new THREE.Mesh(b, ghostFill);
  g.add(edges, fill);
  g.position.set(x, y, z);
  return g;
}
const ghostLine = new THREE.LineBasicMaterial({ color: 0x5f7488, transparent: true, opacity: 0.75 });
const ghostFill = new THREE.MeshBasicMaterial({ color: 0x7f97ad, transparent: true, opacity: 0.035, depthWrite: false });
