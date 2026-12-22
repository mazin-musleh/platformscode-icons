const PER_PAGE = 96;
const { icons } = await (await fetch('icons.json')).json();
const groups = Object.fromEntries(Object.entries(icons).filter(([, i]) => !i.retired).map(([n, i]) => [n, i.group]));
const names = Object.keys(groups);
// Icons that look the same share one tile. Each name still works in the font.
const same = new Map();
for (const set of (await (await fetch('same.json')).json()).sets) {
  const live = set.filter((n) => n in groups);
  for (const n of live) same.set(n, live);
}
const [grid, pages, count, search, group, look] = ['icon-grid', 'icon-pages', 'icon-count', 'icon-search', 'icon-group', 'icon-look'].map((id) => document.getElementById(id));
let found = names, page = 1, style = 'stroke';

group.append(...[...new Set(Object.values(groups))].sort().map((g) => new Option(g, g)));

function tile(name) {
  const icon = `<i class="pci pci-${style} pci-${name}" aria-hidden="true"></i>`;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'nds-btn nds-subtle nds-copy';
  button.dataset.copy = icon;
  button.dataset.copyAnnounce = `${name} icon copied`;
  button.innerHTML = `${icon}<span class="nds-label">${name}</span>`;
  const others = (same.get(name) || []).filter((n) => n !== name);
  if (others.length) {
    button.title = `Same picture: ${others.join(', ')}`;
    button.insertAdjacentHTML('beforeend', `<span class="icon-same">+${others.length} ${others.length === 1 ? 'name' : 'names'}</span>`);
  }
  return button;
}

function draw() {
  const start = (page - 1) * PER_PAGE, shown = found.slice(start, start + PER_PAGE);
  grid.replaceChildren(...shown.map(tile));
  count.textContent = shown.length
    ? `Icons ${(start + 1).toLocaleString('en')} to ${(start + shown.length).toLocaleString('en')} of ${found.length.toLocaleString('en')}`
    : '0 icons';
}

function filter() {
  const words = search.value.toLowerCase().split(/[\s-]+/).filter(Boolean);
  found = names.filter((n) => (!group.value || groups[n] === group.value) && words.every((w) => n.includes(w)));
  const seen = new Set();  // one tile a picture, under the first name that matches
  found = found.filter((n) => !seen.has(same.get(n)) && (!same.has(n) || seen.add(same.get(n))));
  page = 1;
  draw();
  window.NDS?.Pagination?.setTotalPages(pages, Math.ceil(found.length / PER_PAGE), 1);
}

search.addEventListener('input', filter);
group.addEventListener('change', filter);
look.addEventListener('click', (e) => {
  const picked = e.target.closest('button');
  if (!picked) return;
  style = picked.value;
  for (const b of look.children) {
    b.setAttribute('aria-pressed', b === picked);
    b.toggleAttribute('data-state', b === picked);
    if (b === picked) b.dataset.state = 'selected';
  }
  draw();
});
pages.addEventListener('nds:pagination:change', (e) => {
  page = e.detail.page;
  draw();
  document.getElementById('icons').scrollIntoView();
});
filter();
// A search typed before NDS loads leaves the page buttons at the full count.
window.NDS?.init.ready.then(() => NDS.Pagination.setTotalPages(pages, Math.ceil(found.length / PER_PAGE), page));
