import { dragon, dragonShield, gem, stamp } from './art.ts';
import { type Design, type Look, slashes } from './styled.ts';

const silverCap = { spun: ['#c4c8cc', '#6f7479'] as [string, string], key: 'msi-silver', draw: (g: CanvasRenderingContext2D) => stamp(g, dragonShield, 0, 0, 0.72, '#1b1d20') };
const darkCap = { bg: '#1a1c1f', ring: '#5a5f65', key: 'msi-dark', draw: (g: CanvasRenderingContext2D) => stamp(g, dragonShield, 0, 0, 0.7, '#b4b8bc') };
const blueCap = { bg: '#17191c', key: 'msi-blue', draw: (g: CanvasRenderingContext2D) => stamp(g, dragon, 0, 0, 0.62, '#8fc6d8') };
const word = (bg: string, color: string) => ({ bg, text: 'msi', size: 0.62, color, ring: '#4a4f55' });
const brushed = 's:202226';
const badge = (x: number, y: number, s: number, c = '#c9ccd0') => (g: CanvasRenderingContext2D, L: number, H: number) => stamp(g, dragonShield, (x / 100) * L, (y / 100) * H, s, c);
const light = ['*a02fe0', '*d6357a', '*e08a2a'];
const strips = (sets: string[][]) => sets.flatMap((s) => s.map((at, i) => ({ at, m: light[i % 3]!, up: 1.1 })));

const trio30: Look = {
  h: 134, shell: 'black', outline: '0,9 5,2 60,2 68,8 93,8 100,16 100,90 95,98 36,98 28,92 4,92 0,84',
  pieces: [
    { at: ['0,12 6,4 20,4 9,22 5,46 0,50', '24,4 38,4 34,30 30,20', '76,96 70,80 66,68 72,92 94,96 100,86 100,52 95,78 88,92'], m: 's:6d7278', up: 1.6 },
    { at: ['0,60 5,66 10,86 24,96 6,96 0,88', '58,4 72,10 66,30 62,14', '86,10 96,14 100,24 100,46 96,24'], m: 'grey', up: 1.3 },
    ...strips([slashes(29, 74, 90, 1.6, 2.6, 3, 2.5), slashes(62, 12, 28, 1.6, 2.6, 3, 2.5)]),
  ],
  fans: { r: [47, 43, 47], blades: 10, sweep: 0.7, hub: 0.3, chord: 0.74, cap: silverCap, hubm: 'silver' },
  edge: [{ text: 'GEFORCE RTX', x: 22, w: 78, h: 9 }, { text: 'msi', x: 82, w: 26, h: 10 }], edgeLight: { from: 38, to: 72, m: '*b05cf0' },
  back: { m: brushed, prints: [['GEFORCE', 11, 78, 9, '#c9ccd0'], ['RTX', 6.6, 88, 9, '#c9ccd0']], draw: badge(62, 50, 17), clamp: [37, 47], windows: ['80,84 97,84 97,97 78,97'] },
};
const trio40: Look = {
  h: 138, shell: 'black', outline: '0,10 3,4 30,4 36,0 64,0 72,6 97,6 100,12 100,92 97,98 70,98 63,94 36,100 4,96 0,90',
  pieces: [
    { at: ['0,12 4,6 28,6 20,12 6,26 0,44', '100,40 94,74 82,92 70,96 96,96 100,88'], m: 's:62676d', up: 1.7 },
    { at: ['28,6 40,2 60,2 46,14 38,30 34,22', '72,94 60,94 40,98 54,86 62,70 66,78'], m: 'grey', up: 1.2 },
    { at: ['74,8 96,8 100,16 100,30 94,20', '4,94 26,96 8,80 0,60 0,86'], m: 'dark', up: 1.4 },
    ...strips([slashes(56, 3, 20, 1.8, 3, 3, 5), slashes(29, 80, 97, 1.8, 3, 3, 5)]),
  ],
  fans: { r: 48, blades: 9, sweep: 0.85, hub: 0.27, ring: true, cap: darkCap },
  edge: [{ text: 'GEFORCE RTX', x: 27, w: 96, h: 11 }],
  back: { m: brushed, prints: [['GEFORCE', 11, 17, 8.5, '#c9ccd0'], ['RTX', 6.8, 26, 8.5, '#c9ccd0']], draw: badge(56, 46, 18), clamp: [36, 47], windows: [...slashes(66, 52, 86, 1.6, 6, 4, 11), ...slashes(74, 16, 46, 1.6, 6, 3, 10)] },
};
const trio50: Look = {
  h: 138, shell: 'black', outline: '0,8 4,2 96,2 100,8 100,92 96,98 4,98 0,92',
  pieces: [
    { at: ['0,2 16,4 36,4 28,16 12,16 0,40', '100,50 92,80 82,96 100,96', '72,2 98,2 94,14 80,12'], m: 's:4c5157', up: 1.6 },
    { at: ['36,4 60,4 46,18 38,32 32,18', '64,96 42,96 56,82 63,68 68,80'], m: 'dark', up: 1.2 },
    { at: [...slashes(59, 4, 26, 2.2, 3.6, 3, 5), ...slashes(29, 76, 97, 2.2, 3.6, 3, 5)], m: '*7a5cff', up: 1.4 },
  ],
  fans: { r: 49, blades: 7, sweep: 0.95, hub: 0.27, cap: blueCap, mid: silverCap },
  edge: [{ text: 'msi', x: 12, w: 26, h: 9 }, { text: 'GEFORCE RTX', x: 40, w: 84, h: 10 }],
  back: { m: brushed, windows: ['60,16 98,16 98,72 90,86 74,86 68,60 60,56'], prints: [['GEFORCE RTX', 22, 87, 9, '#c9ccd0']], clamp: null, grooves: [{ at: ['2,2 60,62', '60,62 72,96'], w: 0.8 }], draw: (g, L, H) => stamp(g, dragon, L * 0.82, H * 0.55, 33, '#b9a6e8') },
};
const suprim30: Look = {
  h: 140, shell: 'dark', outline: '0,4 3,0 97,0 100,4 100,96 97,100 3,100 0,96',
  pieces: [
    { at: ['2,2 32,2 34,14 27,28 12,26 2,40', '38,2 63,2 62,14 34,14', '69,2 98,2 98,40 92,26 72,26 66,14', '2,60 12,78 28,74 34,88 32,98 2,98', '38,98 34,88 64,88 62,98', '98,60 90,78 72,76 66,88 68,98 98,98'], m: 'm:868b91', up: 1.8 },
    { at: ['33,20 36,20 33,46 30,46', '33,54 30,54 33,80 36,80', '66,20 69,20 66,46 63,46', '66,54 63,54 66,80 69,80'], m: '*3a6cff', up: 1.6 },
  ],
  fans: { r: [47, 45, 47], blades: 10, sweep: 0.7, hub: 0.3, chord: 0.74, cap: silverCap, hubm: 'silver' },
  edge: [{ text: 'GEFORCE RTX', x: 24, w: 80, h: 9 }], edgeLight: { from: 42, to: 88, m: '*c050e8' },
  back: { m: 'm:7d8288', prints: [['GEFORCE', 11, 16, 9, '#d7dadd'], ['RTX', 6.6, 26, 9, '#d7dadd'], ['SUPRIM', 57, 46, 11, '#e4e6e8']], draw: badge(80, 32, 17, '#4bbf6a'), clamp: [37, 40], windows: ['72,84 96,84 96,97 70,97'] },
};
const suprim40: Look = {
  h: 142, shell: 'dark', outline: '0,3 100,3 100,97 97,100 3,100 0,97',
  pieces: [
    { at: ['1,4 32,4 33,14 22,10 8,14 1,36', '36,4 66,4 64,14 38,14', '70,4 99,4 99,36 92,14 72,14', '1,62 10,84 28,86 32,99 1,99', '37,99 40,86 62,86 66,99', '99,62 90,84 74,86 70,99 99,99'], m: 'm:8b8580', up: 1.8 },
    { at: ['32,14 34,10 36,44 35,48', '32,86 34,90 36,56 35,52', '66,14 68,10 69,44 68,48', '66,86 68,90 69,56 68,52'], m: '*cfe2ff', up: 1.5 },
  ],
  fans: { r: 49, blades: 9, sweep: 0.85, hub: 0.28, cap: { bg: '#8d9196', key: 'suprim-gem', draw: (g) => stamp(g, gem, 0, 0, 0.62, '#e6e8ea') } },
  edge: [{ text: 'GEFORCE RTX', x: 24, w: 84, h: 10 }], edgeLight: { from: 50, to: 78, m: '*e8eefc' },
  back: { m: 'm:807b76', windows: ['86,12 98,12 94,24', '82,18 90,30 82,34', '92,28 98,24 98,42 90,40', '80,40 88,44 82,56', '90,46 98,48 98,62 92,58', '84,60 92,64 86,76', '94,68 98,66 98,82 90,78'], prints: [['GEFORCE RTX', 24, 12, 9.5, '#3a3a3a'], ['SUPRIM', 14, 47, 12, '#8e8984', { weight: 800 }]], clamp: [36, 47], pieces: [{ at: '58,100 72,72 62,2 100,2 100,100', m: 's:4d4f53', up: 0.4 }], draw: (g, L, H) => stamp(g, gem, L * 0.71, H * 0.44, 13, '#d9dbdd') },
};
const suprim50: Look = {
  h: 142, shell: 'dark', outline: '0,3 100,3 100,95 96,100 4,100 0,95',
  pieces: [
    { at: ['1,4 34,4 30,16 14,14 1,42', '38,4 66,4 60,16 44,16', '70,4 99,4 99,40 90,16 74,16'], m: 'm:5d6268', up: 1.8 },
    { at: ['1,58 12,86 30,86 36,99 6,99 1,92', '40,99 44,84 58,84 64,99', '99,58 90,86 72,86 68,99 94,99 99,92'], m: 'grey', up: 1.6 },
    { at: ['34,18 36,18 34,46 32,46', '34,82 36,82 34,54 32,54', '67,18 69,18 67,46 65,46', '67,82 69,82 67,54 65,54'], m: '*7fa8ff', up: 1.6 },
  ],
  fans: { r: 49, blades: 7, sweep: 0.95, hub: 0.28, cap: { spun: ['#b9bdc1', '#6c7176'], key: 'suprim50', draw: (g) => stamp(g, gem, 0, 0, 0.6, '#2a2c30') } },
  edge: [{ text: 'GEFORCE RTX', x: 28, w: 84, h: 10 }], end: { m: 'black', w: 8 },
  back: { m: 'm:6e7379', windows: ['72,14 98,14 98,98 64,98 66,52'], slats: { angle: -52, pitch: 7, bar: 4.4 }, clamp: null, prints: [['GEFORCE RTX', 20, 14, 10, '#23262a']], draw: (g, L, H) => stamp(g, gem, L * 0.85, H * 0.5, 15, '#e2e4e6') },
};
const slim40: Look = {
  h: 128, shell: 'black', outline: '0,8 4,2 60,2 66,0 96,0 100,6 100,92 96,98 40,98 34,100 4,100 0,94',
  pieces: [
    { at: ['0,8 5,3 26,3 14,12 4,34 0,44', '100,56 96,70 84,92 74,98 96,98 100,90'], m: 's:43474c', up: 1.5 },
    { at: ['30,3 44,3 38,18 34,28', '56,97 70,97 66,72 62,84', '74,2 94,2 100,14 100,30 90,12'], m: 'dark', up: 1.2 },
  ],
  fans: { r: 47, blades: 9, sweep: 0.85, hub: 0.27, cap: darkCap },
  edge: [{ text: 'GEFORCE RTX', x: 25, w: 80, h: 9 }], edgeLight: { from: 74, to: 90, m: '*7a5cff' },
  back: { m: brushed, windows: ['64,22,3 97,22,3 97,76,3 70,76,3 64,66,3'], clamp: [30, 47], prints: [['GEFORCE RTX', 82, 11, 10, '#c9ccd0']], draw: badge(7, 60, 13) },
};
const gaming2x40: Look = {
  h: 126, shell: 'black', outline: '0,16 8,2 92,2 100,10 100,84 90,98 10,98 0,88',
  pieces: [{ at: ['4,20 10,6 40,6 28,14 10,30 5,60', '46,6 60,6 54,24 48,24', '94,82 88,94 60,94 74,86 90,70 95,40'], m: 'dark', up: 1.5 }, { at: [...slashes(40, 5, 24, 0.8, 2.2, 3, 5), ...slashes(48, 76, 95, 0.8, 2.2, 3, 5)], m: 'grey', up: 1 }],
  fans: { r: 48, blades: 9, sweep: 0.85, hub: 0.24, cap: { ...darkCap, bg: '#4b4f54', key: 'msi-greycap' } },
  edge: [{ text: 'GEFORCE RTX', x: 32, w: 78, h: 9 }], edgeLight: { from: 66, to: 88, m: '*c050e8' },
  back: { m: 's:33363a', windows: ['74,40 90,14 96,14 96,88 74,88'], slats: { angle: 122, pitch: 34, bar: 5 }, clamp: null, prints: [['GEFORCE', 17, 36, 10.5, '#dfe2e4'], ['RTX', 10.5, 47, 10.5, '#dfe2e4']], draw: badge(58, 42, 17) },
};
const gaming2x30: Look = {
  h: 131, shell: 'black', outline: '0,18 8,4 20,2 80,2 94,8 100,20 100,82 92,96 80,100 20,100 8,96 0,80',
  pieces: [
    { at: ['2,20 9,8 22,5 42,5 46,24 30,8 14,16 5,34', '98,20 91,8 78,5 58,5 54,24 70,8 86,16 95,34', '2,80 9,92 22,97 42,97 46,76 30,92 14,84 5,66', '98,80 91,92 78,97 58,97 54,76 70,92 86,84 95,66'], m: 'grey', up: 1.7 },
    { at: [...slashes(46, 5, 20, 1.6, 2.8, 3, 2), ...slashes(43, 80, 97, 1.6, 2.8, 3, 2)], m: '*a03a80', up: 1.2 },
  ],
  fans: { r: 47, blades: 10, sweep: 0.7, hub: 0.3, chord: 0.74, cap: silverCap, hubm: 'silver' },
  edge: [{ text: 'GEFORCE RTX', x: 26, w: 76, h: 9 }], edgeLight: { from: 44, to: 74, m: '*c050e8' },
  back: { m: 's:2b2d31', windows: ['62,30 76,40 97,44 97,52 74,50', '66,54 80,62 97,62 97,68 78,70', '72,14 84,22 97,22 97,30 82,30', '76,76 97,76 97,84 82,84'], clamp: null, prints: [['GEFORCE', 11, 24, 9.5, '#dfe2e4'], ['RTX', 6.5, 34, 9.5, '#dfe2e4']], grooves: [{ at: ['0,50 26,72 40,72', '0,56 24,77 34,77'], w: 1 }], draw: badge(42, 48, 19) },
};
const gaming2x50: Look = {
  h: 126, shell: 'black', outline: '0,3 100,3 100,97 0,97',
  pieces: [{ at: ['2,5 38,5 24,12 8,30 2,60', '62,95 98,95 98,50 92,74 78,90', '44,5 60,5 52,28 46,20', '40,95 54,95 52,74 48,72'], m: 'dark', up: 1.4 }],
  grooves: [{ at: ['40,4 47,22 52,40 58,58 62,96', '44,4 50,22 55,40 60,58 66,96'], w: 1 }],
  fans: { r: 48, blades: 7, sweep: 0.95, hub: 0.23, cap: blueCap },
  edge: [{ text: 'GEFORCE RTX', x: 32, w: 78, h: 9 }],
  back: { m: 's:1c1e21', windows: ['64,22,3 97,22,3 97,86,3 74,86,3 64,70,3'], clamp: null, prints: [['GEFORCE RTX', 20, 90, 9, '#d5d8db']], grooves: [{ at: ['0,26 62,92'], w: 0.8 }], draw: (g, L, H) => stamp(g, dragon, L * 0.8, H * 0.7, 30, '#d9dcdf') },
};
const ventus3x30: Look = {
  h: 121, shell: 'grey', outline: '0,6 4,0 94,0 100,10 100,90 96,100 6,100 0,92',
  pieces: [{ at: ['0,8 5,2 34,2 26,8 10,14 2,40', '40,2 62,2 56,10 46,10', '68,2 94,2 100,14 100,34 94,14 78,8', '2,64 12,90 30,94 36,98 6,98 0,88', '42,98 48,90 58,90 64,98', '100,64 92,86 76,94 70,98 96,98'], m: 's:3a3d42', up: 1.6 }, { at: ['34,72 38,72 41,94 31,94', '64,6 72,6 70,26 66,26'], m: 'ink', up: 1 }],
  fans: { r: 46, blades: 14, sweep: 0.6, hub: 0.33, chord: 0.7, cap: word('#1f2125', '#c4c8cc') },
  edge: [{ text: 'GEFORCE RTX', x: 30, w: 76, h: 8 }],
  back: { m: 's:3b3c3e', prints: [['GEFORCE', 65, 22, 9.5, '#cfd2d5'], ['RTX', 60.5, 32, 9.5, '#cfd2d5']], clamp: [38, 46], draw: badge(16, 61, 11), pieces: [{ at: '50,100 78,44 100,2 100,100', m: 's:333436', up: 0.3 }], windows: ['82,88 98,88 98,97 80,97'] },
};
const waves = (m: string) => [{ at: ['0,0 34,0 26,8 8,14 0,38', '40,0 62,0 56,14 44,14', '68,0 100,0 100,38 92,14 76,8', '0,66 8,88 28,92 34,100 0,100', '40,100 44,88 56,88 62,100', '100,66 92,88 74,92 68,100 100,100'], m, up: 1.8 }];
const ventus3x40: Look = {
  h: 124, shell: 'black', outline: '0,10 4,3 97,3 100,8 100,92 96,97 4,97 0,90', pieces: waves('m:8f9499'),
  fans: { r: 47, blades: 9, sweep: 0.85, hub: 0.32, cap: word('#24262a', '#c4c8cc') },
  edge: [{ text: 'GEFORCE RTX', x: 28, w: 78, h: 9 }],
  back: { m: 's:33363a', windows: ['76,12 98,12 98,38 74,62 76,40', '66,98 98,52 98,98'], slats: { angle: -48, pitch: 15, bar: 9 }, clamp: [34, 45], prints: [['GEFORCE RTX', 3.8, 50, 10, '#cfd2d5', { turn: -90 }], ['msi', 92, 62, 15, '#eceef0', { turn: -48, weight: 800 }]], lines: [{ at: ['5,56 9,74 14,84 62,84 80,52 80,14 98,10', '5,60 8,78 12,88'], w: 1.6, color: '#c4c7ca' }] },
};
const ventus3x4070: Look = {
  ...ventus3x40, h: 120,
  back: { m: 's:202226', windows: ['58,76 74,28 84,28 66,92', '72,92 90,28 98,28 98,46 84,92'], slats: { angle: -58, pitch: 16, bar: 8 }, clamp: [27, 46], prints: [['GEFORCE RTX', 4.5, 52, 9.5, '#cfd2d5', { turn: -90 }], ['msi', 86, 62, 15, '#dfe2e4', { turn: -48, weight: 800 }]] },
};
const ventus2x40: Look = {
  h: 124, shell: 'black', outline: '0,12 6,4 96,4 100,10 100,90 95,97 6,97 0,90',
  pieces: [{ at: ['2,14 8,6 40,6 26,12 10,26 4,50', '92,6 60,6 74,12 90,26 98,50 98,14', '30,96 44,82 56,82 70,96'], m: 'dark', up: 1.4 }],
  fans: { r: 48, blades: 9, sweep: 0.85, hub: 0.31, cap: word('#24262a', '#c4c8cc') },
  edge: [{ text: 'GEFORCE RTX', x: 34, w: 74, h: 8 }],
  back: { m: 's:33363a', outline: '0,1 92,1 100,14 100,86 92,100 0,100', windows: ['78,26 96,18 96,28 80,40', '70,86 96,44 96,52 76,90', '82,92 96,66 96,74 88,92'], clamp: null, prints: [['GEFORCE RTX', 8, 50, 11, '#cfd2d5', { turn: -90 }], ['msi', 78, 66, 15, '#eceef0', { turn: -42, weight: 800 }]], pieces: [{ at: ['24,28 36,28 36,36 24,40', '44,28 58,28 58,40 44,36', '24,66 36,70 36,78 24,78', '44,70 58,66 58,78 44,78'], m: 'ink', up: 0.2 }] },
};
const ventus3x50: Look = {
  h: 121, shell: 'black', outline: '0,4 3,0 97,0 100,4 100,96 97,100 3,100 0,96',
  pieces: [{ at: ['0,14 3,4 28,4 34,16 22,10 10,14 1,40', '72,4 97,4 100,14 100,40 92,16 78,10 66,16', '0,86 3,96 28,96 34,84 22,90 10,86 1,60', '72,96 97,96 100,86 100,60 92,84 78,90 66,84'], m: 'm:969ba0', up: 1.8 }],
  fans: { r: 47, blades: 7, sweep: 0.95, hub: 0.3, cap: word('#a4a8ac', '#26282b') },
  edge: [{ text: 'GEFORCE RTX', x: 30, w: 78, h: 9 }],
  back: { m: 's:222428', windows: ['64,18 98,18 98,28 84,48 64,48', '64,64 82,64 98,76 98,88 64,88'], clamp: null, prints: [['GEFORCE RTX', 83, 10, 9.5, '#dfe2e4']], grooves: [{ at: ['4,8 60,8 60,92 4,92 4,8'], w: 0.6 }], draw: badge(32, 47, 13) },
};
const ventus2x50: Look = {
  h: 121, shell: 'black', outline: '0,3 100,3 100,97 0,97',
  pieces: [{ at: ['0,4 26,4 8,18 1,46', '34,4 66,4 54,20 46,20', '74,4 100,4 99,46 92,18', '0,96 34,96 46,80 34,88 14,86 1,56'], m: 'm:8b9096', up: 1.8 }],
  fans: { r: 48, blades: 7, sweep: 0.95, hub: 0.3, cap: word('#a4a8ac', '#26282b') },
  edge: [{ text: 'GEFORCE RTX', x: 34, w: 74, h: 8 }],
  back: { m: 's:2b2d31', windows: ['80,34 98,16 98,96 80,96'], slats: { angle: -44, pitch: 26, bar: 8 }, clamp: null, prints: [['GEFORCE', 80, 16, 10.5, '#dfe2e4'], ['RTX', 71, 28, 10.5, '#dfe2e4']], pieces: [{ at: '4,8,8 50,8,8 60,20,4 60,86,8 52,94,8 4,94,8', m: 's:33363a', up: 0.8 }], draw: badge(14, 52, 15) },
};
const shadow2: Look = {
  h: 118, shell: 'black', outline: '0,6 4,2 92,2 100,16 100,84 92,98 4,98 0,94',
  pieces: [{ at: ['2,6 44,4 30,8 10,20 3,50', '56,4 90,4 97,18 97,50 88,20 72,8', '3,60 14,90 40,96 4,96', '97,60 88,86 62,96 90,96'], m: 'dark', up: 1.2 }],
  fans: { r: 48, blades: 7, sweep: 0.95, hub: 0.3, cap: word('#1c1e21', '#b4b8bc') },
  edge: [{ text: 'GEFORCE RTX', x: 34, w: 72, h: 8 }],
  back: { m: 's:2a2c30', outline: '0,1 92,1 100,14 100,86 94,100 0,100', windows: ['68,12 90,12 96,24 96,90 68,90'], slats: { angle: -45, pitch: 26, bar: 7 }, clamp: null, prints: [['GEFORCE', 27, 40, 9, '#dfe2e4'], ['RTX', 19.5, 51, 9, '#dfe2e4'], ['msi', 23, 85, 17, '#eceef0', { weight: 800, slant: 0.15 }]] },
};
const shadow3: Look = { ...shadow2, h: 121, fans: { ...shadow2.fans, r: 46 }, pieces: [{ at: ['1,4 32,4 22,10 8,18 2,46', '68,4 99,4 98,46 92,18 78,10', '2,60 10,88 28,96 2,96', '98,60 90,88 72,96 98,96', '36,2 64,2 56,12 44,12', '36,98 64,98 56,88 44,88'], m: 'dark', up: 1.2 }],
  back: { m: 's:2a2c30', windows: ['58,12 80,12 62,50 58,50', '86,12 98,12 98,28 74,88 60,88 60,74', '98,40 98,88 82,88'], clamp: null, prints: [['GEFORCE', 24, 32, 9, '#dfe2e4'], ['RTX', 17.5, 43, 9, '#dfe2e4'], ['msi', 12, 78, 16, '#eceef0', { weight: 800, slant: 0.15 }]] } };
const gold = 'm:9c8d74';
const inspire3: Look = {
  h: 121, shell: gold, outline: '0,3,3 100,3,3 100,97,3 0,97,3', fans: { r: 46, blades: 7, sweep: 0.95, hub: 0.24, cap: { spun: ['#4a4d52', '#17191c'] } },
  edge: [{ text: 'GEFORCE RTX', x: 28, w: 76, h: 8 }],
  back: { m: gold, windows: ['60,10 71,10 71,30 60,30', '74,10 98,10 98,30 74,30', '60,38 82,38 82,92 60,92', '86,38 98,38 98,56 86,56', '86,66 98,66 98,88 86,88'], clamp: null, prints: [['GEFORCE RTX', 25, 9, 10, '#1f1f1f'], ['MSI', 46, 72, 13, '#1f1f1f', { weight: 800, slant: 0.15 }]] },
};
const inspire2: Look = { ...inspire3, fans: { ...inspire3.fans, r: 49 }, back: { m: gold, windows: ['78,10 96,10 96,34 78,34', '78,42 90,42 90,94 78,94', '93,42 97,42 97,60 93,60', '93,68 97,68 97,90 93,90'], clamp: null, prints: [['GEFORCE RTX', 44, 8, 11, '#1f1f1f'], ['MSI', 56, 73, 14, '#1f1f1f', { weight: 800, slant: 0.15 }]] } };
const vanguard: Look = {
  h: 142, shell: 'm:7d8288', outline: '0,3 100,3 100,95 94,100 4,97 0,92',
  pieces: [{ at: ['26,4 40,4 60,40 40,70 34,34', '62,4 78,4 68,30', '30,98 40,74 60,98', '66,98 66,76 80,98'], m: 'ink', up: 1.4 }, { at: ['34,64 37,64 33,96 28,96', '64,60 67,60 66,90 60,94', '94,20 99,14 99,50'], m: '*c050e8', up: 1.6 }],
  fans: { r: 49, blades: 7, sweep: 0.95, hub: 0.28, cap: { ...silverCap, key: 'vanguard', draw: (g) => stamp(g, dragon, 0, 0, 0.68, '#1b1d20') } },
  edge: [{ text: 'GEFORCE RTX', x: 28, w: 84, h: 10 }], edgeLight: { from: 60, to: 90, m: '*c050e8' },
  back: { m: 'm:8a8f95', windows: ['66,20 84,20 78,46 66,46', '88,16 98,16 98,42 84,46', '66,56 78,56 88,82 66,82', '84,54 98,58 98,88 92,82'], clamp: null, pieces: [{ at: ['40,4 60,4 66,16 48,20', '40,36 62,48 62,70 52,76'], m: 'ink', up: 0.5 }], prints: [['GEFORCE RTX', 20, 8, 9, '#26282b'], ['msi', 56, 62, 12, '#e4e6e8', { weight: 800 }]], draw: (g, L, H) => stamp(g, dragon, L * 0.2, H * 0.68, 34, '#1a1c1f') },
};
const expert = (m: string, dark: string): Look => ({
  h: 138, shell: m, round: 3, fans: { n: 1, x: [24], r: 56, rear: 76, blades: 9, sweep: 0.9, hub: 0.29, cap: { spun: ['#77706a', '#38342f'], text: 'MSI', size: 0.5, color: '#d9d6d2' } },
  pieces: [{ at: '58,4 97,4 97,96 52,96', m: 'ink', up: 0.6 }], ribs: { at: '59,6 96,6 96,94 54,94', angle: 102, pitch: 7, m: 's:55585d' }, grooves: [{ at: ['54,22 97,22', '53,40 97,40', '53,58 97,58', '52,76 97,76'], w: 1.8 }],
  edge: [{ text: 'GEFORCE RTX', x: 30, w: 80, h: 8 }],
  back: { m: dark, clamp: null, prints: [['GEFORCE RTX', 26, 48, 11, '#d9d6d2']] },
});
const trioRx: Look = { ...trio30, pieces: [
  { at: ['0,14 8,4 24,2 10,20 5,46 0,52', '58,2 70,2 88,8 98,18 100,46 94,26 82,14 66,14', '0,62 6,72 14,90 28,98 8,96 0,88', '40,98 52,96 70,96 94,96 100,88 100,60 92,82 76,92 50,92'], m: 'm:9ea3a8', up: 1.8 }, ...strips([slashes(29, 74, 92, 1.6, 2.6, 3, 2.5), slashes(62, 10, 28, 1.6, 2.6, 3, 2.5)])],
  edge: [{ text: 'RADEON', x: 20, w: 52, h: 9 }, { text: 'msi', x: 82, w: 26, h: 10 }],
  back: { m: 's:1d1f22', windows: slashes(74, 12, 84, 1.6, 5, 4, 8), clamp: [42, 46], draw: badge(58, 42, 17) } };
const gamingRx: Look = { ...gaming2x30, pieces: [
  { at: ['2,20 9,6 22,3 42,3 46,22 30,8 14,16 5,34', '98,20 91,6 78,3 58,3 54,22 70,8 86,16 95,34'], m: 'm:9ea3a8', up: 1.7 }, { at: ['2,80 9,92 22,98 42,98 46,78 30,92 14,84 5,66', '98,80 91,92 78,98 58,98 54,78 70,92 86,84 95,66'], m: 'm:8a8f95', up: 1.7 }, { at: [...slashes(46, 5, 20, 1.6, 2.8, 3, 2), ...slashes(43, 80, 97, 1.6, 2.8, 3, 2)], m: '*a03a80', up: 1.2 }],
  edge: [{ text: 'RADEON', x: 22, w: 50, h: 9 }],
  back: { m: 's:232529', clamp: null, windows: ['80,86 96,86 96,97 78,97'], grooves: [{ at: ['58,14 70,30 94,30', '60,36 72,52 94,56', '64,52 76,68 94,68', '0,58 28,72 40,72', '0,62 28,78 36,78'], w: 1.2 }], draw: badge(42, 42, 18) } };
const mech = (h: number): Look => ({
  h, shell: 'black', outline: '0,2 100,2 100,98 0,98',
  pieces: [{ at: ['0,3 34,3 46,28 34,10 16,10 2,40', '100,3 66,3 54,28 66,10 84,10 98,40', '0,97 40,97 49,58 40,82 28,92 12,88 2,62', '100,97 60,97 51,58 60,82 72,92 88,88 98,62'], m: 'm:9aa0a5', up: 1.8 }, { at: ['45,6 55,6 52,22 48,22', '45,94 55,94 52,78 48,78'], m: 'ink', up: 1 }],
  fans: { r: 48, blades: 14, sweep: 0.6, hub: 0.32, chord: 0.7, cap: word('#24262a', '#c4c8cc') }, edge: [{ text: 'RADEON', x: 30, w: 48, h: 8 }],
  back: { m: 's:26282c', clamp: null, windows: ['82,88 98,88 98,97 80,97'], pieces: [{ at: ['0,2 16,2 40,2 0,58', '46,100 100,30 100,100'], m: 's:2d2f33', up: 0.3 }], draw: badge(73, 34, 17) },
});

const is = (n: RegExp, c: RegExp | undefined, key: string, look: Look, fits?: Design['fits']): Design => ({ name: n, ...(c ? { chip: c } : {}), key: `msi-${key}`, look, ...(fits ? { fits } : {}) });
export const MSI: Design[] = [
  is(/Suprim/, /RTX 30/, 'suprim30', suprim30), is(/Suprim/, /RTX 40/, 'suprim40', suprim40), is(/Suprim/, /RTX 50/, 'suprim50', suprim50),
  is(/Vanguard/, undefined, 'vanguard', vanguard), is(/Expert/, /RTX 40/, 'expert40', expert('m:5a534d', 'm:5f5851')), is(/Expert/, /RTX 50/, 'expert50', expert('m:7d776b', 's:33343a')),
  is(/Inspire/, undefined, 'inspire3', inspire3, (p) => p.fans > 2), is(/Inspire/, undefined, 'inspire2', inspire2),
  is(/Shadow/, undefined, 'shadow3', shadow3, (p) => p.fans > 2), is(/Shadow/, undefined, 'shadow2', shadow2),
  is(/Mech/, /RX 6/, 'mech6', mech(128)), is(/Mech/, /RX 7/, 'mech7', mech(124)),
  is(/Ventus/, /RTX 30/, 'ventus3x30', ventus3x30, (p) => p.fans > 2), is(/Ventus/, /RTX 30/, 'ventus2x30', { ...ventus3x30, pieces: [{ at: ['0,8 5,2 40,2 24,10 8,24 2,52', '46,2 54,2 53,20 47,20', '60,2 94,2 100,14 98,52 90,22 76,10', '2,62 12,86 34,98 6,98 0,88', '98,62 88,86 66,98 96,98 100,88'], m: 's:3a3d42', up: 1.6 }], back: { m: 's:3b3c3e', clamp: null, prints: [['GEFORCE RTX', 30, 14, 9, '#cfd2d5']], draw: badge(70, 48, 14) } }),
  is(/Ventus/, /RTX 40(8|9)0/, 'ventus3x40', ventus3x40), is(/Ventus/, /RTX 40/, 'ventus3x4070', ventus3x4070, (p) => p.fans > 2), is(/Ventus.*White/, undefined, 'ventus2xw', { ...ventus2x40, shell: 'white', pieces: [{ at: ['2,14 8,6 40,6 26,12 10,26 4,50', '92,6 60,6 74,12 90,26 98,50 98,14', '30,96 44,82 56,82 70,96'], m: 'silver', up: 1.4 }], back: { ...ventus2x40.back!, m: 's:a9aeb3', prints: [['GEFORCE RTX', 8, 50, 11, '#3a3d42', { turn: -90 }], ['msi', 78, 66, 15, '#3a3d42', { turn: -42, weight: 800 }]] } }), is(/Ventus/, /RTX 40/, 'ventus2x40', ventus2x40),
  is(/Ventus/, /RTX 50/, 'ventus3x50', ventus3x50, (p) => p.fans > 2), is(/Ventus/, /RTX 50/, 'ventus2x50', ventus2x50),
  is(/Trio/, /RTX 30/, 'trio30', trio30), is(/Trio White/, /RTX 40/, 'trio40w', { ...trio40, shell: 'white', pieces: trio40.pieces!.map((q) => (q.m.startsWith('*') ? q : { ...q, m: q.m === 'dark' ? 's:d0d4d8' : 's:9aa0a6' })), fans: { ...trio40.fans, m: 'white' }, back: { ...trio40.back!, m: 's:b9bdc1', prints: [['GEFORCE', 11, 17, 8.5, '#3a3d42'], ['RTX', 6.8, 26, 8.5, '#3a3d42']], draw: badge(56, 46, 18, '#3a3d42') } }),
  is(/Trio/, /RTX 40/, 'trio40', trio40), is(/Trio/, /RTX 50/, 'trio50', trio50), is(/Trio/, /RX/, 'triorx', trioRx),
  is(/Gaming/, /RX/, 'gamingrx', gamingRx), is(/Gaming/, /RTX 30/, 'gaming2x30', gaming2x30), is(/Gaming/, /RTX 40/, 'slim40', slim40, (p) => p.fans > 2), is(/Gaming/, /RTX 40/, 'gaming2x40', gaming2x40),
  is(/Duke/, undefined, 'duke', { ...slim40, fans: { ...slim40.fans, blades: 7, sweep: 0.95 } }), is(/Gaming/, /RTX 50/, 'gaming2x50', gaming2x50),
];
