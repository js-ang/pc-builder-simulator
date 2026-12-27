import '@fontsource-variable/saira/wdth.css';
import './style.css';
import { oneOf, partById, settings } from './data.ts';
import { type Lang, lang, setLang, t } from './i18n.ts';
import { checkBuild, estimatedPowerW } from './rules/compat.ts';
import { scoreBuild, totalUSD } from './rules/score.ts';
import { assemble, markConflicts, single } from './three/assemble.ts';
import { Stage } from './three/stage.ts';
import type { AnyPart, Build, Category, Fan, Pick, Storage } from './types.ts';
import { h } from './ui/dom.ts';
import { type Chosen, createLists } from './ui/lists.ts';
import { type Summary, buildSummary, buildTotal, methodDialog, partFacts } from './ui/results.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const MAX_QTY = 8;
const build: Build = { storage: [], fan: [] };
let viewing: { category: Category; part: AnyPart } | null = null;

const chosen = (): Chosen => {
  const one = (p?: AnyPart) => (p ? [{ part: p, qty: 1 }] : []);
  return { cpu: one(build.cpu), motherboard: one(build.motherboard), gpu: one(build.gpu), cooler: one(build.cooler), psu: one(build.psu), case: one(build.case), ram: build.ram ? [build.ram] : [], storage: build.storage, fan: build.fan };
};

function choose(c: Category, part: AnyPart): void {
  if (c === 'storage' || c === 'fan') {
    const list = build[c] as Pick<AnyPart>[];
    if (!list.some((p) => p.part.id === part.id)) list.push({ part, qty: 1 });
  } else if (c === 'ram') {
    if (build.ram?.part.id !== part.id) build.ram = { part: part as never, qty: 1 };
  } else (build as unknown as Record<string, unknown>)[c] = part;
  changed();
}
function remove(c: Category, part: AnyPart): void {
  if (c === 'storage') build.storage = build.storage.filter((p: Pick<Storage>) => p.part.id !== part.id);
  else if (c === 'fan') build.fan = build.fan.filter((p: Pick<Fan>) => p.part.id !== part.id);
  else delete build[c];
  changed();
}
function quantity(c: Category, part: AnyPart, by: number): void {
  const entry = chosen()[c].find((p) => p.part.id === part.id);
  if (!entry) return;
  if (entry.qty + by < 1) return remove(c, part);
  entry.qty = Math.min(MAX_QTY, entry.qty + by);
  changed();
}

const actions = { choose, remove, quantity, inspect };
let lists = createLists($('lists'), actions);
let dialog = methodDialog();
document.body.append(dialog);

const stageHost = $('stage');
let stage: Stage | null = null;
try {
  stage = new Stage(stageHost);
} catch {
  stageHost.append(h('p', { class: 'no-3d', id: 'no-3d' }));
}

const tip = $('tip');
if (stage) {
  stage.onPick = ({ category, partId }) => {
    if (viewing) return;
    const part = partId && partById(category, partId);
    if (part) inspect(category, part);
    else lists.open(category);
  };
  stage.onHover = (hit, x, y) => {
    tip.hidden = !hit || !!viewing;
    if (!hit || viewing) return;
    const part = hit.partId && partById(hit.category, hit.partId);
    tip.textContent = part ? part.name : t(`Choose ${oneOf(hit.category)}`, `选择${oneOf(hit.category)}`);
    tip.style.transform = `translate(${Math.round(x + 14)}px, ${Math.round(y + 16)}px)`;
  };
}

function inspect(category: Category, part: AnyPart): void {
  viewing = { category, part };
  tip.hidden = true;
  lists.open(category);
  stage?.show(single(category, part), 'part');
  render();
  $('results').scrollTop = 0;
}
function back(): void {
  viewing = null;
  draw(false);
  render();
}

function draw(keepView: boolean): void {
  if (!stage || viewing) return;
  const pc = assemble(build);
  markConflicts(pc, new Set(checkBuild(build).filter((i) => i.level === 'error').flatMap((i) => i.parts)));
  stage.show(pc, 'pc', keepView);
}

function render(): void {
  const issues = checkBuild(build);
  const summary: Summary = {
    issues, score: scoreBuild(build, issues, settings), total: totalUSD(build), powerW: estimatedPowerW(build), supplyW: build.psu?.wattageW ?? null, onMethod: () => dialog.showModal(),
  };
  lists.update(chosen(), issues);
  if (viewing) {
    const { category, part } = viewing;
    const has = chosen()[category].some((p) => p.part.id === part.id);
    $('results').replaceChildren(...partFacts(category, part, { chosen: has, back, toggle: () => (has ? remove(category, part) : choose(category, part)) }));
  } else $('results').replaceChildren(...buildSummary(summary));
  $('total').replaceChildren(...buildTotal(summary));
  $('back').hidden = !viewing;
  $('hint').textContent = viewing ? t('Drag to turn, scroll to zoom', '拖动旋转，滚动缩放') : t('Drag to turn, scroll to zoom, click a part to look at it closely', '拖动旋转，滚动缩放，点击部件可近看');
  const errors = issues.filter((i) => i.level === 'error');
  const spoken = errors.map((i) => i.title).join(t('. ', '。'));
  if ($('announce').textContent !== spoken) $('announce').textContent = spoken;
}
let shownCase: string | undefined = '';
function changed(): void {
  // Reframe only when the case changes, because that changes the overall size.
  draw(shownCase === build.case?.id);
  shownCase = build.case?.id;
  render();
}

/** The texts that are always on the page. Everything else is written by the lists and render(). */
function labels(): void {
  const name = t('PC builder simulator', '电脑装机模拟器');
  document.documentElement.lang = lang() === 'zh' ? 'zh-CN' : 'en';
  document.title = $('title').textContent = name;
  $('back').textContent = t('Back to the PC', '返回整机');
  $('parts').ariaLabel = t('Parts', '部件');
  $('stage').ariaLabel = t('3D view', '3D 画面');
  $('side').ariaLabel = t('Results', '结果');
  $('languages').ariaLabel = t('Language', '语言');
  for (const b of $('languages').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.value === lang()));
  const broken = document.getElementById('no-3d');
  if (broken) broken.textContent = t('This browser could not start 3D graphics. Turn on hardware acceleration in its settings, or try another browser. The lists and score still work.', '这个浏览器无法启动 3D 画面。请在设置中打开硬件加速，或换一个浏览器。列表和评分仍可使用。');
}
function speak(l: Lang): void {
  if (l === lang()) return;
  setLang(l);
  // The build, the part being viewed and the search stay as they are.
  const saved = lists.save(), at = $('parts').scrollTop;
  $('lists').replaceChildren();
  lists = createLists($('lists'), actions);
  const old = dialog;
  dialog = methodDialog();
  old.replaceWith(dialog);
  labels();
  render();
  lists.restore(saved);
  $('parts').scrollTop = at;
}
for (const b of $('languages').querySelectorAll('button')) b.addEventListener('click', () => speak(b.value as Lang));
labels();

$('back').addEventListener('click', back);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && viewing && !dialog.open) back(); });
document.fonts.load('600 20px "Saira Variable"').finally(() => { changed(); lists.open('case', true, false); });
if (import.meta.env.DEV) Object.assign(window, { app: { build, stage, choose, remove, quantity, inspect, back, partById } });
