# Menu

## Bruce's Ask

This is a complicated one.  All the browsers seem to be on board with natively supporting new [menu elements](https://open-ui.org/components/menu.explainer/).

The first browser to support this may be Chrome 162 which hasn't been released yet.  It's possible it may be available behind a flag.

I'm tempted to just hold off on implementing this until at least one browser supports these new elements.

Do you have any thoughts on working this in?  Maybe all that this component would provide would be css?

Let me know your thoughts below, before implementing anything.

## Claude's Thoughts I

### Short answer

I agree: hold off on behavior.  But a stylesheet is worth doing, once there's a build to test it against, and it's small.  I wouldn't hand-roll a menu in the meantime.

### What the native elements would give

From the [Open UI explainer](https://open-ui.org/components/menu.explainer/) (last updated 2026-11-24):

| Piece | Native |
|---|---|
| `<menulist>` | A popover menu (role `menu`), anchored to its invoker, light dismiss |
| `<menuitem>`, `<menuitemcheckbox>`, `<menuitemradio>` | Items with their roles, `:checked`, `::checkmark`, `disabled` |
| `<submenu>` | A `<menuitem>` plus its `<menulist>` |
| `<menubar>` | The in-page bar, one tab stop |
| Opening | `<button commandfor=m command=toggle-popover>`, which gets `aria-haspopup` and `aria-expanded` |
| Keyboard | The APG menu pattern: arrows, Enter and Space, Esc back to the invoker, Tab out |

That's almost all of MUI's Menu.  MUI's Menu is Popover + MenuList + MenuItem.  The hard parts are focus management, the keyboard model, ARIA and placement, and the browser would do all of them.  What's left for us is MUI's look.  So, as you say, this component would be CSS, like tm-grid and tm-link.

### Why not build it now

1. **A menu with the wrong keyboard model does harm.**  `role=menu` promises arrow keys, Esc and focus return.  Today we'd have to write all that in script: the APG menu-button pattern, typeahead and submenus.  We'd throw it away when the browser ships it.  A plain `<div popover>` of buttons is honest, but it isn't a menu.
2. **The spec isn't settled.**  Open questions the explainer itself lists:
   - nesting versus ID references for submenus (open-ui#1456);
   - the command names (`toggle-popover`, or new `show-menu`/`hide-menu`, open-ui#1442);
   - whether `disabled` items stay focusable;
   - `::expand-icon` and `:open` (csswg#13430, open-ui#1363).
   Element names have changed before, too.  A stylesheet written today might target names that change.
3. **I can't confirm a browser.**  The explainer gives no implementation status or flag.  I couldn't verify Chrome 162, or which flag would turn it on.  If you know the flag, a Canary with it on is all I'd need to start.

### What I'd build when it lands

A stylesheet, [menu/menu.css](../menu/menu.css), over the native elements, with MUI's Menu look:

| Native | MUI's style |
|---|---|
| `menulist` | Paper: elevation 8, radius 4, `padding: 8px 0`, `max-height: calc(100% - 96px)`, overflow auto.  MUI's Grow on open, with `@starting-style`, as the drawer does |
| `menuitem` (and the checkable ones) | MenuItem: body1, `min-height: 48px` (auto from 600px up), `padding: 6px 16px`.  Hover `action.hover`, focus `action.focus`, selected primary at 8%, disabled 0.38 |
| `hr` in a menulist | Divider, `margin: 8px 0` |
| `::checkmark` | Where MUI puts a ListItemIcon (36px), or hidden, to match MUI's demos |
| `fieldset` and `legend` | ListSubheader's look, for grouped radios |
| Dense | A class or attribute on the menulist, since there's no element to hang MUI's `dense` prop on |

No script, no SSR work, and the keyboard and ARIA come from the browser.  It would reuse what tm-list-item-button already has (the colors and padding).  I'd want the browser to show that the native focus and checked states take our styles before calling it done.

### Meanwhile

1. **Nothing in the repo needs a menu yet.**  The icon button demo's "more options" button has `aria-haspopup=menu`, but opens nothing.  That's fine until then.
2. **If you'd like something sooner,** I'd suggest MUI's simpler "Basic menu" built as a popover of `tm-list-item-button`s, with no menu role: an honest list of actions.  I wouldn't call it tm-menu, so the name stays free for the native one.

### Your call

1. Wait for a Canary build, and write the stylesheet then?  (My suggestion.)
2. Or write the stylesheet now, against the explainer, untested, and fix it when the browser lands?
