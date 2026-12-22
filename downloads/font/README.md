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
