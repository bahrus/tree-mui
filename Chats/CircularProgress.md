# CircularProgress

## Bruce's Ask

Please now add support for the MUI CircularProgress component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### What I added or changed

| File | What |
|---|---|
| [circular-progress/root.html](../circular-progress/root.html) | The template.  All the drawing is CSS.  No `<?start>`/`<?end>` markers. |
| [circular-progress/el-maker.mjs](../circular-progress/el-maker.mjs) → [el-maker.json](../circular-progress/el-maker.json) | 4 merges, no compacts, no element refs. |
| [circular-progress/types.d.ts](../circular-progress/types.d.ts) | The public API. |
| [demo/circular-progress.html](../demo/circular-progress.html) | MUI's demos: indeterminate, color, size, determinate (with one running), with label, track, customization (Facebook style).  Plus a min/max range. |
| [tests/circular-progress.spec.mjs](../tests/circular-progress.spec.mjs) | 7 tests. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | An axe scan of the demo.  No known violations. |
| package.json, README.md | `build-circular-progress`, the components table row, the demo URL. |

### MUI to tm-circular-progress

```html
<!-- MUI: <CircularProgress variant="determinate" value={75} aria-label="Upload" /> -->
<tm-circular-progress variant=determinate value=75 aria-label=Upload></tm-circular-progress>
```

| MUI | tm-circular-progress |
|---|---|
| `variant` | The same.  Default `indeterminate`. |
| `value`, `min`, `max` | The same.  Defaults 0, 0, 100. |
| `size` | The same: a number is px (`size=40`), a string any length (`size=3rem`).  Default 40. |
| `thickness` | The same.  Default 3.6. |
| `color` | The same, `inherit` included.  MUI's theme CSS variables reach into the shadow root. |
| `disableShrink` | `disable-shrink`. |
| `enableTrackSlot` | `enable-track-slot`. |
| `sx`, `slotProps` | Parts: `root`, `svg`, `circle`, `track`.  The Facebook-style demo uses `::part(root)` for the speed and `::part(circle)` for round ends. |

### How it works

1. **The drawing is pure CSS.**  MUI computes the arc in its render function.  Here the CSS reads the numbers straight from the host's attributes, with typed `attr()`.  For example:
   - `--_value: attr(value type(<number>), var(--_min))`;
   - the circumference is `2 * pi * r`, with `r = (44 - thickness) / 2`, as in MUI;
   - the gap (`stroke-dashoffset`) is `(max - value) / (max - min)` of it.

   `r` and `stroke-width` are CSS properties too, so `thickness` needs no script.
2. **`size` takes a number or a length.**  One `attr()` with a nested `attr()` as fallback didn't work in Chrome.  Two separate ones in a `max()` do: `max(attr(size type(<length>), 0px), attr(size px, 0px))`.  Whichever fails gives 0.
3. **The host is the progressbar**, as MUI's root span is.  The config sets `role=progressbar` on it, and `aria-valuenow`, `aria-valuemin` and `aria-valuemax` when determinate.  So the page names it the normal way, with `aria-label` or `aria-labelledby` on the element.  No forwarding, and `aria-labelledby` works across the page (the "with label" demo uses it).  The shadow SVG is `aria-hidden`.
4. **Properties go to attributes**, because the CSS reads the attributes.  `el.value = 50` writes `value=50`.  The running demo works that way.
5. **The rest is MUI's CSS**: the 1.4s rotation, the shrinking dash keyframes, the 80px arc before the animation starts, the 300ms transitions, `rotate(-90deg)` so determinate starts at 12 o'clock, and the track at `activatedOpacity` (0.12).

### Differences from MUI

| What | MUI | tm-circular-progress | Why |
|---|---|---|---|
| Value out of range | Draws a second lap of the dash. | Clamped: full or empty. | A side effect of `clamp()`, and it looks saner.  An empty range (max ≤ min) is empty in both. |
| Reduced motion | A rule in its source, through the theme. | Always on with `prefers-reduced-motion: reduce`: no animation. | No theme here.  It's MUI's rule. |
| Default attributes | None. | `variant`, `value`, `min`, `max` and `color` appear on the host with their defaults. | The property-to-attribute merge writes them.  Harmless, but visible in the DOM. |
| `role` | On its root. | On the host, set by the config.  A `role` the page sets is overwritten. | The host is the root. |

### SSR

Not needed, I think.  The element has no content to show before it's defined, and shows as soon as it is.  To keep the room it takes, a page can give it a size before definition, e.g. `tm-circular-progress:not(:defined) { display: inline-block; width: 40px; height: 40px }`.  Say if you want a `before-defined.css` for that.

### Tests

1. The role, the names, and the `aria-value*` attributes, which go away when indeterminate.
2. Determinate: MUI's arc for 25, 50 and 100 and for a min/max range, the rotation, the transition.  Then the property, the attribute, the clamp and an empty range.
3. The running demo updates the value and the label.
4. Sizes: default 40, `30px`, `40`, `3rem`, set by property, removed.  Thickness: `r` and `stroke-width`.
5. Colors: palette, `inherit`, a page theme, changed by property.
6. Indeterminate: the animations, `disable-shrink` (by attribute and property), reduced motion.
7. The track, and customizing through the parts.

| Run | Result |
|---|---|
| tests/circular-progress.spec.mjs and the axe scan, repeated 25 times, 8 workers | 200/200 |
| Full suite | 253 of 254 passed, twice.  The one failure is below. |

### Two timing races I found, not in this component

1. **tests/badge.spec.mjs, "the show badge switch"** fails under load.  It checks the 195ms transition while it runs, and on a busy machine it's already over.  Run on its own with 8 workers, it failed 6 times in 40, without the new tests.  So it was there before.  The full suite is busier now, so it shows.  The fix belongs in the test: hold the transition (e.g. `getAnimations()` and `pause()`) before checking.
2. **tests/chip.spec.mjs, "delete:"** failed once, with an extra event.  I couldn't reproduce it in 188 more runs.  Most likely it's the same as the checkbox: the `+=` binding that stops the delete click reaching the chip attaches a moment after the upgrade.  A click before that also clicks the chip.

I can fix either, if you like.
