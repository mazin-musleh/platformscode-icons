# Platforms Code Icons

The Platforms Code (كود المنصات) icon set as a web font and SVG files: 3,223 icons under 4,407 names, each in a line and a solid style.

**Search and download: https://icons.ndsvanilla.dev/** ([بالعربية](https://icons.ndsvanilla.dev/ar/))

**This is a beta.** Test it before you use it on a live site: class names can still change before version 1.0.0.

## Credits

- **Icons:** the [Digital Government Authority (DGA)](https://dga.gov.sa/) of Saudi Arabia, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: this project builds the drawings into a font, sets their color to the text color, and adjusts the few names listed under Use.
- **Font, build tools and site:** Mazin Musleh, [NDS Vanilla](https://ndsvanilla.dev/).

**This is not an official DGA project.** The source of the names and the shapes is DGA's Figma file [Icons - Platforms Code](https://www.figma.com/community/file/1392269191144731080), Major Update 2.0 of 25 October 2026, exported 2026-12-22. The npm package `@platformscode/icons` 0.0.11 is older.

## License

The scripts, the page, the CSS and the font build are under the [MIT License](LICENSE). The icon drawings, in `src/svg` and inside the font files, are the work of DGA under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

You may use, change and share both, also in commercial work. When you share the font or the icons, keep the credit to DGA and the link to CC BY 4.0. The comment at the top of each CSS file has both.

Brand logos, such as those in the Brands group, are trademarks of their owners. CC BY 4.0 does not cover trademarks: check the owner's rules before you use a logo.

## Use

Each release has two downloads: the font, and all the SVG files. The SVG files are in a folder for each group, such as `saudi-culture/dallah-01-stroke.svg` and `saudi-culture/dallah-01-solid.svg`.

For the font, copy the `css` and `fonts` folders from `dist` into your project, and keep them side by side. Then load one stylesheet, with your own path:

```html
<link rel="stylesheet" href="css/pci.min.css">

<i class="pci pci-stroke pci-home-01" aria-hidden="true"></i>
<i class="pci pci-solid pci-home-01" aria-hidden="true"></i>
```

Size and color follow the text: set `font-size` and `color`.

`pci.min.css` splits the font into files of 25 icons, and a page downloads only the files it needs. For one font file with every icon of a style, load `pci-full.min.css` instead, never both. Each has a readable copy without `.min`.

Open `index.html` through a local server to search the icons, copy their markup and download an SVG. The page uses the NDS Vanilla Template 2.3.1: its files are in `site/nds/`, under their own `LICENSE`.

There are more names than icons: DGA uses one drawing for several names, such as `book-01` to `book-04`. Every name works. A copy is a placeholder until DGA draws it, so your page then shows the new drawing with no change to your code. [GAPS.md](GAPS.md) lists them all.

Names are the Figma names. Only these differ, because the Figma name is no safe class name or is used twice:

| Figma | Class |
|---|---|
| `c++` | `pci-c-plus-plus` |
| `re:` | `pci-re` |
| `alFaisaliyyah` | `pci-al-faisaliyyah` |
| `Sprout-02` | `pci-sprout-02` |
| `Zakat-bag-closed` | `pci-zakat-bag-closed` |
| `camel`, the one that looks left | `pci-camel-left` |

## Build

```bash
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # Windows path
.venv/Scripts/python scripts/build.py
npm install
npm run pages    # writes the page of each icon group, which git ignores
npm run verify   # compares every glyph with its SVG, in Chrome. ENGINE=webkit or ENGINE=firefox runs it there
```

## Releases

`package.json` holds the version, and `build.py` writes it at the top of each CSS file with the date of the Figma export.

1. Set the new version in `package.json`, add its section to `CHANGELOG.md`, run `build.py`, and commit.
2. Pack it:

   ```bash
   .venv/Scripts/python scripts/release.py
   ```

   The script stops unless everything is committed, `dist` matches a fresh build, and every icon matches its drawing. It writes two zips in `releases/`, `platformscode-icons-font-v{version}.zip` and `platformscode-icons-svg-v{version}.zip`, and prints the SHA-256 of each and the commands that publish it.

Every zip carries the commit it was made from. To trace one, and compare each file in it with that commit:

```bash
python scripts/release.py --trace platformscode-icons-font-v1.0.0.zip
```

## Update from Figma

DGA's Figma file is the source. Its [Community page](https://www.figma.com/community/file/1392269191144731080) lists each update with its date: look at it from time to time.

1. Open the [Community page](https://www.figma.com/community/file/1392269191144731080), check that the license is still CC BY 4.0, and make a new copy. An old copy never changes.
2. In the copy, open the ICONS page. Paste `scripts/figma-export.js` in the browser console. It downloads `pci-figma.json` in about 3 minutes.
3. See what changed. This step writes no icon:

   ```bash
   python scripts/update.py pci-figma.json
   ```

   Open `changes.html` to see each changed icon before and after.
4. Apply it, build and check:

   ```bash
   python scripts/update.py pci-figma.json --apply
   .venv/Scripts/python scripts/build.py
   npm run gaps            # lists the copies and other gaps in GAPS.md, and writes the group pages
   npm run verify          # every icon at up to 192px
   npm run verify -- 480   # a closer look
   ```

| Change in Figma | What the update does |
|---|---|
| New icon | Adds it with the next free code |
| New shape | Replaces the drawing. The name and the code stay |
| New name | Uses the new name. The old class keeps working |
| A copy gets its own drawing | Replaces the drawing, and the preview page gives it its own tile |
| Icon removed | Keeps it in the font with its last drawing, and takes it off the preview page |
| A name used twice, or no safe class name | Stops, writes nothing, and names the icon to add to `RENAME` or `BY_ID` in `update.py` |

When `verify` names a wrong drawing, add the icon to `MERGE_AT` in `scripts/build.py` with another scale, such as 0.7 or 5, then build and verify again.

`icons.json` holds each icon's code, group, Figma node and old names. Commit it with every update. After an edit to `update.py`, run `python scripts/test_update.py`.
