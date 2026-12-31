# Font Tests

Tests that `npm run verify` does not cover: small sizes and print. After a Figma update, run them again on the new font, add a section on top, and compare.

## Feedback for DGA

Faults in DGA's drawings, to send to DGA (not sent yet). The font copies Figma, so only DGA can correct them. At each Figma update, check whether they were redrawn. Add an icon only after a look at its SVG at a large size.

| Icon | Figma node | Style | What looks wrong |
|---|---|---|---|
| `saudi-arabia-logo` | `9577:1109` | Stroke | The line has the normal width, but the shape is too detailed for it. The swords are only thin white slits, and the hilts are small broken pieces |
| `saudi-arabia-logo` | `9577:1112` | Solid | The palm is one filled shape with no fronds, but the swords are still white cutouts. The two halves do not match |
| `ai-magic` | `8681:3762` | Stroke | The small sparkle is almost solid, with only a dot in its center. The large one has thick points and a small opening |

- **Checked on 2026-12-31**, Figma export 2026-12-22. The paths of `saudi-arabia-logo` were compared with Figma and are identical.
- **No fault found:** `ai-chip`. A comment on DGA's Community page says that its solid style misses the central square. Both styles have the same star in the center, and neither has a square.
- **Less important:** the icons below that are pale or lose a gap at 16px. That is a limit of the size more than a fault.

## 1.0.0-beta.3, tested 2026-12-31

The font from the release zip, Figma export 2026-12-22, in Chrome on Windows at normal screen density. Nothing to fix in the font.

### Small Sizes

3,599 different stroke files and 3,575 solid. No icon is blank at any size.

| | 16px | 20px | 24px |
|---|---|---|---|
| Stroke: icons that lose an inner gap | 32 | 20 | 21 |
| Solid: icons that lose an inner gap | 31 | 19 | 12 |
| Stroke: median difference from the SVG | 0.161 | 0.129 | 0.114 |
| Solid: median difference from the SVG | 0.068 | 0.054 | 0.047 |

- **Pale at 16px, stroke:** `minus-sign`, `remove-01`, `remove-02`, `solid-line-01`, `dashed-line-01`, `edge-style`, `left-to-right-list-bullet`, `left-to-right-list-dash`, `right-to-left-list-bullet`, `right-to-left-list-dash`. The line falls between two pixels.
- **Largest lost gaps at 16px:** stroke `dialpad-circle-02`, `dialpad-circle-01`, `dates-plate`, `baseball-bat`. Solid `chair-02`, `qr-code-01`, `paella`, `book-edit`.
- **Lose a gap at all three sizes:** stroke `anonymous`, `joystick-01`. Solid `joystick-01`, `joystick-03`.
- **Furthest from the SVG:** stroke `cloud-loading`, 0.466 at 16px.
- **Result:** 20px or larger is best. At 16px, the solid style is clearer.

### Print

A PDF from Chrome, with all 4,407 names in both styles.

- No icon is missing or wrong. Median difference from the SVG: 0.022 stroke, 0.009 solid. The largest: `coordinate-01` stroke, 0.088.
- The PDF embeds the icon fonts.
- These also print correctly: 12 to 64px, bold titles, colored text, white on a color, `pci-flip-rtl` on an Arabic line, and icons that show only in print.
- Not tested: paper, Safari and Firefox.

## How to Test

No script is kept. Use Playwright with the installed Chrome, on the files from the release zip.

- **Small sizes:** take a screenshot of a grid of all icons with `pci-full.min.css`, at device scale 1. Draw each SVG on a canvas at the same size and compare. Do not load thousands of SVG files as `<img>`: the page times out.
- **Difference:** the sum of the pixel differences, divided by the ink of the SVG.
- **Lost gap:** find each closed white area in the SVG at 6 times the size, and skip those under 14 pixels. A gap is lost when its lightest pixel on screen is darker than 75%.
- **Pale:** the darkest pixel of the icon is under 50%.
- **Print:** save the grid with `page.pdf()` and `pci.min.css`. Check the embedded fonts with `pypdf`. Turn the PDF into a picture with `Windows.Data.Pdf`, and compare it as above. Take the tile size from the width of the picture: Windows scales it with the display.
