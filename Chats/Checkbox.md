# Checkbox

## Bruce's Ask

Please now add support for the MUI Checkbox component equivalent, and provide implementation notes below.


I would also like SSR support provided for this, similar to the textbox.
## Claude's Implementation Notes I

### What I added or changed

| File | What |
|---|---|
| [checkbox/root.html](../checkbox/root.html) | The template.  No `<?start>`/`<?end>` markers. |
| [checkbox/el-maker.mjs](../checkbox/el-maker.mjs) → [el-maker.json](../checkbox/el-maker.json) | 15 merges, 3 compacts.  face-up for the form. |
| [checkbox/types.d.ts](../checkbox/types.d.ts) | The public API. |
| [demo/checkbox.html](../demo/checkbox.html) | MUI's demos: basic, label, size, color, icon, controlled, indeterminate (parent and children), label placement.  Plus a form with a required checkbox, reset, and a disabled fieldset. |
| [demo/checkbox-ssr.html](../demo/checkbox-ssr.html) | The server-rendered version: native checkboxes as stand-ins, then the handoff. |
| [tests/checkbox.spec.mjs](../tests/checkbox.spec.mjs) | 11 tests. |
| [tests/checkbox-ssr.spec.mjs](../tests/checkbox-ssr.spec.mjs) | 2 tests, as for text-field. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | axe scans of both demos. |
| [docs/SSR.md](../docs/SSR.md) | A pointer to the checkbox example, and its two differences. |
| package.json, README.md | `build-checkbox`, the components table row, the demo URLs. |

### MUI to tm-checkbox

MUI needs two components for a labelled checkbox.  Here it's one element, with the children as the label:

```html
<!-- MUI: <FormControlLabel control={<Checkbox defaultChecked />} label="Label" /> -->
<tm-checkbox name=remember checked>Remember me</tm-checkbox>
```

| MUI | tm-checkbox |
|---|---|
| `defaultChecked` | The `checked` attribute, as on a native checkbox.  It sets the initial state.  Form reset goes back to it. |
| `checked` | The `checked` property.  It follows clicks.  The attribute doesn't. |
| `indeterminate` | `indeterminate`.  A click clears it, as on a native checkbox. |
| `onChange` | The `change` event.  It bubbles from the host.  `input` too. |
| `name`, `value` (default `on`) | The same.  The form gets `name=value` when checked, nothing when not. |
| `required`, `disabled` | The same.  A disabled `<fieldset>` disables it too. |
| `color`, `size` | The same.  Plus `size=large`, and `--tm-checkbox-icon-size` for any size (MUI: `sx`). |
| `disableRipple` | `disable-ripple`. |
| `icon`, `checkedIcon`, `indeterminateIcon` | Slots: `icon`, `checked-icon`, `indeterminate-icon`. |
| `inputProps={{'aria-label': …}}` | `aria-label` on the host, forwarded to the inner checkbox. |
| FormControlLabel `label` | The children (rich content works), or the `label` attribute.  The attribute wins when both are there. |
| FormControlLabel `labelPlacement` | `label-placement`: `end`, `start`, `top`, `bottom`. |
| FormControlLabel `required` asterisk | Shown when `required` is set.  Hidden from screen readers. |

### How it works

1. **The box is a native `<input type=checkbox>`**, invisible, on top of MUI's icons.  It's inside the shadow `<label>`, with the label text.  So clicks, Space, the label, focus, `:checked` and `:indeterminate` all come from the browser.  The CSS picks the icon and color from the input's own state.  The host needs no state attributes.
2. **face-up handles the form**, but it has no checkbox mode.  Its `control` option mirrors a control's *value*, and a checkbox's value is the same checked or not.  So I used face-up with `valueless: true` plus `control: '.control'`:
   - face-up copies the checkbox's validity.  `required` gives the browser's own message ("Please check this box…");
   - face-up re-dispatches `change` from the host, so it bubbles;
   - a merge sets the form value: `value` when checked, `null` when not;
   - form reset: a compact on the form's `reset` event sets `checked` back to the attribute.
3. **`el.checked` and the form data are right inside the events.**  This took three steps, because roundabout's reactions run a little later (about 30ms here):
   - **checked**: a `+=` listener on the inner checkbox toggles the host's `checked` synchronously.  It runs first, at the target.
   - **form data on uncheck**: face-up's own `input` listener sets the form value to the checkbox's value on every click, unchecking too.  A listener on the host runs after it.  It can't read `checked` without waiting, so a selector decides.  `closest('.button:not(:has(:checked)),.root')` from the checkbox finds `.button` only when it's now unchecked.  The host dispatches a non-bubbling event there, and only `.button` listens: it sets the form value to `null`.  All synchronous.
   - **a backstop**: listeners bound with `+=` attach a moment after the upgrade.  Under load, a click came first, once in 300 runs.  So a compact also copies `checked` from the checkbox on `input`.
4. **One assign-gingerly detail I learned:** in a `+=` binding, `get` is resolved once, when the listener is bound.  `dispatch` at the top level is resolved when the event fires.  `get.dispatch.at` with a `?.` path picks its element at bind time.

### SSR

It follows [docs/SSR.md](../docs/SSR.md), as text-field does:

```html
<div class=stand-in be-gone-when-missing="*">
    <label data-id="{{| newsletterLabel}}"><input type=checkbox name=newsletter value=yes data-id="{{newsletter}}" checked><span>Email me the newsletter</span></label>
</div>
…
<tm-checkbox id=newsletter value=yes checked defer-enh-soak-up enh-soak-up="
    name, checked from #{{newsletter}}.
    textContent as label from #{{newsletterLabel}}.
"></tm-checkbox>
```

1. **The stand-ins are native checkboxes in their labels.**  They work, submit, and validate (`required`) before any JavaScript.
2. **soak-up brings `checked` over**, not `value`.  The label text is sent once.
3. **`checked` and `value` are repeated on the real element.**  `checked` is the reset default.  `value` is a constant.
4. **No layout shift.**  The stand-in's checkbox is 18px with a 12px margin: the 24px icon (3px inset) in its 9px padding.  The label has FormControlLabel's margins.  The test checks every box and label to the pixel.
5. The test holds back be-hive.js and el-maker.json.  It checks the stand-ins, unchecks one, checks another, releases, and checks the state carried over.  A second test checks submit and reset after hydration.

### Accessibility

1. The inner native checkbox is what assistive technology sees: `checkbox "Label" [checked]`, `[checked=mixed]` when indeterminate, `[disabled]`.
2. The label names it, slotted content included.  Without a label, `aria-label` on the host is forwarded.  It follows later changes.
3. The host delegates focus.  Keyboard focus shows MUI's pulsating focus ripple.
4. The asterisk has empty alt text (`content: "\2009*" / ""`), so the name stays "Required".
5. Forced colors: the icon uses system colors.
6. axe: no violations on either demo.

### Checks

| Check | Result |
|---|---|
| checkbox.spec.mjs | 11/11 |
| checkbox-ssr.spec.mjs | 2/2 |
| Both, `--repeat-each 25 --workers 8`, 4 runs | 325/325 each |
| a11y checkbox scans, `--repeat-each 20 --workers 8` | 40/40 |
| Full suite | 229/229 |
| Template | 10,828 bytes (mostly CSS, and the three SVG icons) |
| el-maker.json, minified | 4,062 bytes |

The tests cover:

- initial state, icons, colors for each `color`, theming, the 42px box;
- sizes;
- accessible names, checked, mixed and disabled; aria-label forwarding;
- click, label click, Space, focus delegation, the focus ripple;
- `input` and `change` seeing the new `checked` and form data, both ways, and twice in a row;
- disabled, and a disabled fieldset;
- form data, required, submit, reset;
- `checked` and `value` set from script, with no events;
- indeterminate, with the demo's parent and children;
- custom icons in slots;
- label placement and FormControlLabel's margins.

One stress run had failures from `net::ERR_NETWORK_CHANGED` (the Google Fonts request).  That was the machine's network, not the element.

### Differences from MUI

1. **`checked` works as on a native checkbox, not as a React controlled prop.**  The attribute is the default.  The property is the current state.  A click changes it without asking.  For a controlled checkbox, set `checked` back in a `change` listener.
2. **A click clears `indeterminate`.**  In MUI it stays until the parent changes it.  This follows the native checkbox.
3. **FormControlLabel is built in**, not a wrapper.  A plain `<tm-checkbox>` with no label has no margins, as a bare MUI Checkbox.
4. **No `readOnly`.**  It's rare, and the native checkbox has no read-only state.
5. **Back/forward restore** of the checked state isn't supported.  face-up's restore callback is skipped when valueless.

### Next steps (your call)

1. **A checkbox mode in face-up?**  Something like `customData.checkable`: form value from `checked`, reset to `defaultChecked`, restore.  That would replace steps 2 and 3 of "How it works" with one setting.  Radio and Switch would need it too.
2. Switch next?  It's the same SwitchBase with a different look, so most of this carries over.
3. RadioGroup.  It would need the same face-up support, plus a group value.
