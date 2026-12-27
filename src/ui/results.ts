// Right side: problems, score, tasks and price. Or the facts about one part.
import { CATEGORIES, settings } from '../data.ts';
import type { ScoreResult, TaskResult } from '../rules/score.ts';
import type { AnyPart, Category, Issue } from '../types.ts';
import { benchmarks, day, myr, priceBasis, specs, usd } from './describe.ts';
import { h } from './dom.ts';

const oneOf = (c: Category) => CATEGORIES.find((x) => x.id === c)!.one;
const LEVEL = { error: 'Does not fit', warning: 'Check this', note: 'Not checked' } as const;

function issueList(issues: Issue[]): HTMLElement | null {
  if (!issues.length) return null;
  return h('ul', { class: 'issues' }, ...issues.map((i) =>
    h('li', { class: `issue ${i.level}` }, h('span', { class: 'issue-level' }, LEVEL[i.level]), h('strong', null, i.title), h('p', null, i.fix))));
}

function meter(rating: number | null, label: string): HTMLElement {
  const v = rating === null ? 0 : Math.max(1.5, Math.min(100, rating));
  return h('div', { class: 'meter', role: 'img', 'aria-label': rating === null ? `${label}: no benchmark yet` : `${label}: ${Math.round(rating)} out of 100` }, h('i', { style: `width:${v}%` }));
}

function taskRow(t: TaskResult): HTMLElement {
  return h('li', { class: `task${t.rating === null ? ' none' : ''}` },
    h('span', { class: 'task-name' }, t.label), h('span', { class: 'task-verdict' }, t.verdict), h('span', { class: 'task-figure' }, t.figure ?? (t.rating === null ? '' : String(Math.round(t.rating)))),
    meter(t.rating, t.label), t.heldBack ? h('p', { class: 'task-why' }, t.heldBack) : null);
}

export interface Summary { issues: Issue[]; score: ScoreResult; total: number; powerW: number; supplyW: number | null; onMethod: () => void }

export function buildSummary(s: Summary): HTMLElement[] {
  const { score } = s;
  const out: (HTMLElement | null)[] = [];
  const top = (value: string, title: string, text: string, state: string) =>
    h('section', { class: `score ${state}` }, h('h2', null, 'Overall performance'), value ? h('p', { class: 'score-value' }, value) : null, h('p', { class: 'score-title' }, title), text ? h('p', { class: 'score-text' }, text) : null);

  if (score.state === 'conflict') {
    out.push(top('', `${score.errors} ${score.errors === 1 ? 'conflict' : 'conflicts'} to fix`, 'The score appears once every part fits.', 'blocked'), issueList(s.issues));
  } else if (score.state === 'incomplete') {
    const names = score.missing.map(oneOf);
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]!;
    out.push(top('', score.missing.length === 8 ? 'Start with any part' : 'Not finished yet', `Still needed: ${list}.`, 'waiting'), issueList(s.issues));
  } else {
    if (score.state === 'ready') {
      const word = score.overall < 25 ? 'Basic PC' : score.overall < 45 ? 'Solid everyday PC' : score.overall < 65 ? 'Fast PC' : score.overall < 85 ? 'High-end PC' : 'Among the fastest';
      out.push(top(String(score.overall), word, `100 matches the fastest parts on sale in ${new Date(settings.reference.date).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}.`, 'ready'));
    } else out.push(top('', 'No benchmark yet', `There is no published ${score.missing.join(', and no ')}, so there is no overall score.`, 'waiting'));
    out.push(issueList(s.issues));
    const groups = [...new Set(score.tasks.map((t) => t.group))];
    out.push(h('section', { class: 'tasks' }, h('h2', null, 'What it can do'), ...groups.flatMap((g) => [
      h('h3', null, g), h('ul', null, ...score.tasks.filter((t) => t.group === g).map(taskRow))])));
  }
  out.push(h('button', { type: 'button', class: 'link method', onclick: s.onMethod }, 'How this is worked out, and sources'));
  return out.filter((x): x is HTMLElement => !!x);
}

export function buildTotal(s: Summary): HTMLElement[] {
  return [
    h('div', { class: 'total-row' }, h('span', null, 'Total price'), h('strong', null, usd(s.total))),
    h('div', { class: 'total-row sub' }, h('span', null, 'In ringgit'), h('span', null, myr(s.total))),
    ...(s.powerW ? [h('div', { class: 'total-row sub' }, h('span', null, 'Highest power draw'), h('span', null, `about ${s.powerW} W${s.supplyW ? ` of ${s.supplyW} W` : ''}`))] : []),
  ];
}

export interface PartActions { chosen: boolean; toggle: () => void; back: () => void }

export function partFacts(c: Category, p: AnyPart, a: PartActions): HTMLElement[] {
  const marks = benchmarks(c, p);
  const note = 'bench' in p ? p.bench.note : null;
  const link = (url: string, text: string) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, text);
  const site = (url: string) => new URL(url).hostname.replace(/^(www|opendata)\./, '');
  return [
    h('section', { class: 'facts-head' }, h('p', { class: 'facts-kind' }, CATEGORIES.find((x) => x.id === c)!.label), h('h2', null, p.name),
      h('p', { class: 'facts-price' }, usd(p.priceUSD), h('span', null, myr(p.priceUSD))),
      h('p', { class: 'facts-basis' }, `${priceBasis(p)} `, link(p.priceSource, 'Price source')),
      h('div', { class: 'facts-actions' },
        h('button', { type: 'button', class: 'primary', onclick: a.toggle }, a.chosen ? 'Remove from the PC' : 'Add to the PC'),
        h('button', { type: 'button', class: 'plain', onclick: a.back }, 'Back to the PC'))),
    h('section', null, h('h3', null, 'Specifications'), h('dl', { class: 'specs' }, ...specs(c, p).flatMap(([k, v]) => [h('dt', null, k), h('dd', null, v)])), p.specNote ? h('p', { class: 'facts-basis' }, p.specNote) : null),
    ...(marks.length ? [h('section', null, h('h3', null, 'Published benchmarks'), h('dl', { class: 'specs marks' }, ...marks.flatMap((m) => [
      h('dt', null, m.label), h('dd', null, m.value ?? 'No benchmark yet', m.value && m.source ? link(m.source, site(m.source)) : null)])),
      note ? h('p', { class: 'facts-basis' }, note) : null)] : []),
  ];
}

export function methodDialog(): HTMLDialogElement {
  const a = (href: string, text: string) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
  const d = h('dialog', { class: 'method-dialog', 'aria-labelledby': 'method-title' });
  d.append(
    h('h2', { id: 'method-title', tabindex: '-1', autofocus: true }, 'How this is worked out'),
    h('p', null, 'Scores only use published test results. When a part has none, the page says so and gives no estimate.'),
    h('h3', null, 'Overall score'),
    h('p', null, 'Half is gaming, averaged over 1080p, 1440p and 4K. Multi-core work counts 20%, single-core work 15% and graphics rendering 15%. The reference for 100 stays fixed, so newer parts can score higher.'),
    h('h3', null, 'Games'),
    h('p', null, "Frame rates are averages at ultra settings in Tom's Hardware's test games. Your own games will differ. The slower of the graphics card and the processor sets the figure shown."),
    h('h3', null, 'Processors'),
    h('p', null, "Most processor figures are percentages from Tom's Hardware's ranking table. Processors missing from it use another published test, converted to the same scale through processors that both tested. Predicting known processors this way was off by about 2% for gaming, 1% for single-core and 5% for multi-core on average. The note on each processor says which test was used."),
    h('h3', null, 'Other tasks'),
    h('p', null, 'Each task mixes the results that matter for it, for example Premiere Pro and multi-core results for video editing. The weights are this site\'s own choice. Too little memory, or having only a hard drive, lowers a rating. Extra memory, faster memory, faster drives, the case, fans and power supply do not raise it.'),
    h('h3', null, 'Fit checks'),
    h('p', null, 'Sizes, sockets, slots and plugs come from published specifications. Power draw adds the processor and graphics card maximums plus 75 W for everything else. Fan and radiator space is a simplified count, so check the case manual before buying.'),
    h('h3', null, '3D models'),
    h('p', null, 'Models are drawn from the real sizes and show the type of product. They are not exact copies.'),
    h('h3', null, 'Prices'),
    h('p', null, `US shop prices, except where a part says otherwise. Ringgit uses 1 USD = ${settings.myrPerUsd} MYR from ${day(settings.myrRateDate)} (`, a(settings.myrRateSource, 'rate source'), '). Tax and shipping are not included.'),
    h('h3', null, 'Sources'),
    h('ul', null,
      h('li', null, 'Part specifications: ', a('https://github.com/buildcores/buildcores-open-db', 'BuildCores OpenDB'), ', used under ', a('https://creativecommons.org/licenses/by-nc-sa/4.0/', 'CC BY-NC-SA 4.0'), '. A selection was made, some values were corrected and prices, benchmarks and case details were added. The parts files here carry the same licence.'),
      h('li', null, 'Games and processor results: ', a('https://www.tomshardware.com/reviews/gpu-hierarchy,4388.html', "Tom's Hardware graphics cards"), ' and ', a('https://www.tomshardware.com/reviews/cpu-hierarchy,4312.html', 'processors')),
      h('li', null, 'Processors missing from that table: Tom\'s Hardware reviews, ', a('https://www.computerbase.de/artikel/prozessoren/', 'ComputerBase'), ', ', a('https://www.notebookcheck.net/Mobile-Processors-Benchmark-List.2436.0.html', 'Notebookcheck'), ' and 3DNews. Each processor links to its own source.'),
      h('li', null, 'Rendering: ', a('https://opendata.blender.org/', 'Blender Open Data'), ' (CC0), median results in Blender 4.5'),
      h('li', null, 'Premiere Pro: ', a('https://www.pugetsystems.com/labs/articles/2025-consumer-gpu-content-creation-roundup/', 'Puget Systems')),
      h('li', null, 'Local AI: ', a('https://github.com/ggml-org/llama.cpp/discussions/10879', 'llama.cpp community results'))),
    h('p', null, 'This site is non-commercial and not connected to any of the companies named.'),
    h('button', { type: 'button', class: 'primary', onclick: () => d.close() }, 'Close'));
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  return d;
}
