// Writes the site to _site/, as GitHub serves it: the main pages and their files, a page for each icon group
// in both languages, groups/{group}/ and ar/groups/{group}/, 404.html, ar/404.html and sitemap.xml. To look at it here, serve _site/.
// icons/{group}/ was the first address: a page there sends the visitor on, for links made before.
//   npm run pages      after build.py or an edit to index.html, ar/index.html or groups.json; npm run gaps runs it too
// Search engines read the icon names here: the main page gets its icons from JavaScript.
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { slug } from './gaps.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, '_site'), SITE = 'https://icons.ndsvanilla.dev/', PER_PAGE = 96;
const read = (file) => readFileSync(join(ROOT, file), 'utf8');
const { icons } = JSON.parse(read('icons.json')), menu = JSON.parse(read('site/groups.json'));
const names = Object.keys(icons).filter((n) => !icons[n].retired);
const setOf = new Map(JSON.parse(read('same.json')).sets.flatMap((s) => { const live = s.filter((n) => names.includes(n)); return live.map((n) => [n, live]); }));
const text = (t) => t.replace(/&/g, '&amp;');

// Arabic counts 3 to 10 with the plural, and 11 to 99 with the singular.
const arCount = (n) => `${n} ${new Intl.PluralRules('ar').select(n) === 'few' ? 'أيقونات' : 'أيقونة'}`;

const LANGS = [{
  dir: '', site: 'Platforms Code Icons', home: 'Home', trail: 'Breadcrumb', lost: ['Page not found', 'The page you are looking for was moved or does not exist.', 'Back to Home'], more: (n) => `+${n} ${n === 1 ? 'name' : 'names'}`,
  title: (g) => `${g.replace(/ Icons$/, '')} Icons`,
  about: (g, n, some) => `${n} ${g.replace(/ Icons$/, '')} icons from Platforms Code, the DGA design system, as a web font and SVG files: ${some.join(', ')}.`,
  hero: (g, n) => `${n} ${g.replace(/ Icons$/, '')} icons from Platforms Code, in line and solid styles, as a web font and SVG files.`,
}, {
  dir: 'ar/', site: 'أيقونات كود المنصات', home: 'الرئيسية', trail: 'مسار التنقل', lost: ['الصفحة غير موجودة', 'الصفحة التي تبحث عنها انتقلت إلى عنوان آخر أو لم تعد موجودة.', 'العودة إلى الرئيسية'], more: (n) => `أسماء أخرى: ${n}`,
  title: (g) => menu[g].arTitle || `أيقونات ${menu[g].ar}`,
  about: (g, n, some) => `${arCount(n)} من كود المنصات، نظام التصميم الموحد، في خط ويب وملفات SVG، منها: ${some.join('، ')}.`,
  hero: (g, n) => `${arCount(n)} من كود المنصات بنمطين: خطي وممتلئ، في خط ويب وملفات SVG.`,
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
  const { dir } = lang, tiles = tilesOf(group), path = `${dir}groups/${slug(group)}/`, title = lang.title(group);
  // Icon names in the search result only: on the page, the icons are right below.
  const words = [...new Map(tiles.map((n) => [n.replace(/-.*/, ''), n]).reverse()).values()].reverse().slice(0, 5);
  let page = read(`${dir}index.html`);

  // Only what is about this group: the rest stays on the main page, one link away.
  const note = page.match(/<div class="nds-alert nds-card nds-inline"[\s\S]*?<\/p>\s*<\/div>\s*<\/div>\s*<\/div>/)[0];
  for (const id of ['usage', 'changelog']) page = page.replace(new RegExp(` *<section id="${id}"[\\s\\S]*?</section>\n`), '');
  page = cut(page, / *<section id="about"[\s\S]*?<\/section>\n/, `        <section class="nds-content-section">\n          <div class="nds-section-wrapper">\n            <div class="nds-section-body">\n                ${note}\n            </div>\n          </div>\n        </section>\n`);
  page = cut(page, / *<div class="nds-section-meta">[\s\S]*?(?= *<p class="nds-section-description">)/);
  // No lookbehind over the whole section: it took 3 seconds a page.
  page = cut(page, /<section id="icons"[\s\S]*?<div class="nds-section-head">[\s\S]*?<\/div>\n/, page.match(/<section id="icons"[\s\S]*?(?= *<div class="nds-section-head">)/)?.[0]);

  page = cut(page, /<title>.*<\/title>/, `<title>${text(title)} | ${lang.site}</title>`);
  page = cut(page, /(?<=<meta property="og:title" content=")[^"]*/, text(title));
  for (const key of ['name="description"', 'property="og:description"']) page = cut(page, new RegExp(`(?<=<meta ${key} content=")[^"]*`), text(lang.about(group, tiles.length, words)));
  page = cut(page, /(?<=<h1 class="nds-section-title">)[^<]*/, text(title));
  page = cut(page, /(?<=<p class="nds-section-description">)[^<]*/, text(lang.hero(group, tiles.length)));
  page = swap(page, `rel="canonical" href="${SITE}${dir}"`, `rel="canonical" href="${SITE}${path}"`, 'canonical');
  page = swap(page, `property="og:url" content="${SITE}${dir}"`, `property="og:url" content="${SITE}${path}"`, 'og:url');
  for (const [code, d] of [['en', ''], ['ar', 'ar/'], ['x-default', '']]) page = swap(page, `hreflang="${code}" href="${SITE}${d}"`, `hreflang="${code}" href="${SITE}${d}groups/${slug(group)}/"`, code);

  page = cut(page, /(?<=<section class="nds-hero-section nds-sub"[^>]*>\n)/, `      <nav class="nds-breadcrumb-nav" aria-label="${lang.trail}" data-i18n-aria-label="breadcrumb.breadcrumb">
        <ol class="nds-breadcrumb">
          <li><a href="./">${lang.home}</a></li>
          <li aria-current="page">${text(title)}</li>
        </ol>
      </nav>
`);
  // The same trail for search engines.
  const trail = [[lang.home, dir], [title, path]].map(([name, at], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + at }));
  page = swap(page, '</head>', `  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail })}</script>\n</head>`, 'head');
  page = swap(page, '<body>', `<body data-group="${text(group)}">`, 'body');
  page = swap(page, '<li data-state="active">', '<li>', 'active row');
  page = cut(page, new RegExp(`<li(?=[^>]*>\\s*<a [^>]*data-group="${text(group)}")`), '<li data-state="active"');
  page = cut(page, /data-total-pages="\d+"/, `data-total-pages="${Math.ceil(tiles.length / PER_PAGE)}"`);
  const html = tiles.map((n) => {
    const more = (setOf.get(n)?.length || 1) - 1;
    return `<button type="button" class="nds-btn nds-subtle" data-icon="${n}"><i class="pci pci-stroke pci-${n}" aria-hidden="true"></i><span class="nds-label" dir="ltr">${n}</span>${more ? `<span class="icon-same">${lang.more(more)}</span>` : ''}</button>`;
  }).join('\n');
  page = cut(page, /(<div class="nds-grid icon-grid nds-empty") aria-busy="true"([^>]*>)<div class="nds-loading[^>]*><\/div>(?=<\/div>)/, page.match(/<div class="nds-grid icon-grid nds-empty" aria-busy="true"([^>]*>)/)[0].replace(' aria-busy="true"', '') + `\n${html}\n`);

  // The page is deeper than its model, so each relative link starts from the root again.
  const up = '../'.repeat(path.split('/').length - 1);
  const move = (href) => { const u = new URL(href, `http://x/${dir}`); return (up + u.pathname.slice(1) + u.search + u.hash); };
  page = page.replace(/(href|src)="(?!https?:|#|data:)([^"]*)"/g, (_, a, href) => `${a}="${move(href)}"`)
    .replace(/link\.href = '([^']*)'/, (_, href) => `link.href = '${move(href)}'`)
    .replace(/href="#(usage|changelog|about)"/g, (_, id) => `href="${up}${dir}#${id}"`);
  page = cut(page, /(?<=<li class="nds-nav-item nds-icon-only nds-pinned lang">\s*<a href=")[^"]*/, `${up}${dir ? '' : 'ar/'}groups/${slug(group)}/`);

  if (existsSync(join(OUT, path))) throw new Error(`${path} is taken: the group ${group} needs another address`);
  mkdirSync(join(OUT, path), { recursive: true });
  writeFileSync(join(OUT, path, 'index.html'), page.replace('<!DOCTYPE html>\n', `<!DOCTYPE html>\n${MARK}\n`));

  const old = `${dir}icons/${slug(group)}/`;
  mkdirSync(join(OUT, old), { recursive: true });
  writeFileSync(join(OUT, old, 'index.html'), `<!DOCTYPE html>\n${MARK}\n<html lang="${dir ? 'ar' : 'en'}"><head><meta charset="utf-8"><title>${text(title)}</title><link rel="canonical" href="${SITE}${path}"><meta http-equiv="refresh" content="0; url=../../groups/${slug(group)}/"></head><body><a href="../../groups/${slug(group)}/">${text(title)}</a></body></html>\n`);
  return path;
}

/** GitHub Pages shows 404.html at any wrong address, in any folder: so the links start from the root, and a script sends /ar/ to the Arabic page. */
function notFound({ dir, site, lost: [title, about, back] }) {
  const send = dir ? '' : `\n    <script>if (/^\\/ar\\/(?!404\\.html$)/.test(location.pathname)) location.replace('/ar/404.html');</script>`;
  let page = read(`${dir}index.html`);
  page = cut(page, /<title>.*<\/title>/, `<title>${title} | ${site}</title>\n    <meta name="robots" content="noindex">${send}`);
  page = page.replace(/ *<(?:link rel="(?:canonical|alternate)"|meta (?:property="og:|name="(?:twitter:|description)))[^>]*>\n/g, '');
  // Copied from the NDS 404 template.
  page = cut(page, /<main>[\s\S]*<\/main>/, `<main>
    <div class="nds-content-layout">
      <div class="nds-content" id="main-content">
        <section id="404" class="nds-content-section nds-status-section">
          <div class="nds-section-wrapper">
            <div class="nds-section-image">
              <img src="/site/nds/img/404.svg" width="458" height="324" alt="">
            </div>
            <div class="nds-section-head">
              <h1 class="nds-section-title">${title}</h1>
              <p class="nds-section-description">${about}</p>
            </div>
            <div class="nds-section-action">
              <a href="./" class="nds-btn nds-primary">
                <span class="nds-label">${back}</span>
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  </main>`);
  page = cut(page, / *<dialog id="icon-modal"[\s\S]*?<\/dialog>\n/);
  page = cut(page, / *<script type="module" src="[^"]*site\.js"><\/script>\n/);
  page = swap(page, ' data-state="current" aria-current="true"', '', 'current link');
  const root = (href) => { const u = new URL(href, `http://x/${dir}`); return u.pathname + u.search + u.hash; };
  page = page.replace(/(href|src)="(?!https?:|#main-content|data:)([^"]*)"/g, (_, a, href) => `${a}="${root(href)}"`).replace(/link\.href = '([^']*)'/, (_, href) => `link.href = '${root(href)}'`);
  writeFileSync(join(OUT, dir, '404.html'), page.replace('<!DOCTYPE html>\n', `<!DOCTYPE html>\n${MARK}\n`));
}

const MARK = '<!-- Written by scripts/pages.mjs: do not edit -->';
const groups = Object.keys(menu).filter((g) => names.some((n) => icons[n].group === g)), urls = ['', 'ar/'];
// The SVG files stay from the last run: a virus scanner makes thousands of copies take minutes.
mkdirSync(join(OUT, 'src/svg'), { recursive: true });
for (const f of readdirSync(OUT)) if (f !== 'src') rmSync(join(OUT, f), { recursive: true });
const svgs = new Set(readdirSync(join(ROOT, 'src/svg'))), old = new Set(readdirSync(join(OUT, 'src/svg')));
for (const f of old) if (!svgs.has(f)) rmSync(join(OUT, 'src/svg', f));
for (const f of svgs) {
  const from = join(ROOT, 'src/svg', f), to = join(OUT, 'src/svg', f);
  // Size and date, not the content: opening a file is the slow part.
  const a = statSync(from), b = old.has(f) && statSync(to);
  if (!b || a.size !== b.size || a.mtimeMs > b.mtimeMs) copyFileSync(from, to);
}
// What the site serves from the repo: a new file for the site goes here.
for (const f of ['index.html', 'ar/index.html', 'site', 'dist', 'icons.json', 'same.json', 'robots.txt', 'CNAME']) cpSync(join(ROOT, f), join(OUT, f), { recursive: true });
for (const lang of LANGS) for (const group of groups) urls.push(write(lang, group));
LANGS.forEach(notFound);
// The main pages tell search engines what this is: a code project of its own, built from the DGA icons.
for (const { dir, site } of LANGS) {
  const page = read(`${dir}index.html`), repo = 'https://github.com/mazin-musleh/platformscode-icons';
  const about = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebSite', '@id': `${SITE}#website`, name: site, alternateName: LANGS.map((l) => l.site).filter((n) => n !== site), url: SITE, inLanguage: dir ? 'ar' : 'en' },
    { '@type': 'SoftwareSourceCode', '@id': `${SITE}#code`, name: site, description: page.match(/<meta name="description" content="([^"]*)"/)[1], url: SITE + dir, image: `${SITE}site/share.png`, codeRepository: repo, programmingLanguage: 'CSS', license: 'https://opensource.org/license/mit', isAccessibleForFree: true,
      author: { '@type': 'Person', name: 'Mazin Musleh', url: 'https://www.linkedin.com/in/mazin-musleh/' },
      isBasedOn: { '@type': 'CreativeWork', name: 'Icons - Platforms Code', url: 'https://www.figma.com/community/file/1392269191144731080', license: 'https://creativecommons.org/licenses/by/4.0/', creator: { '@type': 'GovernmentOrganization', name: 'Digital Government Authority', url: 'https://dga.gov.sa/' } } },
  ] };
  writeFileSync(join(OUT, dir, 'index.html'), swap(page, '</head>', `  <script type="application/ld+json">${JSON.stringify(about)}</script>\n</head>`, 'head'));
}
// A new address for each change, as the fonts have: a page with an old stylesheet from the cache shows no new icon.
const stamp = Object.fromEntries(['dist/css/pci.min.css', 'site/site.css', 'site/site.js'].map((f) => [f, createHash('sha256').update(readFileSync(join(ROOT, f))).digest('hex').slice(0, 8)]));
for (const path of [...urls.map((u) => `${u}index.html`), '404.html', 'ar/404.html']) {
  const page = readFileSync(join(OUT, path), 'utf8');
  writeFileSync(join(OUT, path), page.replace(/(["'](?:\.\.\/|\/)*)(dist\/css\/pci\.min\.css|site\/site\.(?:css|js))(?=["'])/g, (_, start, f) => `${start}${f}?v=${stamp[f]}`));
}
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`${urls.length - 2} group pages, ${urls.length} addresses in sitemap.xml`);
