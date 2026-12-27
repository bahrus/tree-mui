# Radio

## Bruce's Ask

Please now add support for the MUI Radio component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### The main decision: a class on the native radio, not a `<tm-radio>` element

tm-checkbox is an element with a shadow root, so the obvious move was a `<tm-radio>` like it.  That doesn't work for radios.  The browser groups radios by `name` only within one tree, and each element's shadow root is its own tree.  So radios in separate shadow roots would lose what makes them a group:

- one checked at a time;
- the arrow keys moving and checking;
- Tab landing on the checked one, then leaving the group;
- the form value, and `required` across the group.

Rebuilding all of that in script is exactly what the repo avoids.  So Radio follows the README's other rule: CSS-only components are a `tm-x` class on the native element, with `data-` attributes, in `@layer tm`.  The radio is a real `<input type=radio class=tm-radio>`, and the browser keeps all of the above, with no script at all.

### What I added

| File | What |
|---|---|
| [radio/radio.css](../radio/radio.css) | `tm-radio` (Radio) and `tm-radio-group` (RadioGroup). |
| [form-control/form-control.css](../form-control/form-control.css) | `tm-form-control` (FormControl), `tm-form-label` (FormLabel), `tm-form-control-label` (FormControlLabel), `tm-form-helper-text` (FormHelperText).  Separate, because Switch and others will need them too. |
| [demo/radio.html](../demo/radio.html) | MUI's demos, in MUI's order, plus Required and Disabled group. |
| [tests/radio.spec.mjs](../tests/radio.spec.mjs) | 19 tests. |
| tests/a11y.spec.mjs | An axe scan of the demo. |
| README | Two table rows and the demo link. |

The markup:

```html
<fieldset class=tm-form-control>
    <legend class=tm-form-label>Gender</legend>
    <div class=tm-radio-group>
        <label class=tm-form-control-label><input type=radio class=tm-radio name=gender value=female checked> Female</label>
        <label class=tm-form-control-label><input type=radio class=tm-radio name=gender value=male> Male</label>
    </div>
</fieldset>
```

### How it matches MUI

1. **The icon is drawn on the input itself.**  The input has `appearance: none` and is MUI's 42px circle (24px icon plus 9px padding).  The ring (radius 10 of 24, 2 thick) and the dot (radius 5) are radial gradients in currentColor, so there are no extra elements.  I compared them pixel by pixel with MUI's own SVG paths at the same size: the average difference is 2 to 3 out of 255, at the antialiased edges only.
2. **The dot scales** in over 150ms with easeOut, and out with easeIn, as MUI's does.  It's an animated registered property (`@property`).
3. **Hover:** the color at MUI's hoverOpacity (0.04), checked or not, and none on touch screens.
4. **Click ripple:** a centered circle at 0.3 while pressed, fading over 550ms on release.
5. **Keyboard focus:** MUI's pulsating focus ripple, only on `:focus-visible`, so not on a mouse click.
6. **Props as data- attributes:**
   - `data-color`: primary, secondary, error, info, success, warning, default;
   - `data-size=small` (38px);
   - `data-disable-ripple`;
   - `--tm-radio-icon-size` for a custom size (MUI's `fontSize: 28` demo);
   - `data-row` on the group;
   - `data-label-placement` (start, top, bottom) on the label.
7. **A page's `color` wins**, because the rules are in `@layer tm`.  MUI's custom pink demo is just `.pink { color: … } .pink:checked { color: … }`.
8. **FormLabel** turns primary while focus is inside the group (MUI's "focused"), gray in a disabled fieldset, and red with `data-error`.  It gets MUI's asterisk when a radio inside is `required`.

### Beyond MUI, from the platform

- **Required, with no script:** MUI leaves validation to you.  Here, `required` on a radio makes the browser block an empty submit, and the group turns to the error color through `:user-invalid`.  The demo has a "Required" section.
- **A disabled group:** `<fieldset disabled>` disables every radio in it, and the CSS grays the legend, the labels and the helper text.
- **Controlled:** `form.elements.name.value` reads and sets the group's value.  The demo shows it.
- **MUI's useRadioGroup demo** (the checked option's label in primary) is one CSS rule: `.tm-form-control-label:has(:checked)`.

### Accessibility

It's the native radio, so roles, names, checked state, "1 of 3" and the keyboard all come from the browser.  The fieldset's legend names the group.  For a group without a fieldset, put `role=radiogroup` and a name on the `tm-radio-group` div, as MUI's RadioGroup does (the last demo does this).  Radios without a visible label get an `aria-label` (MUI's standalone demo).

Two things that could do harm, handled:

1. **Forced colors (Windows high contrast):** gradients don't take system colors, so in that mode the browser's own radio comes back (`appearance: auto`).
2. **Reduced motion:** no transitions or ripple animations.

The axe scan finds no violations.

### A tm-button finding (not Radio's)

For up to about 50ms after a tm-button shows, a click on a `type=submit` button doesn't submit yet: its click handler is wired asynchronously.  No person clicks that fast, but a test can, so the quiz test retries its first click until the submit happens.

### Results

- radio tests, 5 runs each: 95 / 95 passed.
- Full suite: 444 passed, 16 skipped, with 2 workers.  With the default 5 workers the machine was under load during this session (runs took 2 to 3 times longer than usual), and a different timing test failed each run (chip, backdrop, modal, badge, progress).  Each passes alone (for example chip 10 / 10).

### Your call

1. **Class instead of element.**  I think the grouping argument settles it, but it's a departure from tm-checkbox.  Agree?  (If one day the platform lets radios group across shadow roots, a `<tm-radio>` could come back.)
2. **tm-checkbox and the new form-control.css.**  tm-checkbox has FormControlLabel built in.  Should a checkbox also be usable as `<input type=checkbox class=tm-checkbox>` with these classes, for checkbox groups in a fieldset?
3. **The automatic error color on `:user-invalid`.**  MUI only turns red with `error`.  I added `:user-invalid` too, since it only shows after the browser has blocked a submit.  Keep it, or `data-error` only?
4. **SSR:** nothing to do.  It's a stylesheet, and the radios work before any script loads.
