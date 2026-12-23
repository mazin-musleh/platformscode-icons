"""Bring src/svg and icons.json up to date with an export of DGA's Figma file.

    python scripts/update.py pci-figma.json           # report only; writes changes.html to look at
    python scripts/update.py pci-figma.json --apply   # write it, then run build.py and npm run verify

scripts/figma-export.js makes the export. No update breaks a page that uses the font:
  new       gets the next free code
  renamed   keeps its code, and the old name keeps working (`was` in icons.json)
  reshaped  same name and code, new drawing
  gone      stays in the font with its last drawing (`retired` in icons.json), off the preview page
"""
import datetime
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIRST = 0xF0000
LOOKS = ('stroke', 'solid')
TAKEN = (*LOOKS, 'flip-rtl', 'flip-ltr')  # classes of the font that are no icons
# Figma name -> ours, only where the Figma one is a slip or no safe class name. Keep in step with the README table.
RENAME = {'alFaisaliyyah': 'al-faisaliyyah', 'c++': 'c-plus-plus', 're:': 're'}
# Two icons are called "camel" in Figma. This one looks left: npm calls it camel-left.
BY_ID = {'8681:12462': 'camel-left', '8681:12465': 'camel-left'}


def shape(svg):
    """The SVG without its node ids, which change when the file is copied."""
    return re.sub(r'(id="|#)[^")]*', r'\1', svg)


def read_export(path):
    """-> {name: {id, group, svg: {look: text}}}, or exit with every problem named."""
    found, problems = {}, []
    for i in json.load(open(path, encoding='utf-8')):
        name = BY_ID.get(i['id']) or RENAME.get(i['name'], i['name'].strip().lower())
        look = re.search(r'=(Stroke|Solid)$', i['look'])  # "Styel=Solid" and "Name=ski, Style=Solid" exist
        if not look or not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', name) or name in TAKEN:
            problems.append('%r (%s): no safe class name or look. Add it to RENAME.' % (i['name'], i['look']))
            continue
        section, part = i['group'].split(' / ', 1)  # a group on the page itself has no section
        icon = found.setdefault(name, {'id': i['id'], 'figma': i['name'], 'group': part if 'ICONS' in section else section, 'svg': {}})
        look = look[1].lower()
        if look in icon['svg']:
            problems.append('%s: two icons have this name (%s and %s). Name one in BY_ID.' % (name, icon['id'], i['id']))
        svg = re.sub(r'^<svg width="[^"]*" height="[^"]*"', '<svg', i['svg'])
        icon['svg'][look] = re.sub(r'(fill|stroke)="(#[0-9A-Fa-f]{6}|black)"', r'\1="currentColor"', svg)
    problems += ['%s: has no %s drawing.' % (n, l) for n, i in found.items() for l in LOOKS if l not in i['svg']]
    if problems:
        sys.exit('Nothing written. Fix these first:\n  ' + '\n  '.join(problems))
    return found


def compare(icons, old_svg, found):
    """icons: the current icons.json entries; old_svg(name, look) -> text. -> new entries, changes"""
    icons = json.loads(json.dumps(icons))
    live = {n for n, i in icons.items() if not i.get('retired')}
    gone, new = sorted(live - set(found)), sorted(set(found) - set(icons))
    renamed = {}
    by_id = {icons[n]['id']: n for n in gone}
    by_shape = {}
    for n in gone:
        by_shape.setdefault(tuple(shape(old_svg(n, l)) for l in LOOKS), []).append(n)
    for n in new:  # the same Figma node, or else the one lost icon with the same two drawings
        same = by_shape.get(tuple(shape(found[n]['svg'][l]) for l in LOOKS), [])
        old = by_id.get(found[n]['id']) or (same[0] if len(same) == 1 else None)
        if old and old not in renamed.values():
            renamed[n] = old
    new = [n for n in new if n not in renamed]
    gone = [n for n in gone if n not in renamed.values()]
    reshaped = [n for n in sorted(found) if (n in icons or n in renamed)
                and any(shape(old_svg(renamed.get(n, n), l)) != shape(found[n]['svg'][l]) for l in LOOKS)]
    back = [n for n in sorted(found) if n in icons and icons[n].get('retired')]

    for n, old in renamed.items():
        icons[n] = icons.pop(old)
        icons[n]['was'] = icons[n].get('was', []) + [old]
    for n in gone:
        icons[n]['retired'] = True
    code = max([i['code'] for i in icons.values()], default=FIRST - 1)
    for n in new:
        code += 1
        icons[n] = {'code': code}
    for n in [*renamed, *new]:  # an old name that Figma uses again now belongs to the icon that has it
        for i in icons.values():
            if n in i.get('was', []):
                i['was'].remove(n)
    for n, f in found.items():
        icons[n].update(id=f['id'], group=f['group'])
        icons[n].pop('figma', None)
        if f['figma'] != n:
            icons[n]['figma'] = f['figma']  # the name as Figma spells it
        icons[n].pop('retired', None)
    for i in icons.values():
        if not i.get('was', True):
            del i['was']
    return dict(sorted(icons.items())), {'new': new, 'renamed': renamed, 'reshaped': reshaped, 'gone': gone, 'back': back}


def report(changes, old_svg, found):
    def pics(get, name):
        return ''.join('<td>%s' % get(name, l) for l in LOOKS)

    def fresh(name, look):
        return found[name]['svg'][look]
    rows = []
    for kind, names in changes.items():
        rows.append('<tr><th colspan=5>%s: %d' % (kind, len(names)))
        for n in names:
            old = names[n] if kind == 'renamed' else n
            before = '<td><td>' if kind == 'new' else pics(old_svg, old)
            after = '<td><td>' if kind == 'gone' else pics(fresh, n)
            rows.append('<tr><td>%s%s%s' % (html.escape(n), ' (was %s)' % old if old != n else '', before + after))
    return ('<!doctype html><meta charset=utf-8><title>Figma changes</title><style>body{font:14px system-ui}td,th{padding:6px 12px;text-align:start}'
            'svg{width:64px;height:64px}</style><table><tr><th>Icon<th colspan=2>Before<th colspan=2>After' + '\n'.join(rows) + '</table>')


def main(root=ROOT, argv=None):
    argv = sys.argv[1:] if argv is None else argv
    lock, src = os.path.join(root, 'icons.json'), os.path.join(root, 'src', 'svg')
    icons = json.load(open(lock, encoding='utf-8'))['icons'] if os.path.exists(lock) else {}
    found = read_export(argv[0])

    def old_svg(name, look):
        with open(os.path.join(src, '%s-%s.svg' % (name, look)), encoding='utf-8') as f:
            return f.read()
    after, changes = compare(icons, old_svg, found)
    for kind, names in changes.items():
        shown = ['%s -> %s' % (o, n) for n, o in names.items()] if kind == 'renamed' else names
        print('%-9s%d%s' % (kind, len(names), ('  ' + ', '.join(shown[:40]) + (' ...' if len(shown) > 40 else '')) if names else ''))
    if '--apply' not in argv:
        if icons and any(changes.values()):
            with open(os.path.join(root, 'changes.html'), 'w', encoding='utf-8', newline='\n') as f:
                f.write(report(changes, old_svg, found))
            print('Before and after: changes.html')
        print('Report only: nothing written. Add --apply to update.')
        return changes
    os.makedirs(src, exist_ok=True)
    for old in changes['renamed'].values():
        for look in LOOKS:
            os.remove(os.path.join(src, '%s-%s.svg' % (old, look)))
    for n in changes['new'] + changes['reshaped'] + list(changes['renamed']):
        for look in LOOKS:
            with open(os.path.join(src, '%s-%s.svg' % (n, look)), 'w', encoding='utf-8', newline='\n') as f:
                f.write(found[n]['svg'][look])
    day = datetime.date.fromtimestamp(os.path.getmtime(argv[0])).isoformat()
    with open(lock, 'w', encoding='utf-8', newline='\n') as f:
        f.write('{\n"exported": "%s",\n"icons": {\n' % day)
        f.write(',\n'.join('%s: %s' % (json.dumps(n), json.dumps(i, ensure_ascii=False)) for n, i in after.items()))
        f.write('\n}\n}\n')
    print('%d icons, %d retired. Next: build.py, then npm run verify.' % (len(after), sum('retired' in i for i in after.values())))
    return changes


if __name__ == '__main__':
    main()
