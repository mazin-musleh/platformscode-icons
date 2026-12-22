"""Check and pack a release, or trace a zip back to its commit.

    .venv/Scripts/python scripts/release.py          # writes the font and the SVG zip in releases/
    python scripts/release.py --trace file.zip       # finds the commit and compares every file with it

git archive packs the commit, never the working folder, and stamps the commit id in the zip.
This script does not tag, push or publish: it prints those commands.
"""
import hashlib
import io
import json
import os
import re
import shutil
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Each zip has its own README and LICENSE from downloads/, on what is inside it. The ones of the repo are for people who work on it.
ZIPS = {'platformscode-icons-font': ['dist', 'downloads/font'], 'platformscode-icons-svg': ['src/svg', 'downloads/svg']}


def git(*args, text=True):
    return subprocess.run(['git', *args], cwd=ROOT, check=True, capture_output=True, text=text).stdout


def pack(name, commit, version):
    """git archive of the commit, its id included, with the files moved to where a user looks for them."""
    data = git('archive', '--format=zip', '--prefix=%s-v%s/' % (name, version), commit, *ZIPS[name], text=False)
    icons = json.loads(git('show', commit + ':icons.json', text=False))['icons']

    def place(path):
        if path.startswith('downloads/'):
            return path.split('/')[-1]
        if path.startswith('src/svg/'):  # a folder for each group: one folder of 8,814 files helps nobody
            file = path[len('src/svg/'):]
            group = icons[file[:-4].rsplit('-', 1)[0]]['group'].lower().replace('&', 'and')
            return '%s/%s' % (re.sub('[^a-z0-9]+', '-', group), file)
        return path

    out = io.BytesIO()
    with zipfile.ZipFile(io.BytesIO(data)) as old, zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as new:
        new.comment = old.comment
        files = []
        for i in old.infolist():
            if not i.is_dir():
                top, path = i.filename.split('/', 1)
                files.append((top + '/' + place(path), i))
        for path, i in sorted(files, key=lambda f: f[0]):
            entry = zipfile.ZipInfo(path, i.date_time)  # the date of the commit: same commit, same zip
            entry.compress_type, entry.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
            new.writestr(entry, old.read(i))
    return out.getvalue()


def trace(path):
    with zipfile.ZipFile(path) as z:
        commit, files = z.comment.decode('ascii', 'replace'), {i.filename: i.CRC for i in z.infolist()}
    if not re.fullmatch('[0-9a-f]{40}', commit):
        sys.exit('No commit id in this zip: release.py did not make it, or it was packed again.')
    try:
        version = json.loads(git('show', commit + ':package.json'))['version']
    except subprocess.CalledProcessError:
        sys.exit('It names commit %s, which this repo does not have. Run git fetch first.' % commit)
    top = next(iter(files), '').split('/')[0]
    name = next((n for n in ZIPS if top.startswith(n + '-v')), None)
    if not name:
        sys.exit('The folder in this zip, %r, is none that release.py writes.' % top)
    with zipfile.ZipFile(io.BytesIO(pack(name, commit, version))) as z:
        real = {i.filename: i.CRC for i in z.infolist()}
    changed = sorted(f for f in files.keys() | real.keys() if files.get(f) != real.get(f))
    print('Version %s, commit %s' % (version, git('log', '-1', '--format=%h %ad %s', '--date=short', commit).strip()))
    if changed:
        sys.exit('NOT the same as that commit: %d files differ\n  %s' % (len(changed), '\n  '.join(changed[:20])))
    print('Every file is the same as in that commit (%d files).' % sum(not f.endswith('/') for f in files))


def release():
    with open(os.path.join(ROOT, 'package.json')) as f:
        version = json.load(f)['version']
    tag, problems = 'v' + version, []
    if not re.fullmatch(r'\d+\.\d+\.\d+(-beta\.\d+)?', version):
        problems.append('package.json: %s is no release version.' % version)
    with open(os.path.join(ROOT, 'package-lock.json')) as f:
        if json.load(f)['version'] != version:
            problems.append('package-lock.json has another version: run npm install.')
    with open(os.path.join(ROOT, 'CHANGELOG.md'), encoding='utf-8') as f:
        if not re.search(r'^## \[%s\] - \d{4}-\d\d-\d\d$' % re.escape(version), f.read(), re.M):
            problems.append('CHANGELOG.md has no dated section: ## [%s] - YYYY-MM-DD' % version)
    if git('tag', '--list', tag) and git('rev-list', '-1', tag) != git('rev-parse', 'HEAD'):
        problems.append('%s is already the tag of another commit: set a new version.' % tag)
    if git('status', '--porcelain'):
        problems.append('Some files are not committed: see git status.')
    if problems:
        sys.exit('Not packed. Fix these first:\n  ' + '\n  '.join(problems))

    print('Build from src, to prove dist is current ...', flush=True)
    scripts = os.path.join(ROOT, 'scripts')
    subprocess.run([sys.executable, os.path.join(scripts, 'build.py')], cwd=ROOT, check=True, capture_output=True)
    if git('status', '--porcelain'):
        sys.exit('Not packed: dist was not the build of this commit. It is now: commit it and run again.')
    subprocess.run([sys.executable, os.path.join(scripts, 'test_update.py')], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
    if subprocess.run([shutil.which('node') or 'node', os.path.join(scripts, 'verify.mjs')], cwd=ROOT).returncode:
        sys.exit('Not packed: verify found a wrong icon.')

    os.makedirs(os.path.join(ROOT, 'releases'), exist_ok=True)
    print('\nCommit   %s' % git('rev-parse', 'HEAD').strip())
    made = []
    for name in ZIPS:
        data, out = pack(name, 'HEAD', version), 'releases/%s-%s.zip' % (name, tag)
        with open(os.path.join(ROOT, out), 'wb') as f:
            f.write(data)
        made.append('"%s"' % out)
        print('%s  %.1f MB\n  SHA-256  %s' % (out, len(data) / 1e6, hashlib.sha256(data).hexdigest()))
    print('\nTo publish, one step at a time:\n  git tag -a %s -m "%s"\n  git push origin main %s\n  gh release create %s %s --verify-tag --title "%s" --notes-file <notes.md>%s'
          % (tag, tag, tag, tag, ' '.join(made), tag, ' --prerelease' if '-' in version else ''))


if __name__ == '__main__':
    if sys.argv[1:2] == ['--trace'] and len(sys.argv) == 3:
        trace(sys.argv[2])
    elif len(sys.argv) == 1:
        release()
    else:
        sys.exit(__doc__)
