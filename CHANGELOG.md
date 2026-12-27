# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed
- **Bold text** — An icon in a bold title keeps its own line width.
- **Text styles** — Letter spacing, indent and text outline of the text around an icon no longer change it.
- **Strict sites** — An icon keeps its place on a site whose security policy blocks fonts inside CSS.
- **Font files** — They hold their license, and may be embedded in documents and apps.

## [1.0.0-beta.2] - 2026-12-23

A test release. Class names can still change before 1.0.0.

### Added
- **Page direction** — `pci-flip-rtl` mirrors an icon on right-to-left pages, and `pci-flip-ltr` on left-to-right pages, so one arrow points the right way in Arabic and English.

## [1.0.0-beta.1] - 2026-12-22

A test release. Class names can still change before 1.0.0.

### Added
- **Font** — DGA's icons from [Figma](https://www.figma.com/community/file/1392269191144731080), Major Update 2.0: 3,223 icons under 4,407 names, each in a line and a solid style.
- **Placeholders** — DGA uses one drawing for several names, such as `book-01` to `book-04`. Every name works, and shows its own drawing when DGA adds one.
- **SVG files** — A second download holds every icon as an SVG, in both styles, with a folder for each group.
- **CSS** — `pci.min.css` downloads only the font files a page uses. `pci-full.min.css` loads one complete font file for each style.
- **Browsers** — Every icon is checked against its Figma drawing in Chrome, Firefox and WebKit, the engine of Safari.
