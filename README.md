# Platforms Code Icons: Web Font and SVG

[![Code: MIT](https://img.shields.io/badge/Code-MIT-blue.svg)](LICENSE)
[![Icons: CC BY 4.0](https://img.shields.io/badge/Icons-CC%20BY%204.0-green.svg)](https://creativecommons.org/licenses/by/4.0/)
[![Release](https://img.shields.io/github/v/release/mazin-musleh/platformscode-icons?include_prereleases&display_name=tag&sort=semver)](https://github.com/mazin-musleh/platformscode-icons/releases)
[![Last commit](https://img.shields.io/github/last-commit/mazin-musleh/platformscode-icons)](https://github.com/mazin-musleh/platformscode-icons/commits/main)
[![Issues](https://img.shields.io/github/issues/mazin-musleh/platformscode-icons)](https://github.com/mazin-musleh/platformscode-icons/issues)

<p dir="rtl"><strong>خط أيقونات كود المنصات</strong>: مشروع مفتوح المصدر يوفر أيقونات كود المنصات، من تصميم هيئة الحكومة الرقمية، في خط ويب جاهز للاستخدام وملفات SVG، ولكل أيقونة نمطان: خطي وممتلئ. <a href="https://icons.ndsvanilla.dev/ar/">الموقع بالعربية</a></p>

[![Platforms Code Icons: an icon font and SVG files, beside a wall of Saudi culture icons with the dallah in the middle](site/share.png)](https://icons.ndsvanilla.dev/)

The Saudi [Digital Government Authority (DGA)](https://dga.gov.sa/) publishes the icons of Platforms Code (كود المنصات), the National Design System, as a [Figma file](https://www.figma.com/community/file/1392269191144731080). This independent project builds them into a web font, so a page shows an icon with one line of HTML.

**Highlights:**
- **The full set.** 3,223 icons under 4,407 names, each in a line and a solid style.
- **Saudi icons.** The set has a Saudi Culture group, such as `dallah-01`, `bisht` and `al-masmak-palace-01`.
- **Any website.** The font is plain CSS and font files. It needs no framework and no JavaScript.
- **Small downloads.** The font is split into files of 25 icons, and a page downloads only the files it needs.
- **Checked drawings.** A script compares every icon with its Figma drawing in Chrome, Firefox and WebKit, the engine of Safari.

> **Beta:** Test the font before you use it on a live site. Class names can still change before version 1.0.0.

### → [**Icon search & downloads**](https://icons.ndsvanilla.dev/)

Quick links:
[Arabic site](https://icons.ndsvanilla.dev/ar/) ·
[Saudi Culture icons](https://icons.ndsvanilla.dev/groups/saudi-culture/) ·
[Download](https://github.com/mazin-musleh/platformscode-icons/releases) ·
[Changelog](CHANGELOG.md) ([Arabic](CHANGELOG.ar.md)) ·
[NDS Vanilla](https://ndsvanilla.dev/) ·
[Report issue](https://github.com/mazin-musleh/platformscode-icons/issues/new)

---

## Downloads

Each [release](https://github.com/mazin-musleh/platformscode-icons/releases) has two zips:

| Zip | What you get |
|---|---|
| **Font** | The CSS and the font files. |
| **SVG** | Every icon as an SVG in both styles, with a folder for each group, such as `saudi-culture/dallah-01-stroke.svg`. |

To get one icon as an SVG, open it on the [site](https://icons.ndsvanilla.dev/).

## Use

1. Copy the `css` and `fonts` folders from `dist` into your project, and keep them side by side.
2. Link one stylesheet, with your own path:

   ```html
   <link rel="stylesheet" href="css/pci.min.css">
   ```

3. Add an icon:

   ```html
   <i class="pci pci-stroke pci-dallah-01" aria-hidden="true"></i>
   <i class="pci pci-solid pci-dallah-01" aria-hidden="true"></i>
   ```

Size and color follow the text: set `font-size` and `color`.

| Stylesheet | What it loads |
|---|---|
| `pci.min.css` | Only the font files that the page needs. |
| `pci-full.min.css` | One complete font file for each style. Link it instead of `pci.min.css`, never both. |

Each has a readable copy without `.min`.

If your site has a Content Security Policy, allow `font-src 'self' data:`. The CSS holds a small font of its own that keeps each icon's place, so nothing on the page moves while the icons load.

### Icon Names

DGA uses one drawing for several names, such as `book-01` to `book-04`. Every name works. When DGA draws one of them, a new release shows the new drawing, and your code stays the same. [GAPS.md](GAPS.md) lists these names.

Names are the Figma names. Only these differ, because the Figma name is no safe class name or is used twice:

| Figma | Class |
|---|---|
| `c++` | `pci-c-plus-plus` |
| `re:` | `pci-re` |
| `alFaisaliyyah` | `pci-al-faisaliyyah` |
| `Sprout-02` | `pci-sprout-02` |
| `Zakat-bag-closed` | `pci-zakat-bag-closed` |
| `camel`, the one that looks left | `pci-camel-left` |

### Icons That Follow the Page Direction

On a site in Arabic and English, pick the icon that looks right in one language, and add the class that mirrors it in the other. The class follows the `dir` of the page, or of a part of it that has its own.

```html
<i class="pci pci-stroke pci-arrow-right-01 pci-flip-rtl" aria-hidden="true"></i>
```

| Class | Mirrors the icon in | Use it for |
|---|---|---|
| `pci-flip-rtl` | Right-to-left pages | An icon that looks right in English: `arrow-right-01` for "next", `logout-01`, `sent` |
| `pci-flip-ltr` | Left-to-right pages | An icon that looks right in Arabic: `arrow-left-01` for "next" |

Do not mirror letters, numbers or logos.

The class follows the nearest `dir`, on `<html>` or on any element around the icon. CSS `direction` alone does not flip an icon. Browsers from before 2024 may flip an icon wrongly where a page mixes directions.

## Build

> **For contributors only.** To use the font, download a release. You need no build tools for that.

```bash
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # Windows path
.venv/Scripts/python scripts/build.py
npm install
npm run pages    # writes the page of each icon group, which git ignores
npm run verify   # compares every glyph with its SVG, in Chrome. ENGINE=webkit or ENGINE=firefox runs it there
```

Open `index.html` through a local server to see the site. It uses the NDS Vanilla Template 2.4.0: its files are in `site/nds/`, under their own `LICENSE`.

**Work with an AI agent:** the project rules are in [AGENTS.md](AGENTS.md).

## Releases

`package.json` holds the version, and `build.py` writes it at the top of each CSS file with the date of the Figma export.

1. Set the new version in `package.json`, add its section to `CHANGELOG.md` and `CHANGELOG.ar.md`, run `build.py`, and commit.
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

## Contributing

Issues are welcome for bugs and feedback: [open an issue](https://github.com/mazin-musleh/platformscode-icons/issues/new). The font copies the Figma file as it is, so a change to a drawing comes from DGA.

## License

- **Icons:** the work of DGA, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), in `src/svg` and inside the font files. Changes: this project builds the drawings into a font, sets their color to the text color, and adjusts the few names listed under Icon Names.
- **Scripts, site, CSS and font build:** [MIT](LICENSE) © 2026 Mazin Musleh.

You may use, change and share both, including in commercial work. When you share the font or the icons, keep the credit to DGA and the link to CC BY 4.0. The comment at the top of each CSS file has both.

Brand logos, such as those in the Brands group, are trademarks of their owners. CC BY 4.0 does not cover trademarks: check the owner's rules before you use a logo.

## Disclaimer

This is an independent community project. **It is not an official DGA project, and it is not affiliated with, endorsed by, or maintained by the Digital Government Authority (DGA) or the Government of Saudi Arabia.**

The source of the names and the shapes is DGA's Figma file [Icons - Platforms Code](https://www.figma.com/community/file/1392269191144731080), Major Update 2.0 of 25 October 2026, exported 2026-12-22. The npm package `@platformscode/icons` 0.0.11 is older.

## Author

**Mazin Musleh** · Senior Frontend Consultant · [LinkedIn](https://www.linkedin.com/in/mazin-musleh/) · [NDS Vanilla](https://ndsvanilla.dev/)
