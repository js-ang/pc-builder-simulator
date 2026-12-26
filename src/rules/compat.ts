import type { Build, Category, FanSide, Issue, Mount, PcCase } from '../types.ts';

/** Power set aside for the motherboard, memory, drives and fans. */
export const OTHER_PARTS_W = 75;
/** Space a radiator with fans takes behind the front panel. */
const FRONT_RADIATOR_MM = 55;

export function estimatedPowerW(b: Build): number {
  if (!b.cpu && !b.gpu) return 0;
  return (b.cpu?.maxPowerW ?? 0) + (b.gpu?.powerW ?? 0) + OTHER_PARTS_W;
}

/** 8-pin plugs that the adapter supplied with a 16-pin graphics card needs. */
export function adapterPlugs(powerW: number): number {
  return Math.min(4, Math.ceil(powerW / 140));
}

/** Best place for a radiator of this size, or null when the case has none. */
export function radiatorMount(c: PcCase, sizeMm: number): Mount | null {
  const order: Mount[] = ['top', 'side', 'front', 'bottom', 'rear'];
  return order.find((m) => c.radiators[m]?.includes(sizeMm)) ?? null;
}

/** Share of the case's fan positions that these fans use. 1 means full. */
function fanShare(c: PcCase, fans: Record<string, number>): number {
  let share = 0;
  for (const [size, count] of Object.entries(fans)) {
    if (!count) continue;
    if (size === '160') share += (count * 1.5) / (c.fanMounts['120'] || 1);
    else share += c.fanMounts[size] ? count / c.fanMounts[size] : Infinity;
  }
  return share;
}

type Radiator = { mount: Mount; sizeMm: number };
export type FanPlan = Partial<Record<FanSide, Record<string, number>>>;
const SIDES: FanSide[] = ['front', 'side', 'rear', 'top', 'bottom', 'shroud', 'chamber'];

/** How many fans of each size go on each side of the case, or null when they don't all fit. Needs the case's "fanSides". */
export function fanPlan(c: PcCase, fans: Record<string, number>, radiator: Radiator | null): FanPlan | null {
  const fan = radiator && radiator.sizeMm % 140 === 0 ? 140 : 120;
  const onSide = radiator ? radiator.sizeMm / fan : 0;
  const sizes = Object.keys(fans).filter((s) => fans[s]).sort((a, b) => Number(b) - Number(a));
  const place = (n: number, left: number[]): FanPlan | null => {
    if (left.every((x) => x <= 0)) return {};
    if (n === SIDES.length) return null;
    const side = SIDES[n]!, holds = c.fanSides?.[side] ?? {};
    const fill = (k: number, room: number, rest: number[]): FanPlan | null => {
      if (k === sizes.length) {
        const plan = place(n + 1, rest);
        return plan && { ...plan, [side]: Object.fromEntries(sizes.map((s, i) => [s, left[i]! - rest[i]!])) };
      }
      const max = holds[sizes[k]!] ?? 0;
      for (let count = Math.min(rest[k]!, Math.floor(room * max + 1e-6)); count >= 0; count--) {
        const plan = fill(k + 1, max ? room - count / max : room, rest.with(k, rest[k]! - count));
        if (plan) return plan;
      }
      return null;
    };
    return fill(0, side === radiator?.mount ? Math.max(0, 1 - onSide / (holds[fan] ?? onSide)) : 1, left);
  };
  return place(0, sizes.map((s) => fans[s]!));
}

/** The fans that came with the case plus the added ones, by size. */
export function allFans(c: PcCase, added: Build['fan']): Record<string, number> {
  const fans: Record<string, number> = { ...c.includedFans };
  for (const f of added) fans[f.part.sizeMm] = (fans[f.part.sizeMm] ?? 0) + f.part.perPack * f.qty;
  return fans;
}

/** A plan with as many fans as have a place, for drawing. Fans that came with the case go first, then the added ones in order. */
export function bestFanPlan(c: PcCase, added: Build['fan'], radiator: Radiator | null): FanPlan {
  const all = fanPlan(c, allFans(c, added), radiator);
  if (all) return all;
  const fans: Record<string, number> = {};
  let best: FanPlan = {};
  const groups = [...Object.entries(c.includedFans), ...added.map((f) => [String(f.part.sizeMm), f.part.perPack * f.qty] as [string, number])];
  for (const [size, count] of groups) {
    for (let i = 0; i < count; i++) {
      const plan = fanPlan(c, { ...fans, [size]: (fans[size] ?? 0) + 1 }, radiator);
      if (!plan) break;
      fans[size] = (fans[size] ?? 0) + 1;
      best = plan;
    }
  }
  return best;
}

function fansFit(c: PcCase, fans: Record<string, number>, radiator: Radiator | null): boolean {
  if (c.fanSides) return fanPlan(c, fans, radiator) !== null;
  const fan = radiator && radiator.sizeMm % 140 === 0 ? 140 : 120;
  const taken = radiator && c.fanMounts[fan] ? radiator.sizeMm / fan / c.fanMounts[fan]! : 0;
  return fanShare(c, fans) + taken <= 1.001;
}

export function checkBuild(b: Build): Issue[] {
  const out: Issue[] = [];
  const add = (level: Issue['level'], code: string, parts: Category[], title: string, fix: string) =>
    out.push({ level, code, parts, title, fix });
  const { cpu, motherboard: mb, gpu, cooler, psu } = b;
  const pc = b.case;

  // Socket and memory type
  const socketOk = !cpu || !mb || cpu.socket === mb.socket;
  if (cpu && mb && !socketOk) {
    add('error', 'socket', ['cpu', 'motherboard'],
      `${cpu.name} does not fit the ${mb.name}`,
      `The processor uses socket ${cpu.socket}, but the board has ${mb.socket}. Choose an ${cpu.socket} motherboard or a processor for ${mb.socket}.`);
  }
  if (b.ram && mb && b.ram.part.memoryType !== mb.memoryType) {
    add('error', 'memory-type', ['ram', 'motherboard'],
      `${b.ram.part.memoryType} memory does not fit ${mb.memoryType} slots`,
      `The ${mb.name} only takes ${mb.memoryType}. Choose ${mb.memoryType} memory or a ${b.ram.part.memoryType} motherboard.`);
  }
  if (b.ram && cpu && !mb && !cpu.memoryTypes.includes(b.ram.part.memoryType)) {
    add('error', 'memory-cpu', ['ram', 'cpu'],
      `${cpu.name} does not support ${b.ram.part.memoryType} memory`,
      `Choose ${cpu.memoryTypes.join(' or ')} memory.`);
  }

  // Memory slots and capacity
  if (b.ram && mb) {
    const sticks = b.ram.part.sticks * b.ram.qty;
    const total = sticks * b.ram.part.gbPerStick;
    if (sticks > mb.memorySlots) {
      add('error', 'memory-slots', ['ram', 'motherboard'],
        `${sticks} memory sticks, but only ${mb.memorySlots} slots`,
        `Use fewer kits, or a board with at least ${sticks} memory slots.`);
    }
    if (total > mb.maxMemoryGB) {
      add('error', 'memory-max', ['ram', 'motherboard'],
        `${total} GB is more memory than the board supports`,
        `The ${mb.name} takes up to ${mb.maxMemoryGB} GB.`);
    }
  }

  // Drives
  const count = (test: (s: Build['storage'][number]['part']) => boolean) =>
    b.storage.reduce((n, s) => n + (test(s.part) ? s.qty : 0), 0);
  const m2 = count((s) => s.formFactor === 'M.2');
  const sata = count((s) => s.formFactor !== 'M.2');
  if (mb && m2 > mb.m2Slots) {
    add('error', 'm2-slots', ['storage', 'motherboard'],
      `${m2} M.2 drives, but only ${mb.m2Slots} M.2 slots`,
      `Remove ${m2 - mb.m2Slots}, or choose a board with more M.2 slots.`);
  }
  if (mb && sata > mb.sataPorts) {
    add('error', 'sata-ports', ['storage', 'motherboard'],
      `${sata} SATA drives, but only ${mb.sataPorts} SATA ports`,
      `Remove ${sata - mb.sataPorts}, or choose a board with more SATA ports.`);
  }
  if (pc) {
    const big = count((s) => s.formFactor === '3.5-inch');
    const small = count((s) => s.formFactor === '2.5-inch');
    if (big > pc.bays35) {
      add('error', 'bays-35', ['storage', 'case'],
        `No room for ${big} hard ${big === 1 ? 'drive' : 'drives'}`,
        `The ${pc.name} holds ${pc.bays35 || 'no'} 3.5-inch ${pc.bays35 === 1 ? 'drive' : 'drives'}. Use fewer or choose another case.`);
    } else if (small > pc.bays25 + pc.bays35 - big) {
      add('error', 'bays-25', ['storage', 'case'],
        `No room for ${small} 2.5-inch ${small === 1 ? 'drive' : 'drives'}`,
        `The ${pc.name} has ${pc.bays25 + pc.bays35 - big} free drive mounts.`);
    }
  }

  // Physical fit
  if (pc && mb && !pc.motherboards.includes(mb.formFactor)) {
    add('error', 'board-size', ['motherboard', 'case'],
      `${mb.formFactor} board does not fit the ${pc.name}`,
      `This case takes ${pc.motherboards.join(', ')} boards.`);
  }
  if (pc && gpu) {
    if (gpu.lengthMm > pc.maxGpuLengthMm) {
      add('error', 'gpu-length', ['gpu', 'case'],
        `Graphics card is ${gpu.lengthMm - pc.maxGpuLengthMm} mm too long for the case`,
        `The card is ${gpu.lengthMm} mm and the ${pc.name} takes up to ${pc.maxGpuLengthMm} mm.`);
    }
    if (pc.expansionSlots !== null && Math.floor(gpu.slots) > pc.expansionSlots) {
      add('error', 'gpu-slots', ['gpu', 'case'],
        'Graphics card is too thick for the case',
        `It takes ${gpu.slots} slots and the ${pc.name} has ${pc.expansionSlots}.`);
    }
  }
  if (pc && psu) {
    const bracket = psu.formFactor.startsWith('SFX') && pc.psuFormFactors.includes('ATX');
    if (!pc.psuFormFactors.includes(psu.formFactor) && bracket) {
      add('warning', 'psu-bracket', ['psu', 'case'],
        'Power supply needs an adapter bracket',
        `The ${pc.name} is made for ATX power supplies. An ${psu.formFactor} one fits with an ${psu.formFactor}-to-ATX bracket, often sold separately.`);
    } else if (!pc.psuFormFactors.includes(psu.formFactor)) {
      add('error', 'psu-size', ['psu', 'case'],
        `${psu.formFactor} power supply does not fit the ${pc.name}`,
        `This case takes ${pc.psuFormFactors.join(' or ')} power supplies.`);
    } else if (pc.maxPsuLengthMm && psu.lengthMm > pc.maxPsuLengthMm) {
      add('error', 'psu-length', ['psu', 'case'],
        'Power supply is too long for the case',
        `It is ${psu.lengthMm} mm and the ${pc.name} takes up to ${pc.maxPsuLengthMm} mm.`);
    }
  }

  // Cooler
  const socket = cpu?.socket ?? mb?.socket;
  if (cooler && socket && !cooler.sockets.includes(socket)) {
    add('error', 'cooler-socket', ['cooler', cpu ? 'cpu' : 'motherboard'],
      `${cooler.name} does not mount on ${socket}`,
      `It fits ${cooler.sockets.join(', ')}.`);
  }
  if (cooler && cpu) {
    if (cooler.ratedW === null) {
      add('note', 'cooler-unrated', ['cooler'],
        'Cooling power not checked',
        `There is no heat rating on file for the ${cooler.name}, so it can't be compared with this processor.`);
    } else if (cooler.ratedW < cpu.basePowerW) {
      add('error', 'cooler-power', ['cooler', 'cpu'],
        `${cooler.name} is too weak for the ${cpu.name}`,
        `It is rated for ${cooler.ratedW} W and the processor needs ${cpu.basePowerW} W at base speed.`);
    } else if (cooler.ratedW < cpu.maxPowerW) {
      add('warning', 'cooler-power', ['cooler', 'cpu'],
        'Processor may slow down under long heavy loads',
        `The cooler is rated for ${cooler.ratedW} W and the processor can draw ${cpu.maxPowerW} W.`);
    }
  }
  let mount: Mount | null = null;
  if (cooler && pc) {
    if (cooler.kind === 'Air' && pc.maxCoolerHeightMm !== null && cooler.heightMm! > pc.maxCoolerHeightMm) {
      add('error', 'cooler-height', ['cooler', 'case'],
        `Cooler is ${Math.ceil(cooler.heightMm! - pc.maxCoolerHeightMm)} mm too tall for the case`,
        `It is ${cooler.heightMm} mm and the ${pc.name} takes up to ${pc.maxCoolerHeightMm} mm.`);
    }
    if (cooler.kind === 'Liquid') {
      mount = radiatorMount(pc, cooler.radiatorMm!);
      if (!mount) {
        const sizes = [...new Set(Object.values(pc.radiators).flat())].sort((x, y) => x - y);
        add('error', 'radiator', ['cooler', 'case'],
          `No place for a ${cooler.radiatorMm} mm radiator`,
          sizes.length ? `The ${pc.name} takes ${sizes.join(', ')} mm radiators.` : `The ${pc.name} takes no radiator.`);
      } else if (mount === 'front' && gpu && gpu.lengthMm <= pc.maxGpuLengthMm && gpu.lengthMm > pc.maxGpuLengthMm - FRONT_RADIATOR_MM) {
        add('warning', 'radiator-gpu', ['cooler', 'gpu', 'case'],
          'Radiator and graphics card may touch',
          `The radiator goes behind the front panel and takes about ${FRONT_RADIATOR_MM} mm of the ${pc.maxGpuLengthMm} mm meant for the card. Measure before buying.`);
      }
    }
  }

  // Case fans
  if (pc && b.fan.length) {
    const fans = allFans(pc, b.fan);
    const wrong = b.fan.find((f) => !pc.fanMounts[f.part.sizeMm]);
    const included = Object.values(pc.includedFans).reduce((x, y) => x + y, 0);
    if (wrong) {
      add('error', 'fan-size', ['fan', 'case'],
        `No ${wrong.part.sizeMm} mm fan mounts in the ${pc.name}`,
        `Choose ${Object.entries(pc.fanMounts).filter(([, n]) => n).map(([s]) => s).join(' or ')} mm fans.`);
    } else if (!fansFit(pc, fans, null)) {
      add('error', 'fan-count', ['fan', 'case'],
        'Too many fans for the case',
        `The ${pc.name} holds ${Object.entries(pc.fanMounts).filter(([, n]) => n).map(([s, n]) => `${n} × ${s} mm`).join(' or ')}${included ? `, and ${included} ${included === 1 ? 'is' : 'are'} already fitted` : ''}. Remove some. The 3D view leaves out fans without a place.`);
    } else if (mount && cooler?.radiatorMm) {
      if (!fansFit(pc, fans, { mount, sizeMm: cooler.radiatorMm })) {
        add('warning', 'fan-radiator', ['fan', 'cooler', 'case'],
          'The radiator needs some of the fan positions',
          'With the radiator fitted, not every case fan has a place. Remove a fan pack, or take out some of the fans that came with the case. The 3D view leaves out fans without a place.');
      }
    }
  }

  // Power
  if (psu && (cpu || gpu)) {
    const need = estimatedPowerW(b);
    if (need > psu.wattageW) {
      add('error', 'psu-watts', ['psu', gpu ? 'gpu' : 'cpu'],
        `Power supply is too small by ${need - psu.wattageW} W`,
        `These parts can draw about ${need} W and the ${psu.name} gives ${psu.wattageW} W.`);
    } else if (need * 1.2 > psu.wattageW) {
      add('warning', 'psu-headroom', ['psu'],
        'Little power to spare',
        `These parts can draw about ${need} W. A power supply of ${Math.ceil((need * 1.2) / 50) * 50} W or more leaves room for short peaks.`);
    }
  }
  if (psu && gpu) {
    const c = gpu.connectors;
    const unsure = psu.specNote || gpu.specNote ? ' Not every plug count here comes from the maker, so check before buying.' : '';
    if (c.pcie16 && !psu.connectors.pcie16) {
      const plugs = adapterPlugs(gpu.powerW);
      if (psu.connectors.pcie8 >= plugs) {
        add('warning', 'gpu-adapter', ['gpu', 'psu'],
          'Graphics card needs its adapter cable',
          `The ${psu.name} has no 16-pin plug. Use the adapter supplied with the card, which takes about ${plugs} of the 8-pin plugs.${unsure}`);
      } else {
        add('error', 'gpu-plug', ['gpu', 'psu'],
          'Power supply has no plug for this graphics card',
          `The card needs one 16-pin plug, or about ${plugs} 8-pin plugs through an adapter. The ${psu.name} has ${psu.connectors.pcie8} 8-pin plugs.${unsure}`);
      }
    } else if (c.pcie8 + (c.pcie6 ?? 0) > psu.connectors.pcie8) {
      // An 8-pin plug on a power supply splits, so it also serves a 6-pin socket.
      add('error', 'gpu-plug', ['gpu', 'psu'],
        'Not enough power plugs for the graphics card',
        `The card needs ${c.pcie8 + (c.pcie6 ?? 0)} ${c.pcie6 ? '8-pin or 6-pin' : '8-pin'} plugs and the ${psu.name} has ${psu.connectors.pcie8}.${unsure}`);
    }
  }

  const rank = { error: 0, warning: 1, note: 2 };
  return out.sort((x, y) => rank[x.level] - rank[y.level]);
}
