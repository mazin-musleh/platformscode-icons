const PER_PAGE = 96, STYLES = ['stroke', 'solid'];
const ROOT = new URL('../', import.meta.url);  // the Arabic page is one folder down
const TEXT = document.documentElement.lang === 'ar' ? {
  range: (a, b, all) => `عرض ${a} إلى ${b} من أصل ${all}`, none: 'لا توجد نتائج', more: (n) => `أسماء أخرى: ${n}`,
  svg: (look, name) => `تنزيل الأيقونة ${name} بالنمط ${look === 'stroke' ? 'الخطي' : 'الممتلئ'} بصيغة SVG`,
} : {
  range: (a, b, all) => `Icons ${a} to ${b} of ${all}`, none: '0 icons', more: (n) => `+${n} ${n === 1 ? 'name' : 'names'}`,
  svg: (look, name) => `Download the ${look === 'stroke' ? 'line' : 'solid'} SVG of ${name}`,
};
const { icons } = await (await fetch(new URL('icons.json', ROOT))).json();
const groups = Object.fromEntries(Object.entries(icons).filter(([, i]) => !i.retired).map(([n, i]) => [n, i.group]));
const names = Object.keys(groups);
// Icons that look the same share one tile. Each name still works in the font.
const same = new Map();
for (const set of (await (await fetch(new URL('same.json', ROOT))).json()).sets) {
  const live = set.filter((n) => n in groups);
  for (const n of live) same.set(n, live);
}
const [pages, count, search, menu, tabs, modal] = ['icon-pages', 'icon-count', 'icon-search', 'icon-groups', 'icon-style', 'icon-modal'].map((id) => document.getElementById(id));
const grids = document.querySelectorAll('.icon-grid');
let found = names, page = 1, style = 'stroke', group = '';

const markup = (name, look) => `<i class="pci pci-${look} pci-${name}" aria-hidden="true"></i>`;
const others = (name) => (same.get(name) || []).filter((n) => n !== name);

function tile(name) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'nds-btn nds-subtle';
  button.dataset.icon = name;
  button.innerHTML = `${markup(name, style)}<span class="nds-label" dir="ltr">${name}</span>`;
  const more = others(name).length;
  if (more) button.insertAdjacentHTML('beforeend', `<span class="icon-same">${TEXT.more(more)}</span>`);
  return button;
}

function draw() {
  const start = (page - 1) * PER_PAGE, shown = found.slice(start, start + PER_PAGE);
  grids.forEach((grid, i) => {
    grid.replaceChildren(...(STYLES[i] === style ? shown.map(tile) : []));
    grid.removeAttribute('aria-busy');
  });
  count.textContent = shown.length
    ? TEXT.range(...[start + 1, start + shown.length, found.length].map((n) => n.toLocaleString('en')))
    : TEXT.none;
  // The address holds the search, so a shared link opens the same list.
  const url = new URL(location);
  for (const [key, value] of [['q', search.value.trim()], ['group', group], ['style', style === 'solid' ? style : ''], ['page', page > 1 ? page : '']]) {
    if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
  }
  // Analytics wraps history.replaceState and counts each search as a page view; the prototype's own does not.
  if (url.href !== location.href) History.prototype.replaceState.call(history, history.state, '', url);
}

const setPages = () => window.NDS?.Pagination?.setTotalPages(pages, Math.ceil(found.length / PER_PAGE), page);

function filter(first = 1) {
  search.dir = search.value ? 'auto' : '';  // the names are English: 3-d-view must not turn into d-view-3
  const words = search.value.toLowerCase().split(/[\s-]+/).filter(Boolean);
  const seen = new Set();  // one tile a picture, under the first name that matches
  found = names.filter((n) => (!group || groups[n] === group) && words.every((w) => n.includes(w) || icons[n].figma?.toLowerCase().includes(w)))
    .filter((n) => !seen.has(same.get(n)) && (!same.has(n) || seen.add(same.get(n))));
  page = Math.min(Math.max(1, first), Math.max(1, Math.ceil(found.length / PER_PAGE)));
  draw();
  setPages();
}

function show(name) {
  document.getElementById('icon-modal-title').textContent = name;
  document.getElementById('icon-modal-icon').className = `pci pci-${style} pci-${name}`;
  document.getElementById('icon-modal-group').textContent = label(linkOf(groups[name]));
  for (const look of STYLES) {
    modal.querySelector(`[data-preview="${look}"]`).className = `pci pci-${look} pci-${name}`;
    modal.querySelector(`[data-copy-html="${look}"]`).dataset.copy = markup(name, look);
    const svg = modal.querySelector(`[data-svg="${look}"]`);
    svg.href = new URL(`src/svg/${name}-${look}.svg`, ROOT);
    svg.setAttribute('aria-label', TEXT.svg(look, name));
  }
  const box = document.getElementById('icon-modal-names');
  box.hidden = !others(name).length;
  box.querySelector('.nds-chips').replaceChildren(...others(name).map((n) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'nds-chip nds-neutral nds-rounded';
    chip.innerHTML = `<span class="nds-label" dir="ltr">${n}</span>`;
    chip.addEventListener('click', () => { show(n); modal.querySelector('.nds-modal-close').focus(); });
    return chip;
  }));
}

const groupOf = (link) => new URL(link.href).searchParams.get('group') || '';
const linkOf = (name) => [...menu.querySelectorAll('a')].find((a) => groupOf(a) === name) || menu.querySelector('a');
const label = (link) => link.querySelector('.nds-label').textContent;

function pick(name) {
  const link = linkOf(name);
  group = groupOf(link);
  for (const a of menu.querySelectorAll('a')) {
    if (a === link) a.parentElement.dataset.state = 'active';
    else if (a.parentElement.dataset.state === 'active') a.parentElement.removeAttribute('data-state');
  }
  document.getElementById('icon-title').textContent = label(link);
}

const asked = new URLSearchParams(location.search);
search.value = asked.get('q') || '';
pick(asked.get('group') || '');

search.addEventListener('input', () => filter());
menu.addEventListener('click', (e) => {
  const link = e.target.closest('a');
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;  // a new tab opens the group's own address
  e.preventDefault();
  pick(groupOf(link));
  filter();
  const toggle = document.querySelector('.nds-sidemenu-toggle');
  if (matchMedia('(max-width: 959px)').matches && toggle.getAttribute('aria-expanded') === 'true') toggle.click();
  document.getElementById('icons').scrollIntoView();
});
document.getElementById('icon-groups-open').addEventListener('click', () => document.querySelector('.nds-sidemenu-toggle').click());
tabs.addEventListener('nds:tabs:change', (e) => { style = STYLES[e.detail.tabIndex]; draw(); });
grids.forEach((grid) => grid.addEventListener('click', (e) => {
  const name = e.target.closest('[data-icon]')?.dataset.icon;
  if (!name) return;
  show(name);
  window.NDS?.Modal?.open(modal);
}));
pages.addEventListener('nds:pagination:change', (e) => {
  page = e.detail.page;
  draw();
  document.getElementById('icons').scrollIntoView();
});
show(names[0]);  // the audit reads a copy button with no text as broken
filter(Number(asked.get('page')) || 1);
// The page buttons, the tabs and the clear button of the search start with NDS.
window.NDS?.init.ready.then(() => {
  setPages();
  if (asked.get('style') === 'solid') tabs.ndsTabs.goTo(1);
  if (search.value) NDS.Form?.refresh?.(search);
});
