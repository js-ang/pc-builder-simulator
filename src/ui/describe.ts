// Turns part records into words.
import { settings } from '../data.ts';
import { lang, say, sayNote, t } from '../i18n.ts';
import { coolingPower } from '../rules/compat.ts';
import type { Term } from './terms.ts';
import type { AnyPart, Category, Cooler, Cpu, Fan, Gpu, Motherboard, PcCase, Psu, Ram, Storage } from '../types.ts';

const usdFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const myrFormat = new Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR' });
export const usd = (n: number) => usdFormat.format(n);
export const myr = (n: number) => myrFormat.format(n * settings.myrPerUsd);
export const day = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString(lang() === 'zh' ? 'zh-CN' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const size = (gb: number) => (gb >= 1000 ? `${gb / 1000} TB` : `${gb} GB`);
const fanList = (f: Record<string, number>) => Object.entries(f).filter(([, n]) => n).map(([mm, n]) => `${n} × ${mm} mm`);

const comma = () => t(', ', '，');

/** One short line under the name in the parts list. */
export function summary(c: Category, part: AnyPart): string {
  switch (c) {
    case 'cpu': { const p = part as Cpu; const none = p.bench.gaming === null || p.bench.singleCore === null || p.bench.multiCore === null; return t(`${p.socket}, ${p.cores} cores, up to ${p.boostGHz} GHz${none ? ', no score yet' : ''}`, `${p.socket}，${p.cores} 核，最高 ${p.boostGHz} GHz${none ? '，暂无评分' : ''}`); }
    case 'motherboard': { const p = part as Motherboard; return [p.socket, p.memoryType, p.formFactor].join(comma()); }
    case 'ram': { const p = part as Ram; return [p.memoryType, `${p.sticks} × ${p.gbPerStick} GB`, ...(p.rgb ? ['RGB'] : [])].join(comma()); }
    case 'gpu': { const p = part as Gpu; return t(`${p.vramGB} GB, ${p.lengthMm} mm long, ${p.powerW} W`, `${p.vramGB} GB，长 ${p.lengthMm} mm，${p.powerW} W`); }
    case 'storage': { const p = part as Storage; return `${say(p.kind)}${comma()}${size(p.capacityGB)}`; }
    case 'cooler': { const p = part as Cooler; return p.kind === 'Air' ? t(`Air, ${p.heightMm} mm tall`, `风冷，高 ${p.heightMm} mm`) : t(`Liquid, ${p.radiatorMm} mm radiator`, `水冷，${p.radiatorMm} mm 冷排`); }
    case 'psu': { const p = part as Psu; return t(`${p.wattageW} W, ${p.formFactor}, ${p.efficiency}`, `${p.wattageW} W，${p.formFactor}，${say(p.efficiency.replace('80+', '80 Plus'))}`); }
    case 'case': { const p = part as PcCase; const board = p.motherboards.includes('ATX') ? 'ATX' : p.motherboards[0]; return t(`Up to ${board}, cards to ${p.maxGpuLengthMm} mm`, `最大 ${board}，显卡最长 ${p.maxGpuLengthMm} mm`); }
    case 'fan': { const p = part as Fan; return [`${p.sizeMm} mm`, ...(p.perPack > 1 ? [t(`pack of ${p.perPack}`, `每包 ${p.perPack} 个`)] : []), ...(p.rgb ? ['RGB'] : [])].join(comma()); }
  }
}

/** One line of a value. "term" makes it clickable, "small" is a quieter remark. */
export type Line = string | { text: string; term?: Term; small?: boolean };
export interface Row { label: string; term?: Term; lines: Line[]; missing?: boolean }
export interface SpecGroup { title: string; rows: Row[] }

const n = (v: number) => v.toLocaleString('en-US');
const unit = (v: number | null | undefined, u: string) => (v === null || v === undefined ? null : `${n(v)} ${u}`);
const span = (v: number[] | undefined, u: string) => (v ? (v.length > 1 ? `${n(v[0]!)} to ${n(v[1]!)} ${u}` : `${n(v[0]!)} ${u}`) : null);
const weight = (g: number | undefined) => (g ? (g >= 1000 ? `${n(Math.round(g / 10) / 100)} kg` : `${g} g`) : undefined);
const plugList = (p: { pcie8: number; pcie16: number; pcie6?: number }) => [p.pcie16 && `${p.pcie16} × 16-pin`, p.pcie8 && `${p.pcie8} × 8-pin`, p.pcie6 && `${p.pcie6} × 6-pin`].filter((x): x is string => !!x);

const translated = (l: Line, where: string): Line => (typeof l === 'string' ? say(l, where) : { ...l, text: say(l.text, where) });

/** All facts about a part, grouped. null means nobody published it, undefined leaves the row out. */
export function specs(c: Category, part: AnyPart): SpecGroup[] {
  const groups: SpecGroup[] = [];
  const none = c === 'storage' ? 'Not published' : 'Not listed';
  const group = (title: string, ...rows: [string, Term | null, Line | Line[] | null | undefined][]) => {
    const shown = rows.filter((r) => r[2] !== undefined).map(([label, term, v]): Row => {
      const lines = v === null || (Array.isArray(v) && !v.length) ? null : Array.isArray(v) ? v : [v as Line];
      return { label: say(label, title), ...(term ? { term } : {}), lines: (lines ?? [none]).map((l) => translated(l, title)), ...(lines ? {} : { missing: true }) };
    });
    if (shown.length) groups.push({ title: say(title, 'Title'), rows: shown });
  };
  const year = part.year ? String(part.year) : undefined;
  switch (c) {
    case 'cpu': {
      const p = part as Cpu, d = p.details ?? {};
      const fastest = d.maxMemoryMTs && Object.entries(d.maxMemoryMTs).map(([t, v]) => `${t}-${v}`);
      group('Cores', ['Cores', 'cores', String(p.cores)], ['Performance cores', 'pCores', d.pCores ? [String(d.pCores), { text: `${p.baseGHz} to ${p.boostGHz} GHz`, small: true }] : undefined],
        ['Efficiency cores', 'eCores', d.eCores ? [String(d.eCores), ...(d.eBaseGHz && d.eBoostGHz ? [{ text: `${d.eBaseGHz} to ${d.eBoostGHz} GHz`, small: true }] : [])] : undefined], ['Threads', 'threads', String(p.threads)]);
      group('Speed', ['Base clock', 'baseClock', `${p.baseGHz} GHz`], ['Boost clock', 'boostClock', `Up to ${p.boostGHz} GHz`]);
      group('Cache', ['L1 cache', 'l1', d.l1 ? d.l1.split(' + ') : null], ['L2 cache', 'l2', unit(d.l2MB, 'MB')], ['L3 cache', 'l3', unit(d.l3MB, 'MB')]);
      group('Memory', ['Type', 'ddr', p.memoryTypes.join(' or ')], ['Fastest standard speed', 'maxMemorySpeed', fastest ?? null], ['Channels', 'channels', d.memoryChannels ? String(d.memoryChannels) : null], ['Most memory', 'memorySize', unit(d.maxMemoryGB, 'GB')]);
      group('Built-in graphics', ['Graphics', 'igpu', p.integratedGraphics ?? 'None'], ['Graphics clock', 'gpuClock', p.integratedGraphics ? unit(d.graphicsMHz, 'MHz') : undefined]);
      group('Power', ['Base power', 'basePower', `${p.basePowerW} W`], ['Maximum power', 'maxPower', `${p.maxPowerW} W`]);
      group('Design', ['Socket', 'cpuSocket', p.socket], ['Architecture', 'architecture', d.architecture ?? null], ['Made with', 'process', d.process ?? null], ['PCIe version', 'pcie', d.pcie ?? null], ['Released', null, year]);
      break;
    }
    case 'gpu': {
      const p = part as Gpu, d = p.details ?? {}, chip = p.chipDetails ?? {};
      const maker = p.chip.startsWith('GeForce') ? 'nvidia' : p.chip.startsWith('Radeon') ? 'amd' : 'intel';
      const [cores, coreTerm, aiName, cacheName, cacheTerm] = ({
        nvidia: ['CUDA cores', 'cuda', 'Tensor (AI) cores', 'L2 cache', 'gpuL2'], amd: ['Stream processors', 'streamProcessors', 'AI accelerators', 'Infinity Cache', 'infinityCache'], intel: ['Shader units', 'shaders', 'XMX (AI) engines', 'L2 cache', 'gpuL2'],
      } as const)[maker];
      group('Graphics chip', ['Chip', 'gpuChip', p.chip], ['Architecture', 'architecture', chip.architecture ?? null], ['Made with', 'process', chip.process ?? null], [cores, coreTerm, chip.cores ? n(chip.cores) : null],
        ['Ray tracing cores', 'rtCores', chip.rtCores ? n(chip.rtCores) : null], [aiName, 'aiCores', chip.aiCores ? n(chip.aiCores) : 'None'], ['Texture units', 'textureUnits', chip.textureUnits ? n(chip.textureUnits) : null], ['Render outputs', 'renderOutputs', chip.renderOutputs ? n(chip.renderOutputs) : null], [cacheName, cacheTerm, unit(chip.cacheMB, 'MB')]);
      group('Speed', ['Base clock', 'gpuClock', d.baseMHz ? `${n(d.baseMHz)} MHz` : undefined], ['Boost clock', 'gpuClock', d.boostMHz ? `${n(d.boostMHz)} MHz` : null], ['Boost clock, standard card', 'gpuClock', chip.boostMHz ? `${n(chip.boostMHz)} MHz` : undefined]);
      group('Video memory', ['Size', 'vram', `${p.vramGB} GB`], ['Type', 'gddr', p.vramType], ['Speed', 'gddrSpeed', unit(chip.memoryGbps, 'Gb/s')], ['Memory bus', 'bus', chip.busBits ? `${chip.busBits} bits` : null], ['Bandwidth', 'bandwidth', unit(chip.bandwidthGBs, 'GB/s')]);
      group('Connections', ['Video outputs', 'videoOut', d.outputs ?? null], ['PCIe', 'pcie', chip.pcie ?? null]);
      group('Power', ['Power draw', 'boardPower', `${p.powerW} W`], ['Power plugs', 'gpuPlugs', plugList(p.connectors).join(', ') || 'None']);
      group('Size', ['Length', null, `${p.lengthMm} mm`], ['Thickness', 'gpuSlots', `${p.slots} slots`], ['Fans', null, String(p.fans)], ['Weight', null, weight(d.weightG)], ['Released', null, year]);
      break;
    }
    case 'motherboard': {
      const p = part as Motherboard, d = p.details ?? {};
      group('Fit', ['Socket', 'boardSocket', p.socket], ['Chipset', 'chipset', p.chipset], ['Size', 'boardSize', p.formFactor]);
      group('Memory', ['Type', 'ddr', p.memoryType], ['Slots', 'memorySlots', String(p.memorySlots)], ['Most memory', 'memorySize', `${p.maxMemoryGB} GB`]);
      group('Drives and cards', ['M.2 slots', 'm2', [String(p.m2Slots), ...(d.m2 ?? []).map((text) => ({ text, small: true }))]], ['SATA ports', 'sata', String(p.sataPorts)], ['Expansion slots', 'expansion', d.pcieSlots ?? null]);
      group('Network', ['Ethernet', 'ethernet', d.ethernet ?? null], ['Wi-Fi', 'wifi', d.wifi ?? null], ['Bluetooth', 'bluetooth', d.bluetooth]);
      group('Ports on the back', ['Sockets', 'usb', d.rearPorts ?? null]);
      group('Plugs on the board', ['USB for the case', 'usbHeaders', d.usbHeaders ?? null], ['Fan plugs', 'fanHeaders', d.fanHeaders ? String(d.fanHeaders) : null], ['ARGB lighting plugs', 'argb', d.argbHeaders === undefined ? null : String(d.argbHeaders)]);
      group('More', ['Sound', 'audio', d.audio ? d.audio.split(', ') : null], ['BIOS flashback', 'biosFlashback', d.biosFlashback === undefined ? null : d.biosFlashback ? 'Yes' : 'No'], ['Released', null, year]);
      break;
    }
    case 'ram': {
      const p = part as Ram, d = p.details ?? {};
      group('Capacity', ['Total', 'memorySize', `${p.sticks * p.gbPerStick} GB`], ['Sticks', 'sticks', `${p.sticks} × ${p.gbPerStick} GB`]);
      group('Speed', ['Type', 'ddr', p.memoryType], ['Speed', 'memorySpeed', `${n(p.speedMTs)} MT/s`], ['CAS latency', 'cas', `CL${p.casLatency}`], ['Timings', 'timings', d.timings ? d.timings.split(' or ').map((t, i) => (i ? `or ${t}` : t)) : null],
        ['Voltage', 'voltage', unit(d.voltageV, 'V')], ['Speed profile', 'xmp', d.profiles?.length ? d.profiles.join(' and ') : d.standardSpeed ? 'Not needed' : null]);
      group('Size and look', ['Height', 'memoryHeight', unit(d.heightMm, 'mm')], ['Lighting', 'rgb', p.rgb ? 'RGB' : 'None'], ['Released', null, year]);
      break;
    }
    case 'storage': {
      const p = part as Storage, d = p.details ?? {}, disk = p.kind === 'HDD';
      const tested = d.iopsMeasured ? [{ text: `Measured in a review${d.iopsMeasuredOnGB ? ` of the ${size(d.iopsMeasuredOnGB)} version` : ''}`, small: true }] : [];
      group('Drive', ['Type', 'driveKind', disk ? 'Hard drive' : p.kind], ['Capacity', 'driveCapacity', size(p.capacityGB)], ['Size', 'formFactor', p.formFactor], ['Connection', 'driveLink', p.interface]);
      group('Speed', [disk ? 'Speed' : 'Sequential read', 'sequential', p.readMBs ? `Up to ${n(p.readMBs)} MB/s` : null], ['Sequential write', 'sequential', disk ? undefined : d.writeMBs ? `Up to ${n(d.writeMBs)} MB/s` : null],
        ['Random read', 'iops', disk ? undefined : d.iopsRead ? [`${n(d.iopsRead)} IOPS`, ...tested] : null], ['Random write', 'iops', disk ? undefined : d.iopsWrite ? [`${n(d.iopsWrite)} IOPS`, ...tested] : null], ['Spin speed', 'hddRpm', disk ? unit(d.rpm, 'RPM') : undefined]);
      if (disk) group('Disc and cache', ['Recording', 'recording', d.recording ?? null], ['Cache', 'hddCache', unit(d.cacheMB, 'MB')]);
      else {
        const kind: Line | null = d.nand === 'TLC' ? { text: 'TLC', term: 'tlc' } : d.nand === 'QLC' ? { text: 'QLC', term: 'qlc' } : d.nand ? d.nand : null;
        const cache: Line[] | null = !d.dram ? null : d.dram === 'HMB' ? [{ text: 'None, uses PC memory (HMB)', term: 'hmb' }] : d.dram === 'None' ? ['None'] : [d.dram === 'Yes' ? 'Yes' : `Yes, ${d.dram}`, ...(d.dramMB ? [{ text: `${d.dramMB / 1024} GB`, small: true }] : [])];
        group('Flash memory (NAND)', ['Flash type', 'nand', kind], ['Layers', 'layers', d.nandLayers ? String(d.nandLayers) : null], ['Flash maker', null, d.nandMaker ?? null]);
        group('Cache and controller', ['DRAM cache', 'dramCache', cache], ['Fast write area', 'slcCache', d.slcCacheGB ? `About ${d.slcCacheGB} GB` : null], ['Controller', 'controller', d.controller ?? null]);
      }
      group('Lifespan', ['Endurance', 'tbw', disk ? undefined : d.tbw ? `${n(d.tbw)} TB written` : null], ['Yearly workload', 'workload', disk ? (d.workloadTB ? `${d.workloadTB} TB` : null) : undefined], ['Warranty', 'warranty', d.warrantyYears ? `${d.warrantyYears} years` : null], ['Released', null, year]);
      break;
    }
    case 'cooler': {
      const p = part as Cooler, d = p.details ?? {}, heat = coolingPower(p);
      group('Cooling', ['Type', 'coolerKind', p.kind], ['Radiator', 'radiator', p.radiatorMm ? `${p.radiatorMm} mm` : undefined], ['Heat rating', 'heatRating', heat.estimate ? [`About ${heat.watts} W`, { text: 'Estimated from its size', small: true }] : `${heat.watts} W`]);
      group('Fans', ['Fans', 'fanSize', p.fans ? `${p.fans} × ${p.fanSizeMm} mm` : 'None'], ['Fan speed', 'fanSpeed', p.fans ? span(d.fanRpm, 'RPM') : undefined], ['Noise', 'noise', p.fans ? span(d.noiseDb, 'dB') : undefined]);
      group('Fit', ['Sockets', 'coolerSockets', p.sockets.join(', ')], ['Height', 'coolerHeight', p.heightMm ? `${p.heightMm} mm` : undefined], ['Weight', null, weight(d.weightG)]);
      group('Look', ['Lighting', 'rgb', p.rgb ? 'RGB' : 'None'], ['Screen', null, d.screen ? 'Yes' : undefined], ['Released', null, year]);
      break;
    }
    case 'psu': {
      const p = part as Psu, d = p.details ?? {};
      group('Power', ['Wattage', 'wattage', `${n(p.wattageW)} W`], ['Efficiency', p.efficiency.startsWith('Cyb') ? 'cybeneticsEfficiency' : 'efficiency', p.efficiency.replace('80+', '80 Plus')], ['Efficiency, Cybenetics', 'cybeneticsEfficiency', p.efficiency.startsWith('Cyb') ? undefined : d.cybeneticsEfficiency]);
      group('Plugs', ['Graphics card', 'gpuPlugsPsu', plugList(p.connectors)], ['Processor', 'eps', d.eps ? `${d.eps} × 8-pin` : null], ['SATA', 'sataPower', d.sata ? String(d.sata) : null], ['Molex', 'molex', d.molex ? String(d.molex) : null]);
      group('Cables and size', ['Cables', 'modular', d.cables ?? (p.modular ? 'Fully modular' : 'Fixed, or partly fixed')], ['Size', 'psuSize', p.formFactor], ['Length', null, `${p.lengthMm} mm`], ['Weight', null, weight(d.weightG)]);
      group('More', ['Noise grade, Cybenetics', 'cybeneticsNoise', d.cybeneticsNoise], ['Fan', 'fanless', d.fanless ? 'None' : undefined], ['Released', null, year]);
      break;
    }
    case 'case': {
      const p = part as PcCase, d = p.details ?? {};
      group('Size', ['Type', 'caseType', d.type ?? null], ['Length × width × height', null, `${p.depthMm} × ${p.widthMm} × ${p.heightMm} mm`], ['Volume', 'volume', d.volumeL ? `${d.volumeL} litres` : null], ['Weight', null, d.weightKg ? `${d.weightKg} kg` : null]);
      group('What fits', ['Motherboards', 'boardSize', p.motherboards.join(', ')], ['Hidden-connector boards', 'hiddenConnectors', d.hiddenConnectorBoards === undefined ? null : d.hiddenConnectorBoards ? t('Yes', '支持') : t('No', '不支持')], ['Graphics card', 'gpuSlots', [`Up to ${p.maxGpuLengthMm} mm`, ...(p.expansionSlots ? [`${p.expansionSlots} slots`] : [])]],
        ['Air cooler', 'coolerHeight', p.maxCoolerHeightMm ? `Up to ${p.maxCoolerHeightMm} mm tall` : 'No limit listed'], ['Power supply', 'psuSize', [p.psuFormFactors.join(', '), ...(p.maxPsuLengthMm ? [`Up to ${p.maxPsuLengthMm} mm`] : [])]], ['Drives', 'formFactor', [`${p.bays35} × 3.5-inch`, `${p.bays25} × 2.5-inch`]]);
      group('Cooling', ['Radiators', 'caseRadiators', Object.entries(p.radiators).map(([m, s]) => `${m.replace(/^./, (x) => x.toUpperCase())} ${Math.max(...s!)} mm`).concat(Object.keys(p.radiators).length ? [] : ['None'])], ['Fan places', 'fanMounts', fanList(p.fanMounts).map((t, i) => (i ? `or ${t}` : t))], ['Fans included', 'fanSize', fanList(p.includedFans).join(', ') || 'None']);
      group('Build', ['Side panel', 'sidePanel', d.sidePanel ? d.sidePanel.toLowerCase().replace(/^./, (x) => x.toUpperCase()) : null], ['Power supply cover', 'shroud', d.shroud === undefined ? null : d.shroud ? 'Yes' : 'No'], ['Front ports', 'usb', d.usb ?? null], ['Released', null, year]);
      break;
    }
    case 'fan': {
      const p = part as Fan, d = p.details ?? {};
      group('Air', ['Airflow', 'airflow', unit(p.airflowCFM, 'CFM')], ['Static pressure', 'pressure', unit(d.pressureMmH2O, 'mm H₂O')], ['Direction', 'reverse', d.reverse ? 'Reverse' : undefined]);
      group('Speed and noise', ['Fan speed', 'fanSpeed', span(d.rpm, 'RPM')], ['Noise', 'noise', span(d.noiseDb, 'dB')]);
      group('Plugs', ['Fan plug', 'pwm', d.plug ?? null], ['Speed control', 'pwm', d.plug || d.pwm === undefined ? undefined : d.pwm ? 'PWM' : 'Voltage'], ['Lighting plug', 'argb', p.rgb ? d.lightPlug ?? null : undefined]);
      group('Size and look', ['Size', 'fanSize', `${p.sizeMm} mm`], ['In the pack', null, String(p.perPack)], ['Weight', null, weight(d.weightG)], ['Lighting', 'rgb', p.rgb ? 'RGB' : 'None'], ['Released', null, year]);
      break;
    }
  }
  return groups;
}

/** Benchmark figures with where each was published. */
export function benchmarks(c: Category, part: AnyPart): Mark[] {
  return marks(c, part).map((m) => ({ ...m, label: say(m.label), value: m.value && say(m.value) }));
}
interface Mark { label: string; term: Term; value: string | null; source: string | null }
function marks(c: Category, part: AnyPart): Mark[] {
  if (c === 'cpu') {
    const b = (part as Cpu).bench, s = b.sources;
    const pc = (n: number | null) => (n === null ? null : `${n}%`);
    return [
      { label: 'Gaming, against the fastest', term: 'gamingScore', value: pc(b.gaming), source: s.gaming ?? null },
      { label: 'Single-core work', term: 'singleCore', value: pc(b.singleCore), source: s.singleCore ?? null },
      { label: 'Multi-core work', term: 'multiCore', value: pc(b.multiCore), source: s.multiCore ?? null },
      { label: 'Blender rendering', term: 'blender', value: b.blender === null ? null : `${b.blender} points`, source: s.blender ?? null },
    ];
  }
  if (c === 'gpu') {
    const b = (part as Gpu).bench, s = b.sources;
    const row = (label: string, key: 'fps1080' | 'fps1440' | 'fps2160' | 'blender' | 'premiere' | 'aiTokens', unit: string) =>
      ({ label, term: (key.startsWith('fps') ? 'fpsRes' : key) as Term, value: b[key] === null ? null : `${Math.round(b[key]).toLocaleString('en-US')} ${unit}`, source: s[key] ?? null });
    return [row('Games at 1080p ultra', 'fps1080', 'fps'), row('Games at 1440p ultra', 'fps1440', 'fps'), row('Games at 4K ultra', 'fps2160', 'fps'),
      row('Blender rendering', 'blender', 'points'), row('Premiere Pro', 'premiere', 'points'), row('Local AI, Llama 2 7B', 'aiTokens', 'tokens/s')];
  }
  return [];
}

export function priceBasis(p: AnyPart): string {
  const when = day(p.priceDate);
  if (p.priceNote) return t(`${p.priceNote} Checked ${when}.`, `${sayNote(p.priceNote)}查询日期：${when}。`);
  if (p.priceType === 'older') return t(`From an undated shop listing, seen ${when}. Today's price may differ.`, `来自没有注明日期的商店页面，${when}看到。目前的价格可能不同。`);
  if (p.priceType === 'launch') return t('Price at launch. No current price found.', '首发价。找不到目前的价格。');
  return t(`Shop price on ${when}.`, `${when}的商店价格。`);
}
