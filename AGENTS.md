# AGENTS.md

## Project Overview

**Platforms Code Icons**: the icons of Platforms Code, the design system of the Saudi Digital Government Authority (DGA), as an icon font in two looks, stroke and solid. One static page, in English (`index.html`) and Arabic (`ar/index.html`), searches the icons and copies their markup. No framework. The one build step writes a page for each icon group.

**DGA's Figma file, [Icons - Platforms Code](https://www.figma.com/community/file/1392269191144731080), is the only source of names and shapes.** Its page lists each update. The npm package `@platformscode/icons` is older: never take a name or a drawing from it.

## Who Does What

**The agent runs this repo. The owner asks for a result and decides.** Never hand the owner a command to run: run it, read the output, and report the result in plain words.

The owner does only this:

- says yes to each commit, push, tag and release, one at a time
- makes the new copy of the Figma file, and gives its link
- answers a choice that changes names, the license, the credits or the public page

### "Check for updates"

By hand, with no scheduled job (owner, 2026-12-22): when the owner asks, and at each NDS Vanilla release. Figma refuses scripts (403), so read the page in the owner's Chrome. Never work around the block.

1. Open DGA's Community page, linked above, and read its Updates list and its license.
2. Compare the newest date with `exported` in `icons.json`. Report: nothing new, or what changed.
3. Stop and tell the owner if the license is no longer CC BY 4.0.

### "Update from Figma"

1. Ask the owner for a new copy of the file. An old copy never changes.
2. Open it in the owner's Chrome on the ICONS page, and run `scripts/figma-export.js` there. It reads only, and takes about 3 minutes. The download needs the owner's yes. Move `pci-figma.json` to the repo root, where git ignores it.
3. Run the report of `update.py`, and look at `changes.html` yourself. Tell the owner the new, renamed, reshaped and removed icons.
4. After a yes: `update.py --apply`, `build.py`, `npm run gaps`, which also writes the group pages, `npm run verify`, `npm run verify -- 480`, then `verify` with `ENGINE=webkit` and `ENGINE=firefox`. Fix a wrong drawing as Glyph Problems says.
5. Compare the new History row in `GAPS.md` with the row before it, and report which gaps closed.
6. Set DGA's name for the update in `UPDATE` in `build.py`, and build again. Add the changes to `CHANGELOG.md` and `CHANGELOG.ar.md`, check the page, and propose the commit.

### "Release"

1. Set the version, date its section in `CHANGELOG.md` and `CHANGELOG.ar.md`, build, and propose the commit.
2. Run `release.py`. Then ask for a yes before each command that it prints.
3. After it is online, open the page and the release, download the zip, and run `release.py --trace` on it.

## Commands

```bash
python -m venv .venv                                        # once
.venv/Scripts/python -m pip install -r requirements.txt     # once. On macOS and Linux: .venv/bin/python
npm install                                                 # once

python scripts/update.py pci-figma.json                     # report what changed in Figma, and write changes.html
python scripts/update.py pci-figma.json --apply             # write src/svg and icons.json
.venv/Scripts/python scripts/build.py                       # REQUIRED after any change to src/svg, icons.json, a changelog or build.py
npm run gaps                                                # REQUIRED after a change to src/svg: writes GAPS.md and same.json
npm run pages                                               # writes the whole site to _site/, with the group pages and sitemap.xml. Serve _site/ to look at them. gaps runs it too
npm run verify                                              # REQUIRED after every build: each glyph against its SVG. Needs Chrome
ENGINE=webkit npm run verify                                # the same in Safari's engine. ENGINE=firefox: the installed Firefox. Run both before a release
npm run verify -- 480                                       # the same at 480px, for the edges
python scripts/test_update.py                               # REQUIRED after an edit to update.py
.venv/Scripts/python scripts/release.py                     # check and pack a release. --trace <zip> finds a zip's commit
```

Done means `verify` prints `0 wrong` on every line. The Figma update steps are in `README.md`, Update from Figma.

## Files

| Path | What it is | Edit by hand |
|---|---|---|
| `src/svg/` | The Figma drawings, `{name}-{look}.svg` | Never: `update.py` writes it |
| `icons.json` | Each icon's code, group, Figma node, old names (`was`) and `retired` | Never: `update.py` writes it |
| `GAPS.md`, `same.json` | What to check in DGA's file, and the names that share one picture | Never: `gaps.mjs` writes them |
| `FONT-TESTS.md` | Results of the small size and print tests, how to repeat them, and the feedback for DGA on its drawings | Yes |
| `dist/` | The fonts and the CSS that users load | Never: `build.py` writes it. Commit it |
| `scripts/` | Export, update, build, verify | Yes |
| `index.html`, `ar/index.html`, `site/site.css`, `site/site.js` | The preview page, in English and Arabic | Yes, but not between its `release` and `groups` comments: `build.py` and `gaps.mjs` write those |
| `site/groups.json` | The menu icon and the Arabic name of each Figma group, and `arTitle` when "أيقونات" plus the name is no good title. `npm run gaps` stops on a new group with no entry | Yes |
| `downloads/font/`, `downloads/svg/` | The README and LICENSE inside each zip: only what its user needs. No build steps | Yes |
| `_site/` | The site as GitHub serves it: the files it needs, a page for each group at `groups/{group}/` and `ar/groups/{group}/` so that search engines find its icons by name, a page at the old `icons/{group}/` that sends links on, `404.html` and `ar/404.html` for a wrong address, and `sitemap.xml`. Not in git | Never: `pages.mjs` writes it. A new file that the site serves goes in its list, and in `paths` in `pages.yml` |
| `.github/workflows/pages.yml` | Runs `pages.mjs` and publishes `_site/` at a push that changes a file of the site. Its `paths` list names them | Yes |
| `robots.txt` | Where search engines find the sitemap | Yes |
| `site/share.html`, `site/share.png` | The picture of a shared link | The page yes. The picture is its 1200 x 630 screenshot: take it again after a change |
| `NDS-IQ.md` | The rules for all NDS work | Never: replace it whole, as its last section says |
| `NDS-PLAN.md` | The NDS work that is planned, open and done | Yes |
| `NDS-REPORT.md` | What is wrong in NDS itself, for its maintainer | Yes |
| `.nds/` | One NDS release and its docs, to read. Not in git: the Setup section of `NDS-IQ.md` restores it | Never |
| `site/nds/` | The NDS Vanilla Template runtime, copied whole from a release | Never: replace the whole folder to upgrade |

**Do not read into context:** `dist/`, `src/svg/`, `icons.json` or `site/nds/` as a whole. Search them, or read one icon.

## Names and Codes Are a Contract

Sites use the class names in their markup, and CSS files in caches hold the codes.

- The prefix is `pci`, for Platforms Code Icons: `pci pci-stroke pci-home-01`. In a title or a sentence, write "Platforms Code Icons", never "PCI" alone. The page header says "NDS Vanilla", with "Platforms Code Icons" under it (owner, 2026-12-28).
- **Never change an icon's code, and never reuse one.**
- **Never remove a class.** A renamed icon keeps its old name in `was`. An icon that Figma removed stays, as `retired`.
- A class is the Figma name. It differs only when the Figma name is no safe class name, or is used twice: add it to `RENAME` or `BY_ID` in `update.py`, and to the table in `README.md`.
- **Direction is a class, never a new name** (owner, 2026-12-23): `pci-flip-rtl` and `pci-flip-ltr` mirror any icon. A design system may name "next" and "prev" on top. `update.py` stops if Figma takes one of the two. The preview page offers both as a choice in the window of every icon. The visitor chooses: never guess the side from the name or the page.
- Do not fix an odd DGA drawing. The font copies Figma.
- **Keep every name, also when DGA gives several names one drawing.** A copy is a placeholder until DGA draws it. Only the preview page groups them, one tile a picture, from `same.json`.

## Glyph Problems

The Skia path library merges a few shapes wrong. `verify` names them.

- Add the icon to `MERGE_AT` in `build.py` with another scale, such as 0.7 or 5. No one scale suits all icons, so do not change the scale for the whole set.
- `SOLID` is for an icon with no real holes that fails at every scale.
- **Never raise a limit in `verify.mjs` to make an icon pass.** Look at the glyph beside its SVG first.
- `build.py` stops on an SVG feature it does not know. Add support for it: never skip the icon.

## The Font

- One font per look, each in slices of 25 icons (`SIZE`), plus one full file. A site loads one stylesheet: `pci.min.css` for the slices, where a page downloads only those it needs, or `pci-full.min.css` for the full files. `build.py` writes both, minified and readable, in one run: never minify by hand.
- Each font link in the CSS ends in a hash of its file, `?v=`: a file name never changes, so without it a browser keeps an old font after an update.
- Both looks of an icon share one code. The look class, `pci-stroke` or `pci-solid`, picks the font.
- The icon box is 1em square. The invisible `pci-blank` font in the CSS keeps it so: the icon fonts have no space, and without one the browser takes a text font's height. `verify` checks the box.
- The em box is 1000 up and 0 down, as in the HGI font of NDS, so the icons align the same way.
- The build has fixed dates and pinned packages: the same input gives the same bytes. An unexpected change in `dist/` is a finding.

## The Preview Page

A push to `main` that changes a file of the site publishes it at https://icons.ndsvanilla.dev/ with `.github/workflows/pages.yml`: the Pages source is GitHub Actions. `CNAME` holds the address. The page is about `pci` only: no other icon set goes on it.

It is built with the [NDS Vanilla Template](https://ndsvanilla.dev/).

- **Change both pages together**, `index.html` and `ar/index.html`: the same sections, ids and markup.
- A group page is a main page with less in it. It keeps the Disclaimer and the credits. Its address comes from the Figma group name, so a renamed group gets a new address.
- Text that `site.js` writes is in its `TEXT`, in both languages. `build.py` writes the version parts of both pages, and `gaps.mjs` their menu and counts.
- Icon and class names stay in English and left to right: give the element that shows one `dir="ltr"`.
- **Never guess a component's markup.** Copy it from its doc in `.nds/_source/`, as `NDS-IQ.md` says. `site/site.css` holds only what NDS has no option for.
- Use NDS tokens for color, space and type, so dark mode keeps working.
- Check a change in both languages, in light and dark, at desktop and phone width.
- Serve the folder over HTTP. The page fetches `icons.json`, so `file://` does not work.

## NDS — National Design System (UI layer)

- `NDS_ROOT` = `.nds/`
- `NDS_ASSETS` = `site/nds/`

All UI in this project is built with NDS. Before any UI, page, component, styling,
or asset work — or when unsure whether a task touches NDS — read `NDS-IQ.md` at this
project's root, top to bottom, once per session. Do no NDS work before that read.
A compacted or summarized context starts a new session: read the file again before
more NDS work.
If the file is missing, stop and ask the dev.

These hold even before the read:
- Never edit anything under `NDS_ROOT`; never hand-edit NDS files in `NDS_ASSETS`.
- Never write `.nds-*` markup from memory — copy from the sources `NDS-IQ.md` names.

## Releases

- `package.json` holds the version. `build.py` writes it into the CSS, and into the tags and the download links of the page, so build again after a version change.
- **Never make the zip by hand.** `scripts/release.py` checks the release, then packs the font zip and the SVG zip from the commit with `git archive`, which stamps the commit in each. The SVG zip has a folder for each Figma group. `src/svg/` stays one folder: DGA moves icons between groups, and the tools and the page link to the files there.
- The script never tags, pushes or publishes. It prints those commands: each needs its own yes from the owner.
- Never move a tag or replace the zip of a published version. Release a new version.
- A beta is `1.0.0-beta.1`, then `-beta.2`. A class name can still change in a beta, never after 1.0.0 without a major version.
- Patch: a corrected drawing or a build fix. Minor: new icons, new names or new shapes from Figma. Major: anything that breaks a page that uses the font.
- `CHANGELOG.md` is for people who use the font, and `CHANGELOG.ar.md` says the same in Arabic: `build.py` stops when a version, a date or the number of lines differs. Add a line in the same commit as the change: one short line, in plain words. After a release, new lines go under `## [Unreleased]`, in Added, Changed or Fixed. List each renamed icon with its old name. Leave out changes to the tools or the rules that no user sees.
- A bug that no release ever had gets no line.

## Credits and License

- The icons are by DGA, under CC BY 4.0, as shown on the file's Figma Community page (checked 2026-12-22). That license requires the credit, the license link and a note of the changes: never remove them. Check the license again at each Figma update.
- The font build, the tools and the page are by Mazin Musleh, NDS Vanilla, under MIT. Keep both credits on the page, in the README, in the CSS banner and in the font's name table.
- Keep the note that brand logos are trademarks of their owners: on the page, in the README files and in the LICENSE files. CC BY 4.0 does not cover trademarks.
- Keep the Disclaimer on the page, and the README line that says this is not an official DGA project. The brand uses the NDS Vanilla logo, inline in the header and in `site/favicon.svg` (owner, 2026-12-26). Never add the government digital stamp or the DGA logo.

## Writing and Comments

- Plain words, short sentences, active voice. No sales words. American spelling.
- Count a number before you write it. Say "N icons under N names": `npm run gaps` keeps that phrase right in `README.md` and `index.html`. In `CHANGELOG.md` it stays as it was at that release.
- A code comment gives the reason in one line, never what the code does.

## Files You Create

Put temporary files in `tmp/`, which git ignores. Anything in it can be deleted at any time.

## Git

- Propose the commit message and wait for a clear yes before you commit. A yes to commit is not a yes to push, tag or release.
- Keep the message short, and do not add `Co-Authored-By` lines.
- Stage files by name. One Figma update is one commit: `src/svg`, `icons.json`, `same.json`, `GAPS.md`, `dist` and the two pages together.
