# List

## Bruce's Ask

Please now add support for the MUI List component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### Short answer

MUI's List is a family.  Here it's five elements, plus two plain ones:

| MUI | Here | What it is |
|---|---|---|
| List | `<tm-list>` | Component: role=list, dense, padding, a subheader slot |
| ListItem | `<tm-list-item>` | Component: role=listitem, a `secondary-action` slot |
| ListItemButton | `<tm-list-item-button>` | Component on the shared button base: ripple, selected, href, disabled |
| ListItemText | `<tm-list-item-text>` | Component: primary (the default slot) and `secondary` slot, in MUI's type |
| ListSubheader | `<tm-list-subheader>` | Component with no logic: CSS from its attributes |
| ListItemIcon | `<tm-list-item-icon>` | Plain element, never defined: styled by the item it sits in |
| ListItemAvatar | `<tm-list-item-avatar>` | Plain element, the same |

```html
<tm-list>
    <tm-list-item disable-padding>
        <tm-list-item-button>
            <tm-list-item-icon><svg>…</svg></tm-list-item-icon>
            <tm-list-item-text>Inbox</tm-list-item-text>
        </tm-list-item-button>
    </tm-list-item>
</tm-list>
```

### Files

| File | What |
|---|---|
| [list/](../list/), [list-item/](../list-item/), [list-item-button/](../list-item-button/), [list-item-text/](../list-item-text/), [list-subheader/](../list-subheader/) | root.html, el-maker.mjs/.json and types.d.ts for each |
| [demo/list.html](../demo/list.html) | MUI's demos: basic, nested, folder, interactive, selected, align, pinned subheader, inset, gutterless.  Plus theming |
| [tests/list.spec.mjs](../tests/list.spec.mjs) | 11 tests, plus an axe scan in [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) |

`npm run build-list` builds all five configs.  README has a row and the demo URL.

### Attributes

| Element | Attributes |
|---|---|
| tm-list | `dense`, `disable-padding` |
| tm-list-item | `dense`, `divider`, `disable-gutters`, `disable-padding`, `align-items` (center, flex-start) |
| tm-list-item-button | `selected`, `dense`, `divider`, `disable-gutters`, `align-items`, and the button base's: `disabled`, `href`, `disable-ripple`, ARIA |
| tm-list-item-text | `inset`, `disable-typography` |
| tm-list-subheader | `color` (default, primary, inherit), `inset`, `disable-gutters`, `disable-sticky` |

### How it works

1. **MUI's React context is inherited custom properties.**  MUI passes `dense` and `alignItems` down through ListContext.  Here:
   - the list sets `--_tm-list-py` (8px, or 4px dense) and `--_tm-list-text-*` (body1, or body2 dense);
   - a dense item or button sets them again for its own children;
   - the items, buttons and text read them.
   A list resets them, so a nested list starts afresh, as MUI's context does.
2. **Icons and avatars aren't defined.**  They only make sense in an item, and their styles depend on the item (`align-items=flex-start` gives them a top margin).  So the item and button style them with `::slotted(tm-list-item-icon)`.  That saves two definitions.
3. **The secondary action** is a slot, placed as MUI's ListItemSecondaryAction.  When it has content, the item gets 48px on the right.  A button inside gets it too, through `--_tm-list-button-pr`, as MUI's `& > .MuiListItemButton-root` rule does.
4. **Empty slots** (the list's subheader, the item's secondary action, the text's secondary) are marked on slotchange, as in tm-card.  The CSS then drops what MUI doesn't render, and the paddings that go with it.
5. **The button** is the shared button base (as tm-button, tm-icon-button and tm-fab): a real `<button>`, or an `<a>` with `href`.  MUI's ListItemButton has no focus ripple, so this one has none.  It shows focus with MUI's `action.focus` background instead.
6. **Roles.**  The list is role=list and the item role=listitem, unless the page gives another role.  MUI's nested demo uses `component="nav"`; here that's `role=navigation`, which the list keeps.

### Checked

1. Sizes against MUI: 48px rows, 72px with an avatar and two lines, 36px icon column, 56px avatar column, padding (8/16, dense 4), the secondary action's place (with `edge=end`, and gutterless).
2. Selected (8%, and 12% on hover), hover (4%), focus (12%), disabled (0.38), and a page theme.
3. Dense from the list, secondary text added and removed at run time, keyboard focus and Enter, the ripple from the pointer, and the sticky subheader in a scrolling list.
4. axe found two real problems, both in my first demo markup, not in the components.  I fixed the demo:
   - **MUI's Divider in a list** is `<li role=separator>`.  ARIA doesn't allow a separator in a list, so axe flags it (MUI's own demos would get the same).  The demo's dividers in a list are decorative `<div aria-hidden=true>` now.
   - **MUI's pinned demo** puts plain `<li>`s in the list.  Here a `<li>`'s parent is the list's shadow root, not the list, so axe flags it.  The demo uses `<tm-list-item>`s instead.  An item now lets a nested list fill it.
5. Full suite: 338 of 339 passed.  The one failure was badge's "show badge switch" timing test, the known flake under load; it passed alone (11/11).  List tests and scans, 10 times each: 130/130 (the filter also picked up the image list's scan).

### Limits

1. **Selected doesn't set ARIA**, as in MUI.  The demo adds `aria-current=page`.  You might want the component to do it; I left it, to do no harm in lists that aren't navigation.
2. **Dashed attributes don't update their properties** after upgrade (`disable-gutters`, `align-items` etc.), as elsewhere.  Setting the property works.
3. **No `component` prop.**  Roles stand in for `<ul>`, `<li>` and `<nav>`.
4. **No Collapse.**  The nested demo shows and hides the inner list with `hidden`, without MUI's animation.
5. **No List controls demo.**  MUI puts a checkbox inside the button.  That's an interactive element inside another, which axe flags.  MUI's demo dodges it with `tabIndex=-1`.  I'd rather work out the right pattern with you first.
6. **No Divider element.**  The demo styles `<hr>`.  A `tm-divider` would be a separate ask.

### Not yet

1. **SSR.**
2. **Divider and Collapse**, which the demos lean on.
