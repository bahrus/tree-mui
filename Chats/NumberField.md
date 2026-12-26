# NumberField

## Bruce's Ask

Please now add support for the MUI NumberField component equivalent, and provide implementation notes below.
## Claude's Implementation Notes I

### What MUI has

MUI has no NumberField export.  Its [NumberField page](https://mui.com/material-ui/react-number-field/) has two copy-paste demos built on Base UI's NumberField, styled with MUI parts:

| Demo | Look |
|---|---|
| Outlined field | An OutlinedInput with a floating label.  At the end, a column of two small arrow buttons (Increase, Decrease) past a divider line. |
| Spinner field | A label above.  Then an outlined "minus" button, the input (value centered, square corners), and an outlined "plus" button. |

Both use the same Base UI behavior.  I covered both with one element.

### What I added

`<tm-number-field>`, built on tm-text-field the way tm-autocomplete is.

| File | What it does |
|---|---|
| [number-field/template.mjs](../number-field/template.mjs) | Writes root.html from text-field's root.html.  It adds the two stepper buttons after the end adornment, and the CSS. |
| [number-field/el-maker.mjs](../number-field/el-maker.mjs) | Copies text-field's config and adds the stepper behavior.  Writes el-maker.json. |
| [number-field/types.d.ts](../number-field/types.d.ts) | text-field's API plus `spinner`. |
| [demo/number-field.html](../demo/number-field.html) | MUI's demos (min 10 / max 40 with helper text, small, error with 100), the spinner field, step 0.25, units, variants, disabled, read only, a form. |
| [tests/number-field.spec.mjs](../tests/number-field.spec.mjs) | 12 tests. |
| tests/a11y.spec.mjs | An axe scan of the demo. |
| package.json, README | `npm run build-number-field`, a table row, the demo link, the rebuild note. |

Usage:

```html
<tm-number-field label=Amount min=10 max=40 helper-text="Enter value between 10 and 40"></tm-number-field>
<tm-number-field spinner label=Quantity min=0 max=10 value=1></tm-number-field>
```

Everything tm-text-field takes works here too: variant, size, error, helper-text, name, required, disabled, readonly, step, and the start / end adornment slots (for units, like `$` or `kg`).

### The native input does the number work

The input is a native `type=number`.  That gives, with no script of ours:

1. ArrowUp / ArrowDown step by `step`.
2. min, max and step validation (rangeOverflow, rangeUnderflow, stepMismatch).  face-up passes these on to the form, so the form won't submit an out-of-range value.
3. `stepUp()` / `stepDown()`, which respect min, max and step, and clamp.  From an empty field they start at 0, clamped (so the Amount demo starts at 10).
4. The spinbutton role, with the value announced.
5. A numeric keyboard on phones.

The browser's own spin buttons are hidden (`appearance: textfield`); the MUI-styled buttons replace them.

### The stepper buttons

1. They are `<button type=button tabindex=-1>` named "Increase" and "Decrease", as in Base UI.  Keyboard users use the arrow keys.
2. A click steps the input, keeps the focus in it, and fires `input` then `change` from the host, as the browser does when it steps.
3. Each button is disabled at the end it steps towards (at max / at min), and when the field is disabled or read only.  This is Base UI's behavior.
4. Spinner mode swaps the arrow icons for plus and minus.

One thing I learned on the way.  My first version used a roundabout compact (`on_click_of_incrementBtn_assign`) to call `stepUp()` and copy the value back.  Two problems:

- A pattern reads all its values before it calls any method, so it copied the old value.
- With a separate merge to copy the value, fast clicks lost steps.  The copy ran later, and text-field's value merge wrote a stale value back into the input in between.  36 fast clicks reached 32 to 39, not 40.

The fix is an `addEventListener` binding (`'?.incrementBtn +=': { on: 'click', ... dispatch: { type: 'input', at: '?.inputEl' } }`), as checkbox uses.  It runs synchronously: it calls `stepUp()`, then fires `input` at the native input, and face-up's own listener sets the value at once.  Now every fast click counts (a test checks 5 clicks in a row).

### What's not the same as MUI / Base UI

| Base UI | Here | Why |
|---|---|---|
| The input is `type=text` with role textbox, `aria-roledescription="Number field"` and `inputmode=numeric`.  A hidden number input holds the form value. | A real `type=number`, role spinbutton. | It's the native element for this, with validation and stepping built in.  "First do no harm" with ARIA: spinbutton is what screen readers expect. |
| `format` (Intl.NumberFormat): currency, percent, units, grouping (1,234.5) | Not supported. | A number input shows the raw number.  For units or currency, use a start or end adornment (the demo has `$` and `kg`). |
| Shift+Arrow steps by 10 (largeStep), Alt+Arrow by 0.1 (smallStep) | Arrow keys step by `step` only. | Native behavior.  Adding these needs key handling. |
| Home / End jump to min / max | Not supported. | The same. |
| Press and hold a button: steps again every 60 ms after 400 ms | One step per click. | It needs timers.  Holding an arrow key does repeat. |
| Typing a value over max clamps it on blur | The value stays; the field is invalid (rangeOverflow) and the form won't submit. | The browser's behavior.  The MUI error demo (100 with max 40) looks the same. |
| Mouse wheel scrubbing is off by default | Chrome changes a focused number input when you scroll the wheel over it. | Native behavior. |

### Results

- number-field tests: 12, run 5 times each, 60 / 60 passed.
- The axe scan of the demo: no violations.
- Full suite: 397 passed, 16 skipped (the menu tests in the bundled Chromium, as before).

### Your call

1. **One element or two.**  The spinner field is an attribute, `spinner`, on tm-number-field.  MUI's demos name it NumberSpinner.  I can make `<tm-number-spinner>` its own tag if you'd rather match those names.
2. **Format.**  Intl formatting would mean a `type=text` input and our own parsing, which is Base UI's approach.  I'd keep the native input unless you need currency or grouping.
3. **Shift / Alt steps, Home / End, press and hold.**  Each needs a bit of key or timer handling that the config can't express today.  Want any of them?
4. **Clamp on blur.**  I left the browser's behavior: an invalid field, not a changed value.  Clamping would quietly change what the user typed.
5. **Button labels.**  "Increase" and "Decrease" are fixed in the template, as in Base UI.  I can add `increment-text` / `decrement-text` attributes (like autocomplete's `clear-text`) for other languages.

## Bruce's Response I

Would adding SSR support have to be redone if any of the items 1-5 are to be added?  If SSR is independent, please provide SSR support.

## Claude's Implementation Notes II

### Does SSR have to be redone for items 1-5?

Mostly no.  SSR here means stand-ins: plain inputs that work before any JavaScript, which soak-up absorbs into the real element (docs/SSR.md).  The stand-in only has to look like the real element and carry its value.

| Item | Effect on SSR |
|---|---|
| 1. A separate `<tm-number-spinner>` tag | Small.  The spinner stand-in would be scoped by a new class instead of `data-spinner`.  The CSS stays. |
| 2. Intl `format` | **Yes, a redo.**  A native number input can't show "$1,234.50".  The stand-in would become a text input, with the server writing the formatted text, and soak-up bringing it over to be parsed. |
| 3. Shift / Alt steps, Home / End, press and hold | None.  They are behavior after the element is defined. |
| 4. Clamp on blur | None.  The same. |
| 5. Button label attributes | None.  The stand-in has no buttons: its steppers are drawn. |

So I went ahead.

### What I added

| File | What it does |
|---|---|
| [number-field/stand-in.css](../number-field/stand-in.css) | The stand-in styles: an outlined, medium field (as text-field's), the arrow column, and the spinner (`data-spinner` on the stand-in). |
| [demo/number-field-ssr.html](../demo/number-field-ssr.html) | Guests (required, 1 to 12, helper text), Nights (default 2), Rooms (a spinner, 1 to 5, default 1). |
| [tests/number-field-ssr.spec.mjs](../tests/number-field-ssr.spec.mjs) | 3 tests (below). |
| tests/a11y.spec.mjs | An axe scan of the SSR demo after the handoff. |
| README, docs/SSR.md | The SSR column, the demo link, the third worked example, and a new known limitation. |

### Before JavaScript

1. The stand-ins are native `type=number` inputs, named by their labels, with the same min, max and required.  Typing, the arrow keys, form validation and submitting all work.
2. The steppers are drawn: the arrow column with CSS masks, the spinner's minus and plus with gradients, in the theme's colors.
3. Outlined field: Chrome's own spin button is stretched over the drawn arrows and made invisible.  So clicking the drawn up or down arrow steps the value too, before any script.  This works in Chrome and Edge.  Firefox and Safari don't let a page size that button: there, the drawn arrows don't click until the element is defined, and the arrow keys still work.
4. Spinner field: the browser's spin button can't be split into a minus on the left and a plus on the right.  The drawn buttons don't click until the element is defined; the arrow keys work.

### Two bugs found on the way, both fixed

1. **The real spinner's outline was wrong.**  It surrounded the buttons too, and sat 5px high.  text-field's outline rule was more specific than mine.  This was in the commit from Notes I; the stand-in's measurements showed it.  The outline now frames only the input, between the buttons, as in MUI.  A test checks it.
2. **A one-frame layout shift at the handoff.**  Chrome sizes a number input by its `max` (Guests, max 12, was 130px wide; Nights, no max, 218px).  The real element forwards `max` to its inner input just after it is defined, and a frame was painted in between: Guests showed at 218px, then 130px.  The before-and-after comparison passed; a frame-by-frame recording caught it.  The fix: the input's default width no longer depends on min and max (`contain: inline-size; contain-intrinsic-inline-size: 11em`, a text field's default width).  That also matches MUI, whose number field input is a text input.  A width set by the page still applies.  The SSR test now checks the widths in every frame of the handoff.

### Tests

| Test | Checks |
|---|---|
| Stand-ins work before any JavaScript | Hidden real elements; form data; named spinbuttons; required; clicking the drawn arrows; arrow keys within max; then, after the handoff: values, labels and helper text carried over, the same boxes, and the same widths in every frame. |
| The drawn steppers are where the real ones are | The arrow column, minus and plus: same edges and sizes as the real buttons. |
| After hydration | Stepping, required, form data, and reset back to the server's values. |

- number-field and number-field-ssr, 10 runs each: 150 / 150 passed.
- Full suite: 401 passed, 16 skipped (the menu tests in the bundled Chromium).

### Your call

1. **Small size and the other variants in stand-ins.**  Like text-field's, the stand-in CSS covers outlined, medium.  A `size=small` or filled field would need its own stand-in rules.  Worth adding now, or when a page needs them?
2. **The 11em default width.**  It's a text field's default in Roboto.  Fields with a small max are now as wide as any text field, as in MUI, instead of narrow.  If you prefer the narrow ones, the alternative is to accept the one-frame shift in SSR.
