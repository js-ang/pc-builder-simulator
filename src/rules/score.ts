import { list, t } from '../i18n.ts';
import type { Build, Category, Issue, Settings } from '../types.ts';

export interface TaskResult {
  id: string;
  group: string;
  label: string;
  /** 0 to 100, where 100 matches the fastest parts at launch. null when a benchmark is missing. */
  rating: number | null;
  /** What the rating means, in words. */
  verdict: string;
  /** A measured or calculated figure to show, such as "142 fps". */
  figure?: string;
  /** Why the rating is lower than the main parts allow. */
  heldBack?: string;
}

export type ScoreResult =
  | { state: 'incomplete'; missing: Category[] }
  | { state: 'conflict'; errors: number }
  | { state: 'no-benchmark'; missing: string[]; tasks: TaskResult[] }
  | { state: 'ready'; overall: number; tasks: TaskResult[] };

const NEEDED: Category[] = ['case', 'cpu', 'motherboard', 'ram', 'gpu', 'storage', 'cooler', 'psu'];

/** Weighted average that is null as soon as one figure is missing. */
function mix(...items: [number | null, number][]): number | null {
  let sum = 0;
  let weights = 0;
  for (const [value, weight] of items) {
    if (value === null) return null;
    sum += value * weight;
    weights += weight;
  }
  return sum / weights;
}
const pct = (v: number | null, ref: number) => (v === null ? null : (v / ref) * 100);

/** Memory each task is comfortable with. Below it, the rating drops 15% per halving. */
const MEMORY_GB: Record<string, number> = { gaming: 16, streaming: 16, video: 32, render: 32, cad: 32, office: 8, coding: 16, ai: 16 };
const HARD_DRIVE_ONLY = 0.8;

export function fpsVerdict(fps: number): string {
  if (fps < 30) return t('Not playable', '无法游玩');
  if (fps < 60) return t('Playable', '能玩');
  if (fps < 100) return t('Smooth', '流畅');
  return t('Very smooth', '非常流畅');
}
export function ratingVerdict(r: number): string {
  if (r < 20) return t('Slow', '慢');
  if (r < 40) return t('Fair', '一般');
  if (r < 60) return t('Good', '好');
  if (r < 80) return t('Very good', '很好');
  return t('Excellent', '优秀');
}

export function scoreBuild(b: Build, issues: Issue[], s: Settings): ScoreResult {
  const missing = NEEDED.filter((c) => {
    const v = b[c];
    return Array.isArray(v) ? v.length === 0 : !v;
  });
  const errors = issues.filter((i) => i.level === 'error').length;
  if (errors) return { state: 'conflict', errors };
  if (missing.length) return { state: 'incomplete', missing };

  const ref = s.reference;
  const cpu = b.cpu!.bench;
  const gpu = b.gpu!.bench;
  const ramGB = b.ram!.part.sticks * b.ram!.part.gbPerStick * b.ram!.qty;
  const hddOnly = b.storage.every((d) => d.part.kind === 'HDD');
  const memory = (task: string) => {
    const want = MEMORY_GB[task]!;
    return ramGB >= want ? 1 : Math.pow(0.85, Math.log2(want / ramGB));
  };

  const tasks: TaskResult[] = [];
  const rate = (id: string, key: string, group: TaskResult['group'], label: string, raw: number | null, opt: { disk?: boolean; figure?: string; verdict?: string } = {}) => {
    const mem = memory(key);
    const disk = opt.disk && hddOnly ? HARD_DRIVE_ONLY : 1;
    const rating = raw === null ? null : raw * mem * disk;
    const why = [mem < 1 ? t(`${ramGB} GB of memory`, `内存只有 ${ramGB} GB`) : '', disk < 1 ? t('having only a hard drive', '只有机械硬盘') : ''].filter(Boolean);
    tasks.push({
      id, group, label, rating,
      verdict: rating === null ? t('No benchmark yet', '暂无测试成绩') : opt.verdict ?? ratingVerdict(rating),
      ...(opt.figure && rating !== null ? { figure: opt.figure } : {}),
      ...(why.length && rating !== null ? { heldBack: t(`Held back by ${why.join(' and ')}`, `受限于${why.join('，且')}`) } : {}),
    });
    return rating;
  };

  // Gaming: the slower of the graphics card and the processor sets the frame rate.
  const cap = cpu.gaming === null ? null : (cpu.gaming / 100) * ref.cpuFpsAt100;
  const game = (id: string, label: string, gpuFps: number | null, best: number) => {
    const fps = gpuFps === null || cap === null ? null : Math.min(gpuFps, cap) * memory('gaming');
    const raw = fps === null ? null : (fps / memory('gaming') / best) * 100;
    const r = rate(id, 'gaming', t('Gaming', '游戏'), label, raw, fps === null ? {} : { figure: `${Math.round(fps)} fps`, verdict: fpsVerdict(fps) });
    const last = tasks.at(-1)!;
    if (gpuFps !== null && cap !== null && cap < gpuFps * 0.95 && !last.heldBack) last.heldBack = t(`Processor limits the card's ${Math.round(gpuFps)} fps`, `处理器限制了显卡的 ${Math.round(gpuFps)} fps`);
    return r;
  };
  const g1 = game('g1080', '1080p', gpu.fps1080, ref.fps1080);
  const g2 = game('g1440', '1440p', gpu.fps1440, ref.fps1440);
  const g4 = game('g2160', '4K', gpu.fps2160, ref.fps2160);

  const creative = t('Creative work', '创作'), everyday = t('Everyday and AI', '日常和 AI');
  const gpuBlender = pct(gpu.blender, ref.gpuBlender);
  const cpuBlender = pct(cpu.blender, ref.cpuBlender);
  rate('video', 'video', creative, t('Video editing', '视频剪辑'), mix([pct(gpu.premiere, ref.premiere), 0.6], [cpu.multiCore, 0.4]), { disk: true });
  rate('stream', 'streaming', creative, t('Game streaming', '游戏直播'), mix([g1 === null ? null : g1 / memory('gaming'), 0.7], [cpu.multiCore, 0.3]));
  rate('render', 'render', creative, t('3D rendering', '3D 渲染'), mix([gpuBlender, 0.7], [cpuBlender, 0.3]));
  rate('cad', 'cad', creative, t('CAD', 'CAD 制图'), mix([cpu.singleCore, 0.65], [pct(gpu.fps1440, ref.fps1440), 0.35]), { disk: true });
  rate('office', 'office', everyday, t('Office work', '办公'), mix([cpu.singleCore, 0.8], [cpu.multiCore, 0.2]), { disk: true });
  rate('coding', 'coding', everyday, t('Coding', '编程'), mix([cpu.singleCore, 0.4], [cpu.multiCore, 0.6]), { disk: true });
  rate('ai', 'ai', everyday, t('Local AI', '本地 AI'), pct(gpu.aiTokens, ref.aiTokens),
    gpu.aiTokens === null ? {} : { figure: `${Math.round(gpu.aiTokens)} tokens/s` });

  const overall = mix([mix([g1, 1], [g2, 1], [g4, 1]), 0.5], [cpu.multiCore, 0.2], [cpu.singleCore, 0.15], [gpuBlender, 0.15]);
  if (overall === null) {
    const none: string[] = [];
    const need = (name: string, results: [string, boolean][]) => {
      const kinds = results.filter(([, known]) => !known).map(([kind]) => kind);
      if (kinds.length) none.push(t(`${kinds.join(' or ')} result for the ${name}`, `${name} 的${list(kinds)}成绩`));
    };
    need(b.cpu!.name, [[t('gaming', '游戏'), cpu.gaming !== null], [t('single-core', '单核'), cpu.singleCore !== null], [t('multi-core', '多核'), cpu.multiCore !== null]]);
    need(b.gpu!.name, [[t('gaming', '游戏'), ![gpu.fps1080, gpu.fps1440, gpu.fps2160].includes(null)], [t('rendering', '渲染'), gpu.blender !== null]]);
    return { state: 'no-benchmark', missing: none, tasks };
  }
  return { state: 'ready', overall: Math.round(overall), tasks };
}

/** Parts in the build with their total price in US dollars. */
export function totalUSD(b: Build): number {
  let sum = 0;
  for (const c of ['cpu', 'motherboard', 'gpu', 'cooler', 'psu', 'case'] as const) sum += b[c]?.priceUSD ?? 0;
  if (b.ram) sum += b.ram.part.priceUSD * b.ram.qty;
  for (const p of [...b.storage, ...b.fan]) sum += p.part.priceUSD * p.qty;
  return sum;
}
