import '@fontsource-variable/saira/wdth.css';
import './style.css';
import { CATEGORIES, partById, settings } from './data.ts';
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

const lists = createLists($('lists'), { choose, remove, quantity, inspect });
const dialog = methodDialog();
document.body.append(dialog);

const stageHost = $('stage');
let stage: Stage | null = null;
try {
  stage = new Stage(stageHost);
} catch {
  stageHost.append(h('p', { class: 'no-3d' }, 'This browser could not start 3D graphics. Turn on hardware acceleration in its settings, or try another browser. The lists and score still work.'));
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
    tip.textContent = part ? part.name : `Choose ${CATEGORIES.find((c) => c.id === hit.category)!.one}`;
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
  $('hint').textContent = viewing ? 'Drag to turn, scroll to zoom' : 'Drag to turn, scroll to zoom, click a part to look at it closely';
  const errors = issues.filter((i) => i.level === 'error');
  const spoken = errors.map((i) => i.title).join('. ');
  if ($('announce').textContent !== spoken) $('announce').textContent = spoken;
}
let shownCase: string | undefined = '';
function changed(): void {
  // Reframe only when the case changes, because that changes the overall size.
  draw(shownCase === build.case?.id);
  shownCase = build.case?.id;
  render();
}

$('back').addEventListener('click', back);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && viewing && !dialog.open) back(); });
document.fonts.load('600 20px "Saira Variable"').finally(() => { changed(); lists.open('case', true, false); });
if (import.meta.env.DEV) Object.assign(window, { app: { build, stage, choose, remove, quantity, inspect, back, partById } });
