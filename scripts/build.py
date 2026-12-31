"""Build the Platforms Code icon fonts and CSS from src/svg.

    python scripts/build.py

Writes dist/fonts/pci-{stroke,solid}.woff2 (full), dist/fonts/{stroke,solid}/N.woff2 (SIZE
icons each), dist/css/pci.css (loads the slices a page needs) and dist/css/pci-full.css (loads the full
fonts), each with a .min.css beside it. The names and codes come from icons.json, which update.py writes.
Run `npm run verify` after it: that compares every glyph with its SVG.
"""
import base64
import datetime
import glob
import hashlib
import html
import json
import os
import re
import shutil
import xml.etree.ElementTree as ET
from multiprocessing import Pool

import pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.misc.psCharStrings import T2CharString
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERSIONS = 5  # in the page's changelog; the full list is on GitHub
MONTHS = 'January February March April May June July August September October November December'.split()
UPDATE = 'Major Update 2.0'  # DGA's name for the update in icons.json, from the Figma Community page
MONTHS_AR = 'يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'.split()
SRC, DIST = os.path.join(ROOT, 'src', 'svg'), os.path.join(ROOT, 'dist')
LOCK = os.path.join(ROOT, 'icons.json')
LOOKS = ('stroke', 'solid')
SIZE = 25
REPO = 'https://github.com/mazin-musleh/platformscode-icons'
EM = 1000  # ascent 1000, descent 0, as in the HGI font: same box, same alignment
# Skia merges these wrong at 1x; verify.mjs finds such icons, and another scale fixes most. No one scale suits all.
MERGE_AT = {'bookshelf-03-stroke': 5, 'bookshelf-03-solid': 5, 'parabola-02-stroke': 0.7}
SOLID = {'angle-01-solid'}  # wrong at every scale; it has no real holes, so only its outer edge is kept
# On the drawing, not on the icon, so a transform of the site still works. :dir() knows the nearest dir, so an English
# part of an Arabic page is right too. A browser before 2024 may lack it, and looks for any dir around the icon.
FLIP = '''.pci-flip-rtl:dir(rtl)::before, .pci-flip-ltr:dir(ltr)::before { display: inline-block; transform: scaleX(-1); }
@supports not selector(:dir(rtl)) {
[dir="rtl"] .pci-flip-rtl::before, [dir="ltr"] .pci-flip-ltr::before { display: inline-block; transform: scaleX(-1); }
}
'''
CAP = {'butt': pathops.LineCap.BUTT_CAP, 'round': pathops.LineCap.ROUND_CAP, 'square': pathops.LineCap.SQUARE_CAP}
JOIN = {'miter': pathops.LineJoin.MITER_JOIN, 'round': pathops.LineJoin.ROUND_JOIN, 'bevel': pathops.LineJoin.BEVEL_JOIN}
KNOWN = {'svg', 'g', 'path', 'defs', 'clipPath', 'mask', 'use', 'rect'}


def union(paths):
    out = pathops.Path()
    pathops.union([p for p in paths], out.getPen())
    return out


def outline(file):
    """One SVG -> one filled path in font units, holes wound for the nonzero rule."""
    icon = os.path.basename(file)[:-4]
    scale = MERGE_AT.get(icon, 1)
    root = ET.parse(file).getroot()
    x, y, w, h = map(float, root.get('viewBox').split())
    k = EM * scale / max(w, h)  # a non-square viewBox is centred, as an <svg> does
    em = EM * scale
    to_em = (k, 0, 0, -k, (em - w * k) / 2 - x * k, em - (em - h * k) / 2 + y * k)
    ids = {e.get('id'): e for e in root.iter() if e.get('id')}

    def shapes(el, style, region=False, at=(0, 0)):
        tag = el.tag.split('}')[-1]
        move = re.fullmatch(r'translate\((\S+) (\S+)\)', el.get('transform', 'translate(0 0)'))
        if tag not in KNOWN or not move or el.get('style'):
            raise ValueError('%s: <%s> or its attributes are not supported' % (file, tag))
        at = (at[0] + float(move[1]), at[1] + float(move[2]))
        style = {**style, **{a: v for a, v in el.attrib.items() if a not in ('d', 'id', 'clip-path', 'mask')}}
        found = []
        if tag == 'use':
            found = shapes(ids[el.get('{http://www.w3.org/1999/xlink}href')[1:]], style, region, at)
        if tag in ('path', 'rect'):
            d = el.get('d') or 'M%s %sh%sv%sh-%sz' % (el.get('x', 0), el.get('y', 0), el.get('width'), el.get('height'), el.get('width'))
            def raw(even):
                p = pathops.Path(fillType=pathops.FillType.EVEN_ODD if even else pathops.FillType.WINDING)
                parse_path(d, TransformPen(TransformPen(p.getPen(), to_em), (1, 0, 0, 1, *at)))
                return p
            if region or style.get('fill') != 'none':
                p = raw(style.get('clip-rule' if region else 'fill-rule') == 'evenodd')
                p.simplify(fix_winding=True)
                found.append(p)
            if not region and style.get('stroke', 'none') != 'none':
                p = raw(False)
                p.stroke(float(style.get('stroke-width', 1)) * k, CAP[style.get('stroke-linecap', 'butt')],
                         JOIN[style.get('stroke-linejoin', 'miter')], float(style.get('stroke-miterlimit', 4)))
                p.convertConicsToQuads()  # simplify takes no conics
                p.simplify(fix_winding=True)
                found.append(p)
        for child in el:
            if child.tag.split('}')[-1] not in ('defs', 'clipPath', 'mask'):
                found += shapes(child, style, region, at)
        for ref in (el.get('clip-path'), el.get('mask')):
            if ref and found:
                box = ids[ref[5:-1]]
                area = union([s for c in box for s in shapes(c, {}, True, at)])
                found = [pathops.op(union(found), area, pathops.PathOp.INTERSECTION, fix_winding=True)]
        return found

    out = union(shapes(root, {}))
    if icon in SOLID:
        edge = max(out.contours, key=lambda c: abs(c.area))
        out = pathops.Path()
        edge.draw(out.getPen())
    l, b, r, t = out.bounds
    if min(l, b) < -scale or max(r, t) > em + scale:  # an <svg> cuts at its viewBox
        frame = pathops.Path()
        pen = frame.getPen()
        x0, y0 = (em - w * k) / 2, (em - h * k) / 2
        pen.moveTo((x0, y0)); pen.lineTo((em - x0, y0)); pen.lineTo((em - x0, em - y0)); pen.lineTo((x0, em - y0))
        pen.closePath()
        out = pathops.op(out, frame, pathops.PathOp.INTERSECTION, fix_winding=True)
    pen = TTGlyphPen(None)
    out.draw(TransformPen(Cu2QuPen(pen, 0.6), (1 / scale, 0, 0, 1 / scale, 0, 0)))
    return pen.glyph()


def save(path, family, icons, version):
    """icons: [(codepoint, glyph)]. The same drawing is stored once, under every codepoint."""
    order, glyphs, cmap, seen = ['.notdef'], {'.notdef': TTGlyphPen(None).glyph()}, {}, {}
    for cp, g in icons:
        key = (tuple(g.coordinates), tuple(g.endPtsOfContours), bytes(g.flags)) if g.numberOfContours else ()
        if key not in seen:
            seen[key] = 'u%X' % cp
            order.append(seen[key])
            glyphs[seen[key]] = g
        cmap[cp] = seen[key]
    fb = FontBuilder(EM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({n: (EM, getattr(glyphs[n], 'xMin', 0) or 0) for n in order})
    fb.setupHorizontalHeader(ascent=EM, descent=0)
    fb.setupOS2(sTypoAscender=EM, sTypoDescender=0, sTypoLineGap=0, usWinAscent=EM, usWinDescent=0,
                fsType=0)  # may be embedded anywhere, as the licenses allow; the default forbids it
    fb.setupNameTable({'familyName': family, 'styleName': 'Regular', 'uniqueFontIdentifier': 'NDS Vanilla: ' + family,
                       'fullName': family, 'psName': family, 'version': version,
                       'copyright': 'Icons by the Digital Government Authority (DGA), CC BY 4.0. Font built by Mazin Musleh, NDS Vanilla, not an official DGA font.',
                       'manufacturer': 'NDS Vanilla', 'vendorURL': 'https://ndsvanilla.dev/',
                       'licenseDescription': 'Icons: CC BY 4.0. Font build: MIT.',
                       'licenseInfoURL': 'https://creativecommons.org/licenses/by/4.0/'})
    fb.setupPost(keepGlyphNames=False)
    fb.font['head'].created = fb.font['head'].modified = 3850070400  # fixed (2026-01-01): same input, same bytes
    fb.font.recalcTimestamp = False
    fb.font.flavor = 'woff2'
    fb.save(path)
    return len(order) - 1


def tag(path):
    """The query of a font link. It changes with the file, so a browser never keeps an old font beside new CSS."""
    with open(path, 'rb') as f:
        return '?v=' + hashlib.sha256(f.read()).hexdigest()[:8]


def blank():
    """An empty 1em glyph for the space and every icon code, as the src of a font face.

    The browser sizes a line by the first font that has a space. The icon fonts have none, so without
    this face the line takes a text font's height and the icon box is no square. It also holds the
    box while an icon font loads. CFF: Chrome refuses a glyf table with no outlines.

    Inside the CSS, so it is there at once. A site whose security policy blocks data: fonts takes the file."""
    fb = FontBuilder(EM, isTTF=False)
    fb.setupGlyphOrder(['.notdef', 'blank'])
    fb.setupCharacterMap({})
    empty = T2CharString(program=[EM, 'endchar'])
    fb.setupCFF('pci-blank', {'FullName': 'pci-blank'}, {'.notdef': empty, 'blank': empty}, {})
    fb.setupHorizontalMetrics({'.notdef': (EM, 0), 'blank': (EM, 0)})
    fb.setupHorizontalHeader(ascent=EM, descent=0)
    fb.setupNameTable({'familyName': 'pci-blank', 'styleName': 'Regular'})
    fb.setupOS2(sTypoAscender=EM, sTypoDescender=0, sTypoLineGap=0, usWinAscent=EM, usWinDescent=0, fsType=0)
    fb.setupPost()
    tables = []
    for kind, encoding, codes in ((4, 1, [0x20]), (13, 10, range(0xF0000, 0xFFFFE))):  # 13: many codes, one glyph
        t = CmapSubtable.newSubtable(kind)
        t.platformID, t.platEncID, t.language = 3, encoding, 0
        t.cmap = {cp: 'blank' for cp in codes}
        tables.append(t)
    fb.font['cmap'].tables = tables
    fb.font['head'].created = fb.font['head'].modified = 3850070400
    fb.font.recalcTimestamp = False
    fb.font.flavor = 'woff2'
    path = os.path.join(DIST, 'fonts', 'pci-blank.woff2')
    fb.save(path)
    with open(path, 'rb') as f:
        data = base64.b64encode(f.read()).decode()
    return 'url("data:font/woff2;base64,%s") format("woff2"), url("../fonts/pci-blank.woff2%s") format("woff2")' % (data, tag(path))


def minify(css):
    """Keeps the credit comment on top. ponytail: right only for the CSS this file writes; for hand-written CSS use a real minifier."""
    credit, rules = re.fullmatch(r'(/\*.*?\*/)(.*)', css, re.S).groups()
    rules = re.sub(r'\s*([{};,])\s*', r'\1', rules).replace(';}', '}').replace(' !important', '!important')
    return credit + '\n' + re.sub(r'(?<=[a-z-]): ', ':', rules).strip() + '\n'


def write(name, css):
    """name.css to read, and name.min.css to load."""
    for file, text in ((name + '.css', css), (name + '.min.css', minify(css))):
        with open(os.path.join(DIST, 'css', file), 'w', encoding='utf-8', newline='\n') as f:
            f.write(text)


def inline(text):
    """The Markdown that CHANGELOG.md uses in a line, as HTML."""
    text = html.escape(text, quote=False)
    text = re.sub(r'`(.+?)`', r'<code class="nds-inline-code">\1</code>', text)
    text = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', text)
    return re.sub(r'\[(.+?)\]\((.+?)\)', lambda m: '<a href="%s" target="_blank">%s</a>'
                  % (m[2] if '://' in m[2] else REPO + '/blob/main/' + m[2], m[1]), text)


def outline_of(log):
    """Each version of a changelog with its date and its number of lines, which both languages share."""
    return [(version, date, len(re.findall('^- ', body, re.M))) for version, date, body in re.findall(r'^## \[(.+?)\]([^\n]*)\n(.*?)(?=^## |\Z)', log, re.M | re.S)]


def changelog(log, months=MONTHS, comma=','):
    """The newest versions of a changelog as accordion items, the first one open."""
    items, name = [], 'v%s' if months is MONTHS else '<bdi dir="ltr">v%s</bdi>'  # else the day joins the version number
    for version, date, body in re.findall(r'^## \[(\d.*?)\] - (\S+)\n(.*?)(?=^## |\Z)', log, re.M | re.S)[:VERSIONS]:
        rows, listed = [], False
        for line in filter(None, map(str.strip, body.split('\n'))):
            item = line.startswith('- ')
            if item != listed:
                rows.append('<ul>' if item else '</ul>')
                listed = item
            rows.append('  <li>%s</li>' % inline(line[2:]) if item else '<h4>%s</h4>' % inline(line[4:]) if line.startswith('### ') else '<p>%s</p>' % inline(line))
        n, state = len(items) + 1, '' if items else ' data-state="open"'
        items.append("""<div class="nds-accordion-item">
  <h3 class="nds-accordion-header" id="version-heading-%d">
    <button type="button" class="nds-btn nds-subtle nds-menu-btn nds-accordion-btn" aria-expanded="%s"%s aria-controls="version-panel-%d">
      <span class="nds-accordion-title">%s%s %s</span>
    </button>
  </h3>
  <div class="nds-accordion-collapse" id="version-panel-%d"%s>
    <div class="nds-accordion-content">
      <div class="nds-accordion-body nds-prose">
%s
      </div>
    </div>
  </div>
</div>""" % (n, 'false' if items else 'true', state, n, name % version.replace('-beta.', ' Beta '), comma, long_date(date, months), n, state,
             '\n'.join('        ' + r for r in rows + ['</ul>'] * listed)))
    page = '\n'.join(items)
    return page if months is MONTHS else page.replace('<code class="nds-inline-code">', '<code class="nds-inline-code" dir="ltr">')


def long_date(iso, months=MONTHS):
    d = datetime.date.fromisoformat(iso)
    return '<time datetime="%s">%d %s %d</time>' % (iso, d.day, months[d.month - 1], d.year)


def stamp_page(version, exported):
    """The version, the dates and the download links of both pages, between their <!-- release: ... --> comments."""
    number, _, beta = version.partition('-beta.')
    with open(os.path.join(ROOT, 'CHANGELOG.md'), encoding='utf-8') as f:
        log = f.read()
    with open(os.path.join(ROOT, 'CHANGELOG.ar.md'), encoding='utf-8') as f:
        log_ar = f.read()
    if outline_of(log) != outline_of(log_ar):
        raise SystemExit('CHANGELOG.md and CHANGELOG.ar.md differ in a version, a date or the number of lines:\n  %s\n  %s' % (outline_of(log), outline_of(log_ar)))
    released = re.search(r'^## \[.+?\] - (\d{4}-\d\d-\d\d)$', log, re.M)[1]  # the newest dated section
    en = {
        'download': """<a class="nds-btn nds-primary" data-no-external href="%s/releases/download/v%s/platformscode-icons-font-v%s.zip">
  <i class="pci pci-stroke pci-download-01" aria-hidden="true"></i>
  <span class="nds-label">Download the font</span>
</a>
<a class="nds-btn nds-secondary-outline" data-no-external href="%s/releases/download/v%s/platformscode-icons-svg-v%s.zip">
  <i class="pci pci-stroke pci-download-01" aria-hidden="true"></i>
  <span class="nds-label">Download all SVGs</span>
</a>""" % (REPO, version, version, REPO, version, version),
        'tags': """<span class="nds-tag nds-blue nds-sm">
  <span class="nds-label">v%s</span>
</span>""" % number + ("""
<span class="nds-tag nds-yellow nds-sm nds-tooltip nds-term" data-tooltip-hover="500" data-tooltip-message="Test it before you use it on a live site. Class names can still change before version %s.">
  <span class="nds-label">Beta %s</span>
</span>""" % (number, beta) if beta else ''),
        'updated': 'Last Modified Date: <time datetime="%s">%s</time>' % (released, '/'.join(released.split('-')[::-1])),
        'icons': '<p>This project builds the drawings into a web font, so a website can use any icon with one line of HTML. '
                 'The names and shapes follow ' + UPDATE + ' of DGA\'s Figma file, as exported on %s, and each icon is checked against its drawing.</p>' % long_date(exported),
    }
    ar = {name: translate(text) for name, text in en.items()}
    ar['icons'] = ('<p>يحوّل هذا المشروع رسومات الأيقونات إلى خط ويب، ليصبح استخدام أي أيقونة في الموقع بسطر HTML واحد. '
                   'وتتبع الأسماء والأشكال تحديث ' + UPDATE + ' لملف Figma، بنسخته المصدّرة في %s، ويقارن فحص آلي كل أيقونة برسمها الأصلي.</p>' % long_date(exported, MONTHS_AR))
    fill('index.html', {**en, 'changelog': changelog(log)})
    fill('ar/index.html', {**ar, 'changelog': changelog(log_ar, MONTHS_AR, '،')})


def translate(text):
    """The buttons, tags and date of a release part in Arabic."""
    for a, b in (('Download the font', 'تنزيل الخط'), ('Download all SVGs', 'تنزيل جميع ملفات SVG'), ('Last Modified Date', 'تاريخ آخر تعديل'),
                 ('Test it before you use it on a live site. Class names can still change before version ', 'هذا إصدار تجريبي (Beta)، والأفضل اختباره قبل استخدامه في موقع فعلي. وقد يتغير اسم الـ class لبعض الأيقونات قبل الإصدار ')):
        text = text.replace(a, b)
    return text


def fill(file, parts):
    path = os.path.join(ROOT, *file.split('/'))
    with open(path, encoding='utf-8', newline='') as f:
        page = f.read()
    for name, text in parts.items():
        page, n = re.subn(r'( *)(<!-- release: %s -->\n).*?( *<!-- /release -->)' % name,
                          lambda m: m[1] + m[2] + ''.join(m[1] + line + '\n' for line in text.split('\n')) + m[3], page, flags=re.S)
        if n != 1:
            raise SystemExit('%s: no "release: %s" part to fill.' % (file, name))
    with open(path, 'w', encoding='utf-8', newline='') as f:
        f.write(page)


def main():
    files = {look: {} for look in LOOKS}
    for f in sorted(glob.glob(os.path.join(SRC, '*.svg'))):
        m = re.fullmatch(r'([a-z0-9]+(?:-[a-z0-9]+)*)-(stroke|solid)\.svg', os.path.basename(f))
        if not m or m[1] in LOOKS:
            raise SystemExit('Bad icon name: ' + f)
        files[m[2]][m[1]] = f
    icons = json.load(open(LOCK, encoding='utf-8'))['icons']
    codes = {n: i['code'] for n, i in icons.items()}
    for look in LOOKS:
        if set(files[look]) != set(codes):
            raise SystemExit('src/svg and icons.json differ (%s): %s. Run update.py.' % (look, sorted(set(files[look]) ^ set(codes))[:10]))

    jobs = [(look, codes[n], p) for look in LOOKS for n, p in files[look].items()]
    with Pool(max(1, min(6, os.cpu_count() // 2))) as pool:
        drawn = pool.map(outline, [j[2] for j in jobs], chunksize=64)

    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    os.makedirs(os.path.join(DIST, 'css'))
    os.makedirs(os.path.join(DIST, 'fonts'))
    empty, sliced, whole = blank(), '', ''
    exported = json.load(open(LOCK, encoding='utf-8'))['exported']
    version = json.load(open(os.path.join(ROOT, 'package.json')))['version']
    # 1.0 beta.3, then 1.0 for every 1.x: with the full version, or a date in the slices, each release
    # would change every file, and browsers would load them all again.
    font = 'Version %s.0%s' % (version.split('.')[0], version.partition('-')[2] and ' ' + version.partition('-')[2])
    for look in LOOKS:
        family = 'pci-' + look
        os.makedirs(os.path.join(DIST, 'fonts', look))
        glyphs = sorted(((cp, g) for (l, cp, _), g in zip(jobs, drawn) if l == look), key=lambda i: i[0])
        full = os.path.join(DIST, 'fonts', family + '.woff2')
        n = save(full, family, glyphs, font + '; Figma export ' + exported)
        # Safari sizes the line by the icon family alone, so that family needs the space too, after the icon faces.
        rule = ('@font-face { font-family: "%s"; unicode-range: U+20; src: %s; }\n'
                '.%s { font-family: "%s", "pci-blank" !important; }\n' % (family, empty, family, family))
        faces, total = [], 0
        for i in range(0, len(glyphs), SIZE):
            part = glyphs[i:i + SIZE]
            path = os.path.join(DIST, 'fonts', look, '%d.woff2' % (i // SIZE))
            save(path, family, part, font)
            total += os.path.getsize(path)
            faces.append('@font-face { font-family: "%s"; font-display: swap; unicode-range: U+%X-%X; src: url("../fonts/%s/%d.woff2%s") format("woff2"); }\n'
                         % (family, part[0][0], part[-1][0], look, i // SIZE, tag(path)))
        sliced += ''.join(faces) + rule
        whole += '@font-face { font-family: "%s"; font-display: swap; src: url("../fonts/%s.woff2%s") format("woff2"); }\n' % (family, family, tag(full)) + rule
        print('%s: %d names, %d drawings; full %d KB; %d slices, %d KB in all'
              % (look, len(glyphs), n, os.path.getsize(full) // 1024, len(faces), total // 1024))
    top = ('/*!\n * Platforms Code Icons\n * Version: ' + version + '\n * Figma export: ' + exported + '\n'
           ' * Icons: Digital Government Authority (DGA), Saudi Arabia, CC BY 4.0, built into a font\n'
           ' *        https://creativecommons.org/licenses/by/4.0/\n'
           ' *        https://www.figma.com/community/file/1392269191144731080\n'
           ' * Font: Mazin Musleh, NDS Vanilla, MIT. Not an official DGA font\n'
           ' *       https://ndsvanilla.dev/\n'
           ' */\n'
           '@font-face { font-family: "pci-blank"; font-display: block; unicode-range: U+20, U+F0000-FFFFD; src: ' + empty + '; }\n'
           # An icon in a bold title or in spaced text would take its weight, spacing, indent and outline.
           '.pci { position: relative; display: inline-block; font-style: normal; font-variant: normal; font-weight: 400; line-height: 1; '
           'letter-spacing: normal; text-indent: 0; -webkit-text-stroke: 0; '
           'text-rendering: auto; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }\n')
    names = ''.join('%s { content: "\\%x"; }\n' % (', '.join('.pci-%s::before' % x for x in [n, *i.get('was', [])]), i['code'])
                    for n, i in sorted(icons.items()))
    stamp_page(version, exported)
    write('pci', top + sliced + names + FLIP)
    write('pci-full', top + whole + names + FLIP)


if __name__ == '__main__':
    main()
