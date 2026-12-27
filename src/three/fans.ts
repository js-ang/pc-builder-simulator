// Cooling fans, one look per product line. A fan faces +z and is centred on the origin.
import * as THREE from 'three';
import { dragon, falcon, shield, stamp } from './gpu/art.ts';
import { rogEye, tufMark } from './gpu/asus.ts';
import { axial, write } from './gpu/frame.ts';
import { M, RGB, cyl, geo, mat, mesh } from './kit.ts';
import { Plan, type Ctx } from './plan.ts';
import { type Area, band, circle, cut, join, poly, rect } from './shapes.ts';

type Light = 'glow' | 'rim' | 'inner' | 'hub' | 'side' | 'corner' | 'mirror' | 'tips';
interface Look {
  /** Frame shape: soft corners, cut corners, a ring with ears, or a block that joins to the next fan. */
  shape?: 'soft' | 'cut' | 'ring' | 'block';
  frame?: THREE.MeshStandardMaterial; pads?: THREE.MeshStandardMaterial; blade?: THREE.MeshStandardMaterial;
  n?: number; sweep?: number; hub?: number; chord?: number; ring?: boolean; deep?: number;
  cap?: [text: string, color?: string, bg?: string, size?: number]; mark?: [(g: Ctx, c: string) => void, string, string?];
  lights?: Light[]; screen?: boolean; bolts?: boolean;
}
const flat = (c: number, r = 0.6, m = 0.05, o: THREE.MeshStandardMaterialParameters = {}) => mat(c, r, m, { side: THREE.DoubleSide, ...o });
const black = mat(0x1d1f22, 0.62, 0.1), dim = flat(0x26292d), grey = flat(0x565c63), frost = flat(0xd3dbe2, 0.4, 0, { transparent: true, opacity: 0.62 }), snow = mat(0xc4c9ce, 0.55, 0.05), snowBlade = flat(0xc9ced3), clear = flat(0xe8eef4, 0.25, 0, { transparent: true, opacity: 0.4 });
const beige = mat(0xa39274, 0.65, 0.02), brown = flat(0x4f2f22), rust = mat(0x6e3423, 0.7, 0);

let rainbow: THREE.MeshStandardMaterial | null = null;
/** Light spread behind the blades of a lit fan. */
function glow(): THREE.MeshStandardMaterial {
  if (rainbow) return rainbow;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!, s = g.createConicGradient(0.6, 128, 128);
  for (let i = 0; i <= 12; i++) s.addColorStop(i / 12, `hsl(${(i * 30 + 170) % 360} 85% ${55 - 12 * Math.abs(Math.sin((i * Math.PI) / 6))}%)`);
  g.fillStyle = s; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (rainbow = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.62, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
}

const LINES: [RegExp, (n: string, light: boolean, pale: boolean) => Look][] = [
  [/^ARCTIC.*Pro/, (_n, l) => ({ n: 7, sweep: 0.55, hub: 0.27, chord: 0.95, ring: true, cap: ['ARCTIC'], lights: l ? ['glow'] : [] })],
  [/^ARCTIC F12/, () => ({ shape: 'ring', n: 9, sweep: 0.35, hub: 0.32, chord: 0.7, cap: ['ARCTIC'] })],
  [/^ARCTIC.*P1[24]/, (n, l) => ({ n: 5, sweep: 0.7, hub: 0.3, chord: 1.05, ring: /Max/.test(n), deep: /Slim/.test(n) ? 15 : 25, cap: ['ARCTIC', '#8b9096', '#1b1d20', 0.42], lights: l ? ['glow', 'inner'] : [] })],
  [/ROG Strix XF/, () => ({ shape: 'cut', n: 7, sweep: 0.5, hub: 0.3, blade: grey, mark: [rogEye, '#d2d5d8'], pads: mat(0x3a3e43, 0.5, 0.4) })],
  [/ROG/, (_n, l) => ({ shape: 'cut', n: 8, sweep: 0.55, hub: 0.3, chord: 0.9, mark: [rogEye, '#d2d5d8'], pads: mat(0x3a3e43, 0.5, 0.4), lights: l ? ['glow'] : [] })],
  [/TUF.*TR/, () => ({ shape: 'cut', n: 7, sweep: 0.5, hub: 0.3, chord: 1, mark: [tufMark, '#7d8288'], pads: black, lights: ['glow', 'side'] })],
  [/TUF/, (_n, l) => ({ shape: 'cut', n: 7, sweep: 0.5, hub: 0.28, chord: 1, mark: [tufMark, '#d2d5d8'], pads: black, lights: l ? ['glow', 'hub'] : [] })],
  [/ProArt/, () => ({ shape: 'soft', n: 7, sweep: 0.7, hub: 0.32, chord: 0.95, cap: ['', '#000', '#17181a'], bolts: true })],
  [/Prime/, () => ({ shape: 'soft', n: 9, sweep: 0.5, hub: 0.3, cap: ['ASUS', '#2a2d31', '#8d949b', 0.5], lights: ['glow'] })],
  [/Halo/, () => ({ n: 7, sweep: 0.5, hub: 0.3, chord: 0.9, cap: ['CM', '#c9ccd0'], lights: ['rim', 'inner'] })],
  [/SF120P/, () => ({ shape: 'cut', n: 11, sweep: 0.35, hub: 0.34, chord: 0.75, ring: true, blade: grey, cap: ['CM'], pads: grey })],
  [/Mobius/, (n, l) => ({ shape: 'soft', n: /OC/.test(n) ? 9 : 7, sweep: 0.6, hub: 0.3, chord: 0.95, ring: true, cap: ['MOBIUS', '#a4a9ae', '#1b1d20', 0.38], lights: l ? ['glow', 'tips'] : [] })],
  [/Cooler Master|SickleFlow/, (_n, l) => ({ n: 7, sweep: 0.8, hub: 0.3, chord: 0.82, cap: ['CM', '#a4a9ae'], pads: mat(0x34373b, 0.6, 0.2), lights: l ? ['glow'] : [] })],
  [/LL120|QL1/, (n) => ({ shape: 'soft', n: 7, sweep: 0.6, hub: 0.32, cap: ['CORSAIR', '#c9ccd0', '#1b1d20', 0.34], lights: /QL/.test(n) ? ['rim', 'inner', 'hub', 'side'] : ['rim', 'inner'], blade: clear })],
  [/QX1/, () => ({ shape: 'block', n: 7, sweep: 0.55, hub: 0.32, cap: ['CORSAIR', '#c9ccd0', '#1b1d20', 0.34], lights: ['rim', 'inner', 'hub', 'side'], blade: clear })],
  [/LX1/, () => ({ shape: 'block', n: 7, sweep: 0.55, hub: 0.4, cap: ['LINK', '#c9ccd0', '#101114', 0.4], lights: ['mirror', 'inner', 'side'] })],
  [/RX1|Titan|Link/, (_n, l) => ({ shape: 'block', n: 9, sweep: 0.5, hub: 0.32, chord: 0.85, cap: ['CORSAIR', '#8b9096', '#1b1d20', 0.34], lights: l ? ['glow'] : [] })],
  [/ML1/, () => ({ n: 7, sweep: 0.4, hub: 0.34, chord: 0.8, pads: mat(0x4a4f55, 0.6, 0.2), cap: ['ML', '#8b9096'] })],
  [/AF120|Capellix/, (_n, l) => ({ n: 9, sweep: 0.5, hub: 0.32, cap: ['CORSAIR', '#8b9096', '#2a2d31', 0.34], lights: l ? ['glow'] : [] })],
  [/Corsair|RS1/, (_n, l) => ({ n: 8, sweep: 0.55, hub: 0.3, chord: 0.86, ring: true, cap: ['CORSAIR', '#a4a9ae', '#1b1d20', 0.34], lights: l ? ['glow'] : [] })],
  [/Dynamic X2/, () => ({ n: 7, sweep: 0.3, hub: 0.32, chord: 0.72, blade: snowBlade, frame: black, cap: ['FRACTAL', '#5a5f65', '#c4c8cc', 0.34] })],
  [/Fractal/, (n, l) => ({ shape: /Prisma/.test(n) ? 'soft' : 'ring', n: 9, sweep: 0.4, hub: 0.32, chord: 0.76, cap: ['F', '#c9ccd0'], lights: l ? (/Prisma/.test(n) ? ['rim'] : ['glow']) : [] })],
  [/P28/, () => ({ shape: 'block', n: 9, sweep: 0.55, hub: 0.3, chord: 0.9, ring: true, deep: 28, cap: ['LIAN LI', '#8b9096', '#c4c8cc', 0.36] })],
  [/AL120/, () => ({ shape: 'block', n: 7, sweep: 0.45, hub: 0.36, cap: ['LIAN LI', '#8b9096', '#c4c8cc', 0.36], lights: ['glow', 'inner', 'side'] })],
  [/TL LCD/, () => ({ shape: 'block', n: 7, sweep: 0.45, hub: 0.44, screen: true, lights: ['corner', 'side'] })],
  [/ TL /, () => ({ shape: 'block', n: 7, sweep: 0.45, hub: 0.36, cap: ['LIAN LI', '#8b9096', '#1b1d20', 0.36], lights: ['corner', 'side'] })],
  [/SL-Inf|SL-INF|Infinity/, () => ({ shape: 'block', n: 9, sweep: 0.45, hub: 0.42, cap: ['', '#000', '#0b0c0e'], lights: ['mirror', 'side'] })],
  [/CL Wireless/, () => ({ shape: 'block', n: 9, sweep: 0.5, hub: 0.32, cap: ['LIAN LI', '#8b9096', '#1b1d20', 0.36], lights: ['glow'] })],
  [/SL V2|Lian Li/, (_n, l) => ({ shape: 'block', n: 9, sweep: 0.5, hub: 0.34, cap: ['LIAN LI', '#8b9096', '#1b1d20', 0.36], lights: l ? ['side', 'inner'] : [] })],
  [/^MSI|MSI/, (n, l) => ({ shape: /EZ|MEG|MPG D/.test(n) ? 'block' : 'soft', n: 9, sweep: 0.55, hub: 0.3, chord: 0.86, ring: /MEG|EZ/.test(n), mark: [shield(dragon), '#c9ccd0'], lights: l ? ['glow', 'side'] : [] })],
  [/Montech/, (n, l, p) => ({ shape: /Metal|HP/.test(n) ? 'cut' : 'soft', n: 9, sweep: 0.5, hub: 0.3, ring: /Metal|HP/.test(n), pads: p ? undefined : grey, cap: ['MONTECH', '#8b9096', p ? '#c4c8cc' : '#1b1d20', 0.32], lights: l ? ['glow'] : [] })],
  [/NZXT Aer/, () => ({ n: 7, sweep: 0.45, hub: 0.36, chord: 0.8, pads: mat(0x34373b, 0.7, 0), cap: ['NZXT', '#8b9096', '#1b1d20', 0.42] })],
  [/DUO/, () => ({ shape: 'block', n: 7, sweep: 0.5, hub: 0.36, cap: ['NZXT', '#c9ccd0', '#1b1d20', 0.42], lights: ['rim', 'side'] })],
  [/NZXT.*Core/, () => ({ shape: 'block', n: 8, sweep: 0.5, hub: 0.36, cap: ['NZXT', '#8b9096', '#1b1d20', 0.42], lights: ['hub', 'glow'] })],
  [/NZXT/, (n, l) => ({ shape: 'block', n: /Q/.test(n) ? 9 : 7, sweep: 0.5, hub: 0.36, chord: 0.86, cap: ['NZXT', '#8b9096', '#1b1d20', 0.42], lights: l ? ['rim'] : [] })],
  [/industrial/, () => ({ shape: 'cut', n: 7, sweep: 0.4, hub: 0.3, chord: 0.9, blade: dim, pads: rust, cap: ['3000', '#8b9096'] })],
  [/redux/, () => ({ n: 9, sweep: 0.25, hub: 0.32, chord: 0.72, frame: mat(0x6e757c, 0.6, 0.05), blade: flat(0x3f454c), cap: ['redux', '#a4a9ae', '#3f454c', 0.46] })],
  [/chromax/, (n) => ({ shape: 'cut', n: /A14/.test(n) ? 7 : 9, sweep: 0.35, hub: 0.32, chord: 0.93, blade: dim, pads: mat(0x33363a, 0.8, 0), cap: ['noctua', '#8b9096', '#1b1d20', 0.4] })],
  [/Noctua/, (n) => ({ shape: 'cut', n: /F12/.test(n) ? 7 : /S12A/.test(n) ? 7 : /A14|D15|U14|C14/.test(n) && !/G2/.test(n) ? 7 : /G2/.test(n) ? 8 : 9, sweep: /S12A/.test(n) ? 0.15 : 0.35, hub: 0.32, chord: /S12A/.test(n) ? 0.66 : 0.95, deep: /x15|L9|L12/.test(n) ? 15 : 25, frame: beige, blade: brown, pads: rust, cap: ['noctua', '#cdbb9a', '#4f2f22', 0.4] })],
  [/T30/, () => ({ n: 7, sweep: 0.55, hub: 0.34, chord: 0.95, deep: 30, blade: grey, cap: ['T30', '#c9ccd0', '#2a2d31', 0.6], pads: grey })],
  [/D30/, (_n, l) => ({ shape: 'block', n: 9, sweep: 0.5, hub: 0.34, chord: 0.9, deep: 30, cap: ['PHANTEKS', '#8b9096', '#1b1d20', 0.3], lights: l ? ['side', 'glow'] : [] })],
  [/M25|Phanteks/, (_n, l) => ({ shape: 'soft', n: 9, sweep: 0.5, hub: 0.32, cap: ['PHANTEKS', '#8b9096', '#1b1d20', 0.3], lights: l ? ['glow'] : [] })],
  [/B12 Extrem/, () => ({ shape: 'cut', n: 9, sweep: 0.5, hub: 0.32, chord: 0.92, deep: 28, ring: true, pads: grey, cap: ['TR', '#c9ccd0'] })],
  [/TL-|Thermalright/, (n, l) => ({ shape: /K12|P12|S12|T30/.test(n) ? 'cut' : 'soft', n: /B1|K12/.test(n) ? 9 : 7, sweep: 0.45, hub: 0.3, chord: 0.85, deep: /12015/.test(n) ? 15 : 25, pads: /K12|P12/.test(n) ? grey : undefined, cap: ['TR', '#a4a9ae'], lights: l ? ['glow'] : [] })],
  [/Swafan/, (_n, l) => ({ shape: 'block', n: 9, sweep: 0.5, hub: 0.34, cap: ['TT', '#c9ccd0'], ring: true, lights: l ? ['rim', 'inner', 'side'] : [] })],
  [/Toughfan|Toughair|Toughliquid/, () => ({ shape: 'cut', n: 9, sweep: 0.5, hub: 0.36, chord: 0.86, blade: grey, ring: true, cap: ['TT', '#c9ccd0', '#33373b'], pads: grey })],
  [/Pure Plus/, () => ({ shape: 'ring', n: 9, sweep: 0.5, hub: 0.32, cap: ['TT', '#c9ccd0'], lights: ['rim', 'inner'] })],
  [/Thermaltake|CT1/, (_n, l) => ({ n: 9, sweep: 0.5, hub: 0.32, cap: ['TT', '#a4a9ae'], pads: mat(0x34373b, 0.7, 0), lights: l ? ['glow', 'inner'] : [] })],
  [/Light Wings/, (n) => ({ shape: /LX/.test(n) ? 'soft' : 'ring', n: 7, sweep: 0.55, hub: 0.34, chord: 0.88, cap: ['be quiet!', '#a4a9ae', '#1b1d20', 0.36], lights: /LX/.test(n) ? ['glow'] : ['rim', 'tips'] })],
  [/Silent Wings/, (n) => ({ shape: 'ring', n: 7, sweep: 0.6, hub: 0.36, chord: 0.95, cap: ['be quiet!', '#8b9096', '#1b1d20', 0.36], pads: /Pro/.test(n) ? mat(0x7a4a26, 0.7, 0) : undefined })],
  [/Shadow Wings/, () => ({ shape: 'soft', n: 9, sweep: 0.4, hub: 0.36, chord: 0.76, cap: ['be quiet!', '#8b9096', '#1b1d20', 0.36] })],
  [/be quiet|Pure Wings/, (n, l) => ({ shape: 'soft', n: /2/.test(n) ? 9 : 7, sweep: 0.5, hub: 0.36, chord: 0.86, cap: ['be quiet!', '#8b9096', '#1b1d20', 0.36], lights: l ? ['glow'] : [] })],
  [/ID-COOLING/, (_n, l) => ({ shape: 'soft', n: 7, sweep: 0.5, hub: 0.3, cap: ['ID', '#a4a9ae'], pads: mat(0x34373b, 0.7, 0), lights: l ? ['glow'] : [] })],
  [/DeepCool/, (_n, l) => ({ shape: 'soft', n: 9, sweep: 0.5, hub: 0.3, cap: ['DC', '#a4a9ae'], ring: true, lights: l ? ['glow'] : [] })],
  [/Gigabyte/, (_n, l) => ({ shape: 'cut', n: 9, sweep: 0.5, hub: 0.32, mark: [falcon, '#c9ccd0'], lights: l ? ['rim'] : [] })],
  [/HYTE/, () => ({ shape: 'block', n: 9, sweep: 0.5, hub: 0.34, chord: 0.9, ring: true, cap: ['HYTE', '#8b9096', '#1b1d20', 0.42] })],
  [/TRYX/, (_n, l) => ({ shape: 'block', n: 9, sweep: 0.5, hub: 0.34, cap: ['TRYX', '#8b9096', '#1b1d20', 0.42], lights: l ? ['glow'] : [] })],
  [/Scythe/, () => ({ shape: 'soft', n: 11, sweep: 0.4, hub: 0.3, chord: 0.78, cap: ['SCYTHE', '#8b9096', '#1b1d20', 0.36], blade: grey })],
];
/** Whether a fan line has a look of its own. */
export const fanLook = (name: string): boolean => LINES.some(([r]) => r.test(name));

/** Fan by product name, facing +z. */
export function fan(name: string, size: number, o: { rgb?: boolean; color?: string; depth?: number } = {}): THREE.Group {
  const pale = o.color === 'white' || o.color === 'silver', line = LINES.findIndex(([r]) => r.test(name)), k = (LINES[line]?.[1] ?? ((_n: string, l: boolean): Look => ({ n: 7, sweep: 0.45, hub: 0.3, lights: l ? ['glow'] : [] })))(name, !!o.rgb, pale);
  const d = o.depth ?? k.deep ?? 25, r = size / 2 - 3.2, half = size / 2, shape = k.shape ?? 'soft', lights = k.lights ?? [];
  const frame = k.frame ?? (pale ? snow : o.color === 'grey' ? mat(0x5d646b, 0.6, 0.1) : black), p = new Plan(`fan:${shape}:${size}:${d}`), hole = half - 7.5;
  const holes = ([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([x, y]) => circle(x * hole, y * hole, 2.3, 16));
  const outline = (inset: number): Area => {
    const a = half - inset;
    if (shape === 'ring') return join(circle(0, 0, a, 96), ...([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([x, y]) => join(circle(x * hole, y * hole, 7 - inset, 32), band([[x * hole, y * hole], [x * hole * 0.7, y * hole * 0.7]], 13 - inset * 2))));
    if (shape === 'cut') return poly([[-a, -a + 9], [-a + 9, -a], [a - 9, -a], [a, -a + 9], [a, a - 9], [a - 9, a], [-a + 9, a], [-a, a - 9]]);
    return rect(-a, -a, a, a, shape === 'block' ? 2 : 7);
  };
  if (shape === 'block') p.solid('body', () => cut(outline(0), circle(0, 0, r, 72), ...holes), -d / 2, d / 2, frame, 0.8);
  else {
    // Two flanges with a round barrel between them, like a real frame
    for (const s of [-1, 1]) p.solid(`flange${s}`, () => cut(outline(0), circle(0, 0, r, 72), ...holes), s < 0 ? -d / 2 : d / 2 - 4, s < 0 ? -d / 2 + 4 : d / 2, frame, 0.7);
    p.solid('barrel', () => cut(join(circle(0, 0, half - 0.6, 72), ...([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([x, y]) => circle(x * hole, y * hole, 4, 20))), circle(0, 0, r, 72), ...holes), -d / 2 + 3.8, d / 2 - 3.8, frame, 0);
  }
  if (k.pads) for (const s of [-1, 1]) p.solid(`pads${s}`, () => cut(join(...([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([x, y]) => poly([[x * (half - 1), y * (half - 17)], [x * (half - 1), y * (half - 9)], [x * (half - 9), y * (half - 1)], [x * (half - 17), y * (half - 1)]]))), circle(0, 0, r + 1.6, 72), ...holes), s < 0 ? -d / 2 - 0.7 : d / 2 - 0.4, s < 0 ? -d / 2 + 0.4 : d / 2 + 0.7, k.pads, 0.2);
  if (k.bolts) for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) p.add(cyl(3.4, 1, M.steel, 'z', x * hole, y * hole, d / 2 + 0.3, 20));
  // Motor holder with curved struts at the back
  const hub = r * (k.hub ?? 0.3);
  p.solid(`struts:${hub.toFixed(1)}`, () => join(circle(0, 0, hub, 48), ...[0, 1, 2, 3].map((i) => { const a = (i * Math.PI) / 2 + 0.4; return band([0, 0.33, 0.66, 1].map((f) => [Math.cos(a + f * 0.55) * (hub * 0.8 + (r + 1 - hub * 0.8) * f), Math.sin(a + f * 0.55) * (hub * 0.8 + (r + 1 - hub * 0.8) * f)] as [number, number]), 3.4); })), -d / 2 + 0.4, -d / 2 + 3.6, frame, 0.4);
  // Lights
  const torus = (radius: number, thick: number, z: number, i: number): void => { p.add(mesh(geo(`torus:${radius.toFixed(1)}:${thick}`, () => new THREE.TorusGeometry(radius, thick, 8, 72)), RGB[i % 6]!, 0, 0, z)); };
  if (lights.includes('glow')) { const disc = mesh(geo(`disc:${r.toFixed(1)}:${hub.toFixed(1)}`, () => new THREE.RingGeometry(hub * 0.9, r - 0.4, 64)), glow(), 0, 0, -1); disc.castShadow = false; p.add(disc); }
  if (lights.includes('rim')) { torus(r - 0.4, 1.7, d / 2 - 0.6, 0); torus(r - 0.4, 1.7, -d / 2 + 0.8, 3); }
  if (lights.includes('inner')) torus(hub + 1.6, 1.1, d / 2 - 4, 2);
  if (lights.includes('hub')) torus(hub * 0.86, 1, d / 2 - 2.4, 4);
  if (lights.includes('tips')) torus(r - 1.6, 0.8, d / 2 - 3, 1);
  if (lights.includes('side')) for (const s of [-1, 1]) { p.solid(`side${s}`, () => join(rect(s * half - 0.5, -half + 14, s * half + 0.5, half - 14), rect(-half + 14, s * half - 0.5, half - 14, s * half + 0.5)), -2.4, 2.4, RGB[s < 0 ? 1 : 4]!, 0); }
  if (lights.includes('corner')) p.solid('corner', () => join(...([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([x, y]) => cut(poly([[x * (half - 3), y * (half - 30)], [x * (half - 3), y * (half - 3)], [x * (half - 30), y * (half - 3)]]), circle(0, 0, r + 1, 72), circle(x * hole, y * hole, 4, 20)))), d / 2 - 0.4, d / 2 + 0.5, RGB[2]!, 0.1);
  if (lights.includes('mirror')) for (let i = 0; i < 4; i++) torus(hub * (0.92 - i * 0.16), 0.7 - i * 0.1, d / 2 - 2.4 - i * 0.7, i);
  // Blades with the maker's mark on the hub
  const lit = lights.includes('glow') || lights.includes('inner') || lights.includes('rim');
  const blade = k.blade ?? (lit ? frost : pale ? snowBlade : o.color === 'grey' ? grey : dim), depth = Math.min(d * 0.62, 17);
  const cap = k.mark ? { key: `fan:${line}:${k.mark[1]}`, draw: (g: Ctx) => { g.fillStyle = '#1b1d20'; g.fillRect(-1, -1, 2, 2); stamp(g, k.mark![0], 0, 0, 0.56, k.mark![1]); } }
    : { key: `fan:${k.cap?.join(':') ?? 'plain'}:${pale}`, draw: (g: Ctx) => { g.fillStyle = k.cap?.[2] ?? (pale ? '#c4c8cc' : '#1b1d20'); g.fillRect(-1, -1, 2, 2); if (k.cap?.[0]) write(g, k.cap[0], 0, 0.03, k.cap[3] ?? 0.55, k.cap[1] ?? '#8b9096', { weight: 700 }); } };
  if (!k.screen) {
    const spin = axial(r - 1.4, { blades: k.n ?? 7, sweep: k.sweep ?? 0.45, hub: k.hub ?? 0.3, chord: k.chord ?? 0.8, blade, depth, hubMaterial: pale ? snow : black, cap, ...(k.ring ? { ring: blade } : {}) });
    spin.position.z = lights.includes('mirror') ? d / 2 - 6 : d / 2 - 2.6; p.add(spin);
  } else {
    const spin = axial(r - 1.4, { blades: k.n ?? 7, sweep: k.sweep ?? 0.45, hub: k.hub ?? 0.4, blade: frost, depth, hubMaterial: black }); spin.position.z = d / 2 - 3.4; p.add(spin);
    p.add(cyl(hub, 1.2, M.rubber, 'z', 0, 0, d / 2 - 1.4, 48));
    p.print(`lcd${name}`, 0, 0, hub * 1.8, hub * 1.8, d / 2 - 0.6, (g) => { const h = hub * 0.9; g.strokeStyle = '#59c8ff'; g.lineWidth = 1.6; g.beginPath(); g.arc(h, h, h * 0.8, 0.6, 5.2); g.stroke(); write(g, 'LIAN LI', h, h, h * 0.42, '#ffffff'); }, { glow: true });
  }
  return p.g;
}
/** Fans that come with a case, by the case's maker. */
export const boxedFan = (caseName: string): string => (/ROG/.test(caseName) ? 'ROG' : /TUF/.test(caseName) ? 'TUF Gaming' : caseName);
