"""python scripts/test_update.py: a small export goes through every kind of change."""
import json
import os
import tempfile

import update


def svg(d):
    return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="x"><path id="n%d" d="%s" fill="#161616"/></svg>' % (id(d), d)


def export(root, icons):
    path = os.path.join(root, 'export.json')
    json.dump([{'name': n, 'look': 'Style=' + l, 'id': '%s:%s' % (i, l), 'group': 'Home / x', 'svg': svg(d + l)}
               for n, i, d in icons for l in ('Stroke', 'Solid')], open(path, 'w'))
    return path


def run(root, icons, *flags):
    changes = update.main(root, [export(root, icons), *flags])
    lock = os.path.join(root, 'icons.json')
    return changes, json.load(open(lock))['icons'] if os.path.exists(lock) else {}


with tempfile.TemporaryDirectory() as root:
    first = [('home', 1, 'A'), ('mail', 2, 'B'), ('oud', 3, 'C'), ('tent', 4, 'D')]
    assert run(root, first)[1] == {}, 'a report writes nothing'
    _, one = run(root, first, '--apply')
    assert not any(run(root, first)[0].values()), 'the same export again is no change'

    # home reshaped, mail renamed by id and reshaped, oud renamed with a new id, tent gone, sun new
    changes, two = run(root, [('home', 1, 'A2'), ('letter', 2, 'B2'), ('lute', 9, 'C'), ('sun', 5, 'E')], '--apply')
    assert changes == {'new': ['sun'], 'renamed': {'letter': 'mail', 'lute': 'oud'}, 'reshaped': ['home', 'letter'],
                       'gone': ['tent'], 'back': []}, changes
    assert two['letter']['code'] == one['mail']['code'] and two['letter']['was'] == ['mail']
    assert two['lute']['code'] == one['oud']['code'] and two['home']['code'] == one['home']['code']
    assert two['tent']['retired'] and two['tent']['code'] == one['tent']['code']
    assert two['sun']['code'] == max(i['code'] for i in one.values()) + 1
    files = set(os.listdir(os.path.join(root, 'src', 'svg')))
    assert 'tent-solid.svg' in files and 'letter-solid.svg' in files and 'mail-solid.svg' not in files

    # tent comes back; a new icon takes the old name "mail"
    changes, three = run(root, [('home', 1, 'A2'), ('letter', 2, 'B2'), ('lute', 9, 'C'), ('sun', 5, 'E'), ('tent', 4, 'D'), ('mail', 7, 'F')], '--apply')
    assert changes['back'] == ['tent'] and changes['new'] == ['mail'] and 'retired' not in three['tent']
    assert 'was' not in three['letter'] and three['mail']['code'] != three['letter']['code']

    for bad in ([('a b', 1, 'A')], [('home', 1, 'A'), ('home', 2, 'B')], [('flip-rtl', 1, 'A')]):  # an unsafe name; one name twice; a class of the font
        try:
            run(root, bad, '--apply')
        except SystemExit as e:
            assert 'Nothing written' in str(e)
        else:
            raise AssertionError('must stop: %s' % bad)
    assert run(root, first)[1] == three, 'a stopped update changes nothing'

with tempfile.TemporaryDirectory() as root:  # a renamed icon takes the old name of another, then its own back
    run(root, [('home', 1, 'A'), ('mail', 2, 'B')], '--apply')
    run(root, [('home', 1, 'A'), ('letter', 2, 'B')], '--apply')
    _, icons = run(root, [('mail', 1, 'A'), ('letter', 2, 'B')], '--apply')
    assert icons['mail']['was'] == ['home'] and 'was' not in icons['letter'], icons
    _, icons = run(root, [('home', 1, 'A'), ('letter', 2, 'B')], '--apply')
    assert icons['home']['was'] == ['mail'], icons
print('update.py: all checks passed')
