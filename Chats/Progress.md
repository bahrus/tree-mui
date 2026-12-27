# Progress

## Bruce's Ask

Please now add support for the MUI Progress component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### What was already there

MUI's Progress page covers two components, and both exist: `<tm-circular-progress>` and `<tm-linear-progress>`.  I checked them against MUI's current page (v9.6) and API.  Every prop is there, including the newer ones (`enableTrackSlot`, `min`/`max`, the `query` variant).  Their demos already cover these sections of MUI's page: indeterminate, color, size, determinate, custom scale, track, with label, buffer, query and customization.

So no component changed.  What was missing is the rest of MUI's page: the patterns that combine the progress elements with other components, and the guidance.

### What I added

| File | What |
|---|---|
| [demo/progress.html](../demo/progress.html) | The sections of MUI's page that the two component demos don't have.  It links to those demos for the rest. |
| [tests/progress.spec.mjs](../tests/progress.spec.mjs) | 7 tests. |
| tests/a11y.spec.mjs | An axe scan of the page. |
| README | The demo link. |

### The sections, against MUI's

| MUI section | Here |
|---|---|
| Interactive integration | A Fab with a 68px ring 6px around it, and a contained button, disabled, with a 24px spinner centered on it.  After a 2 second load both turn green (green[500], green[700] on hover) and the Fab shows a check.  As in MUI. |
| Linear with custom value text | `aria-valuetext="Elevator at floor N out of 10."` on the element, min 1, max 10.  It needed nothing new: the element sets `aria-valuenow`, `-valuemin` and `-valuemax`, and leaves `aria-valuetext` alone. |
| Delaying appearance | Both of MUI's demos (the Loading toggle and the simulated load with "Success!").  MUI uses a Fade with an 800ms delay; here it's a CSS animation with an 800ms delay, no script.  The animation also holds `visibility: hidden` during the delay, so the spinner stays out of the accessibility tree until it appears. |
| Accessibility | MUI's guidance: name each progressbar with `aria-label` or `aria-labelledby`.  Every one on the page is named; the axe scan finds no violations. |
| Limitations: high CPU load | `disable-shrink`, with MUI's advice. |
| Limitations: high frequency updates | Two bars updated every frame: one with the default transition, one with `::part(bar1) { transition: none }`. |

All of this is page code and CSS, as MUI's demos are.  The elements stay script-free.

### A problem I found: numbers set by attribute stay strings

This affects many components, not only these two.  `<tm-linear-progress value=25>` gives `el.value === '25'`, a string.  A page that does `el.value + 1` gets `'251'`.  The circular demo already hits it: its running spinner goes `'010'`, then `'01010'`, before resetting.  It still looks right only because the CSS reads the attribute.

The cause is in el-maker's TruthSourcer (node_modules/el-maker/truth-sourcer/TruthSourcer.js).  On an attribute change it converts the string by the property's current type.  During upgrade the attributes arrive while the property is still undefined, so the value stays a string.  The `instanceOf: 'Number'` in withAttrs isn't consulted there.  The same goes for every `instanceOf: 'Number'` attribute: progress value/min/max/thickness, badge max, app bar elevation, image list cols/gap, breadcrumbs maxItems, and so on.

I tried a fix in this repo (number defaults in `defaultPropVals`), but the defaults then overwrite the attributes (`value=25` became 0), so I reverted it.  The fix belongs in el-maker.  Two ways:

1. TruthSourcer reads the withAttrs `instanceOf` for each attribute and converts by that, not by the current value.
2. A `customData.numberAttributes` list, like the existing `booleanAttributes`.

Option 1 needs no change in the components.  In the meantime, the new demo's script uses `Number(el.value)`, with a comment pointing here.

### Results

- progress tests, 5 runs each: 35 / 35 passed.
- Full suite: 424 passed, 16 skipped.  (One earlier full run, which ran slow, had one flaky modal fade timing test; that test then passed 10 / 10 on its own, and the next full run was clean.)

### Your call

1. **The number attribute fix in el-maker.**  Option 1 or 2 above?  Once it's in, I can remove the demo's `Number()` and fix the circular demo's counter, and add a test that `value` from an attribute is a number.
2. **A delayed-appearance option on the elements.**  MUI has no prop for it, so I kept it as page CSS.  It could be an attribute (`delay=800`) on both progress elements.  Worth it, or keep it a pattern?
3. **The Button's own `loading`.**  tm-button already has MUI's `loading` prop (a spinner inside the button).  MUI's demo uses the separate overlay instead, so the page does too.  Should the page show both?
