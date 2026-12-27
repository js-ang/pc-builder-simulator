export type Category = 'cpu' | 'motherboard' | 'ram' | 'gpu' | 'storage' | 'cooler' | 'psu' | 'case' | 'fan';

export interface PartBase {
  id: string;
  name: string;
  brand: string;
  /** Product line, such as "TUF Gaming". */
  line?: string;
  year: number | null;
  priceUSD: number;
  /** street = current shop price, older = undated listing, launch = price at release */
  priceType: 'street' | 'older' | 'launch';
  priceDate: string;
  priceSource: string;
  priceNote?: string;
  /** Record id in the OpenDB parts database, when the specs came from there. */
  specsId?: string | null;
  /** Shown under the specifications, for example when a value is not the maker's own. */
  specNote?: string;
}

/** Extra facts for the details panel. Every value is optional: a missing one shows as "Not listed". */
export interface CpuDetails { architecture?: string; process?: string; maxMemoryMTs?: Record<string, number>; pcie?: string; l1?: string; l2MB?: number; l3MB?: number; pCores?: number; eCores?: number; eBaseGHz?: number; eBoostGHz?: number; graphicsMHz?: number; maxMemoryGB?: number; memoryChannels?: number }
export interface ChipDetails { architecture?: string; process?: string; cores?: number; rtCores?: number; aiCores?: number; textureUnits?: number; renderOutputs?: number; cacheMB?: number; boostMHz?: number; memoryGbps?: number; busBits?: number; bandwidthGBs?: number; pcie?: string }
export interface GpuDetails { boostMHz?: number; baseMHz?: number; outputs?: string[]; weightG?: number }
export interface MotherboardDetails { pcieSlots?: string[]; m2?: string[]; ethernet?: string[]; wifi?: string; bluetooth?: string; audio?: string; usbHeaders?: string[]; fanHeaders?: number; argbHeaders?: number; biosFlashback?: boolean; rearPorts?: string[] }
export interface RamDetails { timings?: string; voltageV?: number; standardSpeed?: boolean; profiles?: string[]; heightMm?: number }
export interface StorageDetails { nand?: string; nandMaker?: string; nandLayers?: number; controller?: string; dram?: string; dramMB?: number; slcCacheGB?: number; writeMBs?: number; iopsRead?: number; iopsWrite?: number; iopsMeasured?: boolean; iopsMeasuredOnGB?: number; tbw?: number; warrantyYears?: number; rpm?: number; recording?: 'CMR' | 'SMR'; cacheMB?: number; workloadTB?: number }
export interface PsuDetails { cables?: 'Fully modular' | 'Semi-modular' | 'Fixed'; eps?: number; sata?: number; molex?: number; cybeneticsEfficiency?: string; cybeneticsNoise?: string; fanless?: boolean; weightG?: number }
export interface CoolerDetails { fanRpm?: number[]; noiseDb?: number[]; weightG?: number; screen?: boolean }
export interface FanDetails { rpm?: number[]; noiseDb?: number[]; pressureMmH2O?: number; pwm?: boolean; plug?: string; lightPlug?: string; reverse?: boolean; weightG?: number }
export interface CaseDetails { type?: string; sidePanel?: string; usb?: string[]; weightKg?: number; volumeL?: number; shroud?: boolean; hiddenConnectorBoards?: boolean }

export interface Cpu extends PartBase {
  details?: CpuDetails;
  socket: string;
  cores: number;
  threads: number;
  baseGHz: number;
  boostGHz: number;
  basePowerW: number;
  maxPowerW: number;
  memoryTypes: string[];
  integratedGraphics: string | null;
  bench: {
    gaming: number | null;
    singleCore: number | null;
    multiCore: number | null;
    blender: number | null;
    sources: Record<string, string | null>;
    note: string | null;
  };
}

export interface Gpu extends PartBase {
  details?: GpuDetails;
  /** Filled in from gpu-chips.json. */
  chipDetails?: ChipDetails;
  chip: string;
  vramGB: number;
  vramType: string;
  lengthMm: number;
  slots: number;
  fans: number;
  powerW: number;
  connectors: { pcie8: number; pcie16: number; pcie6?: number };
  color: string;
  bench: {
    fps1080: number | null;
    fps1440: number | null;
    fps2160: number | null;
    blender: number | null;
    premiere: number | null;
    aiTokens: number | null;
    sources: Record<string, string | null>;
    note: string | null;
  };
}

/** One line of gpu-chips.json: what all cards with this chip share. */
export type GpuChip = { [K in 'chip' | 'vramGB' | 'vramType' | 'powerW' | 'priceUSD' | 'priceType' | 'priceDate' | 'priceSource' | 'priceNote' | 'bench']: Gpu[K] } & { details?: ChipDetails };

export type BoardSize = 'E-ATX' | 'ATX' | 'Micro-ATX' | 'Mini-ITX';

export interface Motherboard extends PartBase {
  details?: MotherboardDetails;
  socket: string;
  chipset: string;
  formFactor: BoardSize;
  memoryType: string;
  memorySlots: number;
  maxMemoryGB: number;
  m2Slots: number;
  sataPorts: number;
  color: string;
  /** Optional: how well a review says the board, or the one it follows, powers strong processors. */
  cpuPower?: { level: 'basic' | 'full'; source: string };
}

export interface Ram extends PartBase {
  details?: RamDetails;
  memoryType: string;
  speedMTs: number;
  casLatency: number;
  sticks: number;
  gbPerStick: number;
  rgb: boolean;
  color: string;
}

export interface Storage extends PartBase {
  details?: StorageDetails;
  kind: 'NVMe SSD' | 'SATA SSD' | 'HDD';
  formFactor: 'M.2' | '2.5-inch' | '3.5-inch';
  interface: string;
  capacityGB: number;
  readMBs: number | null;
}

export interface Psu extends PartBase {
  details?: PsuDetails;
  wattageW: number;
  formFactor: string;
  lengthMm: number;
  efficiency: string;
  modular: boolean;
  connectors: { pcie8: number; pcie16: number };
  color: string;
}

export interface Cooler extends PartBase {
  details?: CoolerDetails;
  kind: 'Air' | 'Liquid';
  radiatorMm: number | null;
  heightMm: number | null;
  fanSizeMm: number;
  fans: number;
  sockets: string[];
  /** Heat rating published by the maker. null when the maker gives none. */
  ratedW: number | null;
  ratedSource: string | null;
  rgb: boolean;
  color: string;
}

export interface Fan extends PartBase {
  details?: FanDetails;
  sizeMm: number;
  perPack: number;
  airflowCFM: number | null;
  rgb: boolean;
  color: string;
}

export type Mount = 'front' | 'top' | 'side' | 'bottom' | 'rear';

/** "shroud" is the cover over the power supply, "chamber" the space behind the board in dual-chamber cases. */
export type FanSide = Mount | 'shroud' | 'chamber';

export interface PcCase extends PartBase {
  details?: CaseDetails;
  motherboards: BoardSize[];
  depthMm: number;
  widthMm: number;
  heightMm: number;
  maxGpuLengthMm: number;
  /** null when the maker gives no limit. */
  maxCoolerHeightMm: number | null;
  maxPsuLengthMm: number | null;
  psuFormFactors: string[];
  expansionSlots: number | null;
  bays35: number;
  bays25: number;
  fanMounts: Record<string, number>;
  includedFans: Record<string, number>;
  /** Optional: what each side holds, as fan size to count. Needed when a case mixes sizes. */
  fanSides?: Partial<Record<FanSide, Record<string, number>>>;
  radiators: Partial<Record<Mount, number[]>>;
  /** Optional: tighter limits for the other parts once a radiator is fitted. */
  withRadiator?: { maxGpuLengthMm: number; bays25: number };
  front: 'wood' | 'mesh' | 'glass' | 'sff' | 'open';
  psuPosition: 'bottom' | 'behind' | 'front' | 'sandwich';
  color: string;
}

export interface PartMap {
  cpu: Cpu;
  motherboard: Motherboard;
  ram: Ram;
  gpu: Gpu;
  storage: Storage;
  cooler: Cooler;
  psu: Psu;
  case: PcCase;
  fan: Fan;
}
export type AnyPart = PartMap[Category];

export interface Pick<T> { part: T; qty: number }

/** The parts the user has chosen. Storage and fans can hold several different models. */
export interface Build {
  cpu?: Cpu;
  motherboard?: Motherboard;
  ram?: Pick<Ram>;
  gpu?: Gpu;
  storage: Pick<Storage>[];
  cooler?: Cooler;
  psu?: Psu;
  case?: PcCase;
  fan: Pick<Fan>[];
}

export interface Issue {
  /** error = will not work together. warning = works, with a catch. note = could not be checked. */
  level: 'error' | 'warning';
  code: string;
  parts: Category[];
  title: string;
  fix: string;
}

export interface Settings {
  myrPerUsd: number;
  myrRateDate: string;
  myrRateSource: string;
  reference: {
    note: string;
    date: string;
    fps1080: number;
    fps1440: number;
    fps2160: number;
    cpuFpsAt100: number;
    gpuBlender: number;
    cpuBlender: number;
    premiere: number;
    aiTokens: number;
  };
}
