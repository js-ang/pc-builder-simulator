// Right side: problems, score, tasks and price. Or the facts about one part.
import { CATEGORIES, oneOf, settings } from '../data.ts';
import { lang, list, say, sayNote, t } from '../i18n.ts';
import type { ScoreResult, TaskResult } from '../rules/score.ts';
import type { AnyPart, Category, Issue } from '../types.ts';
import { type Line, benchmarks, day, myr, priceBasis, specs, usd } from './describe.ts';
import { h } from './dom.ts';
import { TERMS, type Term } from './terms.ts';
import { TERMS_ZH } from './terms.zh.ts';

const level = (l: Issue['level']) => ({ error: t('Does not fit', '不兼容'), warning: t('Check this', '请留意') })[l];
/** The lesson behind a word, in the page's language. */
export const lesson = (key: Term) => (lang() === 'zh' ? TERMS_ZH : TERMS)[key];

function issueList(issues: Issue[]): HTMLElement | null {
  if (!issues.length) return null;
  return h('ul', { class: 'issues' }, ...issues.map((i) =>
    h('li', { class: `issue ${i.level}` }, h('span', { class: 'issue-level' }, level(i.level)), h('strong', null, i.title), h('p', null, i.fix))));
}

function meter(rating: number | null, label: string): HTMLElement {
  const v = rating === null ? 0 : Math.max(1.5, Math.min(100, rating));
  return h('div', { class: 'meter', role: 'img', 'aria-label': rating === null ? t(`${label}: no benchmark yet`, `${label}：暂无测试成绩`) : t(`${label}: ${Math.round(rating)} out of 100`, `${label}：${Math.round(rating)} 分（满分 100）`) }, h('i', { style: `width:${v}%` }));
}

function taskRow(r: TaskResult): HTMLElement {
  return h('li', { class: `task${r.rating === null ? ' none' : ''}` },
    h('span', { class: 'task-name' }, r.label), h('span', { class: 'task-verdict' }, r.verdict), h('span', { class: 'task-figure' }, r.figure ?? (r.rating === null ? '' : String(Math.round(r.rating)))),
    meter(r.rating, r.label), r.heldBack ? h('p', { class: 'task-why' }, r.heldBack) : null);
}

export interface Summary { issues: Issue[]; score: ScoreResult; total: number; powerW: number; supplyW: number | null; onMethod: () => void }

export function buildSummary(s: Summary): HTMLElement[] {
  const { score } = s;
  const out: (HTMLElement | null)[] = [];
  const top = (value: string, title: string, text: string, state: string) =>
    h('section', { class: `score ${state}` }, h('h2', null, t('Overall performance', '综合性能')), value ? h('p', { class: 'score-value' }, value) : null, h('p', { class: 'score-title' }, title), text ? h('p', { class: 'score-text' }, text) : null);

  if (score.state === 'conflict') {
    out.push(top('', t(`${score.errors} ${score.errors === 1 ? 'conflict' : 'conflicts'} to fix`, `有 ${score.errors} 个冲突要解决`), t('The score appears once every part fits.', '所有部件都兼容后就会显示评分。'), 'blocked'), issueList(s.issues));
  } else if (score.state === 'incomplete') {
    const needed = list(score.missing.map(oneOf));
    out.push(top('', score.missing.length === 8 ? t('Start with any part', '从任意部件开始') : t('Not finished yet', '还没装完'), t(`Still needed: ${needed}.`, `还需要：${needed}。`), 'waiting'), issueList(s.issues));
  } else {
    if (score.state === 'ready') {
      const word = score.overall < 25 ? t('Basic PC', '入门电脑') : score.overall < 45 ? t('Solid everyday PC', '实用的日常电脑') : score.overall < 65 ? t('Fast PC', '高性能电脑') : score.overall < 85 ? t('High-end PC', '高端电脑') : t('Among the fastest', '顶级性能');
      const month = new Date(settings.reference.date).toLocaleDateString(lang() === 'zh' ? 'zh-CN' : 'en-GB', { month: 'long', year: 'numeric' });
      out.push(top(String(score.overall), word, t(`100 matches the fastest parts on sale in ${month}.`, `100 分相当于${month}在售的最快部件。`), 'ready'));
    } else out.push(top('', t('No benchmark yet', '暂无测试成绩'), t(`There is no published ${score.missing.join(', and no ')}, so there is no overall score.`, `目前没有公开的${score.missing.join('，也没有')}，所以没有综合评分。`), 'waiting'));
    out.push(issueList(s.issues));
    const groups = [...new Set(score.tasks.map((x) => x.group))];
    out.push(h('section', { class: 'tasks' }, h('h2', null, t('What it can do', '能做什么')), ...groups.flatMap((g) => [
      h('h3', null, g), h('ul', null, ...score.tasks.filter((x) => x.group === g).map(taskRow))])));
  }
  out.push(h('button', { type: 'button', class: 'link method', onclick: s.onMethod }, t('How this is worked out, and sources', '计算方法和资料来源')));
  return out.filter((x): x is HTMLElement => !!x);
}

export function buildTotal(s: Summary): HTMLElement[] {
  return [
    h('div', { class: 'total-row' }, h('span', null, t('Total price', '总价')), h('strong', null, usd(s.total))),
    h('div', { class: 'total-row sub' }, h('span', null, t('In ringgit', '折合令吉')), h('span', null, myr(s.total))),
    ...(s.powerW ? [h('div', { class: 'total-row sub' }, h('span', null, t('Highest power draw', '最高功耗')), h('span', null, t(`about ${s.powerW} W${s.supplyW ? ` of ${s.supplyW} W` : ''}`, `约 ${s.powerW} W${s.supplyW ? `，电源 ${s.supplyW} W` : ''}`)))] : []),
  ];
}

let lessons = 0;

/** One fact. Underlined words open their lesson right below the line, and close it again. */
function factRow(label: string, term: Term | undefined, lines: (Line | HTMLElement)[], missing = false): HTMLElement {
  const row = h('div', { class: 'fact' });
  const word = (text: string, key: Term) => {
    const id = `lesson-${++lessons}`;
    const button = h('button', { type: 'button', class: 'term', 'aria-expanded': 'false', 'aria-controls': id, onclick: () => {
      const open = row.querySelector(`#${id}`);
      if (open) open.remove();
      else {
        const { title, text: body, levels } = lesson(key);
        row.querySelector('.lesson')?.remove();
        row.append(h('dd', { class: 'lesson', id }, h('strong', null, title), h('p', null, body),
          h('ul', null, ...levels.map(([k, v]) => h('li', null, h('span', null, k), h('span', null, v))))));
      }
      for (const b of row.querySelectorAll('.term')) b.setAttribute('aria-expanded', String(!!row.querySelector(`#${b.getAttribute('aria-controls')}`)));
    } }, text);
    return button;
  };
  row.append(h('dt', null, term ? word(label, term) : label), h('dd', { class: missing ? 'value missing' : 'value' }, ...lines.map((l) =>
    l instanceof HTMLElement ? l : typeof l === 'string' ? h('span', null, l) : l.term ? word(l.text, l.term) : h('span', { class: l.small ? 'small' : undefined }, l.text))));
  return row;
}

export interface PartActions { chosen: boolean; toggle: () => void; back: () => void }

export function partFacts(c: Category, p: AnyPart, a: PartActions): HTMLElement[] {
  const marks = benchmarks(c, p);
  const note = 'bench' in p ? p.bench.note : null;
  const link = (url: string, text: string) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, text);
  const site = (url: string) => new URL(url).hostname.replace(/^(www|opendata)\./, '');
  return [
    h('section', { class: 'facts-head' }, h('p', { class: 'facts-kind' }, say(CATEGORIES.find((x) => x.id === c)!.label)), h('h2', null, p.name),
      h('p', { class: 'facts-price' }, usd(p.priceUSD), h('span', null, myr(p.priceUSD))),
      h('p', { class: 'facts-basis' }, `${priceBasis(p)} `, link(p.priceSource, t('Price source', '价格来源'))),
      h('div', { class: 'facts-actions' },
        h('button', { type: 'button', class: 'primary', onclick: a.toggle }, a.chosen ? t('Remove from the PC', '从电脑移除') : t('Add to the PC', '装进电脑')),
        h('button', { type: 'button', class: 'plain', onclick: a.back }, t('Back to the PC', '返回整机')))),
    h('p', { class: 'facts-hint' }, t('Tap an underlined word to learn what it means.', '点按有下划线的词，就能看到它的意思。')),
    ...specs(c, p).map((g) => h('section', { class: 'fact-group' }, h('h3', null, g.title), h('dl', null, ...g.rows.map((r) => factRow(r.label, r.term, r.lines, r.missing))))),
    ...(p.specNote ? [h('p', { class: 'facts-basis' }, sayNote(p.specNote))] : []),
    ...(marks.length ? [h('section', { class: 'fact-group' }, h('h3', null, t('Published benchmarks', '公开测试成绩')), h('dl', null, ...marks.map((m) =>
      factRow(m.label, m.term, [m.value ?? t('No benchmark yet', '暂无测试成绩'), ...(m.value && m.source ? [link(m.source, site(m.source))] : [])], !m.value))),
      note ? h('p', { class: 'facts-basis' }, sayNote(note)) : null)] : []),
  ];
}

export function methodDialog(): HTMLDialogElement {
  const a = (href: string, text: string) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
  const d = h('dialog', { class: 'method-dialog', 'aria-labelledby': 'method-title' });
  d.append(...(lang() === 'zh' ? [
    h('h2', { id: 'method-title', tabindex: '-1', autofocus: true }, '计算方法'),
    h('p', null, '评分只使用公开发布的测试成绩。如果某个部件没有成绩，页面会说明，不会估算。'),
    h('h3', null, '综合评分'),
    h('p', null, '游戏占一半，取 1080p、1440p 和 4K 的平均值。多核性能占 20%，单核性能占 15%，显卡渲染占 15%。100 分的参考标准固定不变，所以更新的部件可以得到更高的分数。'),
    h('h3', null, '游戏'),
    h('p', null, "帧数是 Tom's Hardware 测试游戏在超高画质下的平均值，你玩的游戏会有所不同。显示的数字由显卡和处理器中较慢的一方决定。"),
    h('h3', null, '处理器'),
    h('p', null, "多数处理器的数据是 Tom's Hardware 排行表中的百分比。表中没有的处理器使用其他公开测试，并通过两边都测试过的处理器换算到同一标准。用这种方法推算已知的处理器，平均误差约为：游戏 2%、单核 1%、多核 5%。每款处理器的备注会说明用了哪项测试。"),
    h('h3', null, '其他用途'),
    h('p', null, '每种用途会综合与它相关的成绩，例如视频剪辑使用 Premiere Pro 和多核成绩。各项比重由本网站自行决定。内存太少或只有机械硬盘会降低评分。更大或更快的内存、更快的硬盘、机箱、风扇和电源不会提高评分。'),
    h('h3', null, '兼容检查'),
    h('p', null, '尺寸、插槽和接口来自公开规格。功耗是处理器和显卡的最大功耗，再加上其他部件的 75 W。风扇和冷排的空间是简化计算，购买前请查看机箱说明书。'),
    h('p', null, '过热提醒会比较散热器的官方散热能力和处理器的最大功耗。没有官方数据时，会参考厂商为类似尺寸散热器公布的数字做保守估算。室温和机箱风道也会有影响。'),
    h('p', null, '当 65 W 以上的处理器搭配入门主板时，会出现主板供电提醒。入门主板指采用 A520、A620、B840 或 H810 芯片组，或所属系列在评测中表现吃力的主板。评测表现良好的主板除外。厂商很少公布供电上限，所以这只是参考。'),
    h('h3', null, '3D 模型'),
    h('p', null, '模型使用真实尺寸，并按照各产品系列的外观制作。部分根据产品照片绘制，其他根据一般了解绘制，所以小细节可能与实物不同。'),
    h('h3', null, '价格'),
    h('p', null, `除非部件另有说明，价格均为美国商店价。令吉按 1 美元 = ${settings.myrPerUsd} 令吉换算，汇率日期为${day(settings.myrRateDate)}（`, a(settings.myrRateSource, '汇率来源'), '）。不含税和运费。'),
    h('h3', null, '资料来源'),
    h('ul', null,
      h('li', null, '部件规格：', a('https://github.com/buildcores/buildcores-open-db', 'BuildCores OpenDB'), '，按 ', a('https://creativecommons.org/licenses/by-nc-sa/4.0/', 'CC BY-NC-SA 4.0'), ' 许可使用。本站挑选了其中一部分，更正了一些数值，并加入价格、测试成绩、硬盘细节和机箱细节。本站的部件文件采用相同许可。'),
      h('li', null, '处理器和显卡芯片细节：', a('https://en.wikipedia.org/wiki/List_of_AMD_Ryzen_processors', '维基百科'), '的表格（CC BY-SA 4.0），并与部件数据库核对'),
      h('li', null, '硬盘细节：优先采用厂商页面，其次是 ', a('https://www.tomshardware.com/reviews/best-ssds,3891.html', "Tom's Hardware 评测"), '、', a('https://ssd-tester.com/', 'ssd-tester'), '、', a('https://docs.google.com/spreadsheets/d/1ExFofRZOk9BP2-gp0jtMHPmnStkHlkG_3KmqQNgwyBc/', 'NewMaxx 硬盘列表'), '和 ', a('https://www.pgrid.app/us/ssds', 'pgrid'), '。“未公布”表示这些来源都没有提供该数据。厂商有时会更换硬盘内的芯片而不更改名称。'),
      h('li', null, '主板、内存和风扇细节：华硕、技嘉和金士顿的页面，以及 ', a('https://github.com/docyx/pc-part-dataset', 'pc-part-dataset')),
      h('li', null, '游戏和处理器成绩：', a('https://www.tomshardware.com/reviews/gpu-hierarchy,4388.html', "Tom's Hardware 显卡排行"), '和', a('https://www.tomshardware.com/reviews/cpu-hierarchy,4312.html', '处理器排行')),
      h('li', null, "表中没有的处理器：Tom's Hardware 评测、", a('https://www.computerbase.de/artikel/prozessoren/', 'ComputerBase'), '、', a('https://www.notebookcheck.net/Mobile-Processors-Benchmark-List.2436.0.html', 'Notebookcheck'), ' 和 3DNews。每款处理器都附有自己的来源链接。'),
      h('li', null, '渲染：', a('https://opendata.blender.org/', 'Blender Open Data'), '（CC0），Blender 4.5 的中位数成绩'),
      h('li', null, 'Premiere Pro：', a('https://www.pugetsystems.com/labs/articles/2025-consumer-gpu-content-creation-roundup/', 'Puget Systems')),
      h('li', null, '本地 AI：', a('https://github.com/ggml-org/llama.cpp/discussions/10879', 'llama.cpp 社区成绩'))),
    h('p', null, '本网站为非商业用途，与文中提到的任何公司均无关联。'),
  ] : [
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
    h('p', null, "The overheating reminder compares the cooler's official heat rating with the processor's maximum power. When no official rating is on file, it uses a careful estimate based on what makers publish for coolers of a similar size. Room temperature and case airflow also matter."),
    h('p', null, 'The motherboard power reminder appears when a processor above 65 W is paired with a basic board: one with an A520, A620, B840 or H810 chipset, or one of a line that struggled in reviews. Boards that did well in a review are left out. Makers rarely publish a limit in watts, so treat it as a hint.'),
    h('h3', null, '3D models'),
    h('p', null, 'Models use the real sizes and follow the look of each product line. Some were drawn from product photos and others from general knowledge, so small details can differ from the real product.'),
    h('h3', null, 'Prices'),
    h('p', null, `US shop prices, except where a part says otherwise. Ringgit uses 1 USD = ${settings.myrPerUsd} MYR from ${day(settings.myrRateDate)} (`, a(settings.myrRateSource, 'rate source'), '). Tax and shipping are not included.'),
    h('h3', null, 'Sources'),
    h('ul', null,
      h('li', null, 'Part specifications: ', a('https://github.com/buildcores/buildcores-open-db', 'BuildCores OpenDB'), ', used under ', a('https://creativecommons.org/licenses/by-nc-sa/4.0/', 'CC BY-NC-SA 4.0'), '. A selection was made, some values were corrected and prices, benchmarks, drive details and case details were added. The parts files here carry the same licence.'),
      h('li', null, 'Processor and graphics chip details: ', a('https://en.wikipedia.org/wiki/List_of_AMD_Ryzen_processors', 'Wikipedia'), ' tables (CC BY-SA 4.0), checked against the parts database'),
      h('li', null, 'Drive details: maker pages first, then ', a('https://www.tomshardware.com/reviews/best-ssds,3891.html', "Tom's Hardware reviews"), ', ', a('https://ssd-tester.com/', 'ssd-tester'), ', the ', a('https://docs.google.com/spreadsheets/d/1ExFofRZOk9BP2-gp0jtMHPmnStkHlkG_3KmqQNgwyBc/', 'NewMaxx drive list'), ' and ', a('https://www.pgrid.app/us/ssds', 'pgrid'), '. "Not published" means none of them gives the figure. Makers sometimes change the chips in a drive without a new name.'),
      h('li', null, 'Motherboard, memory and fan details: ASUS, Gigabyte and Kingston pages, and ', a('https://github.com/docyx/pc-part-dataset', 'pc-part-dataset')),
      h('li', null, 'Games and processor results: ', a('https://www.tomshardware.com/reviews/gpu-hierarchy,4388.html', "Tom's Hardware graphics cards"), ' and ', a('https://www.tomshardware.com/reviews/cpu-hierarchy,4312.html', 'processors')),
      h('li', null, 'Processors missing from that table: Tom\'s Hardware reviews, ', a('https://www.computerbase.de/artikel/prozessoren/', 'ComputerBase'), ', ', a('https://www.notebookcheck.net/Mobile-Processors-Benchmark-List.2436.0.html', 'Notebookcheck'), ' and 3DNews. Each processor links to its own source.'),
      h('li', null, 'Rendering: ', a('https://opendata.blender.org/', 'Blender Open Data'), ' (CC0), median results in Blender 4.5'),
      h('li', null, 'Premiere Pro: ', a('https://www.pugetsystems.com/labs/articles/2025-consumer-gpu-content-creation-roundup/', 'Puget Systems')),
      h('li', null, 'Local AI: ', a('https://github.com/ggml-org/llama.cpp/discussions/10879', 'llama.cpp community results'))),
    h('p', null, 'This site is non-commercial and not connected to any of the companies named.'),
  ]), h('button', { type: 'button', class: 'primary', onclick: () => d.close() }, t('Close', '关闭')));
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  return d;
}
