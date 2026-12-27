# Platforms Code Icons: Font

The Platforms Code (كود المنصات) icons as a web font, in a line and a solid style. It works on any website and needs no framework.

## Use

1. Copy the `css` and `fonts` folders from `dist` into your project, and keep them side by side.
2. Link the stylesheet in the head of the page, with your own path:

   ```html
   <link rel="stylesheet" href="css/pci.min.css">
   ```

3. Add an icon:

   ```html
   <i class="pci pci-stroke pci-home-01" aria-hidden="true"></i>
   <i class="pci pci-solid pci-home-01" aria-hidden="true"></i>
   ```

`pci-stroke` is the line style, and `pci-solid` the solid one. An icon takes the size and color of the text around it: set `font-size` and `color` to change them.

If your site has a Content Security Policy, use `font-src 'self' data:`. A small font inside the CSS holds each icon's place while its file loads. Without `data:`, the icons still work, but they can move a little while they load, and the console shows a message.

On a site in Arabic and English, pick the icon that looks right in one language, and add the class that mirrors it in the other: `pci-flip-rtl` mirrors it on right-to-left pages, and `pci-flip-ltr` on left-to-right pages. "Next" is `pci-arrow-right-01 pci-flip-rtl` or `pci-arrow-left-01 pci-flip-ltr`. Do not mirror letters, numbers or logos.

The class follows the nearest `dir`, on `<html>` or on any element around the icon. CSS `direction` alone does not flip an icon. Browsers from before 2024 may flip an icon wrongly where a page mixes directions.

Find the icon names at https://icons.ndsvanilla.dev/

## Files

| File | Use |
|---|---|
| `dist/css/pci.min.css` | The one to link. A page downloads only the font files it needs |
| `dist/css/pci-full.min.css` | Link it instead to load one complete font file for each style. Never link both |
| `dist/css/pci.css`, `dist/css/pci-full.css` | The same two, readable |
| `dist/fonts/` | The font files that the CSS loads |

## Credits

Icons: Digital Government Authority (DGA), Saudi Arabia, CC BY 4.0. Font by Mazin Musleh, NDS Vanilla, MIT: https://ndsvanilla.dev/

Keep the comment at the top of the CSS file: it holds both credits. See `LICENSE`.

Brand logos, such as those in the Brands group, are trademarks of their owners. CC BY 4.0 does not cover trademarks: check the owner's rules before you use a logo.

This is not an official DGA project.

Changes, updates and issues: https://github.com/mazin-musleh/platformscode-icons
