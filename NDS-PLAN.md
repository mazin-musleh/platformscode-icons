Managed by NDS IQ

# NDS Plan: Platforms Code Icons

- **Work mode:** changes to existing, conformant NDS pages, and maybe one new page. No port and no rebuild.
- **Runtime:** 2.4.0 in `site/nds/`. `NDS_ROOT` is the same release.
- **Rules:** NDS IQ v4.2.
- **Host:** static pages on GitHub Pages. `scripts/pages.mjs` writes the site to `_site/`.
- **Legacy UI libraries:** none.
- **CSP:** no CSP. GitHub Pages sends none, and the pages have no CSP tag.
- **Page shape:** side menu as a rail, at the standard 1280px width, with the hero above the content layout (owner, 2026-12-31: a hero goes inside `nds-content` only at full width): `layout-sidemenu` in `layout/page-layout.md` and `sidemenu-rail` in `ui-shell/sidemenu.md`.

## Pages

| Page | Route | Legacy libraries | NDS target | Status |
|---|---|---|---|---|
| Home, English (`index.html`) | `/` | none | Archetype: rail side menu, sub hero, 4 sections | Built and Verified |
| Home, Arabic (`ar/index.html`) | `/ar/` | none | same as Home, English. No changelog section | Built and Verified |
| Group page, English (`scripts/pages.mjs`), 61 pages | `/groups/{group}/` | none | same as Home, English, with a breadcrumb and one section | Built and Verified |
| Group page, Arabic, 61 pages | `/ar/groups/{group}/` | none | same as Group page, English | Built and Verified |
| Not found, English (`404.html`), new | any wrong address | none | `templates/404-template.md` | Built and Verified |
| Not found, Arabic (`ar/404.html`), new | any wrong address under `/ar/` | none | same as Not found, English | Built and Verified |

`site/share.html` is the source of a picture, not a page. The `/icons/{group}/` pages only redirect.

## Assessment, 2026-12-23

`nds-verify.mjs` ran on `/`, `/ar/`, `/groups/ai/` and `/ar/groups/ai/`, at 1280 and 390 px, with dark mode at 1280 px.
States: default, no results, solid, icon window and failed load on `/`; default and icon window on `/ar/`; default on the group pages.

- Every state passed the audit with no console errors, except the failed load.
- The critical CSS in the head is the same as in the release.

### Gaps

- [x] **Failed load has no message.** When `icons.json` or `same.json` does not load, the home page shows an empty area with no text. → Alert, status `error`, with a "Try again" button.
- [x] **Copy buttons in the icon window have no `data-copy` in the HTML.** `site.js` adds it, so the audit fails when the script stops. → Copy.
- [x] **No loading state.** The icon area is blank until the icons arrive. → Loading.
- [x] **No page for a wrong address.** GitHub shows its own 404 page. A renamed group gets a new address, so old links can break. → 404 Template.
- [x] **`AGENTS.md` conflicts with NDS IQ.** It says to copy markup from ndsvanilla.dev. NDS IQ allows only the docs in `NDS_ROOT`, which match the runtime version.

## Parts, Home

| Part | Component | Use limits |
|---|---|---|
| Head | Document Head | Rewrite asset URLs only |
| Header, section links | Main Navigation | Mark the current link with `data-state="current"` |
| Icon groups | Side Menu (rail) | No color classes on the menu button |
| Title area | Hero (sub) | |
| Trail, group pages | Breadcrumb | Current page as plain text |
| Share | Share | |
| Version labels | Tags | Read only, never clickable |
| Search box | Text Inputs | |
| Flip the icon, in the icon window | Custom Select (icon and description) | An icon has `aria-hidden`. A description is one short line. Change it from a script with `setValue()` |
| Each style, in the icon window | Card (stroke) | |
| Download SVG, in the icon window | Button (icon only) with a Tooltip | Needs an `aria-label` |
| Count and search row | Toolbar | No toolbar inside a toolbar |
| Line and Solid | Content Switcher | A failed load in a panel takes an Alert or Empty, never a Status Section |
| Icon tiles | Buttons in a Grid | No catalog entry for an icon tile: button knobs in `site.css` |
| No match | Empty | No own "no results" markup in the container |
| Loading icons | Loading | |
| Failed load | Alert | Not a toast: the user must act on it |
| Pages of icons | Pagination | No nav for a single page |
| Icon details | Modal, Scroll More | No modal from a modal |
| Copy HTML | Copy | Show the value beside an icon-only button |
| Code samples | Code | A `lang-*` class on every `code` |
| Versions | Accordion | No `role="region"` on the panels |
| Disclaimer | Alert (inline, neutral) | |
| Footer | Footer | |
| Accessibility button | Accessibility | |

## Parts, Not Found

| Part | Component | Use limits |
|---|---|---|
| Header, footer, accessibility button | same as Home | No current link |
| Message | Status Section (image), from the 404 Template | Never without a link. An illustration only on a page with its own artwork, with an empty `alt` |
| Home link | Buttons | One primary |

GitHub Pages shows `/404.html` at every wrong address. A script in its head sends an address under `/ar/` to `/ar/404.html`. With scripts off, the visitor sees the English page.

## Evidence, 2026-12-23

- **Script:** `nds-verify.mjs` found no problems on `/`, `/ar/`, `/groups/ai/`, `/ar/groups/ai/`, `/404.html` and `/ar/404.html`, at 1280 and 390 px, light, with dark at 1280 px. Failed load is a state on the first four.
- **References:** `examples/console-demo.html` and `templates/404-template.html`.
- **Behavior:** the spinner shows until the icons arrive. A 500 on either JSON file shows the alert, and "Try again" recovers. Copy gives the markup of the open icon. A wrong address two folders deep loads every file, and one under `/ar/` opens the Arabic page. The menu test still passes.
- **Looked at:** failed load on a home page and a group page, loading, no results, icon window and default in both languages, and both 404 pages at desktop and phone width.
- **Not checked:** the other 60 groups were built by the same script, but not opened one by one.

## Evidence, 2026-12-23, flip options

- **Script:** `nds-verify.mjs` found no problems on `/`, `/ar/`, `/groups/arrows/` and `/ar/groups/arrows/`: default, each flip option, and a failed load of either JSON file.
- **Behavior:** each option adds its class, or none, to the copied HTML. The icon turns in the window when the class applies to that page. The name and the SVG stay.
- **Looked at:** the window with a flip option in both languages, at both widths, and in dark mode; the default page in both languages; failed load in English.

## Evidence, 2026-12-23, both directions in the icon window

- **Change:** after a flip choice, each card shows the icon on an English and on an Arabic page. With no flip it shows one icon, as before. In the list, each flip option shows the mirrored icon.
- **Script:** `nds-verify.mjs` found no problems on `/`, `/ar/`, `/groups/arrows/` and `/ar/groups/arrows/`: default, icon window, each flip option, and a failed load of either JSON file.
- **Behavior:** each choice mirrors only its own side, also when picked with the keyboard. The copied HTML has its class. The next icon starts with no flip.
- **Looked at:** the window in both languages at 1280 px in dark mode, and at 390 and 320 px in light mode; default and failed load in English.

## Evidence, 2026-12-24, built with NDS Vanilla

- **Change:** the footer of every page says that the website is built with NDS Vanilla, in `.nds-footer-links` from `ui-shell/footer.md`. About, on the two home pages, says it too.
- **Script:** `nds-verify.mjs` found no problems on `/`, `/ar/`, `/groups/ai/`, `/ar/groups/ai/`, `/404.html` and `/ar/404.html`: default, and a failed load of either JSON file on the first four. One run on `/ar/groups/ai/` stopped on `ERR_NO_BUFFER_SPACE`, a limit of the test machine. The state passed when run again alone.
- **Looked at:** About and the footer of both home pages at 1280 px, light and dark; the footer at 390 px on a group page in English and the 404 page in Arabic.

## Evidence, 2026-12-26, NDS 2.4.0

- **Change:** the runtime, and the style block and theme script in the head, copied from the release. No migration row names anything the pages or `site.js` use.
- **Script:** `nds-verify.mjs` found no problems in the full run on `/`, `/ar/`, `/groups/arrows/`, `/ar/groups/arrows/` and both 404 pages: default, icon window with a flip, no results, solid, accessibility panel, and a failed load of either JSON file. The changelog names components that every page has, so each page shape got the full run. `--text` on all 122 group pages found only that this run had no failed-load state, which the full run covers.
- **Behavior:** paging, search, solid, flip and copy, Escape and focus, dark and light mode after a reload, the accessibility panel, "Try again" and the phone menu work on the four icon pages, with no console errors.
- **Looked at:** default, icon window, no results, solid, failed load and 404, in both languages, at 1280 and 390 px, with dark mode for the default page and the 404 page.
- **Logo and name:** the header of every page shows the NDS Vanilla logo from the release, inline, with "NDS-vanilla" over "Platforms Code Icons". The browser tab icon is `site/favicon.svg`. The full run and the behavior test were repeated on the same six pages. Looked at: the header in both languages, light and dark, at both widths.
- [x] **Failed load on a phone:** the Groups button touched the alert, and on a group page it covered the top of the icons. It was our own CSS, from before 2.4.0. It now has a row of its own in `site.css`. The full run and the behavior test were repeated on the same six pages.

## Decisions

- Digital stamp: never. `AGENTS.md` rules it out: this is not a government site.
- Page feedback: left out. The side menu shape does not carry it, and the site has no server to receive answers.
- [x] `NDS_ASSETS`: keep `site/nds/`, served at `/site/nds/` (owner, 2026-12-23)
- [x] Gaps to close: all of them (owner, 2026-12-23)
- [x] 404 page: yes. First one page in both languages, then changed to one page for each language (owner, 2026-12-23)
- [x] Pacing: `whole plan` (owner, 2026-12-23)
- [x] All pages confirmed (owner, 2026-12-23)
- [x] All pages confirmed again, with the NDS Vanilla line (owner, 2026-12-24)
- [x] Header: NDS Vanilla logo and the name "NDS-vanilla" (owner, 2026-12-26)
- [x] Header: the name is now "NDS Vanilla" (owner, 2026-12-28)
- [x] All pages confirmed again, with NDS 2.4.0 and the new logo (owner, 2026-12-26)
