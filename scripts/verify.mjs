// Compares every glyph with its SVG, in a real browser, through the real CSS: the full font at 192px,
// where a small break shows, and the slices, cut from the same glyphs, at 96px.
//   ENGINE=webkit npm run verify    in Safari's engine, from Playwright's cache; ENGINE=firefox in the installed Firefox
//   npm run verify            exits 1 on a missing or wrong drawing
//   npm run verify -- 480     the full fonts only, at that size: a closer look at the edges
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright-core';
import { drawingsHash } from './gaps.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPE = { '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
let onResult;
const server = createServer(async (req, res) => {
  const path = normalize(join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  const html = (body) => res.setHeader('content-type', 'text/html').end('<!doctype html>' + body);
  const [, page, i] = req.url.match(/^\/(blank|frames|frame|result|csp)(?:\/(\d+))?$/) || [];
  if (page === 'blank') return html('');
  // A strict site: it blocks the font inside the CSS.
  if (page === 'csp') return res.setHeader('content-security-policy', "default-src 'self'; style-src 'self' 'unsafe-inline'"), html('');
  if (page === 'frames') return html(runs.map((_, n) => `<iframe src="/frame/${n}" width="600" height="300"></iframe>`).join(''));
  if (page === 'frame') return html(`<body><script>${compare}
    compare(${JSON.stringify(runs[i])}).catch((e) => ({ error: String(e) }))
      .then((r) => fetch('/result/${i}', { method: 'POST', body: JSON.stringify({ ...r, agent: navigator.userAgent }) }));</script>`);
  if (page === 'result') {
    let body = '';
    for await (const part of req) body += part;
    onResult(i, JSON.parse(body));
    return res.end();
  }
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

if (JSON.parse(readFileSync(join(ROOT, 'same.json'), 'utf8')).drawings !== drawingsHash()) {
  lost++;
  console.log('same.json: older than src/svg. Run npm run gaps');
}

// Runs in the page.
async function compare({ icons, look, css, S }) {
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
  for (const [text, flip] of ['font: 24px/1.5 Arial', 'font: 24px/normal Times New Roman', 'font: 24px/3 Tahoma'].flatMap((t) => [[t, ''], [t, ' pci-flip-ltr']])) {
    const p = Object.assign(document.createElement('p'), { style: text, innerHTML: `Text <i class="pci pci-${look} pci-home-01${flip}"></i><b style="display:inline-block"></b>` });
    document.body.append(p);
    // The first use starts the font, and WebKit takes a moment even for one inside the CSS.
    await Promise.all([document.fonts.load('24px "pci-blank"', ' '), document.fonts.load(`24px "pci-${look}"`, String.fromCodePoint(icons.find(([n]) => n.startsWith('home-01-'))[1]) + ' ')]);
    await new Promise((r) => setTimeout(r, 50));
    const { width, height, bottom } = p.querySelector('i').getBoundingClientRect();
    const sink = bottom - p.lastChild.getBoundingClientRect().bottom;  // an empty inline-block marks the baseline
    if (width !== 24 || height !== 24 || Math.abs(sink) > 0.01) bad.push({ name: `box in "${text}"${flip}`, why: `${width} x ${height}, not 24 x 24, or ${sink}px off the baseline` });
  }
  // The styles of the text around an icon change neither its box nor its strokes.
  for (const text of ['font-weight: 700', 'letter-spacing: 4px', 'letter-spacing: -2px', 'text-indent: 30px', '-webkit-text-stroke: 1px red']) {
    const p = Object.assign(document.createElement('p'), { style: `font-size: 24px; ${text}`, innerHTML: `<i class="pci pci-${look} pci-home-01"></i>` });
    document.body.append(p);
    const { width, height } = p.firstChild.getBoundingClientRect(), s = getComputedStyle(p.firstChild, '::before');
    const got = [width, height, s.fontWeight, s.letterSpacing, s.textIndent, s.webkitTextStrokeWidth].join(' ');
    if (got !== '24 24 400 normal 0px 0px') bad.push({ name: `icon in "${text}"`, why: got });
    p.remove();
  }
  // Under a policy that blocks data: fonts, the icon still stands on the baseline.
  const strict = Object.assign(document.createElement('iframe'), { src: '/csp' });
  await new Promise((ok) => { strict.onload = ok; document.body.append(strict); });
  const inside = strict.contentDocument, sheet = Object.assign(inside.createElement('link'), { rel: 'stylesheet', href: `/dist/css/${css}` });
  await new Promise((ok, no) => { sheet.onload = ok; sheet.onerror = no; inside.head.append(sheet); });
  inside.body.innerHTML = `<p style="font: 24px/1.5 Arial">Text <i class="pci pci-${look} pci-home-01"></i><b style="display:inline-block"></b></p>`;
  // Measured after the fonts settle: before that, the icon can stand right for a moment.
  await Promise.allSettled([`24px "pci-blank"`, `24px "pci-${look}"`].map((f) => inside.fonts.load(f, String.fromCodePoint(icons.find(([n]) => n.startsWith('home-01-'))[1]) + ' ')));
  await new Promise((r) => setTimeout(r, 500));
  const low = inside.querySelector('i').getBoundingClientRect().bottom - inside.querySelector('b').getBoundingClientRect().bottom;
  if (Math.abs(low) > 0.01) bad.push({ name: 'icon under a strict policy', why: `${low}px off the baseline` });
  strict.remove();
  // pci-flip-rtl mirrors the drawing where the nearest dir is rtl, and pci-flip-ltr where it is ltr.
  for (const [open, dir] of [['<p>', 'ltr'], ['<p dir="rtl">', 'rtl'], ['<p dir="rtl"><span dir="ltr">', 'ltr'], ['<p dir="ltr"><span dir="rtl">', 'rtl']]) {
    for (const flip of ['', 'rtl', 'ltr']) {
      const box = Object.assign(document.createElement('div'), { innerHTML: `${open}<i class="pci pci-${look} pci-home-01${flip && ` pci-flip-${flip}`}"></i>` });
      document.body.append(box);
      const turned = getComputedStyle(box.querySelector('i'), '::before').transform;
      if (turned !== (flip === dir ? 'matrix(-1, 0, 0, 1, 0, 0)' : 'none')) bad.push({ name: `flip-${flip || 'none'} in ${open}`, why: turned });
      box.remove();
    }
  }
  for (let i = 0; i < icons.length; i += 50) await Promise.all(icons.slice(i, i + 50).map(one));
  return { bad, near: near.sort((x, y) => y[0] - x[0]).slice(0, 5) };
}

const close = Number(process.argv[2]);
const runs = ['stroke', 'solid'].flatMap((look) => (close ? [['pci-full.min.css', close]] : [['pci.min.css', 96], ['pci-full.min.css', 192]])
  .map(([css, S]) => ({ look, css, S, icons: Object.entries(codes).map(([n, c]) => [`${n}-${look}`, c]) })));

async function inPlaywright(browser) {
  console.log(browser.version());
  const results = await Promise.all(runs.map(async (run) => {
    const page = await browser.newPage();
    await page.goto(base + '/blank');
    return page.evaluate(compare, run);
  }));
  await browser.close();
  return results;
}

// The installed Firefox opens one page with a frame for each run, and each frame posts its result.
async function inFirefox() {
  const exe = [process.env.FIREFOX_PATH, 'C:/Program Files/Mozilla Firefox/firefox.exe', '/Applications/Firefox.app/Contents/MacOS/firefox', '/usr/bin/firefox']
    .find((f) => f && existsSync(f));
  if (!exe) throw new Error('Firefox not found: set FIREFOX_PATH');
  const profile = mkdtempSync(join(tmpdir(), 'pci-firefox-'));
  const results = [];
  const all = new Promise((ok, no) => {
    onResult = (i, result) => {
      if (result.error) no(new Error(result.error));
      results[i] = result;
      if (Object.keys(results).length === runs.length) ok();
    };
    setTimeout(() => no(new Error('Firefox sent no result in 3 minutes')), 180000).unref();
  });
  // Firefox can restart itself: it then drops --headless and gets a new process id. The variable stays, and the profile name finds it.
  spawn(exe, ['--headless', '--no-remote', '--profile', profile, base + '/frames'], { stdio: 'ignore', env: { ...process.env, MOZ_HEADLESS: '1' } });
  try { await all; } finally {
    const id = basename(profile);
    if (process.platform === 'win32') spawnSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process -Filter "Name='firefox.exe'" | Where-Object { $_.CommandLine -like '*${id}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`]);
    else spawnSync('pkill', ['-f', id]);
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
  console.log(results[0].agent);
  return results;
}

const engine = process.env.ENGINE || 'chrome';
process.stdout.write(engine + ' ');
const results = await {
  chrome: async () => inPlaywright(await chromium.launch({ channel: 'chrome' })),
  webkit: async () => inPlaywright(await webkit.launch()),
  firefox: inFirefox,
}[engine]();
server.close();
runs.forEach(({ css, look, icons: { length } }, i) => {
  const { bad, near } = results[i];
  console.log(`${css} ${look}: ${length} checked, ${bad.length} wrong; closest calls ${near.map(([d, n]) => `${n} ${d}`).join(', ')}`);
  bad.sort((x, y) => (y.blob || 0) - (x.blob || 0)).slice(0, 40).forEach((b) => console.log('  ', JSON.stringify(b)));
});
process.exit(lost || results.some((r) => r.bad.length) ? 1 : 0);
