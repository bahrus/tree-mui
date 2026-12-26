# Paper

## Bruce's Ask

Please now add support for the MUI Paper component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### What I added

Paper has no behavior, only a look, so it follows the rule from the Modal chat: a `tm-paper` class on a native element, with MUI's props as `data-` attributes, in `@layer tm`.

```html
<div class=tm-paper data-elevation=3>…</div>
<div class=tm-paper data-variant=outlined data-square>…</div>
```

| MUI prop | Here | Default |
|---|---|---|
| `elevation` (0 to 24) | `data-elevation` | 1 |
| `variant` (elevation, outlined) | `data-variant` | elevation |
| `square` | `data-square` | rounded |
| `component` | Put the class on any element (`<section class=tm-paper>`) | `<div>` |

| File | What it does |
|---|---|
| [paper/build.mjs](../paper/build.mjs) | Generates paper.css, as grid/build.mjs does grid.css.  Holds MUI's 25 shadows, from MUI's source. |
| [paper/paper.css](../paper/paper.css) | The stylesheet (generated). |
| [demo/paper.html](../demo/paper.html) | MUI's demos: basic, variants, elevation in a light and a dark theme, corners, plus any element and a page style. |
| [tests/paper.spec.mjs](../tests/paper.spec.mjs) | 9 tests. |
| tests/a11y.spec.mjs | An axe scan of the demo. |
| package.json, README | `npm run build-paper`, a table row, the demo link, the rebuild note. |

### How it matches MUI

1. **Background, text color, corners:** `--mui-palette-background-paper`, `--mui-palette-text-primary` and `--mui-shape-borderRadius`, with MUI's light defaults as fallbacks.
2. **Shadows:** `--mui-shadows-N`, falling back to MUI's own value for N.  Why a generator: each of the 25 rules needs its own fallback, and 25 hand-copied shadows are easy to get wrong.  The 8 elevations that other components already use (1, 2, 4, 6, 8, 12, 16, 24) match what's in their files.  A test checks all 25 in the browser against the generator.
3. **Dark mode:** in a dark MUI theme, a higher surface is also lighter.  MUI does it with a white gradient over the paper (`--mui-overlays-N`), defined only in dark color schemes.  paper.css reads it, so it shows in a dark theme and not in a light one.  The demo has a dark theme section with MUI's overlay values.
4. **Outlined:** a 1px divider border, no shadow and no overlay, whatever the elevation (as in MUI).
5. **MUI's own variable names:** like MUI's Paper, the element carries `--Paper-shadow` and `--Paper-overlay`.  Code written against MUI's variables keeps working.
6. **The shadow animates** when the elevation changes (300ms, MUI's transition).

### Accessibility

Nothing to add, and nothing added.  MUI's Paper is a plain `<div>` with no role.  A page that wants a landmark puts the class on a `<section>` or `<aside>` with a name; the demo has one.  The axe scan finds no violations.

### Results

- paper tests, 5 runs each: 45 / 45 passed.
- Full suite: 411 passed, 16 skipped (the menu tests in the bundled Chromium).

### Your call

1. **Using it inside other components.**  Card, AppBar, Dialog, Menu, Alert and Accordion are all Paper in MUI, and each has its own copy of the shadows it uses.  They could read the same `--Paper-shadow` variables instead.  That's a refactor across components; worth doing, or leave each self-contained?
2. **A dark theme stylesheet.**  The demo writes the dark theme's variables by hand.  tree-mui could ship one (palette, overlays) for pages that want MUI's dark mode without MUI's JavaScript.  Separate ask?
