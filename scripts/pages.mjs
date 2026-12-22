// Writes a page for each icon group in both languages, icons/{group}/ and ar/icons/{group}/, and sitemap.xml.
//   npm run pages      after build.py or an edit to index.html, ar/index.html or groups.json; npm run gaps runs it too
// Search engines read the icon names here: the main page gets its icons from JavaScript.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { slug } from './gaps.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), SITE = 'https://icons.ndsvanilla.dev/', PER_PAGE = 96;
const read = (file) => readFileSync(join(ROOT, file), 'utf8');
const { icons } = JSON.parse(read('icons.json')), menu = JSON.parse(read('site/groups.json'));
const names = Object.keys(icons).filter((n) => !icons[n].retired);
const setOf = new Map(JSON.parse(read('same.json')).sets.flatMap((s) => { const live = s.filter((n) => names.includes(n)); return live.map((n) => [n, live]); }));
const text = (t) => t.replace(/&/g, '&amp;');
const ltr = (n) => `<bdi dir="ltr">${n}</bdi>`;

const LANGS = [{
  dir: '', site: 'Platforms Code Icons', more: (n) => `+${n} ${n === 1 ? 'name' : 'names'}`,
  title: (g) => `${g.replace(/ Icons$/, '')} Icons`,
  about: (g, n, some) => `${n} ${g.replace(/ Icons$/, '')} icons from Platforms Code, the design system of the Digital Government Authority (DGA) of Saudi Arabia, as a web font and SVG files, each in a line and a solid style. Some of them: ${some.join(', ')}.`,
}, {
  dir: 'ar/', site: 'أيقونات كود المنصات', more: (n) => `أسماء أخرى: ${n}`,
  title: (g) => menu[g].arTitle || `أيقونات ${menu[g].ar}`,
  about: (g, n, some) => `${menu[g].arTitle || `أيقونات ${menu[g].ar}`} من كود المنصات، نظام التصميم الصادر عن هيئة الحكومة الرقمية، في خط ويب وملفات SVG، ولكل أيقونة نمطان: خطي وممتلئ. عدد الأيقونات ${n}، ومنها: ${some.join('، ')}.`,
}];

/** Replaces the one match, or stops: a page must not go out half written. */
function swap(page, from, to, what) {
  const parts = page.split(from);
  if (parts.length !== 2) throw new Error(`${what}: found ${parts.length - 1} times, not once`);
  return parts.join(to);
}
const cut = (page, re, to = '') => { if (!re.test(page)) throw new Error(`no match for ${re}`); return page.replace(re, () => to); };

/** The tiles of a group, as site.js picks them: one for a picture, under its first name in the group. */
function tilesOf(group) {
  const seen = new Set();
  return names.filter((n) => icons[n].group === group && !seen.has(setOf.get(n)) && (!setOf.has(n) || seen.add(setOf.get(n))));
}

function write(lang, group) {
  const { dir } = lang, tiles = tilesOf(group), path = `${dir}icons/${slug(group)}/`, title = lang.title(group);
  const words = [...new Map(tiles.map((n) => [n.replace(/-.*/, ''), n]).reverse()).values()].reverse().slice(0, 5);
  let page = read(`${dir}index.html`);

  // Only what is about this group: the rest stays on the main page, one link away.
  const note = page.match(/<div class="nds-alert nds-card nds-inline"[\s\S]*?<\/p>\s*<\/div>\s*<\/div>\s*<\/div>/)[0];
  for (const id of ['usage', 'changelog']) page = page.replace(new RegExp(` *<section id="${id}"[\\s\\S]*?</section>\n`), '');
  page = cut(page, / *<section id="about"[\s\S]*?<\/section>\n/, `        <section class="nds-content-section">\n          <div class="nds-section-wrapper">\n            <div class="nds-section-body">\n                ${note}\n            </div>\n          </div>\n        </section>\n`);
  page = cut(page, / *<div class="nds-section-action nds-wrap">[\s\S]*?(?= *<h1)/);
  page = cut(page, / *<div class="nds-section-meta">[\s\S]*?(?= *<p class="nds-section-description">)/);
  page = cut(page, /(?<=<section id="icons"[\s\S]*?) *<div class="nds-section-head">[\s\S]*?<\/div>\n/);

  page = cut(page, /<title>.*<\/title>/, `<title>${text(title)} | ${lang.site}</title>`);
  page = cut(page, /(?<=<meta property="og:title" content=")[^"]*/, text(title));
  for (const key of ['name="description"', 'property="og:description"']) page = cut(page, new RegExp(`(?<=<meta ${key} content=")[^"]*`), text(lang.about(group, tiles.length, words)));
  page = cut(page, /(?<=<h1 class="nds-section-title">)[^<]*/, text(title));
  page = cut(page, /(?<=<p class="nds-section-description">)[^<]*/, text(lang.about(group, tiles.length, words.map(ltr))));
  page = swap(page, `rel="canonical" href="${SITE}${dir}"`, `rel="canonical" href="${SITE}${path}"`, 'canonical');
  page = swap(page, `property="og:url" content="${SITE}${dir}"`, `property="og:url" content="${SITE}${path}"`, 'og:url');
  for (const [code, d] of [['en', ''], ['ar', 'ar/'], ['x-default', '']]) page = swap(page, `hreflang="${code}" href="${SITE}${d}"`, `hreflang="${code}" href="${SITE}${d}icons/${slug(group)}/"`, code);

  page = swap(page, '<body>', `<body data-group="${text(group)}">`, 'body');
  page = swap(page, '<li data-state="active">', '<li>', 'active row');
  page = cut(page, new RegExp(`<li>(?=\\s*<a [^>]*data-group="${text(group)}")`), '<li data-state="active">');
  page = cut(page, /data-total-pages="\d+"/, `data-total-pages="${Math.ceil(tiles.length / PER_PAGE)}"`);
  const html = tiles.map((n) => {
    const more = (setOf.get(n)?.length || 1) - 1;
    return `<button type="button" class="nds-btn nds-subtle" data-icon="${n}"><i class="pci pci-stroke pci-${n}" aria-hidden="true"></i><span class="nds-label" dir="ltr">${n}</span>${more ? `<span class="icon-same">${lang.more(more)}</span>` : ''}</button>`;
  }).join('\n');
  page = cut(page, /(<div class="nds-grid icon-grid nds-empty") aria-busy="true"([^>]*>)(?=<\/div>)/, page.match(/<div class="nds-grid icon-grid nds-empty" aria-busy="true"([^>]*>)/)[0].replace(' aria-busy="true"', '') + `\n${html}\n`);

  // The page is deeper than its model, so each relative link starts from the root again.
  const up = '../'.repeat(path.split('/').length - 1);
  const move = (href) => { const u = new URL(href, `http://x/${dir}`); return (up + u.pathname.slice(1) + u.search + u.hash); };
  page = page.replace(/(href|src)="(?!https?:|#|data:)([^"]*)"/g, (_, a, href) => `${a}="${move(href)}"`)
    .replace(/link\.href = '([^']*)'/, (_, href) => `link.href = '${move(href)}'`)
    .replace(/href="#(usage|changelog|about)"/g, (_, id) => `href="${up}${dir}#${id}"`);
  page = cut(page, /(?<=<li class="nds-nav-item nds-icon-only lang">\s*<a href=")[^"]*/, `${up}${dir ? '' : 'ar/'}icons/${slug(group)}/`);

  mkdirSync(join(ROOT, path), { recursive: true });
  writeFileSync(join(ROOT, path, 'index.html'), page.replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n<!-- Written by scripts/pages.mjs: do not edit -->\n'));
  return path;
}

const groups = Object.keys(menu).filter((g) => names.some((n) => icons[n].group === g)), urls = ['', 'ar/'];
for (const lang of LANGS) {
  rmSync(join(ROOT, lang.dir, 'icons'), { recursive: true, force: true });
  for (const group of groups) urls.push(write(lang, group));
}
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`${urls.length - 2} group pages, ${urls.length} addresses in sitemap.xml`);
