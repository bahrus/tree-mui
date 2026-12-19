# Alert

## Bruce's Ask

Please now add support for the MUI Alert component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

`<tm-alert>` follows the same pattern as the other components. It's one pass with no ARIA forwarding. axe found only MUI's own colors.

### Files

| File | What |
|---|---|
| [alert/root.html](../alert/root.html) | The template and CSS.  No `<?start>`/`<?end>` markers. |
| [alert/el-maker.mjs](../alert/el-maker.mjs) | Generates `alert/el-maker.json` (`npm run build-alert`). |
| [alert/types.d.ts](../alert/types.d.ts) | Props, parts, slots and the `close` event. |
| [demo/alert.html](../demo/alert.html) | MUI's demos: basic, title, actions, icons, variants, plus theming. |
| [tests/alert.spec.mjs](../tests/alert.spec.mjs) | 14 tests. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | An `alert` scan, and two known entries. |

README lists the element, the demo and the build script.

### What it supports

| MUI | tm-alert |
|---|---|
| `severity` | `severity` attribute and property.  Default `success`, as in MUI. |
| `variant` | `standard` (default), `outlined`, `filled`. |
| `color` | `color`.  Changes the colors, not the icon, as in MUI. |
| `<AlertTitle>` | `slot=title`. |
| `icon` | `slot=icon` replaces the severity icon. |
| `icon={false}` | `icon=false` attribute.  Pure CSS. |
| `action` | `slot=action`.  Replaces the close button, as in MUI. |
| `onClose` | `closable` attribute shows the close button.  It fires `close` at the host. |
| `closeText` | `close-text` attribute, `closeText` property.  Default `Close`. |
| `role="alert"` | On the internal root part. |
| Theme | MUI's CSS variable names, e.g. `--mui-palette-Alert-infoStandardBg`, with MUI's light values as fallbacks. |

### How it works

1. Most of it is CSS.  Severity, variant, color and `icon=false` are host attributes the CSS keys off.
2. The four default icons sit in the icon slot as fallback content.  CSS shows the one matching the severity.  Slotting an icon replaces all four.
3. The close button is fallback content of the action slot.  So an action replaces it with no code.
4. Color uses the same rules as severity.  Its selector repeats the attribute (`:host([color=info][color])`), so it outweighs severity.  This halved the palette CSS.
5. The el-maker config has 5 merges and 1 compact:
   - capture the close button, the action area and the action slot;
   - read the slotted action, on upgrade and on `slotchange`;
   - toggle a `filled` class, so an empty action area takes no room;
   - bind the close button's click, with assign-gingerly's `+=` event binding and its `dispatch` option;
   - set the close button's `ariaLabel` and `title` from `closeText`.
6. No element-specific JavaScript.

### The close event

MUI's `onClose` is a callback.  The page decides what closing means.  tm-alert does the same:

1. The close button dispatches `close`.  It's composed, so it reaches the host.
2. It doesn't bubble.  The host still gets it, since the host is its target outside the shadow root.  An enclosing `<dialog onclose>` doesn't.
3. `close` is a global event handler, so `onclose` works on the host with no script:

```html
<tm-alert closable onclose="this.hidden = true">…</tm-alert>
```

4. The alert doesn't hide itself.  The demo's `onclose` does.

### Checks

| Check | Result |
|---|---|
| alert.spec.mjs | 14/14 |
| alert + a11y, `--repeat-each 5` | 105/105 |
| Full suite | 107/107 |
| axe | 2 violations, both MUI's own colors.  Listed as known. |
| Template | 10,142 bytes (12,393 before merging the color rules) |
| el-maker.json, minified | 1,666 bytes |

The tests cover:

- MUI's colors, padding, typography and 48px height;
- the icon per severity;
- properties reflecting to attributes;
- AlertTitle's spacing;
- the outlined and filled variants;
- the close button: its name, position, the event (once, at the host, not bubbling), the keyboard, `close-text`;
- an action replacing the close button, including one added later;
- a custom icon, `icon=false`;
- `role=alert` on every alert, including one inserted later;
- decorative icons (no `img` roles);
- theming through the CSS variables.

### axe results

| Rule | Where | Why |
|---|---|---|
| color-contrast | filled info | White on `#0288d1` is 3.85:1. |
| color-contrast | filled warning | White on `#ed6c02` is 3.11:1. |

1. Both are MUI's own light-theme colors.
2. I listed them as known, like the text-field's error red.
3. A theme can fix them, e.g. `--mui-palette-Alert-warningFilledBg`.
4. Nothing else.  So I added no ARIA forwarding.

### Differences from MUI

1. `closable` is an attribute.  MUI shows the close button when `onClose` is passed.  An element can't tell if a listener is attached.
2. `close-text` is read on upgrade.  Later changes go through the `closeText` property.  The dashed attribute isn't followed, as with `disable-gutters`.
3. `icon=false` is an attribute value, to mirror MUI.  `no-icon` might read better.
4. `role` can't be changed.  MUI lets you pass `role="status"` for non-urgent messages.  A `role` on the host would add a second role, not replace the inner one.
5. No `slots`/`slotProps`.  Parts (`::part(root)`, `icon`, `message`, `action`, `close-button`) cover styling.
6. The close button is a plain `<button>` styled as MUI's small IconButton.  It's not a nested `<tm-icon-button>`.  So there's no ripple, and no dependency on the button element.
7. Light theme only.  Dark mode values aren't in the fallbacks.

### Next steps (your call)

1. Should `role` be settable?  Options:
   - a `role` attribute forwarded to the root part;
   - a `status` boolean.

   This is forwarding, so only if a real use needs it.
2. Should the close button use `<tm-icon-button>` for the ripple?  It would add a dependency.
3. Fix MUI's contrast in our fallbacks, or keep MUI's colors and the known entries?
4. `no-icon` instead of `icon=false`?
5. Snackbar would build on this.
