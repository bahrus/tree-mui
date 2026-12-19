# BottomNavigation

## Bruce's Ask

Please now add support for the MUI BottomNavigation component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### What I added

| File | What |
|---|---|
| [bottom-navigation/root.html](../../bottom-navigation/root.html) | The template, with an action template inside.  No `<?start>`/`<?end>` markers. |
| [bottom-navigation/el-maker.mjs](../../bottom-navigation/el-maker.mjs) → [el-maker.json](../../bottom-navigation/el-maker.json) | 4 merges, 3 compacts. |
| [bottom-navigation/types.d.ts](../../bottom-navigation/types.d.ts) | The public API. |
| [demo/bottom-navigation.html](../../demo/bottom-navigation.html) | MUI's demos: with labels, with no label, fixed position.  Plus theming. |
| [tests/bottom-navigation.spec.mjs](../../tests/bottom-navigation.spec.mjs) | 10 tests. |
| [tests/a11y.spec.mjs](../../tests/a11y.spec.mjs) | An axe scan of the demo. |
| package.json, README.md | `build-bottom-navigation`, the components table row, the demo URL. |

### MUI to tm-bottom-navigation

One element, with the actions built in:

```html
<tm-bottom-navigation show-labels value=recents
    actions='[{"value":"recents","label":"Recents"},{"value":"favorites","label":"Favorites"}]'
    onchange="console.log(this.value)">
    <svg slot=recents …></svg>
    <svg slot=favorites …></svg>
</tm-bottom-navigation>
```

| MUI | tm-bottom-navigation |
|---|---|
| `<BottomNavigationAction label value icon>` | An item in `actions` (`value`, `label`).  The icon is the child with `slot` set to the value. |
| `value` | `value` attribute or property. |
| `onChange={(event, newValue) => …}` | A `change` event at the host.  Read `this.value`. |
| `showLabels` | `show-labels`. |
| Theme | `--mui-palette-primary-main`, `--mui-palette-text-secondary`, `--mui-palette-background-paper`, `--mui-palette-action-focus`. |

The `actions` list is JSON in an attribute, as tm-autocomplete's `options` is.

### Actions are radios

MUI's actions are buttons.  The selected one is only a CSS class, so a screen reader can't tell which is selected.

Here each action is a `<label>` around a radio.  The radio is invisible, but it covers the action, so it takes the clicks and the focus.  The radios share a name in a `<form>` inside the shadow root.  That gives, with no code:

1. **Exactly one selected.**  The browser does it.
2. **Selection for screen readers:** `radio "Recents" [checked]`, "1 of 3".
3. **The keyboard:** one tab stop, arrows move and pick.  MUI has a tab stop per action.
4. **The styles:** `.action:has(.radio:checked)` for the selected color and label size.  `:has(.radio:focus-visible)` for the focus background.
5. **No comparing.**  Setting a RadioNodeList's `value` checks the radio with that value.  So the config does `radioList.value = value`, with no `value === action.value` test.

This is a change from MUI's semantics.  Please say if you'd rather have MUI's plain buttons.

### Three timing problems, and the fixes

1. **The list renders later.**  manageTemplateList is a fire-and-forget handler.  Its module loads on first use, so nothing in the config runs after it.  The fix: each new action's `<slot>` gets its icon, and `slotchange` (which bubbles) says the radios are in.  A slotchange compact then captures the radios and checks the one for `value`.
2. **`form.elements.nav` before the radios exist.**  The assign path created a plain `{}` named `nav` on the form's `elements` collection.  That object then hid the real radios.  The fix: `elements.namedItem('nav')`, which returns null until the radios exist and creates nothing.
3. **`change` before `value`.**  Compacts assign after an `await import`.  So a `change` re-dispatched from the radios' own `change` reached the page with the old value.  The fix: the input compact sets `value`, then adds 1 to `pickCount`, in one assignment, in order.  `when_pickCount_changes_dispatch: 'change'` fires the event.  So:
   - `value` is already set when the event fires;
   - it fires only for the user's picks, not when `value` is set in code;
   - picking the same action again, after `value` was set in code, still fires it (a count, not the value).

### Accessibility

1. The radios are named by their labels, and the icons are `aria-hidden`.  Without `show-labels`, the hidden labels are `opacity: 0`, so they still name their radios.
2. axe: no violations.
3. A demo detail: the fixed-position frame scrolls, so it's a focusable region with a name, as in the AppBar demo.

### Checks

| Check | Result |
|---|---|
| bottom-navigation.spec.mjs | 10/10 |
| `--repeat-each 30 --workers 8`, twice | 600/600 |
| Full suite | 191/191 |
| Full suite, `--repeat-each 3` | 573/573 |
| axe | No violations. |
| Template | 5,057 bytes |
| el-maker.json, minified | 1,645 bytes, 4 merges, 3 compacts |

The parallel runs first found three test races.  All three were in the tests, not the component:

- clicking before setting `value` had checked its radio;
- a bar not upgraded yet;
- once, the keyboard test, which hasn't failed since.

The tests now wait for those states.

The tests cover:

- the bar's height, background, action widths and icon size;
- the selected and unselected colors and label sizes;
- clicking: `value`, the attribute, one `change` event with the new value already set;
- setting `value`, as a property and an attribute, with no `change` event;
- picking the same action again after a code change;
- the keyboard: one tab stop, arrows pick, the focus background;
- the accessibility tree;
- labels without `show-labels`, and `showLabels` as a property;
- no `value`;
- changing `actions` at run time;
- theming.

I also checked a screenshot of the whole demo.

### Differences from MUI

1. **Actions are radios**, as above.
2. **Actions come from JSON**, not child elements.  Icons are slotted by value.
3. **An action needs an icon.**  The slotchange hook needs at least one icon to arrive.  MUI's actions nearly always have one.
4. **An action needs a `value`.**  MUI falls back to the action's index.
5. **One action alone won't select.**  With one radio, `namedItem` returns the radio itself, not a RadioNodeList.  Setting its `value` would rename it.  A bottom navigation always has 3 to 5 actions, so I left it.
6. **No ripple.**  The focus background is there.
7. **The radios' `input` event leaves the shadow root** (it's composed), so the host also gets `input` on each pick.
8. **`show-labels` is read at upgrade.**  Change it later through `showLabels`.  The same dashed-attribute limit as the other components.
9. **No `component` prop** (e.g. links).  Navigation by URL would need `<a>` elements, not radios.

### Next steps (your call)

1. Radios or MUI's buttons?
2. Actions as child elements instead of JSON?  For example `<tm-bottom-navigation-action value label>`.  That's a second element, and selection across shadow roots, which radios can't do.
3. A ripple, shared with tm-button?
4. A link variant, for navigation by URL?
