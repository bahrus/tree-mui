# Switch

## Bruce's Ask

Please now add support for the MUI Switch component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### A class on a native checkbox, as Radio is

MUI's Switch is a native `<input type=checkbox role="switch">` under a track and a thumb, and nothing more.  So it follows Radio: a `tm-switch` class on that input, MUI's props as `data-` attributes, the rules in `@layer tm`, no script.  The browser keeps all of a checkbox's behavior:
- Space toggles it, and a click on its label;
- forms get its value, and `required` works;
- a disabled fieldset disables it.

`role=switch` makes screen readers say "switch, on" or "off", as MUI's does.

```html
<label class=tm-form-control-label>
    <input type=checkbox role=switch class=tm-switch checked> Label
</label>
```

| MUI | Here |
|---|---|
| `color`: primary (default), secondary, error, info, success, warning, default | `data-color` |
| `size`: medium (default), small | `data-size` |
| `edge`: start, end | `data-edge` |
| `disableRipple` | `data-disable-ripple` |
| `checked`, `disabled`, `required`, `onChange` | the input's own |

### How it's drawn

MUI's Switch is four elements: the root, the switchBase (a 38px circle that holds the ripples and moves), the thumb, and the track.  Here they are one input.  Chrome draws `::before` and `::after` on a checkbox with `appearance: none`, so:
- the **track** is `::before`: 34 x 14 inside 12px of padding, 7px corners, black at 0.38 (the color at 0.5 when on, 0.12 when disabled);
- the **thumb** is `::after`: 20px, white (the color when on), with MUI's shadow (elevation 1), and it slides 20px over 150ms;
- the **hover circle**, the **click ripple** and the **keyboard focus ripple** are rings of `box-shadow` around the thumb, out to MUI's 38px circle.  So they move with the thumb, as MUI's switchBase does, and sit above the track, as MUI's do.

Small is 40 x 24, with a 16px thumb in a 24px circle.  The values come from MUI's current Switch.js and SwitchBase.js, including:
- MUI's `Switch.*` and `opacity.switchTrack` theme variables, with the light-theme values as fallbacks;
- `lighten(main, 0.62)` for a disabled thumb that's on (as `color-mix`).

The checked track and the ripples follow the thumb's color.  So a page's own `color` on `:checked` sets them all.  MUI's pink switch demo is one line: `.pink:checked { color: #d81b60 }`.

### Two additions to form-control.css

- **`tm-form-group`**, MUI's FormGroup: a column of controls, `data-row` for a row.  MUI's switch demos use it.
- **The asterisk** after the label of a required switch or checkbox, as MUI's FormControlLabel shows it, hidden from screen readers.  Not for radios: a required radio group gets its asterisk on the group's label, as before, and a test checks that the radio demo hasn't changed.

### What I added

| File | What |
|---|---|
| [switch/switch.css](../switch/switch.css) | The stylesheet. |
| [form-control/form-control.css](../form-control/form-control.css) | FormGroup, and the label asterisk. |
| [demo/switch.html](../demo/switch.html) | MUI's demos, in MUI's order: basic, label, size, color (with the pink switch), controlled, switches with FormGroup, customization (the iOS and Ant Design switches, restyled by the page), label placement, and edge. |
| [tests/switch.spec.mjs](../tests/switch.spec.mjs) | 18 tests. |
| tests/a11y.spec.mjs | An axe scan of the demo. |
| README | The switch row, FormGroup in the form-control row, and the demo link. |

I left out two of MUI's customization demos: the Android 12 switch and the dark-mode switch with sun and moon icons.  The iOS and Ant ones already show restyling the track and the thumb.

### Accessibility

Chrome's own accessibility tree (the test reads it) has each one as a "switch", named by its label or `aria-label`, with its on/off state.

Two places I went beyond MUI:

1. **Keyboard focus on a switch that's off.**  MUI's focus ripple is the thumb's color, so on a switch that's off it's white, and on a white page a keyboard user can't see where the focus is.  Here it's gray (`action.active` at 0.3) when off, and the color when on.  The click ripple uses the same colors.
2. **Forced colors (Windows high contrast).**  MUI's thumb is a background color, which forced colors replace, and MUI's source adds a forced-colors rule only for the track (an outline).  I haven't run MUI itself to see how its thumb looks there.  Here the thumb is `ButtonText` (`Highlight` when on, `GrayText` when disabled), the track is outlined, and a focused switch gets an outline.

With reduced motion, the thumb jumps and there are no ripples.  The axe scan finds no violations.

### Results

- switch tests, 5 runs each: 90 / 90.
- Full suite with 2 workers: 524 passed, 16 skipped.

### Your call

1. **`role=switch` in the markup.**  The input needs it written out, as MUI writes it.  HTML's own `switch` attribute (`<input type=checkbox switch>`) would do the same, but only Safari supports it.  Fine to ask for `role=switch`?
2. **The gray focus ripple** when off.  It's a change from MUI's look, made for keyboard users.  Keep it?
3. **tm-checkbox** is still a custom element, from before CSS-only components became classes.  Switch, like Radio, shows the class approach works for these inputs.  Should tm-checkbox become a `tm-checkbox` class on a native checkbox too?  That would be its own ask.
