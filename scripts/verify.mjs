// Compares every glyph with its SVG, in Chrome, through the real CSS: the full font at 192px,
// where a small break shows, and the slices, cut from the same glyphs, at 96px.
//   npm run verify            exits 1 on a missing or wrong drawing
//   npm run verify -- 480     the full fonts only, at that size: a closer look at the edges
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPE = { '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  const path = normalize(join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (req.url === '/blank') return res.setHeader('content-type', 'text/html').end('<!doctype html>');
  if (!path.startsWith(ROOT)) return res.writeHead(403).end();
  try {
    const body = await readFile(path);
    res.setHeader('content-type', TYPE[extname(path)] || 'application/octet-stream').end(body);
  } catch { res.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}`;

const icons = JSON.parse(readFileSync(join(ROOT, 'icons.json'), 'utf8')).icons;
const codes = Object.fromEntries(Object.entries(icons).map(([n, i]) => [n, i.code]));

// Every name, and every old name of a renamed icon, has its class with the right code.
let lost = 0;
for (const css of ['pci.css', 'pci.min.css', 'pci-full.css', 'pci-full.min.css']) {
  const classes = new Map();
  for (const [, names, code] of readFileSync(join(ROOT, 'dist/css', css), 'utf8').matchAll(/(\.pci-[^{}]*::before) ?\{ ?content: ?"\\([0-9a-f]+)"/g)) {
    for (const name of names.split(/, ?/)) classes.set(name.slice(5, -8), parseInt(code, 16));
  }
  const wrong = Object.entries(icons).flatMap(([n, i]) => [n, ...(i.was || [])].filter((x) => classes.get(x) !== i.code));
  lost += wrong.length;
  console.log(`${css}: ${classes.size} names, ${wrong.length} wrong ${wrong.slice(0, 20).join(', ')}`);
}

const browser = await chromium.launch({ channel: 'chrome' });

async function check(look, css, size) {
  const page = await browser.newPage();
  await page.goto(base + '/blank');
  const drawings = Object.entries(codes).map(([n, c]) => [`${n}-${look}`, c]);
  const { bad, near } = await page.evaluate(async ({ icons, look, css, S }) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `/dist/css/${css}` });
    await new Promise((ok, no) => { link.onload = ok; link.onerror = no; document.head.append(link); });
    const font = `${S}px "pci-${look}"`;
    const ctx = () => Object.assign(document.createElement('canvas'), { width: S, height: S }).getContext('2d', { willReadFrequently: true });
    const a = ctx(), b = ctx(), bad = [], near = [];
    b.font = font;
    const one = async ([name, code]) => {
      const text = String.fromCodePoint(code);
      const [svg, faces] = await Promise.all([fetch(`/src/svg/${name}.svg`).then((r) => r.text()), document.fonts.load(font, text)]);
      const img = new Image();
      img.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', `<svg width="${S}" height="${S}" `));
      await img.decode();
      if (faces.length !== 1) return bad.push({ name, why: `${faces.length} font faces` });
      a.clearRect(0, 0, S, S); a.drawImage(img, 0, 0);
      b.clearRect(0, 0, S, S); b.fillText(text, 0, S);
      const p = a.getImageData(0, 0, S, S).data, q = b.getImageData(0, 0, S, S).data;
      const off = (i) => Math.abs(p[i * 4 + 3] - q[i * 4 + 3]);
      let ink = 0, diff = 0, blob = 0;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const i = y * S + x;
        ink += p[i * 4 + 3]; diff += off(i);
        // Edge smoothing differs by one pixel at most; a 2x2 block that differs is a wrong shape.
        if (x < S - 1 && y < S - 1 && [i, i + 1, i + S, i + S + 1].every((j) => off(j) > 110)) blob++;
      }
      if (!ink || blob || diff / ink > 0.12) bad.push({ name, blob, diff: +(diff / (ink || 1)).toFixed(3), why: ink ? 'shape differs' : 'SVG is empty' });
      else near.push([+(diff / ink).toFixed(3), name]);
    };
    // The icon box is 1em square and stands on the baseline, inside any text font and line height. The drawing
    // is compared from the baseline too, so it sits in the box where it sits in its Figma frame.
    for (const text of ['font: 24px/1.5 Arial', 'font: 24px/normal Times New Roman', 'font: 24px/3 Tahoma']) {
      const p = Object.assign(document.createElement('p'), { style: text, innerHTML: `Text <i class="pci pci-${look} pci-home-01"></i><b style="display:inline-block"></b>` });
      document.body.append(p);
      await document.fonts.ready;
      const { width, height, bottom } = p.querySelector('i').getBoundingClientRect();
      const sink = bottom - p.lastChild.getBoundingClientRect().bottom;  // an empty inline-block marks the baseline
      if (width !== 24 || height !== 24 || Math.abs(sink) > 0.01) bad.push({ name: `box in "${text}"`, why: `${width} x ${height}, not 24 x 24, or ${sink}px off the baseline` });
    }
    for (let i = 0; i < icons.length; i += 50) await Promise.all(icons.slice(i, i + 50).map(one));
    return { bad, near: near.sort((x, y) => y[0] - x[0]).slice(0, 5) };
  }, { icons: drawings, look, css, S: size });
  await page.close();
  return { css: `${css} ${look}`, checked: drawings.length, bad, near };
}

const close = Number(process.argv[2]);
const runs = await Promise.all(['stroke', 'solid'].flatMap((l) => close
  ? [check(l, 'pci-full.min.css', close)]
  : [check(l, 'pci.min.css', 96), check(l, 'pci-full.min.css', 192)]));
await browser.close();
server.close();
for (const { css, checked, bad, near } of runs) {
  console.log(`${css}: ${checked} checked, ${bad.length} wrong; closest calls ${near.map(([d, n]) => `${n} ${d}`).join(', ')}`);
  bad.sort((x, y) => (y.blob || 0) - (x.blob || 0)).slice(0, 40).forEach((b) => console.log('  ', JSON.stringify(b)));
}
process.exit(lost || runs.some((r) => r.bad.length) ? 1 : 0);
