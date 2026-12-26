// Puts the chosen parts together in the case, and builds single parts for the close-up view.
import * as THREE from 'three';
import { bestFanPlan, radiatorMount, type FanPlan } from '../rules/compat.ts';
import type { AnyPart, Build, Category, Cooler, Cpu, Fan, FanSide, Gpu, Motherboard, Mount, PartMap, PcCase, Psu, Ram, Storage } from '../types.ts';
import { M, body, box, boxes, cyl, fanModel, ghost, glass, mat, mesh, perforated, plate, smokedGlass, tube } from './kit.ts';
import { BOARD_MM, SLOT_Y, SOCKET_AT, boardModel, caseFan, coolerTop, cpuModel, gpuModel, m2At, psuModel, radiatorModel, ramSlotX, ramStick, storageModel } from './parts.ts';

/** Stand-in used until the user picks a case. */
const PLACEHOLDER: Pick<PcCase, 'depthMm' | 'widthMm' | 'heightMm' | 'psuPosition' | 'front' | 'radiators' | 'fanMounts' | 'includedFans' | 'fanSides'> = {
  depthMm: 450, widthMm: 225, heightMm: 465, psuPosition: 'bottom', front: 'mesh', radiators: { top: [120, 140, 240, 280, 360, 420] }, fanMounts: {}, includedFans: {},
};
type Shell = typeof PLACEHOLDER & { color?: string };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function layout(c: Shell, board: [number, number]) {
  const { depthMm: D, widthMm: W, heightMm: H, psuPosition } = c;
  const shroud = psuPosition === 'bottom' ? 104 : 14;
  const boardZ = psuPosition === 'behind' ? -W / 2 + 104 : psuPosition === 'sandwich' ? 4 : -W / 2 + (psuPosition === 'front' ? 21 : 26);
  const topGap = psuPosition === 'sandwich' ? 22 : c.radiators.top ? 62 : 28;
  const boardTop = Math.max(H - topGap, shroud + 6 + board[1]);
  return { D, W, H, shroud, boardZ, origin: V(-D / 2 + 9, boardTop, boardZ), midZ: (boardZ + W / 2) / 2 + 6 };
}
type Layout = ReturnType<typeof layout>;

/** Direction a fan or radiator faces at each mount, as rotation axes. */
function mountBasis(m: Mount): THREE.Quaternion {
  const [x, z] = m === 'top' ? [V(1, 0, 0), V(0, -1, 0)] : m === 'bottom' ? [V(1, 0, 0), V(0, 1, 0)] : m === 'side' ? [V(0, 1, 0), V(0, 0, 1)] : m === 'front' ? [V(0, 1, 0), V(-1, 0, 0)] : [V(0, 1, 0), V(1, 0, 0)];
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x!, z!.clone().cross(x!), z!));
}

function radiatorPosition(m: Mount, L: Layout, c: Shell): THREE.Vector3 {
  switch (m) {
    case 'top': return V(4, L.H - 24, L.midZ);
    case 'bottom': return V(20, L.shroud + 16, L.midZ);
    case 'front': return V(L.D / 2 - 34, L.H / 2 + 4, L.midZ);
    case 'side': return V((L.origin.x + 244 + L.D / 2) / 2 + 2, L.H / 2 + (c.psuPosition === 'bottom' ? 40 : 4), L.boardZ + 18);
    case 'rear': return V(-L.D / 2 + 26, L.origin.y - 70, L.midZ);
  }
}

/** Places for fans whose side is already decided: each side is filled from its front or top end, biggest fans first. */
function plannedPositions(c: Shell, L: Layout, plan: FanPlan, rad: { m: Mount; end: number } | null): { m: Mount; p: THREE.Vector3; mm: number }[] {
  const out: { m: Mount; p: THREE.Vector3; mm: number }[] = [];
  for (const side of ['front', 'side', 'rear', 'top', 'bottom', 'shroud', 'chamber'] as FanSide[]) {
    const m: Mount = side === 'shroud' ? 'bottom' : side === 'chamber' ? 'side' : side;
    let used = rad?.m === side ? rad.end : 0;
    for (const [size, n] of Object.entries(plan[side] ?? {}).sort((a, b) => Number(b[0]) - Number(a[0]))) {
      for (let i = 0; i < n; i++) {
        const mm = Number(size), mid = used + mm / 2;
        used += mm + 2;
        const p = side === 'front' ? V(L.D / 2 - 30, L.H - 18 - mid, L.midZ)
          : side === 'side' ? V((L.origin.x + 244 + L.D / 2) / 2 + 2, L.H - 20 - mid, L.boardZ + 16)
          : side === 'chamber' ? V(L.D / 2 - 90, L.H - 20 - mid, -L.W / 2 + 22)
          : side === 'rear' ? V(-L.D / 2 + 17, L.origin.y - mid + 2, L.midZ)
          : side === 'top' ? V(-L.D / 2 + 26 + mid, L.H - 21, L.midZ)
          : V(L.D / 2 - 40 - mid, side === 'bottom' && c.fanSides?.shroud ? 28 : L.shroud + 14, L.midZ);
        out.push({ m, p, mm });
      }
    }
  }
  return out;
}

/** Free fan positions, in the order they get filled. */
function fanPositions(c: Shell, L: Layout, size: number, taken: Mount | null): { m: Mount; p: THREE.Vector3 }[] {
  const out: { m: Mount; p: THREE.Vector3 }[] = [];
  const add = (m: Mount, n: number, at: (i: number) => THREE.Vector3) => {
    const room = !c.fanSides ? n : Math.min(n, (c.fanSides[m]?.[size] ?? 0) + (m === 'bottom' ? c.fanSides.shroud?.[size] ?? 0 : 0));
    if (m !== taken) for (let i = 0; i < room; i++) out.push({ m, p: at(i) });
  };
  const step = size + 2;
  const fit = (mm: number, max = 3) => Math.max(0, Math.min(max, Math.floor(mm / step)));
  if (c.psuPosition === 'sandwich') {
    add('bottom', 1, () => V(0, 28, L.midZ));
    return out;
  }
  if (c.radiators.front || c.front === 'mesh' && c.psuPosition === 'bottom') add('front', fit(L.H - 34), (i) => V(L.D / 2 - 30, L.H - 18 - size / 2 - i * step, L.midZ));
  if (c.radiators.side) {
    const x = (L.origin.x + 244 + L.D / 2) / 2 + 2;
    add('side', fit(L.H - L.shroud - 24), (i) => V(x, L.H - 20 - size / 2 - i * step, L.boardZ + 16));
  }
  if (size < 160) {
    add('rear', 1, () => V(-L.D / 2 + 17, L.origin.y - size / 2 + 2, L.midZ));
    add('top', fit(L.D - 40), (i) => V(-L.D / 2 + 26 + size / 2 + i * step, L.H - 21, L.midZ));
    add('bottom', fit(L.D - 40), (i) => V(L.D / 2 - 40 - size / 2 - i * step, L.shroud + 14, L.midZ));
  }
  return out;
}

function shell(c: Shell, L: Layout): THREE.Group {
  const g = new THREE.Group();
  const { D, W, H } = L;
  const paint = body(c.color ?? 'black');
  const hex = paint.color.getHex();
  const t = 2;
  const pass = (o: THREE.Object3D) => { o.userData.passThrough = true; o.castShadow = false; return o; };
  const sheet = (w: number, h: number, x: number, y: number, z: number, rx: number, ry: number, m: THREE.Material) => {
    const p = mesh(new THREE.PlaneGeometry(w, h), m, x, y, z);
    p.rotation.set(rx, ry, 0);
    return p;
  };
  // Base with feet, top frame and corner posts
  g.add(box(D, 6, W, paint, 0, 11, 0, 2));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(box(46, 8, 20, M.rubber, x * (D / 2 - 40), 4, z * (W / 2 - 18), 2));
  g.add(boxes(`rim:${D}:${W}:${H}`, () => [
    [D, 8, 10, 0, H - 4, W / 2 - 5], [D, 8, 10, 0, H - 4, -W / 2 + 5], [10, 8, W, D / 2 - 5, H - 4, 0], [10, 8, W, -D / 2 + 5, H - 4, 0],
    [10, H - 14, 10, -D / 2 + 5, H / 2 + 5, W / 2 - 5], [10, H - 14, 10, -D / 2 + 5, H / 2 + 5, -W / 2 + 5], [10, H - 14, 10, D / 2 - 5, H / 2 + 5, -W / 2 + 5],
    ...(c.front === 'glass' ? [] : [[10, H - 14, 10, D / 2 - 5, H / 2 + 5, W / 2 - 5] as [number, number, number, number, number, number]]),
  ], paint));
  g.children.at(-1)!.userData.frame = true;
  // Vented top
  const open = c.front === 'open';
  if (!open) g.add(pass(sheet(D - 20, W - 20, 0, H - 3, 0, -Math.PI / 2, 0, perforated(hex, D, W))));
  // Rear wall with a fan opening
  const fanY = L.origin.y - 60;
  if (open) { /* An open frame has no walls. */ } else if (c.psuPosition !== 'sandwich') {
    const rear = mesh(plate(`rear:${D}:${W}:${fanY}`, W - 18, H - 22, t, [[-L.midZ, fanY - (H / 2 + 5), Math.min(57, W / 2 - 22)]], 2), paint, -D / 2 + 3, H / 2 + 5, 0);
    rear.rotation.y = -Math.PI / 2;
    g.add(rear);
  } else g.add(pass(sheet(W - 18, H - 22, -D / 2 + 2, H / 2 + 5, 0, 0, Math.PI / 2, perforated(hex, W, H))));
  // Board tray
  const trayH = c.psuPosition === 'bottom' ? H - L.shroud - 12 : H - 26;
  const trayW = c.psuPosition === 'sandwich' ? 190 : c.psuPosition === 'behind' ? D - 16 : L.origin.x + 252 + D / 2;
  g.add(box(trayW, trayH, t, paint, -D / 2 + 8 + trayW / 2 - (c.psuPosition === 'behind' ? 0 : 8), H - 10 - trayH / 2, L.boardZ - 8));
  // Power supply cover, left open at the side so the parts inside stay visible
  if (c.psuPosition === 'bottom') g.add(box(D - 60, t, W - 14, paint, -26, L.shroud, 0));
  // Sides
  if (open) return g;
  g.add(pass(sheet(D - 14, H - 24, 0, H / 2 + 5, W / 2 - 1, 0, 0, glass)));
  if (c.psuPosition === 'bottom' || c.psuPosition === 'front') g.add(box(D - 12, H - 22, t, paint, 0, H / 2 + 5, -W / 2 + 1));
  else g.add(pass(sheet(D - 14, H - 24, 0, H / 2 + 5, -W / 2 + 1, 0, 0, smokedGlass)));
  // Front
  if (c.front === 'glass') g.add(pass(sheet(W - 12, H - 24, D / 2 - 1, H / 2 + 5, 0, 0, Math.PI / 2, glass)));
  else if (c.front === 'wood') {
    const n = Math.round((W - 24) / 13);
    g.add(boxes(`slats:${D}:${W}:${H}`, () => Array.from({ length: n }, (_, i) => [9, H - 46, 7, D / 2 - 3, H / 2 + 8, -(W - 24) / 2 + ((i + 0.5) * (W - 24)) / n]), M.wood));
    g.add(pass(sheet(W - 20, H - 40, D / 2 - 9, H / 2 + 6, 0, 0, Math.PI / 2, perforated(hex, W, H))));
  } else if (c.front === 'sff') {
    g.add(box(4, H * 0.55, W - 6, body(c.color ?? 'black'), D / 2 - 1, H * 0.7, 0, 1), box(5, H * 0.32, W - 6, M.wood, D / 2 - 1, H * 0.24, 0, 1));
  } else {
    g.add(pass(sheet(W - 16, H - 24, D / 2 - 1, H / 2 + 5, 0, 0, Math.PI / 2, perforated(hex, W, H))));
    g.add(box(6, 14, W - 4, paint, D / 2 - 2, 24, 0, 2));
  }
  // Power button and front sockets
  g.add(cyl(5, 3, M.steel, 'y', D / 2 - 30, H + 0.5, W / 2 - 22), box(9, 2, 3.4, M.rubber, D / 2 - 52, H, W / 2 - 22), box(14, 2, 6, M.rubber, D / 2 - 72, H, W / 2 - 22));
  return g;
}

function tag(o: THREE.Object3D, category: Category, id: string | null): THREE.Object3D {
  o.userData.category = category;
  o.userData.partId = id;
  return o;
}

/** The whole PC. Parts not chosen yet appear as outlines. */
export function assemble(b: Build): THREE.Group {
  const root = new THREE.Group();
  const c: Shell = b.case ?? PLACEHOLDER;
  root.userData.white = c.color === 'white'; // white cases need less light inside
  const size = b.motherboard?.formFactor ?? (c.psuPosition === 'sandwich' ? 'Mini-ITX' : c.psuPosition === 'front' || c.heightMm < 400 ? 'Micro-ATX' : 'ATX');
  const board = BOARD_MM[size];
  const L = layout(c, board);
  const at = (x: number, y: number, z: number) => L.origin.clone().add(V(x, y, z));
  const sandwich = c.psuPosition === 'sandwich';

  root.add(tag(b.case ? shell(c, L) : ghost(L.D, L.H - 8, L.W, 0, L.H / 2 + 4, 0), 'case', b.case?.id ?? null));

  if (b.motherboard) {
    const m = boardModel(b.motherboard);
    m.position.copy(L.origin);
    root.add(tag(m, 'motherboard', b.motherboard.id));
  } else {
    const p = at(board[0] / 2, -board[1] / 2, 1);
    root.add(tag(ghost(board[0], board[1], 3, p.x, p.y, p.z), 'motherboard', null));
  }

  const s = at(SOCKET_AT.x, SOCKET_AT.y, 6);
  if (b.cpu) {
    const m = cpuModel(b.cpu);
    m.position.copy(s);
    root.add(tag(m, 'cpu', b.cpu.id));
  } else root.add(tag(ghost(42, 42, 6, s.x, s.y, s.z + 2), 'cpu', null));

  // Memory: pairs go in the second and fourth slot, like most boards ask for
  const slots = b.motherboard?.memorySlots ?? (size === 'Mini-ITX' ? 2 : 4);
  const sticks = b.ram ? b.ram.part.sticks * b.ram.qty : 2;
  const order = slots === 4 ? [1, 3, 0, 2, 4, 5, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7];
  const ram = new THREE.Group();
  for (let i = 0; i < Math.min(sticks, 8); i++) {
    const p = at(ramSlotX(slots, order[i]!), SOCKET_AT.y, 5);
    const m = b.ram ? ramStick(b.ram.part) : ghost(7, 133, 36, 0, 0, 18);
    m.position.add(p);
    ram.add(m);
  }
  root.add(tag(ram, 'ram', b.ram?.part.id ?? null));

  // Graphics card
  {
    const m = b.gpu ? gpuModel(b.gpu) : new THREE.Group().add(ghost(270, 46, 120, 135, -23, 64));
    m.position.copy(at(-6, SLOT_Y + 6, 10));
    if (sandwich) {
      m.rotation.x = Math.PI / 2;
      m.position.set(L.origin.x - 6, L.H - 28, L.boardZ - 14);
    }
    root.add(tag(m, 'gpu', b.gpu?.id ?? null));
  }

  // Cooler
  const mount = b.cooler?.kind === 'Liquid' && b.case ? radiatorMount(b.case, b.cooler.radiatorMm!) : null;
  const radiator = mount && { mount, sizeMm: b.cooler!.radiatorMm! };
  const plan = b.case?.fanSides ? bestFanPlan(b.case, b.fan, radiator) : null;
  // When fans share a side with the radiator, it moves to one end to make room.
  const shares = !!mount && Object.values(plan?.[mount] ?? {}).some((n) => n > 0);
  if (b.cooler) {
    const g = new THREE.Group();
    const top = coolerTop(b.cooler);
    top.position.copy(s).add(V(0, 0, 4));
    g.add(top);
    if (b.cooler.kind === 'Liquid') {
      const m = mount ?? 'top';
      const rad = radiatorModel(b.cooler);
      rad.quaternion.copy(mountBasis(m));
      rad.position.copy(radiatorPosition(m, L, c));
      const half = b.cooler.radiatorMm! / 2 + 22;
      if (shares && m === 'top') rad.position.x = -L.D / 2 + 12 + half;
      else if (shares && (m === 'front' || m === 'side')) rad.position.y = L.H - 18 - half;
      else if (m === 'rear') rad.position.y = Math.min(rad.position.y, L.H - 12 - half);
      g.add(rad);
      rad.updateMatrix();
      for (const y of [-20, 20]) {
        const end = V(-b.cooler.radiatorMm! / 2 - 8, y, 24).applyMatrix4(rad.matrix);
        const out = V(-b.cooler.radiatorMm! / 2 - 8, y, 62).applyMatrix4(rad.matrix);
        const start = top.position.clone().add(V(34, y * 0.5, 26));
        g.add(tube([start, start.clone().add(V(26, 4, 12)), out, end], 5.5, M.rubber));
      }
    }
    root.add(tag(g, 'cooler', b.cooler.id));
  } else root.add(tag(ghost(74, 118, sandwich ? 38 : 130, s.x, s.y, s.z + (sandwich ? 26 : 74)), 'cooler', null));

  // Power supply
  {
    const atx = !b.psu || b.psu.formFactor === 'ATX';
    const len = b.psu?.lengthMm ?? 140;
    const h = atx ? 86 : 63.5, w = atx ? 150 : 125;
    const m: THREE.Object3D = b.psu ? psuModel(b.psu) : new THREE.Group().add(sandwich ? ghost(100, 63.5, 125, 0, 0, 0) : ghost(140, 86, 150, 0, 0, 0));
    if (c.psuPosition === 'bottom') m.position.set(-L.D / 2 + 8 + len / 2, 20 + h / 2, 0);
    else if (c.psuPosition === 'behind') { m.rotation.x = Math.PI / 2; m.position.set(-L.D / 2 + 8 + len / 2, 24 + w / 2, -L.W / 2 + 8 + h / 2); }
    else if (c.psuPosition === 'front') { m.rotation.z = -Math.PI / 2; m.position.set(L.D / 2 - 26 - h / 2, L.H - 22 - len / 2, 4); }
    else { m.rotation.x = Math.PI / 2; m.position.set(L.D / 2 - 14 - 50, 20 + 125 / 2 + 8, 34); }
    root.add(tag(m, 'psu', b.psu?.id ?? null));
  }

  // Drives
  let m2 = 0, bay = 0;
  const place = (d: Storage) => {
    const m = storageModel(d);
    if (d.formFactor === 'M.2') m.position.copy(at(...m2At(size, m2++)));
    else {
      const i = bay++;
      if (c.psuPosition === 'behind') m.position.set(L.D / 2 - 96, 74 + (i % 4) * 106, -L.W / 2 + 24 + Math.floor(i / 4) * 30);
      else if (sandwich) m.position.set(L.D / 2 - 66, 150 - i * 74, -L.W / 2 + 14);
      else { m.rotation.x = -Math.PI / 2; m.position.set(L.D / 2 - 118 - Math.floor(i / 3) * 154, 32 + (i % 3) * 28, 0); }
    }
    return tag(m, 'storage', d.id);
  };
  if (b.storage.length) {
    for (const p of b.storage) for (let i = 0; i < p.qty; i++) root.add(place(p.part));
  } else {
    const p = at(...m2At(size, 0));
    root.add(tag(ghost(80, 22, 4, p.x, p.y, p.z), 'storage', null));
  }

  // Fans: the ones that came with the case first, then the added ones
  if (b.case) {
    const used: { m: Mount; p: THREE.Vector3; mm: number }[] = [];
    const put = (sizeMm: number, make: () => THREE.Object3D, category: Category, id: string) => {
      const at = spots?.findIndex((x) => x.mm === sizeMm) ?? -1;
      const free = at >= 0 ? spots!.splice(at, 1)[0] : spots ? undefined : fanPositions(c, L, sizeMm, mount).find(({ m, p }) => used.every((u) => u.p.distanceTo(p) > (u.m === m ? (u.mm + sizeMm) / 2 - 4 : 90)));
      if (!free) return;
      used.push({ ...free, mm: sizeMm });
      const f = make();
      f.quaternion.copy(mountBasis(free.m));
      f.position.copy(free.p);
      root.add(tag(f, category, id));
    };
    const spots = plan && plannedPositions(c, L, plan, shares ? { m: mount!, end: b.cooler!.radiatorMm! + 44 } : null);
    const rgbCase = /RGB/.test(b.case.name);
    for (const [mm, n] of Object.entries(b.case.includedFans).sort((x, y) => Number(y[0]) - Number(x[0]))) {
      for (let i = 0; i < n; i++) put(Number(mm), () => fanModel(Number(mm), { rgb: rgbCase, color: b.case!.color }), 'case', b.case.id);
    }
    for (const f of b.fan) for (let i = 0; i < f.qty * f.part.perPack; i++) put(f.part.sizeMm, () => caseFan(f.part), 'fan', f.part.id);
  } else {
    b.fan.flatMap((f) => Array.from({ length: f.qty * f.part.perPack }, () => f.part)).slice(0, 3).forEach((f, i) => {
      const m = caseFan(f);
      m.quaternion.copy(mountBasis('front'));
      m.position.set(L.D / 2 - 30, L.H - 18 - f.sizeMm / 2 - i * (f.sizeMm + 2), L.midZ);
      root.add(tag(m, 'fan', f.id));
    });
  }
  return root;
}

/** One part on its own, turned so its most telling side faces the viewer. */
export function single<C extends Category>(category: C, part: PartMap[C] | AnyPart): THREE.Group {
  const g = new THREE.Group();
  switch (category) {
    case 'cpu': { const m = cpuModel(part as Cpu); m.rotation.x = -0.9; g.add(m); break; }
    case 'motherboard': g.add(boardModel(part as Motherboard)); break;
    case 'ram': {
      const r = part as Ram;
      for (let i = 0; i < r.sticks; i++) {
        const m = ramStick(r);
        m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(1, 0, 0), V(0, 1, 0)));
        m.position.set(i * 10, 0, -i * 24);
        g.add(m);
      }
      break;
    }
    case 'gpu': { const m = gpuModel(part as Gpu); m.rotation.x = -Math.PI / 2; g.add(m); break; }
    case 'storage': { const m = storageModel(part as Storage); m.rotation.x = -0.55; g.add(m); break; }
    case 'cooler': {
      const c = part as Cooler;
      const top = coolerTop(c);
      top.rotation.x = -Math.PI / 2;
      g.add(top);
      if (c.kind === 'Liquid') {
        const rad = radiatorModel(c);
        const w = c.radiatorMm! % 140 === 0 ? 140 : 120;
        rad.position.set(0, w / 2, -120);
        g.add(rad);
        for (const s of [-1, 1]) {
          const x = -c.radiatorMm! / 2 - 8, y = w / 2 + s * 20;
          g.add(tube([V(-34, 28, s * 9), V(-80, 36, s * 9 + 4), V(x, y + 6, -50 + s * 8), V(x, y, -96)], 5.5, M.rubber));
        }
      }
      break;
    }
    case 'psu': { const m = psuModel(part as Psu); g.add(m); break; }
    case 'fan': {
      const f = part as Fan;
      for (let i = 0; i < f.perPack; i++) { const m = caseFan(f); m.position.set((i - (f.perPack - 1) / 2) * (f.sizeMm + 14), 0, 0); g.add(m); }
      break;
    }
    case 'case': {
      const c = part as PcCase;
      const root = assemble({ case: c, storage: [], fan: [] });
      for (const o of [...root.children]) if (o.userData.category === 'case') g.add(o);
      break;
    }
  }
  return g;
}

const alarm = mat(0xb3261e, 0.5, 0.2, { emissive: 0xff2a1c, emissiveIntensity: 0.55 });
/** Paints conflicting parts red. The case only gets a red frame so the inside stays visible. */
export function markConflicts(root: THREE.Object3D, bad: Set<Category>): void {
  for (const o of root.children) {
    const category = o.userData.category as Category;
    if (!bad.has(category) || o.userData.partId === null) continue;
    o.traverse((m) => {
      if (category === 'case' && !m.userData.frame) return;
      if (m instanceof THREE.Mesh && !m.userData.passThrough && (category === 'motherboard' || !(m.material as THREE.MeshStandardMaterial).map || !(m.material as THREE.MeshStandardMaterial).transparent)) m.material = alarm;
    });
  }
}
