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
