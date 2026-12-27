import { stamp } from './art.ts';
import { rogEye, tufMark } from './asus.ts';
import { type Cap, type Design, type Look, slashes } from './styled.ts';

type Ctx = CanvasRenderingContext2D;
const name = (bg: Partial<Cap>, text: string, color = '#c4c8cc', size = 0.46): Cap => ({ bg: '#1a1c1f', ring: '#8b9096', ...bg, text, color, size });
const metalCap = (text: string): Cap => name({ spun: ['#9a9fa4', '#45494e'] }, text, '#1b1d20');
const tuf: Cap = { bg: '#1b1d20', ring: '#a4a8ac', key: 'tuf-cap', draw: (g) => stamp(g, tufMark, 0, 0.05, 0.72, '#c4c8cc') };
const eye: Cap = { bg: '#1b1d20', ring: '#b4b8bc', key: 'rog-dark', draw: (g) => stamp(g, rogEye, 0, 0, 0.72, '#c4c8cc') };
const eyeMetal: Cap = { spun: ['#c4c8cc', '#6d7277'], key: 'rog-metal', draw: (g) => stamp(g, rogEye, 0, 0, 0.72, '#1b1d20') };
const RTX = 'GEFORCE RTX', side = (size: number, color = '#c9ccd0', x = 3.6, y = 50) => [RTX, x, y, size, color, { turn: -90 }] as const;

/** The C-1 mark on Dual cards. */
const c1 = (g: Ctx, color: string): void => {
  g.strokeStyle = color; g.lineWidth = 0.3; g.lineJoin = 'miter';
  g.beginPath(); g.moveTo(0, -0.5); g.lineTo(-0.7, -0.5); g.lineTo(-0.95, -0.25); g.lineTo(-0.95, 0.3); g.lineTo(-0.7, 0.5); g.lineTo(-0.2, 0.5); g.moveTo(-0.15, 0.1); g.lineTo(0.35, -0.5); g.lineTo(0.85, -0.5); g.lineTo(0.85, 0.5); g.stroke();
};
const route = (color: string, box: [number, number]) => (g: Ctx, L: number, H: number): void => {
  const X = (v: number) => (v / 100) * L, Y = (v: number) => (v / 100) * H;
  g.strokeStyle = color; g.lineWidth = 1.1;
  g.beginPath(); g.moveTo(X(26), Y(48)); g.lineTo(X(26), Y(38)); g.lineTo(X(37), Y(20)); g.lineTo(X(55), Y(20)); g.moveTo(X(22), Y(86)); g.lineTo(X(35), Y(68)); g.moveTo(X(62), Y(20)); g.lineTo(X(74), Y(9)); g.lineTo(X(88), Y(9)); g.lineTo(X(84), Y(16)); g.lineTo(X(62), Y(94)); g.stroke();
  for (const [x, y] of [[31, 24], [57, 18], [31, 69], [18, 12]]) { g.beginPath(); g.arc(X(x!), Y(y!), 4, 0, 7); g.stroke(); }
  g.lineWidth = 1.8; const [bx, by] = [X(box[0]), Y(box[1])]; g.beginPath(); g.roundRect(bx - 19, by - 17, 38, 34, 5); g.stroke();
  g.fillStyle = color; for (let i = 0; i < 6; i++) g.fillRect(bx - 6 + i * 3.4, by + 23, 2, 4);
};

const dual40: Look = {
  h: 126, shell: 's:2c2f34', outline: '0,2 50,2 53,5 56,2 94,2 100,8 100,26 98,30 98,84 92,97 0,97',
  pieces: [{ at: ['0,2 50,2 44,12 47,24 0,24', '56,2 94,2 100,8 100,26 58,26 52,12'], m: 'g:15171a', up: 2 }],
  lines: [{ at: ['2,34 12,34 18,60 10,88 24,88 34,96', '46,34 58,34 56,60 60,70 52,90 44,90 48,60 46,34', '84,34 96,34 96,82 90,92 70,92'], w: 0.7, color: '#8b9096' }], prints: [['DUAL', 53, 72, 4, '#8b9096']], draw: (g, L, H) => stamp(g, c1, L * 0.045, H * 0.88, 6, '#a4a8ac'),
  fans: { x: [31, 75], r: 49, y: 50, blades: 13, sweep: 0.8, hub: 0.3, chord: 0.7, cap: { spun: ['#b4b8bc', '#5a5e63'] } },
  edge: [{ text: 'ASUS', x: 20, w: 40, h: 8 }, { text: RTX, x: 72, w: 74, h: 8 }],
  back: { m: 's:2a2c30', outline: '0,1 98,1 100,6 100,92 96,100 0,100', windows: ['87,12 94,10 94,88 87,86'], slats: { angle: 60, pitch: 26, bar: 4 }, clamp: null, prints: [[...side(12)]], draw: (g, L, H) => { route('#8b9096', [43, 44])(g, L, H); stamp(g, c1, L * 0.74, H * 0.5, 12, '#a4a8ac'); } },
};
const dual4060: Look = { ...dual40, fans: { ...dual40.fans, x: [28, 76], r: 50, blades: 11, cap: metalCap('ASUS') }, edge: [{ text: RTX, x: 30, w: 74, h: 8 }, { text: 'ASUS', x: 76, w: 38, h: 8 }],
  back: { ...dual40.back!, windows: ['84,16 93,8 93,90 84,82'], prints: [[...side(13)], ['ASUS', 80, 6, 7, '#a4a8ac']], draw: (g, L, H) => { route('#8b9096', [44, 48])(g, L, H); stamp(g, c1, L * 0.44, H * 0.48, 9, '#c4c8cc'); } } };
const dualEvo: Look = { ...dual4060, shell: 's:26282c', pieces: [{ at: ['0,2 46,2 40,12 42,24 0,24', '50,2 94,2 100,8 100,24 56,26 48,14'], m: 'dark', up: 2 }], lines: [{ at: ['0,34 10,34', '44,40 54,40'], w: 0.5, color: '#5a5f65' }], prints: [['DUAL', 11, 7, 7, '#4a4e53']],
  back: { ...dual4060.back!, windows: ['68,14 94,10 94,90 68,86'], slats: { angle: 45, pitch: 44, bar: 8 }, prints: [[...side(13, '#a4a8ac')]] } };
const dual50: Look = { ...dualEvo, pieces: [...dualEvo.pieces!, { at: ['0,28 5,28 11,50 20,74 26,92 18,92 0,64', '46,28 58,28 55,50 58,72 66,92 50,92 53,66 48,50', '94,30 98,30 98,92 82,92 95,70'], m: 'm:a4a9ae', up: 1.6 }], back: { ...dual4060.back!, windows: ['85,16 93,14 93,86 85,84'], prints: [[...side(13, '#a4a8ac')]] } };
const amd = (k: Look): Look => ({ ...k, edge: [{ text: 'ASUS', x: 24, w: 38, h: 8 }, { text: 'RADEON', x: 72, w: 50, h: 8 }], back: { ...k.back!, prints: [['RADEON', 3.8, 50, 13, '#a4a8ac', { turn: -90 }]] } });
const dual7: Look = amd({ ...dual40, shell: 's:26282c', pieces: [{ at: ['0,2 46,2 52,12 48,24 0,24', '52,2 94,2 100,8 100,24 62,26 56,14'], m: 's:33363b', up: 2 }], lines: [], prints: [], grooves: [{ at: ['0,42 18,42 24,96', '44,30 60,96', '98,60 84,96'], w: 1.4 }], fans: { ...dual40.fans, x: [31, 76], cap: metalCap('ASUS') } });
const dual9: Look = amd({ ...dualEvo, back: { ...dual4060.back! } });
/** Diagonal stripes on the back of the older small ASUS cards. */
const stripesBack = (g: Ctx, L: number, H: number): void => {
  g.strokeStyle = '#a4a8ac'; g.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, i * 6.5 + 3); g.lineTo(L * 0.92, H * 0.55 + i * 6.5 - 8); g.stroke(); }
  g.lineWidth = 4; g.beginPath(); g.moveTo(L * 0.92, H * 0.42); g.lineTo(L * 0.5, H * 0.2); g.lineTo(L * 0.42, H * 0.36); g.moveTo(L * 0.3, H); g.lineTo(L * 0.5, H * 0.78); g.lineTo(L * 0.2, H * 0.6); g.stroke();
};
const dual30: Look = {
  h: 124, shell: 's:222428', outline: '0,14 10,0 88,0 100,22 100,82 94,96 10,96 0,84',
  pieces: [{ at: ['44,0 50,0 60,16 56,18'], m: '*b03ad0', up: 1.8 }, { at: ['0,14 10,0 42,0 30,10 12,20 4,40', '62,0 88,0 100,22 100,48 92,20'], m: 'dark', up: 1.4 }],
  fans: { x: [27, 74], r: 46, blades: 11, sweep: 0.8, hub: 0.32, cap: metalCap('ASUS') }, edge: [{ text: RTX, x: 24, w: 66, h: 8 }, { text: 'ASUS', x: 72, w: 38, h: 9 }],
  back: { m: 'ink', outline: '0,1 90,1 100,12 100,88 94,100 0,100', windows: ['90,14 97,16 97,86 90,90'], clamp: null, prints: [[RTX, 5, 50, 11, '#c9ccd0', { turn: -90 }], ['ASUS', 72, 46, 15, '#d7dadd', { turn: 18, weight: 800 }]], draw: stripesBack },
};
const dual3070: Look = {
  h: 130, shell: 's:222428', outline: '0,14 8,0 92,0 100,14 100,92 96,98 8,98 0,88',
  pieces: [{ at: '12,0 42,0 36,8 22,12 10,18', m: 'm:b4b9be', up: 2 }, { at: '42,0 47,0 42,9 38,9', m: '*c040d8', up: 2 }, { at: ['0,30 14,44 22,74 34,96 8,98 0,88', '56,96 62,70 60,40 52,20 70,96'], m: 'dark', up: 1.3 }],
  fans: { x: [34, 76], r: 45, blades: 11, sweep: 0.8, hub: 0.32, cap: metalCap('ASUS') }, edge: [{ text: RTX, x: 32, w: 76, h: 9 }],
  back: { m: 's:232529', clamp: null, prints: [[RTX, 5, 46, 13, '#e2e4e6', { turn: -90 }]], grooves: [{ at: ['0,2 100,86', '0,10 96,92', '30,84 52,44'], w: 0.7 }] },
};
const dual6: Look = { ...dual3070, edge: [{ text: 'ASUS', x: 72, w: 40, h: 9 }, { text: 'RADEON', x: 26, w: 52, h: 9 }],
  back: { m: 'ink', clamp: [38, 46], prints: [['ASUS', 84, 40, 14, '#d7dadd', { turn: 10, weight: 800 }]], lines: [{ at: Array.from({ length: 11 }, (_, i) => `${4 + i * 1.5},${2 + i * 5} 98,${46 + i * 5}`), w: 2, color: '#b4b8bc' }, { at: ['0,22 26,36 4,92', '100,44 78,24 70,40 100,56'], w: 4, color: '#c4c8cc' }] } };
const dual66: Look = { ...dual6, shell: 'black', outline: '0,2 94,0 100,10 100,34 97,40 100,84 90,100 0,100', pieces: [{ at: '8,2 42,2 36,8 18,16', m: 'm:b4b9be', up: 2 }, { at: ['0,30 10,36 4,60 14,90 0,98', '52,20 60,60 54,96 46,96 50,60'], m: 'dark', up: 1.3 }], fans: { ...dual6.fans, x: [26, 74], r: 48 },
  back: { m: 's:26282c', outline: '0,1 90,1 100,16 100,84 92,100 0,100', clamp: [40, 34], prints: [['ASUS', 87, 66, 14, '#e2e4e6', { turn: 18, weight: 800 }]], grooves: [{ at: Array.from({ length: 9 }, (_, i) => `${20 + i * 2},${4 + i * 7} ${74 + i},${52 + i * 6}`), w: 1 }] } };
const dual5050: Look = {
  h: 118, shell: 's:202226', outline: '0,2 90,2,14 100,14,16 100,86,16 90,98,14 0,98', pieces: [{ at: ['88,2 94,4 100,16 100,86 94,96 88,98 95,84 95,16'], m: 'dark', up: 1.2 }],
  fans: { x: [25, 73], r: 41, blades: 11, sweep: 0.85, hub: 0.34, cap: name({}, 'ASUS') }, edge: [{ text: RTX, x: 34, w: 70, h: 8 }, { text: 'ASUS', x: 78, w: 34, h: 8 }],
  back: { m: 'ink', outline: '0,1 90,1,14 100,14,16 100,86,16 90,100,14 0,100', windows: ['84,16,4 95,16,4 95,84,4 84,84,4'], clamp: null, prints: [[RTX, 5, 50, 13, '#e2e4e6', { turn: -90 }], ['ASUS', 71, 55, 11, '#e2e4e6', { weight: 800 }]], lines: [{ at: ['80,14 60,14 28,76 12,76', '50,62 78,62 72,90 58,90', '48,62 30,98'], w: 1.3, color: '#c4c8cc' }] },
};
const mini: Look = { ...dual30, outline: '0,16 12,2 88,2 100,20 100,80 88,98 12,98 0,84' };
const phoenix: Look = {
  h: 126, shell: 's:222428', outline: '0,2 88,2 100,22 100,78 88,98 0,98', pieces: [{ at: ['0,2 30,2 12,30 0,40', '88,2 100,22 100,48 90,24 72,2', '0,70 14,90 24,98 0,98', '74,98 92,74 100,60 100,78 88,98'], m: 'dark', up: 1.6 }],
  fans: { x: [53], r: 52, blades: 13, sweep: 0.8, hub: 0.27, chord: 0.72, cap: name({}, 'ASUS') }, edge: [{ text: RTX, x: 30, w: 60, h: 8 }],
  back: { m: 'ink', clamp: null, prints: [[RTX, 6, 50, 12, '#c9ccd0', { turn: -90 }], ['ASUS', 82, 50, 13, '#d7dadd', { turn: 18, weight: 800 }]], draw: stripesBack },
};
const prime40: Look = {
  h: 121, shell: 's:26282c', outline: '0,2 52,2 55,5 97,5 100,12 100,92 97,98 0,98', pieces: [{ at: ['0,6 30,6 36,22 34,60 40,92 0,92', '66,10 100,10 100,96 58,96 66,80'], m: 'dark', up: 1.2 }],
  ribs: { at: '68,12 100,12 100,96 58,96 68,78', angle: 128, pitch: 5, m: 'grey' }, prints: [['ASUS', 35, 9, 5, '#7d8288']],
  fans: { x: [19, 50, 82], r: 43, blades: 9, sweep: 0.9, hub: 0.36, cap: name({ spun: ['#6b7075', '#1e2023'] }, 'ASUS', '#d7dadd') }, edge: [{ text: RTX, x: 26, w: 72, h: 8 }, { text: 'ASUS', x: 82, w: 34, h: 8 }],
  back: { m: 's:26282c', windows: ['72,16,3 91,16,3 91,84,3 72,84,3'], clamp: null, prints: [[RTX, 3.6, 46, 11.5, '#d7dadd', { turn: -90 }]], grooves: [{ at: ['6,8 20,18 34,48 48,48 62,78 72,88', '58,10 70,10', '58,10 58,48 72,60'], w: 1 }] },
};
const prime50: Look = {
  h: 126, shell: 's:222529', outline: '0,3 97,3 100,8 100,88,5 96,98,6 0,98', pieces: [{ at: '0,3 97,3 100,8 100,13 0,13', m: 'dark', up: 1.4 }], lines: [{ at: ['0,14 100,14', '33,14 33,82', '66,14 66,100', '27,100 27,88 30,84 100,84'], w: 1.1, color: '#d0d3d6' }],
  fans: { x: [16, 50, 83.5], r: 48, blades: 11, sweep: 0.85, hub: 0.29, chord: 0.76, cap: name({ bg: '#2b2e32' }, 'PRIME', '#b4b8bc', 0.42), mid: name({ bg: '#2b2e32' }, 'ASUS', '#b4b8bc') }, edge: [{ text: RTX, x: 22, w: 78, h: 9 }, { text: 'PRIME', x: 72, w: 60, h: 12, color: '#5a5f65', glow: 0 }],
  back: { m: 's:1f2125', outline: '0,1 96,1 100,6 100,100 0,100', windows: ['75,12,6 93,12,6 93,88,6 75,88,6'], clampm: 'dark', clamp: [33, 44], prints: [[RTX, 6.4, 44, 12, '#e2e4e6', { turn: -90 }], ['PRIME', 97, 50, 8, '#4a4e53', { turn: -90 }]], lines: [{ at: ['11,1 11,10 13,13 66,13 66,100', '0,88 66,88'], w: 1.2, color: '#d0d3d6' }], pieces: [{ at: '67,1 96,1 100,6 100,100 67,100', m: 's:2f3237', up: 0.5 }] },
};
const prime5060: Look = { ...prime50, h: 120, lines: [], grooves: [{ at: ['33,16 33,84', '64,14 64,98', '28,98 30,84 60,84'], w: 0.8 }], fans: { ...prime50.fans, x: [18, 50, 83], r: 42 }, back: { ...prime50.back!, clamp: null, windows: ['67,10 90,10 90,62 67,62', '67,70 90,70 90,90 67,90'], pieces: [{ at: '65,1 96,1 100,6 100,100 65,100', m: 's:2f3237', up: 0.5 }], lines: [{ at: ['11,1 11,10 13,13 64,13 64,100', '0,90 64,90'], w: 1.2, color: '#d0d3d6' }] } };
const prime9: Look = { ...prime50, edge: [{ text: 'RADEON', x: 18, w: 54, h: 9 }, { text: 'PRIME', x: 72, w: 60, h: 12, color: '#5a5f65', glow: 0 }], back: { ...prime50.back!, prints: [['AMD', 9, 36, 10, '#d7dadd', { weight: 800 }], ['RADEON', 10.5, 45, 6.5, '#d7dadd'], ['PRIME', 52, 38, 8, '#4a4e53']] } };

const gilt = '#b48e54';
const plan = (g: Ctx, x: number, y: number, s: number): void => { g.strokeStyle = gilt; g.lineWidth = 0.9; g.beginPath(); g.rect(x, y, s * 0.55, s); g.moveTo(x, y); g.lineTo(x + s * 0.3, y); g.arc(x + s * 0.3, y + s * 0.27, s * 0.27, -Math.PI / 2, Math.PI / 2); g.lineTo(x, y + s * 0.54); g.moveTo(x + s * 0.2, y + s * 0.54); g.lineTo(x + s * 0.55, y + s); g.moveTo(x + s * 0.55, y + s * 0.5); g.arc(x + s * 0.28, y + s * 0.5, s * 0.27, 0, 7); g.stroke(); };
const proCap = (text: string): Cap => ({ bg: '#1c1b1a', ring: '#8d6f44', text, size: 0.42, color: '#c9ab78' });
const planCap: Cap = { bg: '#1c1b1a', ring: '#a88450', key: 'proart-plan', draw: (g) => { g.save(); g.scale(0.011, 0.011); plan(g, -28, -50, 100); g.restore(); } };
const pro40: Look = {
  h: 121, shell: 's:1f2126', outline: '0,2 97,2,4 100,8,4 100,96,3 0,96', fans: { r: 47, blades: 11, sweep: 0.85, hub: 0.32, cap: proCap('ProArt'), mid: proCap('ASUS') }, edge: [{ text: RTX, x: 80, w: 74, h: 8, color: '#c9a468', glow: 0.2 }], prints: [['ProArt', 96, 88, 4.5, gilt]],
  back: { m: 's:2a2d33', windows: ['76,8,3 95,8,3 95,88,3 76,88,3'], clamp: [37, 47], prints: [[RTX, 6.6, 48, 12.5, gilt, { turn: -90 }]], draw: (g, L, H) => { g.strokeStyle = gilt; g.lineWidth = 1.4; const x = L * 0.51; g.beginPath(); g.moveTo(x, H * 0.88); g.lineTo(x, H * 0.05); g.lineTo(x + 44, H * 0.05); g.arc(x + 44, H * 0.27, H * 0.22, -Math.PI / 2, Math.PI / 2); g.lineTo(x, H * 0.49); g.moveTo(x + 28, H * 0.49); g.lineTo(x + 70, H * 0.88); g.moveTo(x + 28, H * 0.05); g.lineTo(x + 28, H * 0.88); g.stroke(); g.beginPath(); g.arc(L * 0.86, H * 0.48, H * 0.36, 0, 7); g.stroke(); } },
};
const pro50: Look = {
  h: 126, shell: 's:201d1c', outline: '0,2 97,2,4 100,8,4 100,96,3 0,96', pieces: [{ at: '0,2 97,2,4 100,8 100,17 0,17', m: 's:332620', up: 1.2 }], lines: [{ at: ['0,18 100,18'], w: 1, color: gilt }],
  fans: { r: 48, blades: 11, sweep: 0.85, hub: 0.32, cap: planCap, mid: proCap('ASUS') }, edge: [{ text: RTX, x: 22, w: 78, h: 9, color: '#c9a468', glow: 0.2 }], prints: [['ProArt', 96, 88, 4.5, gilt]],
  back: { m: 's:26221f', windows: ['75,12 93,12 93,86 75,86'], clampm: 'dark', clamp: [33, 44], prints: [[RTX, 6.4, 48, 12.5, gilt, { turn: -90 }]], grooves: [{ at: Array.from({ length: 11 }, (_, i) => `11,${6 + i * 8.6} 74,${6 + i * 8.6}`), w: 0.4 }], draw: (g, L, H) => plan(g, L * 0.625, H * 0.12, H * 0.62) },
};
const pro5090: Look = {
  h: 139, shell: 's:191a1c', outline: '0,2 98,2 100,6 100,98 0,98', lines: [{ at: ['0,22 100,22'], w: 1.6, color: gilt }, { at: ['40,24 40,98', '40,66 56,98', '52,98 60,60'], w: 0.7, color: gilt }],
  draw: (g, L, H) => { g.strokeStyle = gilt; g.lineWidth = 0.7; g.beginPath(); g.arc(L * 0.42, H * 0.42, H * 0.22, -1.6, 1.6); g.stroke(); g.beginPath(); g.arc(L * 0.5, H * 0.7, H * 0.24, 0, 7); g.stroke(); },
  fans: { x: [21.5, 79], r: 59, y: 50, blades: 7, sweep: 0.95, hub: 0.28, cap: proCap('ProArt') }, edge: [{ text: RTX, x: 22, w: 80, h: 9, color: '#c9a468', glow: 0.2 }],
  back: { m: 's:191a1c', windows: ['6,6 27,6 27,94 6,94', '73,6 96,6 96,94 73,94'], slats: { angle: 90, pitch: 5, bar: 3 }, clamp: null, prints: [[RTX, 49, 12, 13, gilt]], lines: [{ at: ['29,24 70,24'], w: 2, color: gilt }, { at: ['29,66 40,98', '69,26 38,98', '66,26 66,98'], w: 0.7, color: gilt }], draw: (g, L, H) => { g.strokeStyle = gilt; g.lineWidth = 0.7; g.beginPath(); g.arc(L * 0.52, H * 0.56, H * 0.28, 0, 7); g.stroke(); } },
};

const corners = { at: ['0,0 13,0 7,16 5,20 0,20', '87,0 97,0 100,4 100,20 95,20 93,16', '0,80 5,80 7,84 13,100 0,100', '100,80 95,80 93,84 87,100 97,100 100,96'], m: 'm:9298a0', up: 2 };
const tuf50: Look = {
  h: 138, shell: 's:3f4247', outline: '0,6 4,1 96,1 100,6 100,96 97,100 3,100 0,96', pieces: [corners, { at: '90,2 96,2 95,5 89,5', m: '*c9b81f', up: 2.4 }], prints: [['TUF GAMING', 67, 9, 6.5, '#b4b8bc', { weight: 800 }]], grooves: [{ at: slashes(31, 88, 92, 0.5, 1.4, 6, 1).map((s) => s.split(' ').slice(0, 3).join(' ')), w: 0.8, m: 'light' }, { at: ['12,16 88,16', '12,84 88,84'], w: 0.6 }],
  fans: { r: 49, blades: 11, sweep: 0.85, hub: 0.28, chord: 0.78, cap: tuf, mid: name({}, 'ASUS') }, edge: [{ text: RTX, x: 46, w: 84, h: 10 }, { text: '/////', x: 70, w: 20, h: 9 }],
  back: { m: 's:4c4a49', windows: ['73,16 82,16 85,30 88,16 96,16 96,34 91,44 91,56 96,70 96,88 88,88 85,72 82,88 73,88 73,70 78,56 78,44 73,34'], clampm: 'dark', clamp: [32, 46], prints: [[RTX, 4, 50, 13, '#e2e4e6', { turn: -90 }], ['TUF', 18, 46, 29, '#26282b', { weight: 800 }], ['GAMING', 18, 65, 12, '#26282b', { weight: 800 }]], grooves: [{ at: Array.from({ length: 9 }, (_, i) => `9,${10 + i * 9.8} 67,${10 + i * 9.8}`), w: 2.2 }], draw: (g, L, H) => stamp(g, tufMark, L * 0.845, H * 0.51, 11, '#1b1d20') },
};
const tuf5090: Look = { ...tuf50, fans: { ...tuf50.fans, blades: 7, sweep: 0.95 } };
const tuf5060: Look = { ...tuf50, h: 121, back: { m: 's:46413f', windows: ['76,12 97,12 97,88 76,88'], slats: { angle: 45, pitch: 30, bar: 7 }, clamp: null, prints: [[RTX, 5, 42, 11.5, '#e2e4e6', { turn: -90 }], ['TUF', 20, 44, 36, '#1b1d20', { weight: 800 }], ['GAMING', 18, 76, 13, '#1b1d20', { weight: 800 }], ['/////', 17, 64, 8, '#1b1d20', { weight: 800 }]], draw: (g, L, H) => { stamp(g, tufMark, L * 0.65, H * 0.27, 13, '#c9b81f'); g.fillStyle = '#c9b81f'; for (let i = 0; i < 5; i++) g.fillRect(L * 0.63, H * (0.45 + i * 0.06), L * 0.038, 4.6); } } };
const radeonEdge = [{ text: 'RADEON', x: 42, w: 60, h: 10 }, { text: '/////', x: 68, w: 20, h: 9 }];
const tuf90: Look = { ...tuf50, edge: radeonEdge, back: { ...tuf50.back!, clamp: [32, 36], prints: [['AMD', 11.5, 34, 11, '#e2e4e6', { weight: 800 }], ['RADEON', 12.5, 43, 7.5, '#e2e4e6'], ['TUF', 49, 31, 28, '#26282b', { weight: 800 }], ['GAMING', 49, 48, 12, '#26282b', { weight: 800 }]] } };
const tuf9060: Look = { ...tuf5060, edge: radeonEdge, back: { ...tuf5060.back!, m: 's:45484d', prints: [['AMD', 11, 32, 10, '#e2e4e6', { weight: 800 }], ['RADEON', 13, 41, 7, '#e2e4e6'], ['TUF', 53, 36, 36, '#1b1d20', { weight: 800 }], ['GAMING', 54, 71, 13, '#1b1d20', { weight: 800 }], ['/////', 50, 60, 8, '#1b1d20', { weight: 800 }]], draw: (g, L, H) => { for (let i = 0; i < 7; i++) { g.fillStyle = '#1b1d20'; g.beginPath(); g.moveTo(L * 0.015, H * (0.2 + i * 0.09)); g.lineTo(L * 0.05, H * (0.15 + i * 0.09)); g.lineTo(L * 0.05, H * (0.19 + i * 0.09)); g.lineTo(L * 0.015, H * (0.24 + i * 0.09)); g.fill(); } } } };
const tyre = (color: string) => (g: Ctx, L: number, H: number): void => {
  g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(L * 0.18, 0); g.lineTo(L * 0.42, H); g.lineTo(L * 0.2, H); g.lineTo(0, H * 0.4); g.moveTo(L * 0.52, H * 0.05); g.lineTo(L * 0.7, H * 0.05); g.lineTo(L * 0.97, H); g.lineTo(L * 0.78, H); g.clip();
  g.strokeStyle = color; g.lineWidth = 2.6;
  for (let i = 0; i < 26; i++) for (let k = 0; k < 10; k++) { const x = i * 14 - 10 + k * 3, y = k * 15; g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x + 6, y); g.lineTo(x + 12, y + 6); g.stroke(); }
  g.restore();
};
const tuf30: Look = {
  h: 126, shell: 's:2f3134', outline: '0,12 3,8 62,8 65,1 94,1 97,8 100,12 100,82 97,96 80,98 0,98', pieces: [{ at: '67,3 94,3 95,6 66,6', m: '*c46a1c', up: 1.6 }, { at: ['0,12 3,8 30,8 12,24 6,60 14,94 0,96', '92,14 100,14 100,82 96,94 84,96 94,70'], m: 's:3a3c40', up: 1.5 }], prints: [['TUF GAMING', 80, 5, 7, '#d7dadd', { weight: 800 }]], grooves: [{ at: ['46,10 48,14', '50,10 52,14', '54,10 56,14', '46,90 48,95', '50,90 52,95', '38,90 40,95', '42,90 44,95'], w: 2 }],
  fans: { x: [18.5, 50, 82.5], r: 45, blades: 11, sweep: 0.7, hub: 0.32, cap: tuf, mid: name({}, 'ASUS') }, edge: [{ text: RTX, x: 40, w: 80, h: 10 }, { text: 'TUF GAMING', x: 86, w: 36, h: 5, color: '#d9862a' }],
  back: { m: 's:26282b', windows: ['80,10,3 93,10,3 93,80,3 80,80,3'], clamp: [37, 47], prints: [[RTX, 5, 42, 14, '#e2e4e6', { turn: -90 }], ['TUF GAMING', 72, 68, 11, '#d7dadd', { turn: 45, weight: 800 }]], draw: tyre('#1b1d1f') },
};
const tuf6: Look = { ...tuf30, h: 136, shell: 's:26282b', fans: { ...tuf30.fans, r: 49, blades: 13 }, edge: [{ text: 'RADEON', x: 38, w: 56, h: 10 }, { text: 'TUF GAMING', x: 86, w: 36, h: 5, color: '#d9862a' }], back: { ...tuf30.back!, m: 's:33343a', windows: ['89,14 96,14 96,82 89,82'], prints: [['TUF GAMING', 66, 60, 11, '#d7dadd', { turn: 45, weight: 800 }]], clamp: [32, 44], draw: tyre('#25272b') } };
const tuf7: Look = {
  h: 138, shell: 's:4a4b4e', outline: '0,5 66,5 70,1 97,1 100,5 100,92 96,99 0,99', pieces: [{ at: '78,2 95,2 94,5 76,5', m: '*d9862a', up: 1.5 }], grooves: [{ at: ['0,12 8,12 12,18', '100,24 94,16 88,16', '3,84 20,94 70,94 80,99'], w: 0.8 }], prints: [['TUF GAMING', 66, 12, 6.5, '#d7dadd', { weight: 800 }], ['▷', 4, 85, 6, '#8b9096']],
  fans: { r: 49, blades: 13, sweep: 0.8, hub: 0.28, cap: tuf, mid: name({}, 'ASUS') }, edge: [{ text: 'RADEON', x: 48, w: 62, h: 10 }, { text: 'TUF GAMING', x: 12, w: 28, h: 4 }], edgeLight: { from: 84, to: 97, m: '*e08a2a' },
  back: { m: 's:4c4847', windows: ['80,10 93,10 93,92 80,92'], slats: { angle: 45, pitch: 30, bar: 5 }, clamp: [36, 38], prints: [['TUF GAMING', 34, 78, 9, '#26282b', { weight: 800 }]], draw: (g, L, H) => { g.strokeStyle = '#3a3736'; g.lineWidth = 1.2; for (let i = 0; i < 7; i++) for (let k = 0; k < 5; k++) { const x = i * 26 + (k % 2) * 13, y = k * 22 + 10; g.beginPath(); for (let a = 0; a < 7; a++) g[a ? 'lineTo' : 'moveTo'](x + 12 * Math.cos((a * Math.PI) / 3 + 0.52), y + 12 * Math.sin((a * Math.PI) / 3 + 0.52)); g.stroke(); } stamp(g, tufMark, L * 0.12, H * 0.36, 11, '#26282b'); g.strokeStyle = '#c4c8cc'; g.lineWidth = 1.3; g.save(); g.translate(L * 0.72, H * 0.36); g.scale(20, 26); g.lineWidth = 0.07; g.strokeRect(-0.8, -0.6, 0.7, 1); g.strokeRect(0.05, -0.8, 0.7, 1.1); g.strokeRect(-0.4, 0, 0.6, 0.5); g.restore(); } },
};
const strix50: Look = {
  h: 140, shell: 's:26282d', outline: '0,2 97,2 100,8 100,96 96,100 2,100 0,96', pieces: [{ at: ['64,4 98,4 98,26 86,10 70,14', '64,97 98,97 98,72 86,92 72,86', '30,97 36,82 60,82 62,97'], m: 'm:8b9096', up: 1.4 }, { at: ['2,4 28,4 22,10 10,14 2,30'], m: '*1f8f86', up: 1.2 }, { at: ['30,4 38,4 34,18 28,12', '40,4 47,4 44,12 38,20'], m: '*4a4ce0', up: 1.2 }, { at: ['49,4 61,4 60,14 52,8'], m: '*b040d0', up: 1.2 }],
  prints: [['ROG', 7, 15, 13, '#7fd0c8', { turn: -14 }], ['STRIX', 27, 88, 14, '#8b9096', { turn: -24 }]], fans: { r: 49, blades: 11, sweep: 0.85, hub: 0.28, cap: name({ bg: '#22252a' }, 'STRIX', '#c4c8cc', 0.44), mid: eye }, edge: [{ text: 'ROG STRIX', x: 46, w: 72, h: 10 }],
  back: { m: 's:33343a', windows: ['73,14 94,14 94,88 73,88'], slats: { angle: -52, pitch: 200, bar: 24 }, clampm: 'dark', clamp: [33, 46], prints: [[RTX, 18, 14, 11.5, '#d7dadd'], ['ROG STRIX', 82, 60, 11.5, '#e2e4e6', { turn: -45, weight: 800 }]], grooves: [{ at: ['4,24 28,74', '28,24 8,74', '42,4 66,60'], w: 0.7 }], draw: (g, L, H) => stamp(g, rogEye, L * 0.58, H * 0.52, 30, '#a4a8ac') },
};
const astral: Look = {
  h: 149, shell: 's:4b4d51', outline: '0,8 3,1 96,1 100,8 100,94 96,99 4,99 0,94', pieces: [{ at: ['0,12 6,12 1,40 1,60 6,86 0,88', '30,12 36,12 33,30', '30,88 36,88 33,70', '60,14 70,14 66,30', '60,86 70,86 66,70', '94,12 100,14 100,86 94,88 99,60 99,40'], m: 'm:868a90', up: 2 }, { at: '3,4 20,4 19,8 3,8', m: '*3a46e8', up: 1 }, { at: ['22,4 35,4 34,8 21,8', '45,4 58,4 58,8 44,8'], m: '*8a3ae0', up: 1 }],
  fans: { x: [17, 49.5, 82.5], r: 55, blades: 7, sweep: 0.95, hub: 0.29, cap: eye, rearRim: 'm:a4a9ae' }, edge: [{ text: 'REPUBLIC OF GAMERS', x: 28, w: 110, h: 9 }, { text: RTX, x: 78, w: 72, h: 8 }],
  back: { m: 's:46474b', clampm: 'dark', clamp: [33, 46], prints: [[RTX, 2.6, 50, 13, '#d7dadd', { turn: -90 }], ['A S T R A L', 53, 47, 6, '#a4a8ac']], grooves: [{ at: ['10,6 40,34 40,94', '8,40 60,80', '62,4 48,96'], w: 0.5 }], draw: (g, L, H) => stamp(g, rogEye, L * 0.415, H * 0.47, 5, '#a4a8ac') },
};
const strix6: Look = {
  h: 140, shell: 'black', outline: '0,14 8,1 92,1 100,16 100,86 94,99 0,99', pieces: [{ at: ['0,18 8,4 22,4 32,16 38,30 34,40 28,20 12,12 3,30 3,70', '3,72 12,90 26,96 36,80 42,72 56,97 48,97 40,84 34,97 0,97', '48,4 56,4 72,26 78,16 92,6 98,18 98,82 95,82 95,22 84,14 70,40', '62,72 70,62 82,86 96,97 86,97 74,82'], m: 'm:8d9298', up: 2 }],
  prints: [['ROG STRIX', 69, 6, 6, '#8b9096'], ['RADEON', 37, 80, 7, '#1b1d20', { turn: 45 }]], fans: { r: 49, blades: 13, sweep: 0.8, hub: 0.28, cap: eyeMetal, mid: { spun: ['#c4c8cc', '#6d7277'], text: 'ROG', color: '#1b1d20', size: 0.6 }, hubm: 'silver' }, edge: [{ text: 'RADEON', x: 24, w: 54, h: 10 }], edgeLight: { from: 40, to: 88, m: '*8a4cf0' },
  back: { m: 's:26282c', windows: ['88,52 95,52 95,82 88,82', '88,16 95,20 95,34 88,30'], clamp: [35, 48], grooves: [{ at: Array.from({ length: 10 }, (_, i) => `${3 + i * 3.4},8 ${16 + i * 3.4},96`), w: 1 }], pieces: [{ at: '52,2 70,2 100,72 100,98 92,98', m: 's:33363b', up: 0.4 }], draw: (g, L, H) => stamp(g, rogEye, L * 0.79, H * 0.4, 16, '#d7dadd') },
};
const strix6s: Look = {
  h: 137, shell: 'black', outline: '0,10 6,1 92,0 100,14 100,84 93,99 0,99', pieces: [{ at: ['0,18 14,22 8,34 6,70 14,82 30,97 16,97 2,78', '46,3 64,3 76,20 66,16', '98,28 98,74 88,92 94,70 94,34 86,18', '36,3 60,40 52,46 30,6', '48,58 44,72 66,97 76,97 56,66'], m: 'm:868b91', up: 1.8 }], prints: [['ROG STRIX', 58, 7, 6, '#26282b', { turn: 8 }]],
  fans: { x: [29, 75], r: 52, blades: 13, sweep: 0.8, hub: 0.29, cap: eyeMetal, hubm: 'silver' }, edge: [{ text: 'RADEON', x: 24, w: 54, h: 10 }], edgeLight: { from: 52, to: 90, m: '*8a4cf0' },
  back: { m: 's:26292d', outline: '0,1 92,1 100,14 100,100 0,100', windows: ['88,38 95,30 95,80 90,80'], clamp: [40, 38], prints: [['ROG', 72, 62, 32, '#7d8288', { turn: 48, weight: 800, slant: 0.2 }]], draw: (g, L, H) => stamp(g, rogEye, L * 0.86, H * 0.28, 14, '#8b9096') },
};

const d = (key: string, name: RegExp, chip: RegExp | undefined, look: Look, fits?: Design['fits']): Design => ({ key: `asus-${key}`, name, ...(chip ? { chip } : {}), look, ...(fits ? { fits } : {}) });
export const ASUS: Design[] = [
  d('astral', /Astral/, undefined, astral), d('strix50', /Strix/, /RTX 50/, strix50), d('strix6', /Strix/, /RX/, strix6, (p) => p.fans > 2), d('strix6s', /Strix/, /RX/, strix6s),
  d('tuf5090', /TUF/, /RTX 5090/, tuf5090), d('tuf5060', /TUF/, /RTX 50[56]0/, tuf5060), d('tuf50', /TUF/, /RTX 50/, tuf50), d('tuf30', /TUF/, /RTX 30/, tuf30), d('tuf6', /TUF/, /RX 6/, tuf6), d('tuf7', /TUF/, /RX 7/, tuf7), d('tuf9060', /TUF/, /RX 9060/, tuf9060), d('tuf90', /TUF/, /RX 9/, tuf90),
  d('pro5090', /ProArt/, undefined, pro5090, (p) => p.fans < 3), d('pro50', /ProArt/, /RTX 50/, pro50), d('pro40', /ProArt/, /RTX 40/, pro40),
  d('prime40', /Prime/, /RTX 40/, prime40), d('prime5060', /Prime/, /RTX 50[56]0/, prime5060), d('prime50', /Prime/, /RTX 50/, prime50), d('prime9', /Prime/, /RX 9/, prime9), d('phoenix', /Phoenix/, undefined, phoenix),
  d('dual40', /Dual/, /RTX 4070/, dual40), d('dual4060', /Dual/, /RTX 40/, dual4060), d('dual5050', /Dual/, /RTX 5050/, dual5050), d('dualevo', /Dual/, /RTX 5070/, dualEvo), d('dual50', /Dual/, /RTX 50/, dual50),
  d('dual3070', /Dual/, /RTX 3070/, dual3070), d('mini', /Mini/, undefined, mini), d('dual30', /Dual/, /RTX 30/, dual30), d('dual66', /Dual/, /RX 66/, dual66), d('dual6', /Dual/, /RX 6/, dual6), d('dual7', /Dual/, /RX 7/, dual7), d('dual9', /Dual/, /RX 9/, dual9),
];
