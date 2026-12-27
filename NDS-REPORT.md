# NDS Report

Findings about NDS itself, for its maintainer. NDS 2.4.0, instructions v4.2.

## Status Section: the 404 template and the component doc give the image a different `alt`

- **Kind:** doc contradiction.
- **Where:** `templates/404-template.md` has `alt="404 Error"`. `layout/status-section.md`, canon `#status-image`, has `alt=""`, and its Best Practices say: "Give an illustration an empty `alt` when the title says the same thing."
- **Repro:** compare the `img` of both. The template's title, "Something went wrong", does not say 404, so either the title or the `alt` can change.
- **Used here:** the component doc, with the title "Page not found" and an empty `alt`.

## Custom Select: the description of the picked option is hard to read

- **Kind:** bug, contrast below WCAG AA. Seen in 2.3.x-dev.e38a1413, and still in 2.4.0.
- **Where:** `components/custom-select.md`, canon `#custom-select-rich`: `.nds-description` in the option with `data-state="selected"`.
- **Repro:** pick an option with a description, and open the list again. The gray text stays the same on the darker fill of the picked option: about 3.9:1 in light mode and 2.2:1 in dark mode. AA asks for 4.5:1.
- **Used here:** the canon as it is, with no fix of our own.

## Drawer and Dropmenu search: the field has no `id` or `name`

- **Kind:** small improvement. Nothing breaks, but Chrome lists an issue: "A form field element should have an id or name attribute". Seen in 2.4.0.
- **Where:** `_js/nds-drawer.js` and `_js/nds-dropmenu.js`: the `input.nds-search-input` that `data-search` adds.
- **Repro:** put `data-search` on a `.nds-drawer`, open the page in Chrome, and look at the Issues panel.
- **Fix:** write a generated `id` in that markup, with `NDS.getUniqueId()`. A page cannot add one: it does not write the field.
- **Used here:** the field as it is.
