# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0-beta.1] - Unreleased

A test release. Class names can still change before 1.0.0.

### Added
- **Font** — DGA's [Icons - Platforms Code](https://www.figma.com/community/file/1392269191144731080) Figma file, Major Update 2.0, exported 2026-12-22: 3,223 icons under 4,407 names, each in a line and a solid style.
- **Placeholders** — DGA uses one drawing for several names, such as `book-01` to `book-04`. Every name works, and shows its own drawing when DGA adds one.
- **SVG files** — A second download holds every icon as an SVG, in both styles, with a folder for each group. The preview page downloads them one by one.
- **CSS** — `pci.min.css` downloads only the font files a page uses. `pci-full.min.css` loads one complete font file for each style.
- **Browsers** — Every icon is checked against its Figma drawing in Chrome, Firefox and WebKit, the engine of Safari.
- **Preview page** — Search by name, pick a group in the side menu, and share the link of a search. Select an icon to see both styles, copy its HTML, download its SVG, and see the other names of the same picture.
- **Gaps** — [GAPS.md](GAPS.md) lists what to check in the Figma set, with one history row for each export.
- **Tools** — Update from Figma with a before and after report, build, verify, and pack a release zip that can be traced to its commit.
