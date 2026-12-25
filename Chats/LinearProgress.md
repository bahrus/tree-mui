# LinearProgress

## Bruce's Ask

Please now add support for the MUI LinearProgress component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### Short answer

`<tm-linear-progress>` is MUI's LinearProgress, built the way tm-circular-progress is.  All the drawing is CSS, from the host's attributes, with typed `attr()`.  The config only reflects properties to attributes, and gives the host `role=progressbar` and its `aria-value*` attributes.

```html
<tm-linear-progress variant=buffer value=40 value-buffer=60 aria-label="Loading"></tm-linear-progress>
```

### Files

| File | What |
|---|---|
| [linear-progress/root.html](../linear-progress/root.html) | Three spans (dashed, bar1, bar2), and MUI's styles |
| [linear-progress/el-maker.mjs](../linear-progress/el-maker.mjs) / .json | Role, values, reflection.  `npm run build-linear-progress` |
| [linear-progress/types.d.ts](../linear-progress/types.d.ts) | The props and parts |
| [demo/linear-progress.html](../demo/linear-progress.html) | MUI's sections: indeterminate, color, determinate, buffer, with label, customization.  Plus query, a min/max range, right to left and a page theme |
| [tests/linear-progress.spec.mjs](../tests/linear-progress.spec.mjs) | 8 tests, plus an axe scan in [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) |

README has a row, the demo URL and the build script.

### Attributes

| Attribute | Values | MUI default |
|---|---|---|
| `variant` | determinate, indeterminate, buffer, query | indeterminate |
| `value` | a number | min |
| `value-buffer` | a number (buffer) | min |
| `min`, `max` | numbers | 0, 100 |
| `color` | primary, secondary, error, info, success, warning, inherit | primary |

Parts: `bar` (both bars), `bar1`, `bar2`, `dashed`.

### How it works

Everything comes from MUI's source (LinearProgress.js), rule for rule.

1. **The host is the track**, as MUI's root is: 4px high, overflow hidden.  So a page styles the track with a rule on `tm-linear-progress`, and the bars through `::part(bar1)`.  The demo's MUI "BorderLinearProgress" does both.
2. **The bars' position** is MUI's render-function transform, in CSS: `translateX(calc(((value - min) / (max - min)) * 100% - 100%))`.  `:host(:dir(rtl))` flips the sign, as MUI's `isRtl` does.
3. **The track color** is MUI's `lighten(main, 0.62)`.  Here that's `color-mix(in srgb, main 38%, white)`, which is the same sum.  A theme's `--mui-palette-LinearProgress-primaryBg` (and the other colors') wins, as with MUI's CSS-variables theme.  A page that sets only `--mui-palette-primary-main` gets a matching track, because the mix reads it.
4. **Buffer**: the root goes transparent.  bar2 is in the track color, at `value-buffer`.  The dashes past it are MUI's radial gradient, with MUI's 3s animation.
5. **Indeterminate and query**: MUI's two keyframes, timings and curves.  Query is the same, rotated 180°.
6. **inherit**: the bars take the text color.  The track is a 30% `::before` overlay of it, except for buffer, as in MUI.
7. **Reduced motion**: MUI's rules.  A still bar from 30% to 70%, no second bar, and no moving dashes.  tm-circular-progress does the same.
8. **ARIA**: `aria-valuenow/min/max` for determinate and buffer only, as MUI.  The host is named by its own `aria-label` or `aria-labelledby`, with no forwarding.

### Checked

1. Bar positions at 25%, a range (20 of 10 to 50), right to left, and buffer (40 and 60).
2. The track color against MUI's `lighten()` sum, channel by channel.
3. Colors, inherit, theme, animations, reduced motion and the customization demo.
4. Full suite: 320 passed.  Linear progress tests and scan, 10 times each: 90/90.

### Limits

1. **`value-buffer` doesn't update its property** when the attribute changes after upgrade.  truth-sourcer can't reflect dashed names, as with tm-icon's `font-size`.  The bar still moves, since the CSS reads the attribute.  Setting the property updates the attribute.
2. **min equal to max** divides by zero in the calc.  MUI falls back to an empty bar.  Here, a value above or below pushes the bar out of sight, so it's empty too, but a value equal to min gives 0/0, which CSS treats as 0, so the bar shows full.  I checked all three.  MUI warns about it in development; this doesn't.
3. **No dark mode track.**  MUI darkens (0.5) in dark mode.  The fallbacks here are light-theme only, as for every other component.  A dark theme can set the `--mui-palette-LinearProgress-*Bg` variables.

### Not yet

Nothing I'd suggest.  It has no content, so it doesn't need SSR stand-ins (README says so, as for circular progress).
