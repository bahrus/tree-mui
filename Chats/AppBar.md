# AppBar

## Bruce's Ask

Please now add support for the MUI AppBar component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

`<tm-app-bar>` follows the same pattern as the other components. axe found nothing in the component, so there's no ARIA forwarding.

### Files

| File | What |
|---|---|
| [app-bar/root.html](../app-bar/root.html) | The template and CSS.  No `<?start>`/`<?end>` markers. |
| [app-bar/el-maker.mjs](../app-bar/el-maker.mjs) | Generates `app-bar/el-maker.json` (`npm run build-app-bar`). |
| [app-bar/types.d.ts](../app-bar/types.d.ts) | Props, parts and slots. |
| [demo/app-bar.html](../demo/app-bar.html) | MUI's basic, menu/icon and dense demos.  Plus colors, elevation 0, gutters, sticky, absolute and theming. |
| [tests/app-bar.spec.mjs](../tests/app-bar.spec.mjs) | 11 tests. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | An `app-bar` scan. |

README lists the element, the demo and the build script.

### What it supports

MUI's AppBar almost always holds one Toolbar.  So tm-app-bar has the Toolbar built in.

| MUI | tm-app-bar |
|---|---|
| `AppBar` | The host, with a `<header>` inside, as MUI renders. |
| `position` | `position`: `fixed` (default), `absolute`, `sticky`, `static`, `relative`.  On the host. |
| `color` | `color`: `primary` (default), `secondary`, `default`, `inherit`, `transparent`, `error`, `info`, `success`, `warning`. |
| `elevation` | `elevation`: 4 (default) or 0. |
| `square` | Always square, as MUI's default. |
| `Toolbar` | Built in.  56px tall on phones, 48px in landscape, 64px from 600px.  16px/24px gutters. |
| `Toolbar` `variant="dense"` | `variant=dense`: 48px. |
| `Toolbar` `disableGutters` | `disable-gutters` attribute, `disableGutters` property. |
| Menu button | `slot=start`, 16px before the title (MUI's demos: `sx={{ mr: 2 }}`). |
| Title | `slot=title`: Typography h6 that takes the free space (MUI's demos: `flexGrow: 1`). |
| End buttons | The default slot. |
| Theme | `--mui-palette-<color>-main`/`contrastText`, `--mui-palette-AppBar-defaultBg`, `--mui-shadows-4`, `--mui-zIndex-appBar`. |

### How it works

1. It's all CSS on host attributes.
2. Position goes on the host, so the host is what's fixed or sticky.  The `<header>` inside is the Paper.
3. The el-maker config has 1 merge, to reflect `disable-gutters`.  No element refs, no compacts.
4. Before upgrade, a bar with no `position` is already fixed and primary.  The defaults are in the CSS.

### Accessibility

1. The `<header>` is a banner landmark when the app bar sits at the top of the page.  It's not one inside `<main>`, the same as a plain `<header>`.  This works from inside the shadow root.  A test checks both cases.
2. axe's one finding was in the demo, not the component: the two scrolling boxes for sticky and absolute weren't keyboard-reachable.  I made them focusable, named regions.

### Checks

| Check | Result |
|---|---|
| app-bar.spec.mjs | 11/11 |
| app-bar tests + scan, `--repeat-each 5` | 60/60 |
| Full suite | 130/130 |
| axe | No violations in the component. |
| Template | 5,334 bytes |
| el-maker.json, minified | 900 bytes |

The tests cover:

- the colors, shadow and z-index;
- toolbar heights and gutters on desktop, phone and landscape;
- dense and `disable-gutters`;
- the layout (edge menu button, 16px to the title, the title filling the space, Login at the end);
- colors and elevation 0;
- properties reflecting to attributes;
- fixed by default while scrolling;
- sticky and absolute in their containers;
- the banner landmark;
- named buttons;
- theming.

### Differences from MUI

1. One toolbar, built in.  MUI allows several Toolbars, or none, e.g. a toolbar plus Tabs.  A `below` slot after the toolbar could cover tabs.
2. The slot order is fixed: start, title, the rest.  Anything else goes in the default slot, after the title.
3. `elevation` is 4 or 0 only.  MUI's Paper takes 0 to 24.
4. No dark mode: no `enableColorOnDark`, no dark fallbacks.
5. MUI's scroll demos (hide on scroll, elevate on scroll, back to top) use `useScrollTrigger`, which is script.  Not done.
6. The fixed demo isn't on the page, since it would cover it.  A test adds one.
7. In landscape the toolbar is at least 48px.  A large icon button (52px) makes it taller, as in MUI.

### Next steps (your call)

1. A `below` slot for tabs or a second toolbar?
2. Elevate on scroll: a scroll-driven animation could do it in CSS (`animation-timeline: scroll()`), with no script.  Worth trying?
3. More elevation levels, if you want Paper's full scale shared across components (see Simplifications.md, shared CSS).
4. `tm-typography` and a menu (Drawer) would round out the demos.
