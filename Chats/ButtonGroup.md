# ButtonGroup

## Bruce's Ask

Please now add support for the MUI ButtonGroup component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### What I added or changed

| File | What |
|---|---|
| [button-group/root.html](../button-group/root.html) | The template.  No `<?start>`/`<?end>` markers. |
| [button-group/el-maker.mjs](../button-group/el-maker.mjs) → [el-maker.json](../button-group/el-maker.json) | 13 merges (8 generated), 1 compact. |
| [button-group/types.d.ts](../button-group/types.d.ts) | The public API. |
| [button/root.html](../button/root.html) | **Changed:** MUI's grouped styles, as style queries on `--tm-grouped`.  Unset outside a group, so a lone tm-button is unchanged. |
| [demo/button-group.html](../demo/button-group.html) | MUI's demos: basic, sizes and colors, vertical, split button (without its menu), disabled elevation.  Plus disabled, full width and theming. |
| [tests/button-group.spec.mjs](../tests/button-group.spec.mjs) | 11 tests. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | An axe scan of the demo.  Also a fix to the backdrop scan (below). |
| package.json, README.md | `build-button-group`, the components table row, the demo URL. |

### MUI to tm-button-group

```html
<tm-button-group variant=contained aria-label="Basic button group">
    <tm-button>One</tm-button>
    <tm-button>Two</tm-button>
    <tm-button>Three</tm-button>
</tm-button-group>
```

| MUI | tm-button-group |
|---|---|
| `variant` (outlined) | `variant`.  Passed to the buttons. |
| `color`, `size` | `color`, `size`.  Passed to the buttons once set. |
| `orientation` | `orientation`. |
| `disabled`, `disableRipple` | The same.  Passed to the buttons once true, and off again when the group turns them off. |
| `disableElevation` | `disable-elevation`.  On the group: grouped buttons have no shadow. |
| `fullWidth` | `full-width`.  The group fills its container, the buttons share it. |
| `aria-label` | On the host, forwarded to the inner `role=group` element. |

### How it works

1. **Each button learns its place through a custom property.**  The group's shadow CSS sets `--tm-grouped` on each slotted button: `h-first`, `h-middle`, `h-last` (`v-…` when vertical), or `single`.  It uses `:nth-child(… of :not(script))`, so the precede script doesn't count.
2. **tm-button reads it with style queries**, `@container style(--tm-grouped: h-first) or …`, and applies MUI's grouped rules with its own variant, color and state:
   - square corners on the inner sides;
   - text: a divider in the color at 50%;
   - contained: a divider in the dark color, and no shadow (the group has it);
   - outlined: the right border transparent and the next button 1px over it, so borders don't double;
   - disabled dividers, `min-width: 40px`, and hover.
3. **Why style queries.**  The group can't style a button's inner `<button>`: `::slotted(tm-button)::part(root)` isn't valid CSS (I checked).  Custom properties do cross the shadow boundary, and the button knows its own state.
4. **Passing props to the buttons** uses `@each` over the slotted elements, refreshed on `slotchange`.  Two details I had to get right:
   - a merge resolves its right sides before assigning, so the `buttons` list is captured in its own merge, after the slot;
   - an absent attribute comes through as `false` or `null`, not undefined.  So `color`/`size` pass only when truthy.  `disabled`/`disableRipple` pass only when true, and a `…Passed` flag turns them off on the buttons only after the group passed them.  So a button's own `disabled` stays in a group that has none.

### Accessibility

1. `role=group`, named by `aria-label`, around the buttons, as in MUI.
2. axe: no violations.

### Checks

| Check | Result |
|---|---|
| button-group.spec.mjs | 11/11 |
| button.spec.mjs (tm-button's template changed) | 26/26 |
| `--repeat-each 30 --workers 8` | 330/330 |
| a11y.spec.mjs, `--repeat-each 5 --workers 8` | 80/80 |
| Full suite | 214/214 |
| Template | 3,453 bytes, plus 56 lines in tm-button's |
| el-maker.json, minified | 2,793 bytes |

The tests cover:

- the named group with its buttons;
- outlined: corners, transparent dividers, the 1px overlap, hover;
- contained: the group's shadow, none on the buttons, dark dividers, `disable-elevation`;
- text dividers;
- variant, color and size passed down, a button's own size kept, and changes at run time;
- vertical, and `orientation` as a property;
- disabled on and off, and a button's own disabled kept;
- full width;
- buttons added later;
- a button moved out of a group is unchanged;
- theming.

I also checked a screenshot of the whole demo.

**A fix outside this component.**  The full suite once failed the backdrop axe scan.  Its setup clicked "Show backdrop" before tm-backdrop was defined.  The click's `open = true` then landed on the plain element and was lost.  The scan now waits for the element.  The underlying edge is real: **a property set before an element is defined is lost**.  That may be worth a look in el-maker.

### Differences from MUI

1. **The group's settings win, once set.**  In MUI a button's own prop beats the group's.  Here the group writes the buttons' properties.  So `variant` always wins, and `color`/`size`/`disabled` win once the group sets them.
2. **Removing `color` or `size` from the group** leaves the buttons with the last one passed.
3. **Only tm-button is styled as grouped.**  tm-icon-button doesn't read `--tm-grouped`.  MUI's groups take Buttons only.
4. **The split button has no menu.**  There's no Menu element yet.
5. **The first group's precede script** gets the passed properties as harmless expandos.  `@each` can't filter.

### Next steps (your call)

1. Should a button's own props win, as in MUI?  That would need the group to pass defaults the buttons can override, maybe through custom properties instead of properties.
2. A Menu, for the split button.
3. ToggleButtonGroup next?  It shares much of this.
4. The pre-definition property loss, in el-maker.
