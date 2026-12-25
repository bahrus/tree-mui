# Fab

## Bruce's Ask

Please now add support for the MUI Fab component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### What I added or changed

| File | What |
|---|---|
| [fab/root.html](../fab/root.html) | The template.  No `<?start>`/`<?end>` markers. |
| [fab/el-maker.mjs](../fab/el-maker.mjs) → [el-maker.json](../fab/el-maker.json) | Built on [button-base/config.mjs](../button-base/config.mjs), as tm-button and tm-icon-button are.  Its own part: 1 merge and the pointer compacts, for the ripple. |
| [fab/types.d.ts](../fab/types.d.ts) | The public API. |
| [demo/fab.html](../demo/fab.html) | MUI's demos: basic, size.  Plus colors, links, and a floating Fab. |
| [tests/fab.spec.mjs](../tests/fab.spec.mjs) | 5 tests. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | An axe scan of the demo.  No known violations. |
| package.json, README.md | `build-fab`, the components table row, the demo URL. |

### MUI to tm-fab

```html
<!-- MUI: <Fab color="primary" aria-label="add"><AddIcon /></Fab> -->
<tm-fab color=primary aria-label=add><svg …/></tm-fab>
```

| MUI | tm-fab |
|---|---|
| `variant` | The same: `circular` (default), `extended`. |
| `size` | The same: `small`, `medium`, `large` (default, as in MUI). |
| `color` | The same: `default` (MUI's grey), `inherit`, and the palette colors. |
| `disabled`, `href`, `disableRipple`, `disableFocusRipple` | The same, from ButtonBase.  With `href` it's a real link. |
| `aria-label` | On the host, forwarded to the button or link, as for tm-icon-button. |
| `children` | The children: an icon, and for `extended` a label too. |
| `onClick` | A normal `click` listener. |

### How it works

1. **ButtonBase does the behavior.**  The shared config gives the `<button>` (or `<a>` with `href`), disabled, ARIA forwarding, form submit and reset, and the ripple switches.  Fab only adds its look, and the pointer ripple.
2. **MUI's numbers, from its source:**
   - sizes 40, 48 and 56px; extended 34, 40 and 48px high, with radius half the height;
   - shadow 6, and shadow 12 while pressed; none when disabled;
   - default grey 300, grey A100 on hover; colors `main`, `dark` on hover;
   - no hover color on touch devices (`@media (hover: none)`);
   - z-index 1050 (`zIndex.fab`).
3. **The ripple starts where the pointer goes down**, as in tm-button: MUI's Fab doesn't center it.  The focus ripple pulses in the middle.  So it uses tm-button's ripple CSS and its pointer compacts.
4. **Placement is the page's**, as in MUI, where `sx` positions it.  The demo's floating Fab is `position: absolute` at the bottom right of a box.

### Differences from MUI

| What | MUI | tm-fab |
|---|---|---|
| `loading` | Not on Fab. | There, from ButtonBase, as on tm-icon-button: disabled, with a spinner.  Harmless when unused. |
| The icon's spacing in `extended` | The page adds `sx={{ mr: 1 }}` to the icon. | The same: the page gives it a margin (the demo: `margin-right: 8px`). |
| Ripple | JavaScript, from the pointer. | CSS, from the pointer position a compact records. |
| `component` | Any element. | `<button>`, or `<a>` with `href`. |

### Tests

1. Sizes, circular and extended, the label's typography, the icon size, and changing size and variant by property.
2. Colors (default, palette, inherit, a page theme), shadow 6, z-index, hover, shadow 12 when pressed, disabled.
3. Roles and names: buttons by `aria-label` or label, links with `href`, the disabled link out of the tab order.
4. Clicks by mouse, Enter and Space, none when disabled, the link followed.
5. The ripple from the pointer's position, and the focus ripple (off with `disableFocusRipple`).

| Run | Result |
|---|---|
| tests/fab.spec.mjs and the axe scan, repeated 20 times, 8 workers | 120/120 |
| Full suite | 275/275 (269 before, plus 6) |

### Not yet

**SSR.**  tm-button and tm-icon-button have a `before-defined.css`.  A `fab/before-defined.css` would be short: the circle or pill, its color and shadow, and the icon's size.  Without it, before definition, a Fab's SVG has no size, and can fill the page width.  I can add it if you like.

## Bruce's Response

Please implement SSR.


## Claude's Implementation Notes II

### What I added or changed

| File | What |
|---|---|
| [fab/before-defined.css](../fab/before-defined.css) | New: the Fab before it is defined. |
| [demo/fab-ssr.html](../demo/fab-ssr.html) | New: the Fab demo, plus the file in a `<style be-gone-when-defined=tm-fab>`. |
| [tests/fab-ssr.spec.mjs](../tests/fab-ssr.spec.mjs) | New: 2 tests. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | An axe scan of the SSR demo.  No known violations. |
| [docs/SSR.md](../docs/SSR.md), README.md | The Fab as the simplest example, the table row, the demo URL. |

### How it works

The card's approach, and the simplest case of it.  A Fab's light DOM is an icon, and for `extended` a label.  Before definition, the host is styled as the real Fab's button:

1. the circle or the pill, in three sizes;
2. MUI's colors, `inherit`, a page theme through MUI's variables, disabled;
3. shadow 6, z-index 1050;
4. the button typography for the label;
5. the icon at 24px.  Without this, an SVG with no size fills the page's width.

One choice: **the file doesn't set `position`.**  The page positions a Fab, as MUI's `sx` does, and these rules would win over the page's.  The demo's floating Fab stays where the page put it, before and after.

### Tests

| Test | What |
|---|---|
| Before and after | Nothing defined: the icons are 24px.  Then every Fab, icon and label is at the same pixel after definition.  Colors, backgrounds, shadows and shapes are the same too.  The floating Fab is in its corner.  The style is gone. |
| In between | tm-fab's config held back.  The first Fab has its shadow root, and the rules let go of it.  The others still use them. |

| Run | Result |
|---|---|
| tests/fab-ssr.spec.mjs and both Fab axe scans, repeated 25 times, 8 workers | 100/100 |
| Full suite | 278/278 (275 before, plus 3) |

### Not covered

1. **Hover and press.**  Before definition it isn't a button yet, so it has neither, as with the card's and chip's buttons.
2. **`loading`**, which isn't in MUI's Fab.
