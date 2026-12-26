// Left side: the nine parts lists.
import { CATEGORIES, PARTS } from '../data.ts';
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
/** Lists where more than one of the same part makes sense. */
const COUNTED: Category[] = ['ram', 'storage', 'fan'];
const unique = (names: string[]) => [...new Set(names)];
const option = (value: string, text = value) => h('option', { value }, text);

export function createLists(host: HTMLElement, act: ListActions) {
  let chosen: Chosen | null = null;
  const views = CATEGORIES.map(({ id: c, label }) => {
    const status = h('span', { class: 'slot-part' });
    const price = h('span', { class: 'slot-price' });
    const head = h('button', { class: 'slot-head', type: 'button', 'aria-expanded': 'false', 'aria-controls': `list-${c}`, onclick: () => open(c, !!box.hidden) },
      h('span', { class: 'slot-name' }, label), status, price);

    const brands = unique(PARTS[c].map((p) => p.brand)).sort((a, b) => a.localeCompare(b));
    const search = h('input', { type: 'search', placeholder: 'Search', 'aria-label': `Search ${label.toLowerCase()}`, autocomplete: 'off', spellcheck: 'false', oninput: () => filter(view) });
    // The browser clears the box on Escape. The page must not also leave the part being viewed.
    search.addEventListener('keydown', (e) => { if (e.key === 'Escape' && search.value) e.stopPropagation(); });
    const maker = h('select', { 'aria-label': 'Brand', onchange: () => filter(view) }, option('', 'All brands'), ...brands.map((b) => {
      const lines = c === 'gpu' ? unique(PARTS[c].filter((p) => p.brand === b).map(lineOf)).sort() : [];
      return lines.length > 1 ? h('optgroup', { label: b }, option(b, `All ${b}`), ...lines.map((l) => option(l))) : option(b);
    }));
    const kinds = unique(PARTS[c].map((p) => kindOf(c, p))).filter(Boolean);
    const kind = h('select', { 'aria-label': c === 'gpu' ? 'Chip' : 'Socket', onchange: () => filter(view) }, option('', c === 'gpu' ? 'All chips' : 'All sockets'), ...kinds.map((k) => option(k, k.replace(/^GeForce |^Radeon /, ''))));
    const sort = h('select', { 'aria-label': 'Sort', onchange: () => filter(view) }, option('', 'Sort by price'), option('low', 'Price: low to high'), option('high', 'Price: high to low'));
    const count = h('span', { role: 'status' });
    const clear = h('button', { type: 'button', class: 'link', hidden: true, onclick: () => { search.value = maker.value = kind.value = ''; filter(view); search.focus(); } }, 'Show all');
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
        h('button', { type: 'button', 'aria-label': `One fewer ${part.name}`, onclick: () => act.quantity(c, part, -1) }, '−'), qty,
        h('button', { type: 'button', 'aria-label': `One more ${part.name}`, onclick: () => act.quantity(c, part, 1) }, '+')),
      h('button', { type: 'button', class: 'link', 'aria-label': `Remove ${part.name}`, onclick: () => { act.remove(c, part); pick.focus(); } }, 'Remove'));
    const view = h('button', { class: 'part-view', type: 'button', 'aria-label': `View ${part.name}`, onclick: () => act.inspect(c, part) }, 'View');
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
    v.count.textContent = all ? `${v.rows.length} parts` : hits.length ? `${hits.length} of ${v.rows.length} parts` : 'No part matches. Try fewer words or another menu choice.';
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
      v.status.textContent = !first ? 'Not chosen' : mine.length > 1 ? `${count} chosen` : `${first.part.name}${count > 1 ? ` × ${count}` : ''}`;
      v.price.textContent = first ? usd(mine.reduce((n, p) => n + p.part.priceUSD * p.qty, 0)) : '';
      v.el.classList.toggle('filled', !!first);
      v.el.classList.toggle('bad', !!first && bad.has(v.c));
      if (!v.box.hidden) mark(v);
    }
  }
  return { open, update };
}
