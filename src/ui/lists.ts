// Left side: the nine parts lists.
import { CATEGORIES, PARTS } from '../data.ts';
import { say, t } from '../i18n.ts';
import type { AnyPart, Category, Issue } from '../types.ts';
import { summary, usd } from './describe.ts';
import { h } from './dom.ts';
import { byPrice, kindOf, lineOf, shown } from './filter.ts';

export interface ListActions {
  choose(c: Category, part: AnyPart): void;
  remove(c: Category, part: AnyPart): void;
  quantity(c: Category, part: AnyPart, change: number): void;
  inspect(c: Category, part: AnyPart): void;
}
export type Chosen = Record<Category, { part: AnyPart; qty: number }[]>;
/** What was typed and chosen in each list's tools, to carry over when the lists are made again. */
export type ListState = { c: Category; open: boolean; values: string[] }[];
/** Lists where more than one of the same part makes sense. */
const COUNTED: Category[] = ['ram', 'storage', 'fan'];
const unique = (names: string[]) => [...new Set(names)];
const option = (value: string, text = value) => h('option', { value }, text);

export function createLists(host: HTMLElement, act: ListActions) {
  let chosen: Chosen | null = null;
  const views = CATEGORIES.map(({ id: c, label: english }) => {
    const label = say(english);
    const status = h('span', { class: 'slot-part' });
    const price = h('span', { class: 'slot-price' });
    const head = h('button', { class: 'slot-head', type: 'button', 'aria-expanded': 'false', 'aria-controls': `list-${c}`, onclick: () => open(c, !!box.hidden) },
      h('span', { class: 'slot-name' }, label), status, price);

    const brands = unique(PARTS[c].map((p) => p.brand)).sort((a, b) => a.localeCompare(b));
    const search = h('input', { type: 'search', placeholder: t('Search', '搜索'), 'aria-label': t(`Search ${label.toLowerCase()}`, `搜索${label}`), autocomplete: 'off', spellcheck: 'false', oninput: () => filter(view) });
    // The browser clears the box on Escape. The page must not also leave the part being viewed.
    search.addEventListener('keydown', (e) => { if (e.key === 'Escape' && search.value) e.stopPropagation(); });
    const maker = h('select', { 'aria-label': t('Brand', '品牌'), onchange: () => filter(view) }, option('', t('All brands', '所有品牌')), ...brands.map((b) => {
      const lines = c === 'gpu' ? unique(PARTS[c].filter((p) => p.brand === b).map(lineOf)).sort() : [];
      return lines.length > 1 ? h('optgroup', { label: b }, option(b, t(`All ${b}`, `所有 ${b}`)), ...lines.map((l) => option(l))) : option(b);
    }));
    const kinds = unique(PARTS[c].map((p) => kindOf(c, p))).filter(Boolean);
    const kind = h('select', { 'aria-label': c === 'gpu' ? t('Chip', '芯片') : t('Socket', '插槽'), onchange: () => filter(view) }, option('', c === 'gpu' ? t('All chips', '所有芯片') : t('All sockets', '所有插槽')), ...kinds.map((k) => option(k, say(k.replace(/^GeForce |^Radeon /, '')))));
    const sort = h('select', { class: 'sort', 'aria-label': t('Sort', '排序'), onchange: () => filter(view) }, option('', t('Sort by price', '按价格排序')), option('low', t('Price: low to high', '价格：从低到高')), option('high', t('Price: high to low', '价格：从高到低')));
    const count = h('span', { role: 'status' });
    const clear = h('button', { type: 'button', class: 'link', hidden: true, onclick: () => { search.value = maker.value = kind.value = ''; filter(view); search.focus(); } }, t('Show all', '显示全部'));
    const tools = h('div', { class: 'finder', hidden: true }, search, maker, kinds.length > 1 && kind, sort, h('p', null, count, clear));

    const body = h('ul', { class: 'parts' });
    const box = h('div', { id: `list-${c}`, hidden: true }, body);
    const el = h('section', { class: 'slot' }, h('div', { class: 'slot-top' }, h('h3', null, head), tools), box);
    host.append(el);
    const view = { c, el, head, tools, box, body, search, maker, kind, sort, count, clear, status, price, rows: [] as ReturnType<typeof row>[] };
    return view;
  });
  type View = (typeof views)[number];

  function row(c: Category, part: AnyPart) {
    const pick = h('button', { class: 'part-pick', type: 'button', 'aria-pressed': 'false', onclick: () => act.choose(c, part) },
      h('span', { class: 'part-name' }, part.name), h('span', { class: 'part-price' }, usd(part.priceUSD)), h('span', { class: 'part-spec' }, summary(c, part)));
    const qty = h('span', { class: 'qty-count' });
    const tools = h('div', { class: 'part-tools', hidden: true },
      COUNTED.includes(c) && h('span', { class: 'qty' },
        h('button', { type: 'button', 'aria-label': t(`One fewer ${part.name}`, `减少一个 ${part.name}`), onclick: () => act.quantity(c, part, -1) }, '−'), qty,
        h('button', { type: 'button', 'aria-label': t(`One more ${part.name}`, `增加一个 ${part.name}`), onclick: () => act.quantity(c, part, 1) }, '+')),
      h('button', { type: 'button', class: 'link', 'aria-label': t(`Remove ${part.name}`, `移除 ${part.name}`), onclick: () => { act.remove(c, part); pick.focus(); } }, t('Remove', '移除')));
    const view = h('button', { class: 'part-view', type: 'button', 'aria-label': t(`View ${part.name}`, `查看 ${part.name}`), onclick: () => act.inspect(c, part) }, t('View', '查看'));
    return { part, pick, qty, tools, el: h('li', { class: 'part' }, pick, view, tools) };
  }

  /** Puts the matching rows in the list. Chosen parts always stay, at the top, so they can be changed. */
  function fill(v: View) {
    const f = { search: v.search.value, maker: v.maker.value, kind: v.kind.value };
    const mine = new Set(chosen?.[v.c].map((p) => p.part.id));
    const order = byPrice(v.sort.value);
    const hits = v.rows.filter((r) => shown(v.c, r.part, f)).sort((a, b) => order(a.part, b.part));
    v.body.replaceChildren(...[...v.rows.filter((r) => mine.has(r.part.id)), ...hits.filter((r) => !mine.has(r.part.id))].map((r) => r.el));
    const all = hits.length === v.rows.length;
    v.count.textContent = all ? t(`${v.rows.length} parts`, `共 ${v.rows.length} 个部件`) : hits.length ? t(`${hits.length} of ${v.rows.length} parts`, `${v.rows.length} 个部件中的 ${hits.length} 个`) : t('No part matches. Try fewer words or another menu choice.', '没有符合的部件。请减少关键词，或更改菜单选项。');
    v.clear.hidden = all;
  }
  function filter(v: View) {
    fill(v);
    if (v.el.getBoundingClientRect().top < 0) v.el.scrollIntoView({ block: 'start' });
  }

  function open(c: Category, show = true, scroll = true) {
    for (const v of views) {
      const on = v.c === c && show;
      if (on && v.box.hidden) {
        // Rows are made the first time a list opens, because some lists are long.
        if (!v.rows.length) v.rows = PARTS[c].map((p) => row(c, p));
        mark(v);
        fill(v);
      }
      v.box.hidden = v.tools.hidden = !on;
      v.head.setAttribute('aria-expanded', String(on));
    }
    const v = views.find((x) => x.c === c)!;
    if (!show || !scroll) return;
    const at = v.el.getBoundingClientRect();
    if (at.top < 0) v.el.scrollIntoView({ block: 'start' });
    else if (at.bottom > innerHeight) v.el.scrollIntoView({ block: at.height > innerHeight * 0.8 ? 'start' : 'end' });
  }

  function mark(v: View) {
    for (const r of v.rows) {
      const hit = chosen?.[v.c].find((p) => p.part.id === r.part.id);
      r.pick.setAttribute('aria-pressed', String(!!hit));
      r.el.classList.toggle('chosen', !!hit);
      r.tools.hidden = !hit;
      r.qty.textContent = String(hit?.qty ?? 0);
    }
  }

  function update(now: Chosen, issues: Issue[]) {
    chosen = now;
    const bad = new Set(issues.filter((i) => i.level === 'error').flatMap((i) => i.parts));
    for (const v of views) {
      const mine = now[v.c];
      const count = mine.reduce((n, p) => n + p.qty, 0);
      const [first] = mine;
      v.status.textContent = !first ? t('Not chosen', '未选择') : mine.length > 1 ? t(`${count} chosen`, `已选 ${count} 个`) : `${first.part.name}${count > 1 ? ` × ${count}` : ''}`;
      v.price.textContent = first ? usd(mine.reduce((n, p) => n + p.part.priceUSD * p.qty, 0)) : '';
      v.el.classList.toggle('filled', !!first);
      v.el.classList.toggle('bad', !!first && bad.has(v.c));
      if (!v.box.hidden) mark(v);
    }
  }
  const save = (): ListState => views.map((v) => ({ c: v.c, open: !v.box.hidden, values: [v.search, v.maker, v.kind, v.sort].map((x) => x.value) }));
  function restore(saved: ListState) {
    for (const s of saved) {
      const v = views.find((x) => x.c === s.c)!;
      [v.search, v.maker, v.kind, v.sort].forEach((x, i) => { x.value = s.values[i]!; });
      if (s.open) open(s.c, true, false);
    }
  }
  return { open, update, save, restore };
}
