import { say, t } from './i18n.ts';
import type { AnyPart, Category, Gpu, GpuChip, PartMap, Settings } from './types.ts';
import caseData from '../data/case.json' with { type: 'json' };
import coolerData from '../data/cooler.json' with { type: 'json' };
import cpuData from '../data/cpu.json' with { type: 'json' };
import fanData from '../data/fan.json' with { type: 'json' };
import gpuData from '../data/gpu.json' with { type: 'json' };
import chipData from '../data/gpu-chips.json' with { type: 'json' };
import motherboardData from '../data/motherboard.json' with { type: 'json' };
import psuData from '../data/psu.json' with { type: 'json' };
import ramData from '../data/ram.json' with { type: 'json' };
import settingsData from '../data/settings.json' with { type: 'json' };
import storageData from '../data/storage.json' with { type: 'json' };

// Results belong to the graphics chip, so cards take them from gpu-chips.json. A card without its own price takes the chip's.
const chips = new Map((chipData as unknown as GpuChip[]).map((c) => [`${c.chip} ${c.vramGB}`, c]));
const cards = (gpuData as unknown as Gpu[]).map((card) => {
  const { vramType, bench, priceUSD, priceType, priceDate, priceSource, priceNote, details: chipDetails } = chips.get(`${card.chip} ${card.vramGB}`)!;
  return { ...card, ...(card.priceUSD ? {} : { priceUSD, priceType, priceDate, priceSource, priceNote }), vramType, bench, chipDetails };
});

// scripts/check-data.ts checks the files' shape before every build.
export const PARTS = {
  case: caseData, cpu: cpuData, motherboard: motherboardData, ram: ramData, gpu: cards,
  storage: storageData, cooler: coolerData, psu: psuData, fan: fanData,
} as unknown as { [C in Category]: PartMap[C][] };

export const settings: Settings = settingsData;

export const CATEGORIES: { id: Category; label: string; one: string }[] = [
  { id: 'case', label: 'Case', one: 'a case' },
  { id: 'cpu', label: 'Processor', one: 'a processor' },
  { id: 'motherboard', label: 'Motherboard', one: 'a motherboard' },
  { id: 'ram', label: 'Memory', one: 'memory' },
  { id: 'gpu', label: 'Graphics card', one: 'a graphics card' },
  { id: 'storage', label: 'Storage', one: 'storage' },
  { id: 'cooler', label: 'Cooler', one: 'a cooler' },
  { id: 'psu', label: 'Power supply', one: 'a power supply' },
  { id: 'fan', label: 'Case fans', one: 'case fans' },
];

/** The part's name in a sentence, such as "a case". Chinese needs no article. */
export const oneOf = (c: Category): string => { const x = CATEGORIES.find((k) => k.id === c)!; return t(x.one, say(x.label)); };

export const partById = (c: Category, id: string): AnyPart | undefined => PARTS[c].find((p) => p.id === id);
