// Turns part records into words.
import { settings } from '../data.ts';
import type { AnyPart, Category, Cooler, Cpu, Fan, Gpu, Motherboard, PcCase, Psu, Ram, Storage } from '../types.ts';

const usdFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const myrFormat = new Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR' });
export const usd = (n: number) => usdFormat.format(n);
export const myr = (n: number) => myrFormat.format(n * settings.myrPerUsd);
export const day = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const size = (gb: number) => (gb >= 1000 ? `${gb / 1000} TB` : `${gb} GB`);
const fanList = (f: Record<string, number>) => Object.entries(f).filter(([, n]) => n).map(([mm, n]) => `${n} × ${mm} mm`);

/** One short line under the name in the parts list. */
export function summary(c: Category, part: AnyPart): string {
  switch (c) {
    case 'cpu': { const p = part as Cpu; return `${p.socket}, ${p.cores} cores, up to ${p.boostGHz} GHz${p.bench.gaming === null || p.bench.singleCore === null || p.bench.multiCore === null ? ', no score yet' : ''}`; }
    case 'motherboard': { const p = part as Motherboard; return `${p.socket}, ${p.memoryType}, ${p.formFactor}`; }
    case 'ram': { const p = part as Ram; return `${p.memoryType}, ${p.sticks} × ${p.gbPerStick} GB${p.rgb ? ', RGB' : ''}`; }
    case 'gpu': { const p = part as Gpu; return `${p.vramGB} GB, ${p.lengthMm} mm long, ${p.powerW} W`; }
    case 'storage': { const p = part as Storage; return `${p.kind}, ${size(p.capacityGB)}`; }
    case 'cooler': { const p = part as Cooler; return p.kind === 'Air' ? `Air, ${p.heightMm} mm tall` : `Liquid, ${p.radiatorMm} mm radiator`; }
    case 'psu': { const p = part as Psu; return `${p.wattageW} W, ${p.formFactor}, ${p.efficiency}`; }
    case 'case': { const p = part as PcCase; return `Up to ${p.motherboards.includes('ATX') ? 'ATX' : p.motherboards[0]}, cards to ${p.maxGpuLengthMm} mm`; }
    case 'fan': { const p = part as Fan; return `${p.sizeMm} mm${p.perPack > 1 ? `, pack of ${p.perPack}` : ''}${p.rgb ? ', RGB' : ''}`; }
  }
}

export function specs(c: Category, part: AnyPart): [string, string][] {
  const rows: [string, string | null | false][] = [];
  switch (c) {
    case 'cpu': {
      const p = part as Cpu;
      rows.push(['Socket', p.socket], ['Cores', String(p.cores)], ['Threads', String(p.threads)], ['Speed', `${p.baseGHz} GHz, up to ${p.boostGHz} GHz`],
        ['Memory', p.memoryTypes.join(' or ')], ['Power', `${p.basePowerW} W base, ${p.maxPowerW} W maximum`], ['Built-in graphics', p.integratedGraphics ?? 'None']);
      break;
    }
    case 'motherboard': {
      const p = part as Motherboard;
      rows.push(['Socket', p.socket], ['Chipset', p.chipset], ['Size', p.formFactor], ['Memory', `${p.memoryType}, ${p.memorySlots} slots, up to ${p.maxMemoryGB} GB`],
        ['M.2 slots', String(p.m2Slots)], ['SATA ports', String(p.sataPorts)]);
      break;
    }
    case 'ram': {
      const p = part as Ram;
      rows.push(['Type', p.memoryType], ['Capacity', `${p.sticks * p.gbPerStick} GB (${p.sticks} × ${p.gbPerStick} GB)`], ['Speed', `${p.speedMTs} MT/s`], ['Latency', `CL${p.casLatency}`], ['Lighting', p.rgb ? 'RGB' : 'None']);
      break;
    }
    case 'gpu': {
      const p = part as Gpu;
      const plugs = [p.connectors.pcie16 && `${p.connectors.pcie16} × 16-pin`, p.connectors.pcie8 && `${p.connectors.pcie8} × 8-pin`, p.connectors.pcie6 && `${p.connectors.pcie6} × 6-pin`].filter(Boolean).join(', ');
      rows.push(['Chip', p.chip], ['Video memory', `${p.vramGB} GB ${p.vramType}`], ['Length', `${p.lengthMm} mm`], ['Thickness', `${p.slots} slots`], ['Fans', String(p.fans)], ['Power', `${p.powerW} W`], ['Power plugs', plugs || 'None']);
      break;
    }
    case 'storage': {
      const p = part as Storage;
      rows.push(['Type', p.kind], ['Capacity', size(p.capacityGB)], ['Size', p.formFactor], ['Connection', p.interface], ['Read speed', p.readMBs ? `Up to ${p.readMBs.toLocaleString('en-US')} MB/s` : 'No figure on file']);
      break;
    }
    case 'cooler': {
      const p = part as Cooler;
      rows.push(['Type', p.kind], ['Height', p.heightMm ? `${p.heightMm} mm` : null], ['Radiator', p.radiatorMm ? `${p.radiatorMm} mm` : null], ['Fans', p.fans ? `${p.fans} × ${p.fanSizeMm} mm` : 'None'],
        ['Fits', p.sockets.join(', ')], ['Heat rating', p.ratedW ? `${p.ratedW} W` : 'No figure on file'], ['Lighting', p.rgb ? 'RGB' : 'None']);
      break;
    }
    case 'psu': {
      const p = part as Psu;
      rows.push(['Power', `${p.wattageW} W`], ['Size', `${p.formFactor}, ${p.lengthMm} mm long`], ['Efficiency', p.efficiency], ['Cables', p.modular ? 'Fully detachable' : 'Fixed, or partly fixed'],
        ['Graphics plugs', [`${p.connectors.pcie8} × 8-pin`, p.connectors.pcie16 ? `${p.connectors.pcie16} × 16-pin` : ''].filter(Boolean).join(', ')]);
      break;
    }
    case 'case': {
      const p = part as PcCase;
      rows.push(['Motherboards', p.motherboards.join(', ')], ['Size', `${p.depthMm} × ${p.widthMm} × ${p.heightMm} mm`], ['Graphics card', `Up to ${p.maxGpuLengthMm} mm${p.expansionSlots ? `, ${p.expansionSlots} slots` : ''}`], ['Air cooler', p.maxCoolerHeightMm ? `Up to ${p.maxCoolerHeightMm} mm tall` : 'No limit listed'],
        ['Power supply', `${p.psuFormFactors.join(', ')}${p.maxPsuLengthMm ? `, up to ${p.maxPsuLengthMm} mm` : ''}`],
        ['Radiators', Object.entries(p.radiators).map(([m, s]) => `${m} ${Math.max(...s!)} mm`).join(', ').replace(/^./, (x) => x.toUpperCase()) || 'None'],
        ['Fan mounts', fanList(p.fanMounts).join(' or ')], ['Fans included', fanList(p.includedFans).join(', ') || 'None'], ['Drive mounts', `${p.bays35} × 3.5-inch, ${p.bays25} × 2.5-inch`]);
      break;
    }
    case 'fan': {
      const p = part as Fan;
      rows.push(['Size', `${p.sizeMm} mm`], ['In the pack', String(p.perPack)], ['Airflow', p.airflowCFM ? `${p.airflowCFM} CFM` : 'No figure on file'], ['Lighting', p.rgb ? 'RGB' : 'None']);
      break;
    }
  }
  if (part.year) rows.push(['Released', String(part.year)]);
  return rows.filter((r): r is [string, string] => !!r[1]);
}

/** Benchmark figures with where each was published. */
export function benchmarks(c: Category, part: AnyPart): { label: string; value: string | null; source: string | null }[] {
  if (c === 'cpu') {
    const b = (part as Cpu).bench, s = b.sources;
    const pc = (n: number | null) => (n === null ? null : `${n}%`);
    return [
      { label: 'Gaming, against the fastest', value: pc(b.gaming), source: s.gaming ?? null },
      { label: 'Single-core work', value: pc(b.singleCore), source: s.singleCore ?? null },
      { label: 'Multi-core work', value: pc(b.multiCore), source: s.multiCore ?? null },
      { label: 'Blender rendering', value: b.blender === null ? null : `${b.blender} points`, source: s.blender ?? null },
    ];
  }
  if (c === 'gpu') {
    const b = (part as Gpu).bench, s = b.sources;
    const row = (label: string, key: 'fps1080' | 'fps1440' | 'fps2160' | 'blender' | 'premiere' | 'aiTokens', unit: string) =>
      ({ label, value: b[key] === null ? null : `${Math.round(b[key]).toLocaleString('en-US')} ${unit}`, source: s[key] ?? null });
    return [row('Games at 1080p ultra', 'fps1080', 'fps'), row('Games at 1440p ultra', 'fps1440', 'fps'), row('Games at 4K ultra', 'fps2160', 'fps'),
      row('Blender rendering', 'blender', 'points'), row('Premiere Pro', 'premiere', 'points'), row('Local AI, Llama 2 7B', 'aiTokens', 'tokens/s')];
  }
  return [];
}

export function priceBasis(p: AnyPart): string {
  const when = day(p.priceDate);
  if (p.priceNote) return `${p.priceNote} Checked ${when}.`;
  if (p.priceType === 'older') return `From an undated shop listing, seen ${when}. Today's price may differ.`;
  if (p.priceType === 'launch') return 'Price at launch. No current price found.';
  return `Shop price on ${when}.`;
}
