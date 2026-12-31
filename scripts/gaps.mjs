// Finds the gaps in DGA's set. Run it after each Figma update.
//   npm run gaps      writes GAPS.md, the list to check, with one history row for each Figma export
//                     the counts in README.md and both pages, and the side menu of both pages, and same.json, the icons that look the same, so the preview page shows each picture once
// Every name stays in the font: a copy is a placeholder until DGA draws it. verify fails when same.json is older than src/svg.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LOOKS = ['stroke', 'solid'], S = 64;  // at 48, ( ) and [ ] in a square pass as the same
const { exported, icons } = JSON.parse(readFileSync(join(ROOT, 'icons.json'), 'utf8'));
const names = Object.keys(icons).sort();
const svg = (name, look) => readFileSync(join(ROOT, 'src/svg', `${name}-${look}.svg`), 'utf8');

// The folder of a group page. release.py names the folders of the SVG zip the same way.
export const slug = (group) => group.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-');

export function drawingsHash() {
  const hash = createHash('sha256');
  for (const n of names) for (const l of LOOKS) hash.update(n + l + svg(n, l));
  return hash.digest('hex').slice(0, 16);
}

async function main() {
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({ channel: 'chrome' });
  const pixels = await Promise.all(LOOKS.map(async (look) => {
    const page = await browser.newPage(), parts = [];
    for (let i = 0; i < names.length; i += 250) {
      parts.push(...await page.evaluate(async ([svgs, S]) => {
        const c = new OffscreenCanvas(S, S).getContext('2d', { willReadFrequently: true }), out = [];
        for (const s of svgs) {
          const img = new Image();
          img.src = 'data:image/svg+xml,' + encodeURIComponent(s.replace('<svg ', `<svg width="${S}" height="${S}" `));
          await img.decode();
          c.clearRect(0, 0, S, S); c.drawImage(img, 0, 0);
          out.push(btoa(String.fromCharCode(...c.getImageData(0, 0, S, S).data.filter((_, j) => j % 4 === 3))));
        }
        return out;
      }, [names.slice(i, i + 250).map((n) => svg(n, look)), S]));
    }
    return parts.map((p) => { const px = Buffer.from(p, 'base64'); return { px, ink: px.reduce((t, v) => t + v, 0) }; });
  }));
  await browser.close();

  // Same: every inked and every empty pixel of one has its like in the other, at most one pixel away. A line
  // that DGA nudged passes. A dot more or less, such as on a die, does not.
  const covers = (p, q) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const v = p[y * S + x];
      if (v > 85 && v < 170) continue;  // an edge
      let found = false;
      for (let b = Math.max(0, y - 1); b <= Math.min(S - 1, y + 1) && !found; b++) {
        for (let a = Math.max(0, x - 1); a <= Math.min(S - 1, x + 1) && !found; a++) found = v >= 170 ? q[b * S + a] >= 128 : q[b * S + a] < 128;
      }
      if (!found) return false;
    }
    return true;
  };
  const same = (a, b) => pixels.every((look) => {
    const p = look[a], q = look[b];
    return Math.abs(p.ink - q.ink) <= Math.min(p.ink, q.ink) * 0.15 && covers(p.px, q.px) && covers(q.px, p.px);
  });
  const sets = [];  // each icon is compared with the first of a set, so small differences cannot add up
  names.forEach((_, i) => {
    const set = sets.find(([first]) => same(first, i));
    if (set) set.push(i); else sets.push([i]);
  });
  const shared = sets.filter((s) => s.length > 1).map((s) => s.map((i) => names[i]));
  writeFileSync(join(ROOT, 'same.json'), `{\n"drawings": "${drawingsHash()}",\n"sets": [\n${shared.map((s) => JSON.stringify(s)).join(',\n')}\n]\n}\n`);
  const live = sets.filter((s) => s.some((i) => !icons[names[i]].retired)).length;  // what the page shows
  writeGaps(shared, sets.length, live, offCenter(pixels));
  writeMenu(sets);
}

// The groups in the side menu of the page, each with the number of tiles it shows.
const FIRST = 'Saudi Culture';  // it opens the menu, as no other icon set has it. The rest are in alphabetical order

function writeMenu(sets) {
  const menu = JSON.parse(readFileSync(join(ROOT, 'site/groups.json'), 'utf8'));
  const live = sets.map((s) => s.map((i) => names[i]).filter((n) => !icons[n].retired)).filter((s) => s.length);
  const groups = [...new Set(live.flat().map((n) => icons[n].group))].sort((a, b) => (b === FIRST) - (a === FIRST) || (a < b ? -1 : 1));
  const lost = groups.filter((g) => !icons[menu[g]?.icon] || !menu[g].ar);
  if (lost.length) throw new Error(`site/groups.json: pick an icon and an Arabic name for ${lost.join(', ')}`);
  const text = (t) => t.replace(/&/g, '&amp;');
  // The Arabic menu's search finds a group by its English name too, as the icon names are English.
  const item = (label, href, name, count, active, group) => `<li${active ? ' data-state="active"' : ''}${group && group !== label ? ` data-search-value="${text(group)}"` : ''}>
  <a class="nds-btn nds-subtle nds-indicator" href="${href}"${group ? ` data-group="${text(group)}"` : ''}>
    <i class="pci pci-stroke pci-${name}" aria-hidden="true"></i>
    <span class="nds-label">${text(label)}</span>
    <span class="nds-tag nds-gray nds-xs nds-rounded"><span class="nds-label">${count.toLocaleString('en')}</span></span>
  </a>
</li>`;
  for (const [path, all, label] of [['index.html', 'All Icons', (g) => g], ['ar/index.html', 'جميع الأيقونات', (g) => menu[g].ar]]) {
    const items = [item(all, './', 'grid-view', live.length, true),
      ...groups.map((g) => item(label(g), `groups/${slug(g)}/`, menu[g].icon, live.filter((s) => s.some((n) => icons[n].group === g)).length, false, g))];
    const file = join(ROOT, path), page = readFileSync(file, 'utf8');
    const next = page.replace(/( *)(<!-- groups -->\n)[\s\S]*?( *<!-- \/groups -->)/, (_, pad, open, close) => pad + open + items.join('\n').split('\n').map((l) => pad + l + '\n').join('') + close);
    if (!/<!-- groups -->/.test(page)) throw new Error(`${path}: no groups part to fill`);
    writeFileSync(file, next);
  }
}

// How far the middle of the drawing is from the middle of its 24px frame, in px of that frame.
function offCenter(pixels) {
  const out = [];
  pixels.forEach((look, l) => look.forEach(({ px }, i) => {
    let x0 = S, x1 = 0, y0 = S, y1 = 0;
    px.forEach((v, k) => { if (v > 127) { const x = k % S, y = (k - x) / S; x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } });
    const off = Math.max(Math.abs(x0 + x1 - S), Math.abs(y0 + y1 - S)) / 2 * 24 / S;
    if (off > 1) out.push([names[i], LOOKS[l], off]);
  }));
  return out.sort((a, b) => b[2] - a[2]);
}

function writeGaps(shared, pictures, livePictures, off) {
  const file = join(ROOT, 'GAPS.md');
  const word = (n) => n.replace(/-\d+$/, '');
  const mixed = shared.filter((s) => new Set(s.map(word)).size > 1), numbered = shared.filter((s) => !mixed.includes(s));
  const extra = (sets) => sets.reduce((t, s) => t + s.length - 1, 0);
  const slips = names.filter((n) => icons[n].figma), gone = names.filter((n) => icons[n].retired), renamed = names.filter((n) => icons[n].was);
  const row = `| ${exported} | ${names.length} | ${pictures} | ${extra(mixed)} | ${extra(numbered)} | ${slips.length} | ${off.length} |`;
  const history = existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter((l) => /^\| \d{4}-/.test(l) && !l.startsWith(`| ${exported} `)) : [];
  const biggest = (a, b) => b.length - a.length || (a[0] < b[0] ? -1 : 1);
  const list = (sets) => sets.sort(biggest).map((s) => `- **${s.length}** ${s.map((n) => `\`${n}\``).join(', ')}`).join('\n');
  writeFileSync(file, `# Gaps in the Figma Set

What to check in DGA's Figma file. \`npm run gaps\` writes this file after each update: do not edit it. The font copies Figma as it is and keeps every name, so a gap closes by itself when DGA fixes it.

## History

One row for each Figma export. A lower number is better.

| Export | Names | Different pictures | Copies under another word | Copies under another number | Adjusted names | Drawings off center |
|---|---|---|---|---|---|---|
${[...history, row].sort().join('\n')}

## One Picture, Different Words

Check these first: the names mean different things, but the icons look the same. ${mixed.length} pictures, ${extra(mixed)} extra names.

${list(mixed)}

## One Picture, Different Numbers

A numbered name with no drawing of its own yet, such as \`book-02\`. ${numbered.length} pictures, ${extra(numbered)} extra names.

${list(numbered)}

## Adjusted Names

The Figma name is no safe class name, or two icons have it.

| Figma | Class |
|---|---|
${slips.map((n) => `| \`${icons[n].figma}\` | \`pci-${n}\` |`).join('\n')}

## Drawings Off Center

The middle of the drawing is more than 1px from the middle of its 24px frame. Some are on purpose: a low signal keeps the place of its high bars.

| Icon | Style | Distance |
|---|---|---|
${off.map(([n, l, d]) => `| \`${n}\` | ${l === 'stroke' ? 'line' : 'solid'} | ${d.toFixed(1)}px |`).join('\n')}

## Renamed or Removed in Figma

${[...renamed.map((n) => `- \`${n}\`, before: ${icons[n].was.map((w) => `\`${w}\``).join(', ')}`), ...gone.map((n) => `- \`${n}\` is removed. The font keeps its last drawing.`)].join('\n') || 'None yet.'}
`);
  const liveNames = names.filter((n) => !icons[n].retired).length, count = (n) => n.toLocaleString('en');
  for (const f of ['README.md', 'index.html']) {
    const text = readFileSync(join(ROOT, f), 'utf8');
    writeFileSync(join(ROOT, f), text.replace(/<!-- release: changelog -->.*?<!-- \/release -->|[\d,]+ icons under [\d,]+ names|All [\d,]+ Platforms Code icons/gs,
      (m) => m.startsWith('<') ? m : m.startsWith('All') ? `All ${count(livePictures)} Platforms Code icons` : `${count(livePictures)} icons under ${count(liveNames)} names`));  // an old version keeps its own count
  }
  const ar = join(ROOT, 'ar/index.html');  // worded so that the grammar holds for any number
  writeFileSync(ar, readFileSync(ar, 'utf8').replace(/وعددها [\d,]+/g, `وعددها ${count(livePictures)}`).replace(/عدد الأيقونات [\d,]+ وعدد الأسماء [\d,]+/g, `عدد الأيقونات ${count(livePictures)} وعدد الأسماء ${count(liveNames)}`));
  console.log(`${names.length} names, ${pictures} pictures. Copies: ${extra(mixed)} under another word, ${extra(numbered)} under another number. ${slips.length} names adjusted, ${off.length} drawings off center. See GAPS.md`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
