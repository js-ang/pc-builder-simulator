// Checks every parts file and prints a clear message for each mistake.
// Run it with: npm run check-data
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

type Rule = (v: unknown) => string | null;
const is = (test: (v: unknown) => boolean, what: string): Rule => (v) => (test(v) ? null : `must be ${what}`);
const num = is((v) => typeof v === 'number' && Number.isFinite(v) && v > 0, 'a number above 0');
const count = is((v) => Number.isInteger(v) && (v as number) >= 0, 'a whole number, 0 or more');
const text = is((v) => typeof v === 'string' && v.trim() !== '', 'text in quotes');
const bool = is((v) => typeof v === 'boolean', 'true or false (no quotes)');
const url = is((v) => typeof v === 'string' && /^https:\/\/\S+$/.test(v), 'a link starting with https://');
const date = is((v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)), 'a date like "2026-12-27"');
const one = (...o: string[]): Rule => is((v) => o.includes(v as string), `one of: ${o.join(', ')}`);
const list = (r: Rule): Rule => (v) => (!Array.isArray(v) || !v.length ? 'must be a list with at least one item' : v.map(r).find(Boolean) ?? null);
const orNull = (r: Rule): Rule => (v) => {
  const e = v === null ? null : r(v);
  return e && `${e}, or null if unknown`;
};
const maybe = (r: Rule): Rule => (v) => (v === undefined ? null : r(v));
const group = (fields: Record<string, Rule>): Rule => (v) => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return 'must be a group in { }';
  for (const [k, r] of Object.entries(fields)) {
    const val = (v as Record<string, unknown>)[k];
    const e = val === undefined && r(undefined) ? 'is missing' : r(val);
    if (e) return `→ "${k}" ${e}`;
  }
  return null;
};
const counts: Rule = (v) => (typeof v === 'object' && v !== null && Object.entries(v).every(([k, n]) => /^\d+$/.test(k) && Number.isInteger(n) && n >= 0) ? null : 'must look like { "120": 3, "140": 2 }');

const SOCKET: Rule = is((v) => typeof v === 'string' && /^(AM\d|LGA\d{4}|s?TR\d)$/.test(v), 'a socket like "AM5" or "LGA1851" (no spaces)');
const MEMORY: Rule = is((v) => typeof v === 'string' && /^DDR\d$/.test(v), 'a memory type like "DDR5"');
const BOARD = one('E-ATX', 'ATX', 'Micro-ATX', 'Mini-ITX');
const PSU_SIZE = one('ATX', 'SFX', 'SFX-L');
const plugs = group({ pcie8: count, pcie16: count, pcie6: maybe(count) });
const bench = (...keys: string[]) => group({ ...Object.fromEntries(keys.map((k) => [k, orNull(num)])), sources: group({}), note: orNull(text) });
const radiators: Rule = (v) => {
  if (typeof v !== 'object' || v === null) return 'must be a group in { }';
  for (const [k, sizes] of Object.entries(v)) {
    if (!['front', 'top', 'side', 'bottom', 'rear'].includes(k)) return `→ "${k}" is not a place. Use front, top, side, bottom or rear`;
    if (!Array.isArray(sizes) || !sizes.every((n) => typeof n === 'number')) return `→ "${k}" must be a list of sizes like [240, 360]`;
  }
  return null;
};

const fanSides: Rule = (v) => {
  if (typeof v !== 'object' || v === null) return 'must be a group in { }';
  for (const [k, sizes] of Object.entries(v)) {
    if (!['front', 'top', 'side', 'bottom', 'rear', 'shroud', 'chamber'].includes(k)) return `→ "${k}" is not a place. Use front, top, side, bottom, rear, shroud or chamber`;
    const e = counts(sizes);
    if (e) return `→ "${k}" ${e}`;
  }
  return null;
};

const price: Record<string, Rule> = { priceUSD: num, priceType: one('street', 'older', 'launch'), priceDate: date, priceSource: url, priceNote: maybe(text) };
const base: Record<string, Rule> = {
  id: is((v) => typeof v === 'string' && /^[a-z0-9-]+$/.test(v), 'lowercase letters, numbers and dashes, like "amd-ryzen-9-9950x"'),
  name: text, brand: text, line: maybe(text), year: orNull(num), ...price,
  specsId: maybe(orNull(text)), specNote: maybe(text),
};
// Extra facts for the details panel. Leave out what is not known.
const details = (fields: Record<string, Rule>): Rule => maybe((v) => {
  const e = group(Object.fromEntries(Object.entries(fields).map(([k, r]) => [k, maybe(r)])))(v);
  const odd = e ? undefined : Object.keys(v as object).find((k) => !(k in fields));
  return e ?? (odd ? `→ "${odd}" is not a known field. Check the spelling` : null);
});
const lines = list(text), range = is((v) => Array.isArray(v) && (v.length === 1 || (v.length === 2 && v[0] <= v[1])) && v.every((n) => typeof n === 'number' && n >= 0), 'one number or a low and a high one, like [500, 2000]');
const speeds: Rule = (v) => (typeof v === 'object' && v !== null && Object.entries(v).every(([k, n]) => !MEMORY(k) && !num(n)) ? null : 'must look like { "DDR5": 5600 }');
const DETAILS: Record<string, Rule> = {
  cpu: details({ architecture: text, process: text, maxMemoryMTs: speeds, pcie: text, l1: text, l2MB: num, l3MB: num, pCores: num, eCores: num, eBaseGHz: num, eBoostGHz: num, graphicsMHz: num, maxMemoryGB: num, memoryChannels: num }),
  'gpu-chips': details({ architecture: text, process: text, cores: num, rtCores: num, aiCores: num, textureUnits: num, renderOutputs: num, cacheMB: num, boostMHz: num, memoryGbps: num, busBits: num, bandwidthGBs: num, pcie: text }),
  gpu: details({ boostMHz: num, baseMHz: num, outputs: lines, weightG: num }),
  motherboard: details({ pcieSlots: lines, m2: lines, ethernet: lines, wifi: text, bluetooth: text, audio: text, usbHeaders: lines, fanHeaders: count, argbHeaders: count, biosFlashback: bool, rearPorts: lines }),
  ram: details({ timings: text, voltageV: num, standardSpeed: bool, profiles: list(one('XMP', 'EXPO')), heightMm: num }),
  storage: details({ nand: text, nandMaker: text, nandLayers: num, controller: text, dram: text, dramMB: num, slcCacheGB: num, writeMBs: num, iopsRead: num, iopsWrite: num, iopsMeasured: bool, iopsMeasuredOnGB: num, tbw: num, warrantyYears: num, rpm: num, recording: one('CMR', 'SMR'), cacheMB: num, workloadTB: num }),
  psu: details({ cables: one('Fully modular', 'Semi-modular', 'Fixed'), eps: num, sata: num, molex: num, cybeneticsEfficiency: text, cybeneticsNoise: text, fanless: bool, weightG: num }),
  cooler: details({ fanRpm: range, noiseDb: range, weightG: num, screen: bool }),
  fan: details({ rpm: range, noiseDb: range, pressureMmH2O: num, pwm: bool, plug: text, lightPlug: text, reverse: bool, weightG: num }),
  case: details({ type: text, sidePanel: text, usb: lines, weightKg: num, volumeL: num, shroud: bool, hiddenConnectorBoards: bool }),
};
export const RULES: Record<string, Record<string, Rule>> = {
  cpu: { socket: SOCKET, cores: num, threads: num, baseGHz: num, boostGHz: num, basePowerW: num, maxPowerW: num, memoryTypes: list(MEMORY), integratedGraphics: orNull(text), bench: bench('gaming', 'singleCore', 'multiCore', 'blender') },
  gpu: { chip: text, vramGB: num, lengthMm: num, slots: num, fans: num, powerW: num, connectors: plugs, color: text },
  motherboard: { socket: SOCKET, chipset: text, formFactor: BOARD, memoryType: MEMORY, memorySlots: num, maxMemoryGB: num, m2Slots: count, sataPorts: count, color: text, cpuPower: maybe(group({ level: one('basic', 'full'), source: url })) },
  ram: { memoryType: MEMORY, speedMTs: num, casLatency: num, sticks: num, gbPerStick: num, rgb: bool, color: text },
  storage: { kind: one('NVMe SSD', 'SATA SSD', 'HDD'), formFactor: one('M.2', '2.5-inch', '3.5-inch'), interface: text, capacityGB: num, readMBs: orNull(num) },
  psu: { wattageW: num, formFactor: PSU_SIZE, lengthMm: num, efficiency: text, modular: bool, connectors: plugs, color: text },
  cooler: { kind: one('Air', 'Liquid'), radiatorMm: orNull(num), heightMm: orNull(num), fanSizeMm: num, fans: count, sockets: list(SOCKET), ratedW: orNull(num), ratedSource: orNull(url), rgb: bool, color: text },
  fan: { sizeMm: num, perPack: num, airflowCFM: orNull(num), rgb: bool, color: text },
  case: { motherboards: list(BOARD), depthMm: num, widthMm: num, heightMm: num, maxGpuLengthMm: num, maxCoolerHeightMm: orNull(num), maxPsuLengthMm: orNull(num), psuFormFactors: list(PSU_SIZE), expansionSlots: orNull(num), bays35: count, bays25: count, fanMounts: counts, includedFans: counts, fanSides: maybe(fanSides), radiators, withRadiator: maybe(group({ maxGpuLengthMm: num, bays25: count })), front: one('wood', 'mesh', 'glass', 'sff', 'open'), psuPosition: one('bottom', 'behind', 'front', 'sandwich'), color: text },
};

const CHIP: Record<string, Rule> = { details: DETAILS['gpu-chips']!, chip: text, vramGB: num, vramType: text, powerW: num, ...price, bench: bench('fps1080', 'fps1440', 'fps2160', 'blender', 'premiere', 'aiTokens') };

export function checkPart(category: string, part: Record<string, unknown>): string[] {
  // A card may leave its price out. It then shows the price of its chip.
  const ownPrice = category !== 'gpu' || Object.keys(price).some((k) => k in part);
  const rules = category === 'gpu-chips' ? CHIP : { ...base, ...(ownPrice ? {} : Object.fromEntries(Object.keys(price).map((k) => [k, maybe(price[k]!)]))), ...RULES[category]!, details: DETAILS[category]! };
  const errors: string[] = [];
  for (const [field, rule] of Object.entries(rules)) {
    const v = part[field];
    const e = v === undefined ? (rule(undefined) ? 'is missing' : null) : rule(v);
    if (e) errors.push(`"${field}" ${e}`);
  }
  for (const field of Object.keys(part)) if (!(field in rules)) errors.push(`"${field}" is not a known field. Check the spelling`);
  if (category === 'cooler') {
    if (part.kind === 'Air' && part.heightMm === null) errors.push('"heightMm" is needed for an air cooler');
    if (part.kind === 'Liquid' && part.radiatorMm === null) errors.push('"radiatorMm" is needed for a liquid cooler');
    if (part.ratedW !== null && part.ratedSource === null) errors.push('"ratedSource" needs a link when "ratedW" is given');
  }
  const b = part.bench as Record<string, unknown> | undefined;
  if (b?.sources && typeof b.sources === 'object') {
    for (const [k, v] of Object.entries(b)) {
      if (k === 'sources' || k === 'note' || v === null) continue;
      const src = (b.sources as Record<string, unknown>)[k];
      if (url(src)) errors.push(`"bench" → "${k}" needs a link to where the figure was published, in "sources"`);
    }
  }
  return errors;
}

export function checkAll(dir: string): string[] {
  const errors: string[] = [];
  const read = (file: string): unknown => {
    try {
      return JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    } catch (e) {
      errors.push(`${file}: could not be read. ${(e as Error).message}. Look for a missing comma, quote or bracket near there.`);
      return null;
    }
  };
  for (const category of Object.keys(RULES)) {
    const parts = read(`${category}.json`);
    if (parts === null) continue;
    if (!Array.isArray(parts)) { errors.push(`${category}.json: must be a list in [ ]`); continue; }
    const seen = new Set<unknown>();
    parts.forEach((p, i) => {
      const label = `${category}.json, item ${i + 1}${p?.name ? ` (${p.name})` : ''}`;
      for (const e of checkPart(category, p ?? {})) errors.push(`${label}: ${e}`);
      if (seen.has(p?.id)) errors.push(`${label}: the id "${p.id}" is used twice`);
      seen.add(p?.id);
    });
  }
  const chips = read('gpu-chips.json');
  if (Array.isArray(chips)) {
    const known = new Set<string>();
    chips.forEach((c, i) => {
      const key = `${c?.chip} ${c?.vramGB}`;
      for (const e of checkPart('gpu-chips', c ?? {})) errors.push(`gpu-chips.json, item ${i + 1} (${c?.chip}): ${e}`);
      if (known.has(key)) errors.push(`gpu-chips.json, item ${i + 1}: ${key} GB is listed twice`);
      known.add(key);
    });
    const cards = read('gpu.json');
    if (Array.isArray(cards)) for (const c of cards) if (!known.has(`${c?.chip} ${c?.vramGB}`)) errors.push(`gpu.json (${c?.name}): add ${c?.chip} with ${c?.vramGB} GB to gpu-chips.json first, or check the spelling`);
  } else if (chips !== null) errors.push('gpu-chips.json: must be a list in [ ]');
  const s = read('settings.json') as Record<string, unknown> | null;
  if (s) for (const [k, r] of [['myrPerUsd', num], ['myrRateDate', date], ['myrRateSource', url]] as const) {
    const e = r(s[k]);
    if (e) errors.push(`settings.json: "${k}" ${e}`);
  }
  return errors;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const errors = checkAll(path.join(import.meta.dirname, '..', 'data'));
  if (errors.length) {
    console.error(`Found ${errors.length} problem${errors.length > 1 ? 's' : ''} in the parts files:\n`);
    for (const e of errors) console.error(`  ${e}`);
    process.exit(1);
  }
  console.log('Parts files are fine.');
}
