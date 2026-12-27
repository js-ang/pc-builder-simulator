// ASUS ROG Strix and TUF Gaming cards.
import * as THREE from 'three';
import type { Gpu } from '../../types.ts';
import { M, boxes, geo, mat, mesh } from '../kit.ts';
import { type Area, type Pt, band, circle, cut, fillArea, join, keep, move, poly, rect, turn } from '../shapes.ts';
import { Card, axial, spun, write } from './frame.ts';

type Ctx = CanvasRenderingContext2D;
const thick = (p: Gpu) => Math.max(40, p.slots * 20.3 - 4);

/** The ROG eye, in a square of 2 x 2. */
export function rogEye(g: Ctx, color: string): void {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(-0.5, 0.02); g.bezierCurveTo(-0.15, -0.42, 0.4, -0.55, 0.92, -0.6); g.bezierCurveTo(0.72, -0.48, 0.55, -0.33, 0.45, -0.16);
  g.bezierCurveTo(0.2, -0.3, -0.15, -0.2, -0.5, 0.02);
  g.moveTo(-0.42, 0.16); g.bezierCurveTo(-0.12, 0.62, 0.42, 0.66, 0.66, 0.14); g.bezierCurveTo(0.76, -0.1, 0.8, -0.3, 0.9, -0.48);
  g.bezierCurveTo(0.62, -0.26, 0.52, 0, 0.38, 0.18); g.bezierCurveTo(0.2, 0.42, -0.12, 0.36, -0.42, 0.16);
  g.moveTo(-0.24, 0.08); g.bezierCurveTo(0, -0.12, 0.2, -0.16, 0.38, -0.08); g.bezierCurveTo(0.26, 0.12, 0.06, 0.24, -0.24, 0.08);
  g.moveTo(-0.92, -0.42); g.lineTo(-0.5, -0.12); g.lineTo(-0.58, -0.02);
  g.moveTo(-0.8, -0.05); g.lineTo(-0.54, 0.05); g.lineTo(-0.5, 0.14);
  g.fill();
}
/** The TUF wings, in a square of 2 x 2. */
export function tufMark(g: Ctx, color: string): void {
  const shapes = [
    [[-0.78, -0.46], [-0.14, -0.24], [-0.14, 0.5], [-0.34, 0.4], [-0.34, 0.02], [-0.78, -0.14]],
    [[-0.05, -0.22], [0.16, -0.3], [0.16, 0.36], [-0.05, 0.5]],
    [[0.25, -0.32], [0.78, -0.46], [0.78, -0.22], [0.46, -0.12], [0.46, 0], [0.7, -0.06], [0.7, 0.14], [0.46, 0.22], [0.46, 0.32], [0.25, 0.42]],
  ];
  g.fillStyle = color;
  for (const s of shapes) { g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x!, y!) : g.moveTo(x!, y!))); g.fill(); }
}
/** The cut, slanted letters "ROG" used on RTX 40 cards. h is the letter height. */
function rogLetters(x: number, y: number, h: number, slant: number): Area {
  const letters: Pt[][] = [
    [[0, 0.7], [1.2, 0.7], [1.2, 1], [0, 1]], [[0, 0], [0.3, 0], [0.3, 0.56], [0, 0.56]], [[0.92, 0.36], [1.2, 0.36], [1.2, 0.72], [0.92, 0.72]], [[0.46, 0.3], [1.2, 0.3], [1.2, 0.46], [0.46, 0.46]], [[0.8, 0], [1.14, 0], [0.86, 0.32], [0.52, 0.32]],
    [[1.42, 0], [1.72, 0], [1.72, 1], [1.42, 1]], [[1.42, 0], [2.6, 0], [2.6, 0.28], [1.42, 0.28]], [[2.3, 0], [2.6, 0], [2.6, 0.82], [2.3, 0.82]], [[1.9, 0.74], [2.6, 0.74], [2.6, 1], [1.9, 1]],
    [[2.84, 0], [3.14, 0], [3.14, 1], [2.84, 1]], [[2.84, 0], [4.1, 0], [4.1, 0.28], [2.84, 0.28]], [[3.8, 0], [4.1, 0], [4.1, 0.46], [3.8, 0.46]], [[3.3, 0.74], [4.3, 0.74], [4.3, 1], [3.3, 1]],
  ];
  return move(join(...letters.map(poly)), (a, b) => [x + (a + b * slant) * h, y + b * h]);
}

/** ROG Strix, RTX 40: black slab with blue and red glass-like accents and a light bar at the end. */
export function strix40(p: Gpu): Card {
  const L = p.lengthMm, H = 137, T = thick(p), k = L / 357.6;
  const c = new Card('strix40', { L, H, T });
  const X = (px: number) => (px - 90) * 0.3296 * k, Y = (py: number) => 68 - (py - 196) * 0.3296;
  const at = (list: number[][]): Pt[] => list.map(([x, y, r]) => [X(x!), Y(y!), r ?? 0]);
  const r = 53 * Math.min(1, k * 1.02), fans: [number, number][] = [278, 622, 965].map((x) => [X(x), 68]);
  const holes = (extra: number) => fans.map(([x, y]) => circle(x, y, r + extra, 96));
  const shell = mat(0x1c1e22, 0.5, 0.5), face = mat(0x26282d, 0.55, 0.45), dots = mat(0x141518, 0.75, 0.2);
  const end = L - 9;
  // Tub: closed at the bottom and ends, open along the outer edge to show the fins
  c.panel('front', () => cut(rect(0, 1, end, H, 2.5), ...holes(1)), T - 14, T - 1.6, shell, 1);
  c.panel('sides', () => cut(rect(0, 1, end, H, 2.5), rect(5, 5, end - 5, H + 9)), 1.8, T - 13, shell, 0.8);
  c.add(boxes(`strix40ribs:${L}:${T}`, () => Array.from({ length: 6 }, (_, i) => [2, H - 14, 2.6, -0.4, H / 2 + 6, 24 + (i * (T - 32)) / 6]), shell));
  c.edge('strip', () => poly([[4, T - 24], [118 * k, T - 24], [128 * k, T - 14], [4, T - 14]]), H - 7, H, shell, 0.6);
  c.edge('farstrip', () => poly([[212 * k, T - 34], [end, T - 34], [end, T - 13], [200 * k, T - 13]]), H - 7, H, shell, 0.6);
  c.add(boxes(`strix40vents:${L}`, () => [0, 1, 2].map((i) => [4, 0.6, 9, (218 + i * 10) * k, H + 0.02, T - 24]), M.rubber));
  // Raised face with its panel lines
  c.panel('face', () => cut(poly(at([[95, 10, 2], [420, 10], [436, 26], [700, 26], [716, 10], [1136, 10, 2], [1136, 372, 2], [400, 372], [388, 384], [95, 384, 2]])), ...holes(2), band(at([[375, 366], [470, 262]]) as [number, number][], 1)), T - 2.4, T - 0.8, face, 0.5);
  c.panel('dots', () => cut(join(poly(at([[410, 368], [466, 300], [600, 372]])), poly(at([[735, 330], [800, 262], [860, 345]])), poly(at([[1085, 140], [1130, 95], [1130, 130]]))), ...holes(3)), T - 0.9, T - 0.5, dots, 0);
  c.panel('letters', () => cut(keep(rogLetters(X(104), Y(90), 20 * k, 0.62), rect(1, 0, 190 * k, H)), ...holes(3)), T - 0.9, T - 0.35, mat(0xb4b8bc, 0.75, 0), 0);
  const blue = mat(0x1d5fd6, 0.18, 0.45, { emissive: 0x0a2f8a, emissiveIntensity: 0.12 }), red = mat(0xd81f2c, 0.2, 0.35, { emissive: 0x7a0a10, emissiveIntensity: 0.12 }), violet = mat(0x7b1f78, 0.2, 0.4, { emissive: 0x3a0c46, emissiveIntensity: 0.4 });
  c.panel('blue', () => cut(join(poly(at([[793, 28], [938, 28], [880, 70], [785, 156], [741, 86]])), poly(at([[469, 266], [520, 318], [595, 372], [548, 372], [500, 330], [462, 284]])), poly(at([[430, 308], [505, 360], [402, 336]]))), ...holes(2.6)), T - 1, T + 0.4, blue, 0.4);
  c.panel('red', () => cut(join(poly(at([[668, 370], [745, 312], [790, 262], [818, 268], [738, 334], [850, 360], [965, 356], [1060, 330], [1110, 250], [1118, 128], [1137, 108], [1137, 268], [1078, 372]])), poly(at([[1062, 28], [1138, 28], [1138, 56], [1092, 90], [1042, 54]]))), ...holes(2.6)), T - 1, T + 0.4, red, 0.4);
  c.panel('violet', () => cut(join(poly(at([[793, 220], [818, 268], [788, 268], [764, 296], [740, 312]])), poly(at([[1062, 28], [1112, 28], [1066, 70], [1040, 54]]))), ...holes(2.6)), T - 0.8, T + 0.55, violet, 0.3);
  c.screws([[X(137), Y(316)], [X(137), Y(360)]], T - 1, 1, M.darkSteel, 1.4);
  // Chrome arc around the middle fan
  const arc = mesh(geo(`arc:${r}`, () => new THREE.TorusGeometry(r + 3.4, 1.3, 10, 90, Math.PI * 1.05)), mat(0xd4d8dd, 0.12, 1), fans[1]![0], 68, T - 0.9);
  arc.rotation.z = Math.PI * 0.32;
  c.add(arc);
  // Light bar
  c.panel('bar', () => rect(end + 0.4, 1.5, L, H - 0.5, 2), 2, T - 2, mat(0x8d979f, 0.15, 0.1, { transparent: true, opacity: 0.4 }), 0.8);
  c.add(boxes(`strix40bar:${L}:${T}`, () => Array.from({ length: 14 }, (_, i) => 10 + i * 9).flatMap((y) => [[7.6, 0.6, 0.3, end + 4.6, y, T - 1.9], [0.3, 0.6, T - 6, L, y, T / 2]] as [number, number, number, number, number, number][]), mat(0x4a5259, 0.5, 0.1)));
  // Inside
  c.heatsink(6, end - 6, 8, T - 17);
  c.board(Math.min(L * 0.72, 250), H - 14);
  const blade = mat(0x1e2024, 0.5, 0.15, { side: 2 }), ring = mat(0x17181b, 0.4, 0.3);
  fans.forEach(([x, y], i) => {
    const eye = i !== 1;
    const f = axial(r, { blades: 7, sweep: i === 1 ? 0.95 : -0.95, hub: 0.325, chord: 0.8, blade, ring, depth: 12, hubMaterial: mat(0xc9ced4, 0.2, 0.9), cap: { key: eye ? 'rog40' : 'rog40mid', draw: (g) => {
      g.fillStyle = '#26282c'; g.fillRect(-1, -1, 2, 2);
      if (eye) { g.save(); g.scale(0.9, 0.9); rogEye(g, '#b8bcc0'); g.restore(); }
      else { g.save(); g.scale(1, -1); fillArea(g, turn(rogLetters(-1.02, -0.2, 0.42, 0.62), 14), '#8f86cf'); g.restore(); }
    } } });
    f.position.set(x, y, T - 2.6);
    c.add(f);
  });
  c.edgeText('GEFORCE RTX', 58 * k, T - 19, 92 * k, 9.5);
  c.edgeText('REPUBLIC OF GAMERS', (L + 236 * k) / 2 - 2, T - 19, 78 * k, 6, H + 0.25, { color: '#8a9098', weight: 500 });
  c.power(p, 196 * k, 14, H - 13);
  // Back plate
  const plate = mat(0x26282c, 0.6, 0.4);
  const BX = (px: number) => (px - 62) * 0.3196 * k, BY = (py: number) => (py - 45) * 0.3196;
  const bat = (list: number[][]): Pt[] => list.map(([x, y, q]) => [BX(x!), BY(y!), q ?? 0]);
  const hex = () => poly(bat([[748, 235, 2], [886, 82, 3], [1120, 82, 3], [1120, 418, 3], [890, 418, 3]]));
  const small = () => join(poly(bat([[770, 82, 1], [874, 82, 1], [832, 134, 1], [770, 160, 1]])), poly(bat([[774, 335, 1], [856, 418, 1], [774, 418, 1]])));
  c.panel('plate', () => cut(rect(0, 1, end, H, 2), hex(), small(), rect(BX(365) - 17, BY(240) - 17, BX(365) + 17, BY(240) + 17)), 0, 1.8, plate, 0.5);
  c.panel('slats', () => keep(hex(), join(...Array.from({ length: 34 }, (_, i) => band([[BX(700) + i * 6.1, -5], [BX(700) + i * 6.1 - 100, H + 5]].map(([a, b]) => [a! + 40, b!]) as [number, number][], 3.1)))), 0.3, 1.7, plate, 0);
  c.panel('ribs', () => cut(keep(join(...Array.from({ length: 40 }, (_, i) => band([[-120 + i * 7, H + 2], [-120 + i * 7 + H + 4, -2]], 3.4))), poly([[4, BY(110)], [BX(560), BY(110)], [BX(560), BY(150)], [BX(400), BY(330)], [BX(330), H - 4], [4, H - 4]])), rect(BX(365) - 34, BY(240) - 34, BX(365) + 34, BY(240) + 34), rect(BX(88), BY(160), BX(226), BY(280))), -0.45, 0.2, mat(0x33363b, 0.55, 0.4), 0);
  c.clamp(BX(365), BY(240));
  c.screws([[BX(80), BY(422)], [BX(268), BY(422)], [BX(512), BY(57)], [BX(743), BY(57)], [BX(743), BY(151)], [BX(743), BY(318)], [BX(1131), BY(116)], [BX(1138), BY(385)], [BX(186), BY(57)]], 0, -1);
  c.back('print', -0.55, (g) => {
    write(g, 'GEFORCE RTX', BX(246), BY(86), 11.5, '#f1f3f5', { weight: 700 });
    // The canvas is y down, and the letters are drawn y up
    g.save(); g.translate(BX(494), BY(452)); g.rotate(-Math.PI / 4); g.scale(1, -1);
    const shine = g.createLinearGradient(0, 0, 150, 0);
    for (const [s, col] of [[0, '#f4f6f8'], [0.28, '#f4f6f8'], [0.36, '#6f87b8'], [0.42, '#f4f6f8'], [1, '#f4f6f8']] as const) shine.addColorStop(s, col);
    fillArea(g, rogLetters(0, 0, 24 * k, 0.75), shine); g.restore();
    write(g, '25°07\'29.3"N 121°28\'17.3"E', BX(676), BY(152), 4.4, '#d5d9dd', { turn: -45, weight: 600 });
    write(g, 'ADC', BX(682), BY(352), 11, '#c4c8cd', { turn: -45, weight: 700 });
    write(g, '10', BX(716), BY(362), 11, '#c4c8cd', { turn: -45, weight: 700 });
    g.strokeStyle = '#8f959c'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(BX(708), BY(282)); g.lineTo(BX(596), BY(392)); g.lineTo(BX(618), BY(416)); g.lineTo(BX(656), BY(416)); g.stroke();
    g.fillStyle = '#54575c'; g.fillRect(BX(94), BY(242), BX(208) - BX(94), 9); g.fillStyle = '#d8d8d2'; g.fillRect(BX(94), BY(200), 15, 8.5);
  });
  c.back('eye', -0.1, (g) => {
    g.save(); g.beginPath();
    for (let i = 0; i < 50; i++) { const x = BX(700) + 40 + i * 6.1 / 2; g.moveTo(x, -5); g.lineTo(x - 100, H + 5); g.lineTo(x - 98.4, H + 5); g.lineTo(x + 1.6, -5); }
    g.clip(); g.translate(BX(960), BY(248)); g.scale(58 * k, 52); rogEye(g, '#eceff2'); g.restore();
  });
  c.bracket(p, mat(0x2a2d31, 0.4, 0.8));
  return c;
}

/** ROG Strix, RTX 30: black body wrapped in brushed grey bands that cross between the fans. */
export function strix30(p: Gpu): Card {
  const L = p.lengthMm, H = 126, T = thick(p), k = L / 318.5;
  const c = new Card('strix30', { L, H, T });
  const X = (px: number) => (px - 75) * 0.2849 * k, Y = (py: number) => 63 - (py - 203) * 0.2849;
  const at = (list: number[][]): Pt[] => list.map(([x, y, r]) => [X(x!), Y(y!), r ?? 0]);
  const r = 48.5 * Math.min(1, k * 1.02), fans: [number, number][] = [270, 632, 993].map((x) => [X(x), 63]);
  const holes = (extra: number) => fans.map(([x, y]) => circle(x, y, r + extra, 96));
  const shell = mat(0x1d1f23, 0.5, 0.45), grey = mat(0x6d7278, 0.55, 0.6), pit = mat(0x0f1012, 0.8, 0.1);
  const outline = () => poly(at([[75, 30], [128, -16], [1140, -16], [1194, 40], [1194, 380], [1148, 422], [196, 422], [76, 330]]));
  c.panel('front', () => cut(outline(), ...holes(0.8)), T - 15, T - 3, shell, 1.4);
  c.panel('skirt', () => cut(outline(), rect(6, 6, L - 7, H + 20)), T - 27, T - 14, shell, 0.8);
  // Dark ribbed pockets between the fans
  const pockets = () => cut(join(poly(at([[350, 8], [470, 8], [560, 28], [480, 105], [440, 90]])), poly(at([[405, 300], [440, 290], [545, 375], [425, 412], [300, 385]])), poly(at([[775, 12], [925, 38], [830, 90]])), poly(at([[752, 318], [812, 295], [915, 392], [690, 376]])), poly(at([[1090, 330], [1165, 262], [1178, 365]])), poly(at([[88, 60], [135, 78], [90, 150]]))), ...holes(3));
  c.panel('pockets', pockets, T - 3.2, T - 2.4, pit, 0);
  c.panel('pocketribs', () => keep(pockets(), join(...Array.from({ length: 74 }, (_, i) => band([[-40 + i * 5.4, H + 5], [-40 + i * 5.4 + (H + 10) * 0.75, -5]], 1.8)))), T - 3, T - 1.6, shell, 0);
  // Brushed bands
  c.panel('bands', () => cut(join(
    poly(at([[78, 180], [78, 34], [132, -12], [236, -12], [372, 28], [432, 82], [474, 110], [456, 196], [440, 196], [404, 88], [338, 30], [150, 80], [118, 72], [92, 44], [90, 180]])),
    poly(at([[78, 186], [92, 186], [112, 300], [196, 380], [300, 384], [330, 398], [392, 418], [206, 418], [78, 322]])),
    poly(at([[408, 300], [446, 272], [474, 296], [608, 418], [548, 418]])),
    poly(at([[600, -12], [742, -12], [832, 92], [872, 76], [822, 176], [808, 176], [786, 104], [690, 24]])),
    poly(at([[925, 34], [1010, 2], [1100, 16], [1168, 62], [1194, 160], [1194, 378], [1150, 420], [884, 420], [676, 378], [900, 388], [806, 290], [806, 212], [838, 290], [1010, 392], [1078, 362], [1150, 392], [1178, 368], [1170, 176], [1130, 80], [1010, 28]])),
  ), ...holes(1.6)), T - 3.2, T - 0.6, grey, 0.5);
  c.screws([[X(96), Y(304)], [X(226), Y(6)], [X(678), Y(6)], [X(558), Y(402)], [X(986), Y(402)], [X(1135), Y(70)]], T - 0.6, 1, M.silver, 2.2);
  c.front('print', T - 0.45, (g) => {
    const x = (px: number) => X(px), y = (py: number) => H - Y(py);
    write(g, 'ROG STRIX', x(845), y(10), 6, '#565b61', { turn: 5, slant: 0.2, weight: 700 });
    write(g, 'GAME ON', x(152), y(383), 4.4, '#e2e5e8', { turn: 27, slant: 0.2, weight: 700 });
  });
  // Outer edge: black rail, the raised name and the socket cut-out
  c.edge('rail', () => poly([[8, T - 26], [L - 44, T - 26], [L - 30, T - 20], [L - 14, T - 20], [L - 14, T - 14], [8, T - 14]]), H - 8, H - 1.5, shell, 0.8);
  c.edge('silverchip', () => poly([[L * 0.56, T - 24], [L * 0.63, T - 24], [L * 0.65, T - 15], [L * 0.54, T - 15]]), H - 1.8, H - 0.7, grey, 0.3);
  c.edge('nameplate', () => poly([[L * 0.17, 3], [L * 0.52, 3], [L * 0.57, 17], [L * 0.12, 17]]), H - 7, H + 2, shell, 0.8);
  c.edgeText('GEFORCE RTX', L * 0.345, 10, 96 * k, 11, H + 2.3);
  c.end('cap', () => poly([[8, 8], [H - 8, 8], [H - 8, T - 14], [8, T - 14]]), L - 9, L - 6, shell, 0.8);
  c.end('capgrey', () => poly([[30, 14], [H - 30, 14], [H - 40, 24], [40, 24]]), L - 6.2, L - 5, grey, 0.4);
  c.heatsink(6, L - 12, 7, T - 18);
  c.board(L * 0.86, H - 5);
  c.power(p, L * 0.7, 12, H - 13);
  const blade = mat(0x1c1e22, 0.5, 0.15, { side: 2 }), ring = mat(0x17181b, 0.45, 0.25);
  fans.forEach(([x, y], i) => {
    const middle = i === 1;
    const f = axial(r, { blades: middle ? 13 : 11, sweep: middle ? 0.8 : -0.8, hub: 0.3, chord: 0.8, blade, ring, depth: 11, hubMaterial: mat(0x2a2c30, 0.4, 0.6), cap: { key: middle ? 'rog30mid' : 'rog30', draw: (g) => {
      spun(g, '#d3d7db', '#83888e');
      g.strokeStyle = '#33363a'; g.lineWidth = 0.05; g.beginPath(); g.arc(0, 0, 0.82, 0, 7); g.stroke();
      if (middle) write(g, 'ROG', 0, 0, 0.62, '#1d1f22', { slant: 0.3, weight: 800, turn: -8 });
      else { g.save(); g.rotate(-0.5); g.scale(0.72, 0.72); rogEye(g, '#3a3d42'); g.restore(); }
    } } });
    f.position.set(x, y, T - 4);
    c.add(f);
  });
  // Back plate
  const BX = (px: number) => (px - 66) * 0.2787 * k, BY = (py: number) => (py - 455) * 0.2787;
  const bat = (list: number[][]): Pt[] => list.map(([x, y, q]) => [BX(x!), BY(y!), q ?? 0]);
  const back = () => poly([[0, 1], [L - 16, 1], [L, 16], [L, H - 16], [L - 14, H], [BX(1028), H], [BX(1010), H - 12], [BX(815), H - 12], [BX(800), H], [0, H]]);
  const open = () => join(poly(bat([[1022, 496, 1], [1096, 496, 1], [1128, 536, 1], [1064, 602, 1], [1022, 560, 1]])), poly(bat([[1080, 616, 1], [1138, 556, 1], [1165, 590, 1], [1165, 694, 1]])), poly(bat([[1066, 622, 1], [1165, 716, 1], [1165, 800, 1], [1092, 862, 1], [1022, 790, 1], [1022, 664, 1]])));
  c.panel('plate', () => cut(back(), open(), rect(BX(465) - 17, BY(686) - 17, BX(465) + 17, BY(686) + 17)), 0, 1.8, mat(0x2c2e33, 0.62, 0.35), 0.5);
  c.panel('backband', () => keep(join(
    poly(bat([[612, 462], [660, 462], [1090, 886], [1030, 886]])),
    poly(bat([[668, 462], [1158, 462], [1210, 512], [1210, 850], [1174, 890], [1100, 884], [1186, 792], [1186, 524], [1146, 490], [718, 490], [700, 498]])),
  ), back()), -0.9, 0.2, grey, 0.3);
  c.panel('grooves', () => cut(keep(join(...Array.from({ length: 24 }, (_, i) => band([[-70 + i * 9.5, BY(505) + (i % 4) * 7], [-70 + i * 9.5 + 92, BY(505) + 92 + (i % 3) * 6]], 0.7))), poly(bat([[90, 505], [640, 505], [960, 820], [960, 850], [90, 850]]))), rect(BX(465) - 34, BY(686) - 34, BX(465) + 34, BY(686) + 34)), -0.12, 0.1, mat(0x0e0f11, 0.8, 0.2), 0);
  c.clamp(BX(465), BY(686), mat(0x7d7873, 0.18, 0.95), 0.94);
  c.screws([[BX(204), BY(483)], [BX(573), BY(486)], [BX(1005), BY(588)], [BX(1005), BY(778)]], 0, -1);
  c.screws([[BX(795), BY(473)], [BX(1004), BY(473)], [BX(1181), BY(526)], [BX(1182), BY(842)]], -0.9, -1, M.silver);
  c.back('print', -0.25, (g) => write(g, 'GEFORCE RTX', BX(386), BY(486), 11.8, '#eceef0', { weight: 700 }));
  c.bracket(p);
  return c;
}

/** TUF Gaming, RTX 40: heavy grey metal shroud with stepped panels and ribbed ends. */
export function tuf40(p: Gpu): Card {
  const L = p.lengthMm, H = 139, T = thick(p), k = L / 348.2;
  const c = new Card('tuf40', { L, H, T });
  const X = (px: number) => (px - 55) * 0.3026 * k, Y = (py: number) => 69 - (py - 221) * 0.3026;
  const at = (list: number[][]): Pt[] => list.map(([x, y, r]) => [X(x!), Y(y!), r ?? 0]);
  const r = 53.5 * Math.min(1, k * 1.03), fans: [number, number][] = [259, 638, 1010].map((x) => [X(x), 69]);
  const holes = (extra: number) => fans.map(([x, y]) => circle(x, y, r + extra, 96));
  const shroud = mat(0x3d4044, 0.6, 0.35), raised = mat(0x484b50, 0.58, 0.35), seam = mat(0x24262a, 0.6, 0.4);
  const outline = () => poly(at([[52, 28], [70, 9], [765, 9], [772, -4], [928, -4], [946, 2], [1172, 2], [1196, 22], [1206, 40], [1206, 108], [1194, 122], [1194, 318], [1206, 332], [1206, 418], [1180, 436], [980, 436], [972, 428], [120, 428], [98, 446], [66, 446], [54, 428], [54, 326], [66, 312], [66, 126], [52, 108]]));
  c.panel('shroud', () => cut(outline(), ...holes(0.8)), T - 17, T - 2.6, shroud, 1.4);
  c.panel('seams', () => cut(join(poly(at([[352, 20], [780, 16], [1206, 104], [1206, 128], [796, 128], [780, 112], [430, 112]])), poly(at([[54, 322], [492, 322], [800, 314], [905, 432], [54, 432]]))), ...holes(2)), T - 3, T - 2.2, seam, 0);
  c.panel('raised', () => cut(keep(join(poly(at([[372, 22], [770, 22], [1190, 4], [1204, 36], [1204, 106], [800, 108], [786, 94], [446, 94]])), poly(at([[56, 338], [488, 338], [508, 322], [792, 322], [886, 414], [112, 420], [90, 440], [58, 420]]))), outline()), ...holes(1.4)), T - 3, T - 0.8, raised, 0.7);
  // Slanted shoulders down the sides, ribs at both ends
  c.panel('skirt', () => cut(keep(outline(), join(rect(-5, -9, 70 * k, 24), rect(-5, H - 20, 60 * k, H + 9), rect(L - 60 * k, -9, L + 5, 24), rect(L - 85 * k, H - 20, L + 5, H + 9), rect(-5, 0, 12, H), rect(L - 14, 0, L + 5, H))), rect(5, 6, L - 6, H - 5)), T - 36, T - 16, shroud, 1.2);
  for (const [x, i] of [[0.6, 0], [L - 1.4, 1]] as const) c.add(boxes(`tuf40ribs:${L}:${T}:${i}`, () => Array.from({ length: 10 }, (_, n) => [5.2, 3.2, 17, x + (i ? 1.4 : 0), 42 + n * 6, T - 13]), shroud));
  // Outer edge: lip with the lit name, open fins behind it
  c.edge('lip', () => poly([[70 * k, T - 5], [86 * k, T - 25], [204 * k, T - 25], [222 * k, T - 5]]), H - 7, H - 1.2, raised, 0.9);
  c.edgeText('GEFORCE RTX', 146 * k, T - 15, 104 * k, 11, H - 0.9);
  c.edge('corner', () => poly([[3, T - 8], [3, T - 34], [34 * k, T - 34], [52 * k, T - 8]]), H - 7, H - 1.4, shroud, 0.9);
  c.edgeText('TUF GAMING', 22 * k, T - 20, 26, 4.5, H - 1.1, { color: '#c3c7cb', weight: 700 });
  c.edge('cornerfar', () => poly([[L - 66 * k, T - 6], [L - 50 * k, T - 34], [L - 4, T - 34], [L - 4, T - 6]]), H - 7, H + 0.8, shroud, 0.9);
  c.edge('logo', () => { const s = 8, m = L - 27 * k, z = T - 20; return join(poly([[m - 1.8 * s, z + 6], [m - 0.3 * s, z + 3], [m - 0.3 * s, z - 6], [m - 0.8 * s, z - 4.6], [m - 0.8 * s, z], [m - 1.8 * s, z + 2]].reverse() as Pt[]), poly([[m - 0.1 * s, z + 3], [m + 0.35 * s, z + 3.6], [m + 0.35 * s, z - 4], [m - 0.1 * s, z - 6]].reverse() as Pt[]), poly([[m + 0.6 * s, z + 4], [m + 1.8 * s, z + 6], [m + 1.8 * s, z + 3], [m + 1.05 * s, z + 1.8], [m + 1.05 * s, z - 3.6], [m + 0.6 * s, z - 5]].reverse() as Pt[])); }, H + 0.6, H + 1.6, mat(0xf2f5f8, 0.3, 0, { emissive: 0xff7a2a, emissiveIntensity: 0.5 }), 0);
  c.front('print', T - 0.68, (g) => {
    const y = (py: number) => H - Y(py);
    write(g, 'TUF GAMING', X(825), y(62), 9, '#3d4045', { weight: 900 });
    write(g, '+ + + ● + + +', X(825), y(86), 4, '#3d4045', { weight: 700 });
    write(g, 'MISSION 25°07\'37.0"N', X(448), y(372), 4, '#3b3e43', { weight: 700 });
    g.strokeStyle = '#3d4045'; g.lineWidth = 0.5;
    const tri = (x: number, py: number, s: number, a: number) => { g.beginPath(); for (let i = 0; i < 3; i++) g[i ? 'lineTo' : 'moveTo'](X(x) + Math.cos(a + (i * Math.PI * 2) / 3) * s, y(py) + Math.sin(a + (i * Math.PI * 2) / 3) * s); g.closePath(); g.stroke(); };
    tri(1175, 70, 4.6, -Math.PI / 2); tri(88, 376, 4.6, Math.PI / 2); tri(468, 71, 3, Math.PI); tri(796, 371, 3, 0);
    g.lineWidth = 1.1; g.beginPath(); g.moveTo(X(70), y(38)); g.lineTo(X(86), y(54)); g.moveTo(X(1168), y(384)); g.lineTo(X(1184), y(400)); g.stroke();
  });
  c.heatsink(8, L - 14, 8, T - 19, { pipes: 6 });
  c.board(Math.min(L * 0.72, 238), H - 16);
  c.power(p, 190 * k, 13, H - 14);
  const blade = mat(0x25272b, 0.48, 0.15, { side: 2 }), ring = mat(0x101113, 0.35, 0.4);
  fans.forEach(([x, y], i) => {
    const f = axial(r, { blades: 7, sweep: i === 1 ? 0.95 : -0.95, hub: 0.34, chord: 0.82, blade, ring, depth: 12, hubMaterial: mat(0x2c2f33, 0.3, 0.6), cap: { key: i === 1 ? 'tuf40mid' : 'tuf40', draw: (g) => {
      g.fillStyle = '#1b2026'; g.fillRect(-1, -1, 2, 2);
      g.strokeStyle = '#7f93a5'; g.lineWidth = 0.025; g.beginPath(); g.arc(0, 0, 0.62, 0, 7); g.moveTo(-0.9, 0); g.lineTo(0.9, 0); g.moveTo(0, -0.9); g.lineTo(0, 0.9); g.stroke();
      if (i === 1) write(g, 'ASUS', 0, 0.02, 0.56, '#b4b8bc', { slant: 0.35, weight: 800, turn: 8 }); else tufMark(g, '#b4b8bc');
    } } });
    f.position.set(x, y, T - 3.8);
    c.add(f);
  });
  // Back plate
  const BX = (px: number) => (px - 58) * 0.3026 * k, BY = (py: number) => (py - 466) * 0.3026 + 1;
  const bat = (list: number[][]): Pt[] => list.map(([x, y, q]) => [BX(x!), BY(y!), q ?? 0]);
  const plate = mat(0x414449, 0.6, 0.4);
  const window_ = () => poly(bat([[834, 505, 1], [1166, 505, 1], [1166, 888, 1], [834, 888, 1]]));
  c.panel('plate', () => {
    const slats = join(
      band(bat([[820, 644], [1070, 497]]).map(([x, y]) => [x, y]), 6), band(bat([[820, 892], [1066, 750]]).map(([x, y]) => [x, y]), 6), band(bat([[944, 676], [1064, 606]]).map(([x, y]) => [x, y]), 5.5),
      rect(BX(932), BY(570), BX(956), BY(836)), rect(BX(1050), BY(500), BX(1068), BY(764)),
    );
    const base = cut(poly([[0, 2], [L - 14, 2], [L - 4, 8], [L - 4, H - 3], [L - 12, H + 1], [L - 60 * k, H + 1], [L - 72 * k, H - 4], [0, H - 4]]), window_());
    return cut(join(base, keep(slats, window_())), rect(BX(368) - 17, BY(680) - 17, BX(368) + 17, BY(680) + 17));
  }, 0, 1.8, plate, 0.5);
  c.end('post', () => join(rect(4, 0.4, 14, T - 30), rect(H - 14, 0.4, H - 4, T - 30)), L - 8, L - 5, plate, 0.6);
  c.clamp(BX(368), BY(680));
  c.screws([[BX(182), BY(486)], [BX(533), BY(486)], [BX(781), BY(486)], [BX(781), BY(586)], [BX(781), BY(764)], [BX(1190), BY(538)], [BX(1190), BY(846)]], 0, -1);
  c.back('print', -0.3, (g) => {
    write(g, 'GEFORCE RTX', BX(508), BY(840), 13.4, '#eef0f2', { weight: 700 });
    // Honeycomb
    g.strokeStyle = '#1d1f22'; g.fillStyle = '#1d1f22'; g.lineWidth = 0.5;
    const s = 15.2 * k;
    g.save(); g.beginPath(); g.rect(1, 3, BX(345), H - 9); g.clip();
    for (let i = -1; i < 5; i++) for (let j = -1; j < 6; j++) {
      const cx = BX(172) + (i - 1) * s * 1.5, y = BY(626) + (j - 2) * s * 1.732 + (Math.abs(i - 1) % 2 ? s * 0.866 : 0);
      g.beginPath();
      for (let a = 0; a < 6; a++) g[a ? 'lineTo' : 'moveTo'](cx + Math.cos((a * Math.PI) / 3) * s, y + Math.sin((a * Math.PI) / 3) * s);
      g.closePath(); g.stroke();
      for (let a = 0; a < 6; a++) { g.beginPath(); g.arc(cx + Math.cos((a * Math.PI) / 3) * s, y + Math.sin((a * Math.PI) / 3) * s, 1.9, 0, 7); g.fill(); }
    }
    g.save(); g.translate(BX(172), BY(626)); g.scale(13, 13); tufMark(g, '#1d1f22'); g.restore();
    g.restore();
    // Clear space behind the clamp
    g.clearRect(BX(368) - 33, BY(680) - 33, 66, 66);
    // Circuit drawings
    g.strokeStyle = '#d4d7da'; g.lineWidth = 0.75;
    const line = (pts: number[][], close = false) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(BX(x!), BY(y!)) : g.moveTo(BX(x!), BY(y!)))); if (close) g.closePath(); g.stroke(); };
    line([[586, 505], [689, 570], [689, 756], [586, 690]], true); line([[706, 574], [809, 640], [809, 880], [706, 812]], true);
    line([[588, 610], [612, 628], [612, 664], [640, 684], [662, 660], [662, 640], [646, 630], [646, 606], [660, 590], [660, 552]]);
    line([[708, 714], [732, 730], [732, 744], [710, 762]]); line([[735, 594], [735, 656], [762, 676], [762, 748], [742, 772], [742, 808], [768, 826], [806, 826]]); line([[766, 690], [806, 690]]);
    g.fillStyle = '#d4d7da';
    for (let i = 0; i < 8; i++) g.fillRect(BX(712), BY(640 + i * 9), 3.4, 1);
    for (const [x, y] of [[676, 628], [676, 736], [800, 660], [800, 866], [716, 802], [592, 676]] as const) { g.beginPath(); g.arc(BX(x), BY(y), 1.1, 0, 7); g.stroke(); }
    g.fillStyle = '#16181a'; g.fillRect(BX(350), BY(487), BX(476) - BX(350), 10); g.fillStyle = '#cfd2d4'; g.fillRect(BX(358), BY(500), 25, 2.6);
    g.fillStyle = '#e6e6e0'; g.fillRect(BX(498), BY(777), BX(548) - BX(498), 9);
  });
  c.bracket(p);
  return c;
}
