import { t } from '../i18n.ts';
import type { Build, Category, Cooler, FanSide, Issue, Motherboard, Mount, PcCase } from '../types.ts';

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

/**
 * How much processor heat a cooler can handle. Without a rating from the maker, this is a
 * careful estimate by size, taken from what makers publish for similar coolers.
 */
export function coolingPower(c: Cooler): { watts: number; estimate: boolean } {
  if (c.ratedW !== null) return { watts: c.ratedW, estimate: false };
  const about = (watts: number) => ({ watts, estimate: true });
  if (c.radiatorMm) return about(c.radiatorMm >= 360 ? 300 : c.radiatorMm >= 240 ? 250 : 180);
  const tall = c.heightMm!;
  if (tall <= 40) return about(65);
  if (!c.fans || tall <= 50 || (tall <= 80 && c.fanSizeMm < 120)) return about(95);
  if (tall <= 80 || c.fanSizeMm < 120) return about(130);
  return about(c.fans > 1 || (c.fanSizeMm >= 140 && tall >= 155) ? 240 : 180);
}

/** Chipsets made for low-cost boards. AMD, for one, only asks A620 boards to power 65 W processors. */
const ENTRY_CHIPSET = /\b(A520|A620|B840|H810)$/;
const STRONGER_BOARDS: Record<string, string[]> = { AM4: ['B550', 'X570'], AM5: ['B850', 'X870'], LGA1700: ['Z790'], LGA1851: ['B860', 'Z890'] };
/** Boards with a simple power supply for the processor, best kept to 65 W models. */
export const basicPower = (m: Motherboard) => (m.cpuPower ? m.cpuPower.level === 'basic' : ENTRY_CHIPSET.test(m.chipset));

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
      t(`${cpu.name} does not fit the ${mb.name}`, `${cpu.name} 装不进 ${mb.name}`),
      t(`The processor uses socket ${cpu.socket}, but the board has ${mb.socket}. Choose an ${cpu.socket} motherboard or a processor for ${mb.socket}.`, `处理器使用 ${cpu.socket} 插槽，但主板是 ${mb.socket}。请选择 ${cpu.socket} 主板，或适用于 ${mb.socket} 的处理器。`));
  }
  if (cpu && mb && socketOk && cpu.basePowerW > 65 && basicPower(mb)) {
    const better = STRONGER_BOARDS[mb.socket];
    add('warning', 'board-power', ['motherboard', 'cpu'],
      t(`${mb.name} may not give the ${cpu.name} full power`, `${mb.name} 可能无法为 ${cpu.name} 提供足够的供电`),
      [t('Basic boards like this one are best with 65 W processors.', '这类入门主板最适合 65 W 的处理器。'),
        t(`This processor needs ${cpu.basePowerW} W at base speed and can use up to ${cpu.maxPowerW} W, so it may run slower or the board may get hot.`, `这款处理器在基础频率下需要 ${cpu.basePowerW} W，最高可达 ${cpu.maxPowerW} W，所以可能会降速，主板也可能过热。`),
        better ? t(`Check the board maker's list of supported processors, or choose a stronger board, such as ${better.join(' or ')}.`, `请查看主板厂商的处理器支持列表，或选择供电更强的主板，例如 ${better.join(' 或 ')}。`) : t("Check the board maker's list of supported processors.", '请查看主板厂商的处理器支持列表。')].join(t(' ', '')));
  }
  if (b.ram && mb && b.ram.part.memoryType !== mb.memoryType) {
    add('error', 'memory-type', ['ram', 'motherboard'],
      t(`${b.ram.part.memoryType} memory does not fit ${mb.memoryType} slots`, `${b.ram.part.memoryType} 内存插不进 ${mb.memoryType} 插槽`),
      t(`The ${mb.name} only takes ${mb.memoryType}. Choose ${mb.memoryType} memory or a ${b.ram.part.memoryType} motherboard.`, `${mb.name} 只支持 ${mb.memoryType}。请选择 ${mb.memoryType} 内存，或支持 ${b.ram.part.memoryType} 的主板。`));
  }
  if (b.ram && cpu && !mb && !cpu.memoryTypes.includes(b.ram.part.memoryType)) {
    add('error', 'memory-cpu', ['ram', 'cpu'],
      t(`${cpu.name} does not support ${b.ram.part.memoryType} memory`, `${cpu.name} 不支持 ${b.ram.part.memoryType} 内存`),
      t(`Choose ${cpu.memoryTypes.join(' or ')} memory.`, `请选择 ${cpu.memoryTypes.join(' 或 ')} 内存。`));
  }

  // Memory slots and capacity
  if (b.ram && mb) {
    const sticks = b.ram.part.sticks * b.ram.qty;
    const total = sticks * b.ram.part.gbPerStick;
    if (sticks > mb.memorySlots) {
      add('error', 'memory-slots', ['ram', 'motherboard'],
        t(`${sticks} memory sticks, but only ${mb.memorySlots} slots`, `有 ${sticks} 条内存，但只有 ${mb.memorySlots} 个插槽`),
        t(`Use fewer kits, or a board with at least ${sticks} memory slots.`, `请减少内存套装，或选择至少有 ${sticks} 个内存插槽的主板。`));
    }
    if (total > mb.maxMemoryGB) {
      add('error', 'memory-max', ['ram', 'motherboard'],
        t(`${total} GB is more memory than the board supports`, `${total} GB 超出主板支持的内存容量`),
        t(`The ${mb.name} takes up to ${mb.maxMemoryGB} GB.`, `${mb.name} 最多支持 ${mb.maxMemoryGB} GB。`));
    }
  }

  // Drives
  const count = (test: (s: Build['storage'][number]['part']) => boolean) =>
    b.storage.reduce((n, s) => n + (test(s.part) ? s.qty : 0), 0);
  const m2 = count((s) => s.formFactor === 'M.2');
  const sata = count((s) => s.formFactor !== 'M.2');
  if (mb && m2 > mb.m2Slots) {
    add('error', 'm2-slots', ['storage', 'motherboard'],
      t(`${m2} M.2 drives, but only ${mb.m2Slots} M.2 slots`, `有 ${m2} 个 M.2 硬盘，但只有 ${mb.m2Slots} 个 M.2 插槽`),
      t(`Remove ${m2 - mb.m2Slots}, or choose a board with more M.2 slots.`, `请移除 ${m2 - mb.m2Slots} 个，或选择 M.2 插槽更多的主板。`));
  }
  if (mb && sata > mb.sataPorts) {
    add('error', 'sata-ports', ['storage', 'motherboard'],
      t(`${sata} SATA drives, but only ${mb.sataPorts} SATA ports`, `有 ${sata} 个 SATA 硬盘，但只有 ${mb.sataPorts} 个 SATA 接口`),
      t(`Remove ${sata - mb.sataPorts}, or choose a board with more SATA ports.`, `请移除 ${sata - mb.sataPorts} 个，或选择 SATA 接口更多的主板。`));
  }
  if (pc) {
    const big = count((s) => s.formFactor === '3.5-inch');
    const small = count((s) => s.formFactor === '2.5-inch');
    if (big > pc.bays35) {
      add('error', 'bays-35', ['storage', 'case'],
        t(`No room for ${big} hard ${big === 1 ? 'drive' : 'drives'}`, `放不下 ${big} 个机械硬盘`),
        t(`The ${pc.name} holds ${pc.bays35 || 'no'} 3.5-inch ${pc.bays35 === 1 ? 'drive' : 'drives'}. Use fewer or choose another case.`, `${pc.name} ${pc.bays35 ? `可装 ${pc.bays35} 个 3.5 英寸硬盘` : '不能装 3.5 英寸硬盘'}。请减少数量或选择其他机箱。`));
    } else if (small > pc.bays25 + pc.bays35 - big) {
      add('error', 'bays-25', ['storage', 'case'],
        t(`No room for ${small} 2.5-inch ${small === 1 ? 'drive' : 'drives'}`, `放不下 ${small} 个 2.5 英寸硬盘`),
        t(`The ${pc.name} has ${pc.bays25 + pc.bays35 - big} free drive mounts.`, `${pc.name} 还有 ${pc.bays25 + pc.bays35 - big} 个空的硬盘位。`));
    }
  }

  // Physical fit
  if (pc && mb && !pc.motherboards.includes(mb.formFactor)) {
    add('error', 'board-size', ['motherboard', 'case'],
      t(`${mb.formFactor} board does not fit the ${pc.name}`, `${mb.formFactor} 主板装不进 ${pc.name}`),
      t(`This case takes ${pc.motherboards.join(', ')} boards.`, `这款机箱支持 ${pc.motherboards.join('、')} 主板。`));
  }
  if (pc && gpu) {
    if (gpu.lengthMm > pc.maxGpuLengthMm) {
      add('error', 'gpu-length', ['gpu', 'case'],
        t(`Graphics card is ${Math.ceil(gpu.lengthMm - pc.maxGpuLengthMm)} mm too long for the case`, `显卡比机箱的上限长 ${Math.ceil(gpu.lengthMm - pc.maxGpuLengthMm)} mm`),
        t(`The card is ${gpu.lengthMm} mm and the ${pc.name} takes up to ${pc.maxGpuLengthMm} mm.`, `显卡长 ${gpu.lengthMm} mm，${pc.name} 最多容纳 ${pc.maxGpuLengthMm} mm。`));
    }
    if (pc.expansionSlots !== null && Math.floor(gpu.slots) > pc.expansionSlots) {
      add('error', 'gpu-slots', ['gpu', 'case'],
        t('Graphics card is too thick for the case', '显卡太厚，装不进机箱'),
        t(`It takes ${gpu.slots} slots and the ${pc.name} has ${pc.expansionSlots}.`, `显卡占 ${gpu.slots} 槽，${pc.name} 只有 ${pc.expansionSlots} 槽。`));
    }
  }
  if (pc && psu) {
    const bracket = psu.formFactor.startsWith('SFX') && pc.psuFormFactors.includes('ATX');
    if (!pc.psuFormFactors.includes(psu.formFactor) && bracket) {
      add('warning', 'psu-bracket', ['psu', 'case'],
        t('Power supply needs an adapter bracket', '电源需要转接支架'),
        t(`The ${pc.name} is made for ATX power supplies. An ${psu.formFactor} one fits with an ${psu.formFactor}-to-ATX bracket, often sold separately.`, `${pc.name} 是为 ATX 电源设计的。${psu.formFactor} 电源要加上 ${psu.formFactor} 转 ATX 支架才能安装，支架通常另外出售。`));
    } else if (!pc.psuFormFactors.includes(psu.formFactor)) {
      add('error', 'psu-size', ['psu', 'case'],
        t(`${psu.formFactor} power supply does not fit the ${pc.name}`, `${psu.formFactor} 电源装不进 ${pc.name}`),
        t(`This case takes ${pc.psuFormFactors.join(' or ')} power supplies.`, `这款机箱支持 ${pc.psuFormFactors.join(' 或 ')} 电源。`));
    } else if (pc.maxPsuLengthMm && psu.lengthMm > pc.maxPsuLengthMm) {
      add('error', 'psu-length', ['psu', 'case'],
        t('Power supply is too long for the case', '电源太长，装不进机箱'),
        t(`It is ${psu.lengthMm} mm and the ${pc.name} takes up to ${pc.maxPsuLengthMm} mm.`, `电源长 ${psu.lengthMm} mm，${pc.name} 最多容纳 ${pc.maxPsuLengthMm} mm。`));
    }
  }

  // Cooler
  const socket = cpu?.socket ?? mb?.socket;
  if (cooler && socket && !cooler.sockets.includes(socket)) {
    add('error', 'cooler-socket', ['cooler', cpu ? 'cpu' : 'motherboard'],
      t(`${cooler.name} does not mount on ${socket}`, `${cooler.name} 不能装在 ${socket} 上`),
      t(`It fits ${cooler.sockets.join(', ')}.`, `它支持 ${cooler.sockets.join('、')}。`));
  }
  if (cooler && cpu) {
    const { watts, estimate } = coolingPower(cooler), max = cpu.maxPowerW, atBase = watts < cpu.basePowerW;
    const handles = estimate
      ? t(`Coolers of this size usually handle about ${watts} W (an estimate, as there is no official rating on file).`, `这种尺寸的散热器通常能应付约 ${watts} W（这是估算，因为没有官方数据）。`)
      : t(`This cooler is rated for ${watts} W.`, `这款散热器的散热能力是 ${watts} W。`);
    const choose = t(`Choose a cooler for at least ${max} W.`, `请选择至少能应付 ${max} W 的散热器。`);
    if (atBase) {
      add('warning', 'cooler-power', ['cooler', 'cpu'],
        t(`${cpu.name} is likely to overheat with this cooler`, `用这款散热器，${cpu.name} 很可能会过热`),
        [handles, t(`The processor needs ${cpu.basePowerW} W even at base speed and can use up to ${max} W.`, `处理器在基础频率下就需要 ${cpu.basePowerW} W，最高可达 ${max} W。`), choose].join(t(' ', '')));
    } else if (watts < max) {
      add('warning', 'cooler-power', ['cooler', 'cpu'],
        t(`${cpu.name} may overheat with this cooler`, `用这款散热器，${cpu.name} 可能会过热`),
        [handles, t(`The processor can use up to ${max} W, so it may get too hot and slow down in long, heavy work.`, `处理器最高可达 ${max} W，长时间高负载时可能会过热并降速。`), choose].join(t(' ', '')));
    }
  }
  let mount: Mount | null = null;
  if (cooler && pc) {
    if (cooler.kind === 'Air' && pc.maxCoolerHeightMm !== null && cooler.heightMm! > pc.maxCoolerHeightMm) {
      add('error', 'cooler-height', ['cooler', 'case'],
        t(`Cooler is ${Math.ceil(cooler.heightMm! - pc.maxCoolerHeightMm)} mm too tall for the case`, `散热器比机箱的上限高 ${Math.ceil(cooler.heightMm! - pc.maxCoolerHeightMm)} mm`),
        t(`It is ${cooler.heightMm} mm and the ${pc.name} takes up to ${pc.maxCoolerHeightMm} mm.`, `散热器高 ${cooler.heightMm} mm，${pc.name} 最多容纳 ${pc.maxCoolerHeightMm} mm。`));
    }
    if (cooler.kind === 'Liquid') {
      mount = radiatorMount(pc, cooler.radiatorMm!);
      if (!mount) {
        const sizes = [...new Set(Object.values(pc.radiators).flat())].sort((x, y) => x - y);
        add('error', 'radiator', ['cooler', 'case'],
          t(`No place for a ${cooler.radiatorMm} mm radiator`, `没有位置安装 ${cooler.radiatorMm} mm 冷排`),
          sizes.length ? t(`The ${pc.name} takes ${sizes.join(', ')} mm radiators.`, `${pc.name} 支持 ${sizes.join('、')} mm 冷排。`) : t(`The ${pc.name} takes no radiator.`, `${pc.name} 不能安装冷排。`));
      } else if (mount === 'front' && gpu && gpu.lengthMm <= pc.maxGpuLengthMm && gpu.lengthMm > pc.maxGpuLengthMm - FRONT_RADIATOR_MM) {
        add('warning', 'radiator-gpu', ['cooler', 'gpu', 'case'],
          t('Radiator and graphics card may touch', '冷排和显卡可能会碰到'),
          t(`The radiator goes behind the front panel and takes about ${FRONT_RADIATOR_MM} mm of the ${pc.maxGpuLengthMm} mm meant for the card. Measure before buying.`, `冷排装在前面板后方，会占用显卡 ${pc.maxGpuLengthMm} mm 空间中的约 ${FRONT_RADIATOR_MM} mm。购买前请先量好尺寸。`));
      }
    }
  }

  const tight = pc?.withRadiator;
  if (pc && mount && tight) {
    const small = count((s) => s.formFactor === '2.5-inch');
    if (gpu && gpu.lengthMm > tight.maxGpuLengthMm && gpu.lengthMm <= pc.maxGpuLengthMm) {
      add('error', 'radiator-gpu-length', ['cooler', 'gpu', 'case'],
        t('Graphics card leaves no room for the radiator', '显卡太长，放不下冷排'),
        t(`With a radiator, the ${pc.name} takes cards up to ${tight.maxGpuLengthMm} mm. This one is ${gpu.lengthMm} mm. Choose a shorter card or an air cooler.`, `装上冷排后，${pc.name} 最多容纳 ${tight.maxGpuLengthMm} mm 的显卡，而这张长 ${gpu.lengthMm} mm。请选择较短的显卡或风冷散热器。`));
    }
    if (small > tight.bays25 && small <= pc.bays25) {
      add('error', 'radiator-drives', ['cooler', 'storage', 'case'],
        t('2.5-inch drives leave no room for the radiator', '2.5 英寸硬盘占用了冷排的位置'),
        t(`With a radiator, the ${pc.name} holds ${tight.bays25 || 'no'} 2.5-inch drives. Use an M.2 drive or an air cooler.`, `装上冷排后，${pc.name} ${tight.bays25 ? `只能装 ${tight.bays25} 个 2.5 英寸硬盘` : '不能装 2.5 英寸硬盘'}。请改用 M.2 硬盘或风冷散热器。`));
    }
  }

  // Case fans
  if (pc && !b.fan.length && mount && !fansFit(pc, allFans(pc, []), { mount, sizeMm: cooler!.radiatorMm! })) {
    add('warning', 'own-fans-radiator', ['cooler', 'case'],
      t("The radiator takes the place of some of the case's own fans", '冷排会取代部分机箱附送的风扇'),
      t('The radiator brings its own fans. Take out the case fans that are in its way. The 3D view leaves them out.', '冷排自带风扇，请拆下挡住它的机箱风扇。这些风扇不会显示在 3D 画面中。'));
  }
  if (pc && b.fan.length) {
    const fans = allFans(pc, b.fan);
    const wrong = b.fan.find((f) => !pc.fanMounts[f.part.sizeMm]);
    const included = Object.values(pc.includedFans).reduce((x, y) => x + y, 0);
    if (wrong) {
      add('error', 'fan-size', ['fan', 'case'],
        t(`No ${wrong.part.sizeMm} mm fan mounts in the ${pc.name}`, `${pc.name} 没有 ${wrong.part.sizeMm} mm 风扇位`),
        t(`Choose ${Object.entries(pc.fanMounts).filter(([, n]) => n).map(([s]) => s).join(' or ')} mm fans.`, `请选择 ${Object.entries(pc.fanMounts).filter(([, n]) => n).map(([s]) => s).join(' 或 ')} mm 风扇。`));
    } else if (!fansFit(pc, fans, null)) {
      add('error', 'fan-count', ['fan', 'case'],
        t('Too many fans for the case', '风扇太多，机箱装不下'),
        t(`The ${pc.name} holds ${Object.entries(pc.fanMounts).filter(([, n]) => n).map(([s, n]) => `${n} × ${s} mm`).join(' or ')}${included ? `, and ${included} ${included === 1 ? 'is' : 'are'} already fitted` : ''}. Remove some. The 3D view leaves out fans without a place.`, `${pc.name} 可装 ${Object.entries(pc.fanMounts).filter(([, n]) => n).map(([s, n]) => `${n} × ${s} mm`).join(' 或 ')}${included ? `，其中已装有 ${included} 个` : ''}。请移除一些。没有位置的风扇不会显示在 3D 画面中。`));
    } else if (mount && cooler?.radiatorMm) {
      if (!fansFit(pc, fans, { mount, sizeMm: cooler.radiatorMm })) {
        add('warning', 'fan-radiator', ['fan', 'cooler', 'case'],
          t('The radiator needs some of the fan positions', '冷排会占用部分风扇位'),
          t('With the radiator fitted, not every case fan has a place. Remove a fan pack, or take out some of the fans that came with the case. The 3D view leaves out fans without a place.', '装上冷排后，部分机箱风扇就没有位置了。请移除一包风扇，或拆下一些机箱附送的风扇。没有位置的风扇不会显示在 3D 画面中。'));
      }
    }
  }

  // Power
  if (psu && (cpu || gpu)) {
    const need = estimatedPowerW(b);
    if (need > psu.wattageW) {
      add('error', 'psu-watts', ['psu', gpu ? 'gpu' : 'cpu'],
        t(`Power supply is too small by ${need - psu.wattageW} W`, `电源功率不足，还差 ${need - psu.wattageW} W`),
        t(`These parts can draw about ${need} W and the ${psu.name} gives ${psu.wattageW} W.`, `这些部件最多约需 ${need} W，而 ${psu.name} 只提供 ${psu.wattageW} W。`));
    } else if (need * 1.2 > psu.wattageW) {
      add('warning', 'psu-headroom', ['psu'],
        t('Little power to spare', '电源余量很小'),
        t(`These parts can draw about ${need} W. A power supply of ${Math.ceil((need * 1.2) / 50) * 50} W or more leaves room for short peaks.`, `这些部件最多约需 ${need} W。${Math.ceil((need * 1.2) / 50) * 50} W 或以上的电源，才有余量应付短暂的峰值。`));
    }
  }
  if (psu && gpu) {
    const c = gpu.connectors;
    const unsure = psu.specNote || gpu.specNote ? t(' Not every plug count here comes from the maker, so check before buying.', '部分接口数量并非来自厂商，购买前请确认。') : '';
    if (c.pcie16 && !psu.connectors.pcie16) {
      const plugs = adapterPlugs(gpu.powerW);
      if (psu.connectors.pcie8 >= plugs) {
        add('warning', 'gpu-adapter', ['gpu', 'psu'],
          t('Graphics card needs its adapter cable', '显卡需要使用附送的转接线'),
          t(`The ${psu.name} has no 16-pin plug. Use the adapter supplied with the card, which takes about ${plugs} of the 8-pin plugs.${unsure}`, `${psu.name} 没有 16 针接口。请使用显卡附送的转接线，约占用 ${plugs} 个 8 针接口。${unsure}`));
      } else {
        add('error', 'gpu-plug', ['gpu', 'psu'],
          t('Power supply has no plug for this graphics card', '电源没有适合这张显卡的接口'),
          t(`The card needs one 16-pin plug, or about ${plugs} 8-pin plugs through an adapter. The ${psu.name} has ${psu.connectors.pcie8} 8-pin plugs.${unsure}`, `显卡需要一个 16 针接口，或通过转接线使用约 ${plugs} 个 8 针接口。${psu.name} 有 ${psu.connectors.pcie8} 个 8 针接口。${unsure}`));
      }
    } else if (c.pcie8 + (c.pcie6 ?? 0) > psu.connectors.pcie8) {
      // An 8-pin plug on a power supply splits, so it also serves a 6-pin socket.
      add('error', 'gpu-plug', ['gpu', 'psu'],
        t('Not enough power plugs for the graphics card', '显卡的供电接口不够'),
        t(`The card needs ${c.pcie8 + (c.pcie6 ?? 0)} ${c.pcie6 ? '8-pin or 6-pin' : '8-pin'} plugs and the ${psu.name} has ${psu.connectors.pcie8}.${unsure}`, `显卡需要 ${c.pcie8 + (c.pcie6 ?? 0)} 个 ${c.pcie6 ? '8 针或 6 针' : '8 针'}接口，而 ${psu.name} 只有 ${psu.connectors.pcie8} 个。${unsure}`));
    }
  }

  const rank = { error: 0, warning: 1, note: 2 };
  return out.sort((x, y) => rank[x.level] - rank[y.level]);
}
