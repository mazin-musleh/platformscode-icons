const PER_PAGE = 120, STYLES = ['stroke', 'solid'];
const ROOT = new URL('../', import.meta.url);  // the Arabic page is one folder down
const TEXT = document.documentElement.lang === 'ar' ? {
  range: (a, b, all) => `عرض ${a} إلى ${b} من أصل ${all}`, none: 'لا توجد نتائج', more: (n) => `أسماء أخرى: ${n}`,
  svg: (look, name) => `تنزيل الأيقونة ${name} بالنمط ${look === 'stroke' ? 'الخطي' : 'الممتلئ'} بصيغة SVG`,
} : {
  range: (a, b, all) => `Icons ${a} to ${b} of ${all}`, none: '0 icons', more: (n) => `+${n} ${n === 1 ? 'name' : 'names'}`,
  svg: (look, name) => `Download the ${look === 'stroke' ? 'line' : 'solid'} SVG of ${name}`,
};

// The main menu marks the section in view, as the NDS table of contents does; the HTML marks the first one.
const spots = [...document.querySelectorAll('.nds-nav-primary a[href^="#"]')].map((link) => ({ link, section: document.querySelector(link.hash) })).filter((s) => s.section);
let moved = false;
let clicked = false;  // keeps the clicked item while the page scrolls to it, and when its section is too short to reach the top
function mark(current) {
  for (const { link } of spots) {
    if (link !== current) { link.removeAttribute('data-state'); link.removeAttribute('aria-current'); }
    else if (!link.dataset.state) { link.dataset.state = 'current'; link.setAttribute('aria-current', 'true'); }
  }
}
function follow() {
  if (clicked || !spots.length) return;
  const line = document.getElementById('nds-main-nav').offsetHeight + 41, end = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  mark((end && scrollY ? spots.at(-1) : spots.findLast((s) => s.section.getBoundingClientRect().top <= line) || spots[0]).link);
}
for (const { link } of spots) link.addEventListener('click', (e) => { if (!e.ctrlKey && !e.metaKey && !e.shiftKey) { clicked = true; mark(link); } });
for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(type, () => { clicked = false; moved = true; }, { passive: true, capture: true });
addEventListener('scroll', () => requestAnimationFrame(follow), { passive: true });
follow();

// Without the list nothing here works: the page says so, keeps the names a group page has in its HTML, and offers a reload.
function fail() {
  const alert = document.getElementById('icons-failed');
  alert.querySelector('button').addEventListener('click', () => location.reload());
  alert.hidden = false;
  document.querySelectorAll('.nds-toolbar, .icon-views .nds-tab-list, .icon-grid[aria-busy], #icon-pages').forEach((part) => { part.hidden = true; });
  return new Promise(() => {});  // the rest of this script never runs
}
const load = async (file) => (await NDS.request(new URL(file, ROOT).href, { json: true })).data;
const [{ icons }, { sets }] = await Promise.all(['icons.json', 'same.json'].map(load)).catch(fail);
const groups = Object.fromEntries(Object.entries(icons).filter(([, i]) => !i.retired).map(([n, i]) => [n, i.group]));
const first = (n) => groups[n] === 'Saudi Culture';  // these open the grid, as their group opens the menu in gaps.mjs
const names = Object.keys(groups).sort((a, b) => first(b) - first(a));
// Icons that look the same share one tile. Each name still works in the font.
const same = new Map();
for (const set of sets) {
  const live = set.filter((n) => n in groups);
  for (const n of live) same.set(n, live);
}
const [pages, count, search, menu, tabs, modal] = ['icon-pages', 'icon-count', 'icon-search', 'icon-groups', 'icon-style', 'icon-modal'].map((id) => document.getElementById(id));
const grids = document.querySelectorAll('.icon-grid');
let found = names, page = 1, style = 'stroke';
const group = document.body.dataset.group || '';  // a group page shows its own icons; a search looks in all of them

const markup = (name, look, more = '') => `<i class="pci pci-${look} pci-${name}${more}" aria-hidden="true"></i>`;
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
  address({ q: search.value.trim(), style: style === 'solid' ? style : '', page: page > 1 ? page : '' });
}

// The address holds the search and the open icon, so a shared link opens the same view.
function address(parts) {
  const url = new URL(location);
  for (const [key, value] of Object.entries(parts)) {
    if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
  }
  // Analytics wraps history.replaceState and counts each search as a page view; the prototype's own does not.
  if (url.href !== location.href) History.prototype.replaceState.call(history, history.state, '', url);
}

const setPages = () => window.NDS?.Pagination?.setTotalPages(pages, Math.ceil(found.length / PER_PAGE), page);

function filter(first = 1) {
  const words = search.value.toLowerCase().split(/[\s-]+/).filter(Boolean);
  const seen = new Set();  // one tile a picture, under the first name that matches
  found = names.filter((n) => (!group || words.length || groups[n] === group) && words.every((w) => n.includes(w) || icons[n].figma?.toLowerCase().includes(w)))
    .filter((n) => !seen.has(same.get(n)) && (!same.has(n) || seen.add(same.get(n))));
  page = Math.min(Math.max(1, first), Math.max(1, Math.ceil(found.length / PER_PAGE)));
  draw();
  setPages();
}

const flipField = document.querySelector('#icon-modal-flip .nds-form-control');
const flipIcons = [...flipField.querySelectorAll('[data-flip]')];  // found now: the open list moves out of the window
let opened, flip = 'none';  // flip: the pages that mirror the icon, none, rtl or ltr

function show(name) {
  opened = name;
  if (flip !== 'none') window.NDS?.CustomSelect?.setValue(flipField, 'none');  // each icon starts with no flip
  flip = 'none';
  paint();
}

function open(name) {
  show(name);
  address({ icon: name });
  window.NDS?.Modal?.open(modal);
}

function paint() {
  const name = opened, flipClass = (to) => (to === 'none' ? '' : ` pci-flip-${to}`), more = flipClass(flip);
  // Each flip choice has its own dir in the HTML, so its icon shows mirrored on both pages.
  for (const icon of flipIcons) icon.className = `pci pci-${style} pci-${name}${flipClass(icon.dataset.flip)}`;
  document.getElementById('icon-modal-title').textContent = name;
  document.getElementById('icon-modal-icon').className = `pci pci-${style} pci-${name}${more}`;
  document.getElementById('icon-modal-group').textContent = menu.querySelector(`a[data-group="${groups[name]}"] .nds-label`).textContent;
  document.getElementById('icon-modal-link').dataset.copy = new URL(`?icon=${name}`, location).href;  // the icon alone, with no search
  modal.querySelector('.icon-previews').toggleAttribute('data-flipped', flip !== 'none');  // both page directions, or one icon
  for (const look of STYLES) {
    for (const icon of modal.querySelectorAll(`[data-preview="${look}"]`)) icon.className = `pci pci-${look} pci-${name}${more}`;
    modal.querySelector(`[data-copy-html="${look}"]`).dataset.copy = markup(name, look, more);
    const svg = modal.querySelector(`[data-svg="${look}"]`);
    svg.href = new URL(`src/svg/${name}-${look}.svg`, ROOT);
    svg.setAttribute('aria-label', TEXT.svg(look, name));
  }
  const box = document.getElementById('icon-modal-names');
  box.hidden = !others(name).length;
  // Info for sites that use one already, not a choice to make: tags, no buttons.
  box.querySelector('.nds-tags').innerHTML = others(name).map((n) => `<span class="nds-tag nds-gray nds-sm"><span class="nds-label" dir="ltr">${n}</span></span>`).join('');
}

const asked = new URLSearchParams(location.search);
search.value = asked.get('q') || '';
// A link from before the group pages: ?group=Saudi+Culture
const old = asked.get('group') && menu.querySelector(`a[data-group="${CSS.escape(asked.get('group'))}"]`);
if (old) location.replace(old.href);

search.addEventListener('input', () => filter());
// The style goes along to the next group. The search does not: it would hide the group.
menu.addEventListener('click', (e) => {
  const link = e.target.closest('a');
  if (link) link.search = style === 'solid' ? 'style=solid' : '';
}, true);
document.getElementById('icon-groups-open').addEventListener('click', () => document.querySelector('.nds-sidemenu-toggle').click());
tabs.addEventListener('nds:tabs:change', (e) => { style = STYLES[e.detail.tabIndex]; draw(); });
grids.forEach((grid) => grid.addEventListener('click', (e) => {
  const name = e.target.closest('[data-icon]')?.dataset.icon;
  if (!name) return;
  open(name);
}));
modal.addEventListener('nds:modal:closed', () => address({ icon: '' }));
flipField.addEventListener('nds:custom-select:change', (e) => { flip = e.detail.value || 'none'; paint(); });
pages.addEventListener('nds:pagination:change', (e) => {
  page = e.detail.page;
  draw();
  document.getElementById('icons').scrollIntoView();
});
show(names[0]);  // the audit reads a copy button with no text as broken
filter(Number(asked.get('page')) || 1);
// The icons push down the section that the address asks for, unless the browser holds it: go there again.
if (!moved) spots.find((s) => s.link.hash === location.hash)?.section.scrollIntoView({ behavior: 'instant' });
follow();
// The page buttons, the tabs and the clear button of the search start with NDS.
window.NDS?.init.ready.then(() => {
  setPages();
  if (asked.get('style') === 'solid') tabs.ndsTabs.goTo(1);
  if (search.value) NDS.Form?.refresh?.(search);
  // A shared link can hold a name that Figma changed since.
  const icon = asked.get('icon'), name = names.find((n) => n === icon) || names.find((n) => icons[n].was?.includes(icon));
  if (name) open(name); else if (icon !== null) address({ icon: '' });
});
