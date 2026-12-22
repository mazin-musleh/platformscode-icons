# Platforms Code Icons Font

The 4,407 icons of Platforms Code (كود المنصات) as an icon font, in line and solid.

## Credits

- **Icons:** the [Digital Government Authority (DGA)](https://dga.gov.sa/) of Saudi Arabia. All rights to the icons stay with DGA.
- **Font, build tools and site:** [Mazin Musleh](https://www.linkedin.com/in/mazin-musleh/), [NDS Vanilla](https://ndsvanilla.dev/).

**This is not an official DGA project.** The source of the names and the shapes is DGA's Figma file "Icons - Platforms Code" ([figma.com/@sdga](https://www.figma.com/@sdga)), exported 2026-12-22. The npm package `@platformscode/icons` 0.0.11 is older.

## License

The scripts, the page, the CSS and the font build are under the [MIT License](LICENSE). The icon drawings are not: they belong to DGA.

## Use

Copy the `dist` folder into your project, `css` and `fonts` together, and load one stylesheet:

```html
<link rel="stylesheet" href="dist/css/pci.min.css">

<i class="pci pci-stroke pci-home-01" aria-hidden="true"></i>
<i class="pci pci-solid pci-home-01" aria-hidden="true"></i>
```

Size and color follow the text: set `font-size` and `color`.

`pci.min.css` splits the font into files of 25 icons, and a page downloads only the files it needs. For one font file with every icon of a style, load `pci-full.min.css` instead, never both. Each has a readable copy without `.min`.

Open `index.html` through a local server to search the icons and copy their markup. The page uses the NDS Vanilla Template 2.3.1: its files are in `site/nds/`, under their own `LICENSE`.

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
npm run verify   # compares every glyph with its SVG, in Chrome
```

## Update from Figma

DGA's Figma file is the source. Nothing announces a change in it, so look at its Community page from time to time.

1. Open the file on [figma.com/@sdga](https://www.figma.com/@sdga) and make a new copy. An old copy never changes.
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
   npm run verify          # every icon at up to 192px
   npm run verify -- 480   # a closer look
   ```

| Change in Figma | What the update does |
|---|---|
| New icon | Adds it with the next free code |
| New shape | Replaces the drawing. The name and the code stay |
| New name | Uses the new name. The old class keeps working |
| Icon removed | Keeps it in the font with its last drawing, and takes it off the preview page |
| A name used twice, or no safe class name | Stops, writes nothing, and names the icon to add to `RENAME` or `BY_ID` in `update.py` |

When `verify` names a wrong drawing, add the icon to `MERGE_AT` in `scripts/build.py` with another scale, such as 0.7 or 5, then build and verify again.

`icons.json` holds each icon's code, group, Figma node and old names. Commit it with every update. After an edit to `update.py`, run `python scripts/test_update.py`.
