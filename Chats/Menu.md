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

## Bruce's Response I

I created a [demo page](../demo/experiments/menu.html), and I found that Chrome Canary (162), with Experimental Web Platform features option Enabled, the menu appears quite functional.  The fact that this feature is supposed to ship with Chrome 162 makes me wonder if the flag is necessary.

Please see if that is enough to create the stylesheet.  The demo page should ideally have a dynamic test to indicate whether the browser supports the features, or at least suggests to use Chrome Canary 162 or later, possibly with the flag.

## Claude's Implementation Notes I

### Short answer

Yes, it was enough.  Chrome Canary is installed here (162.0.8240.1), so I tested against it.  **The flag isn't needed in that build.**  I ran each check with and without "Experimental Web Platform features", and the results matched.  The stylesheet is [menu/menu.css](../menu/menu.css), the demo is [demo/menu.html](../demo/menu.html), and the tests run in Canary.

### What Canary 162 does, checked

| What | Result |
|---|---|
| Elements | `menulist`, `menuitem`, `menuitemcheckbox`, `menuitemradio`, `submenu` and `menubar` all exist |
| Opening | `<button commandfor=… command=toggle-popover>` (also `show-popover`).  `toggle-menu` and `show-menu` do nothing yet |
| Placement | Anchored to the button: below, at the inline start, flipping when it doesn't fit |
| Roles, from Chrome's own accessibility tree | `menu`, `menuitem`, `menuitemcheckbox`, `menuitemradio`, `separator`, `group` (a `fieldset`, named by its `legend`).  The button gets `expanded` |
| Keyboard | Arrows move focus, skip disabled items and wrap round.  Escape closes and returns focus to the button.  Right and Left open and leave submenus.  Enter on an item closes the menu.  Space on a checkbox item keeps it open |
| Checked state | `defaultchecked` in markup.  The `checked` attribute does nothing: it's only a property.  Radio items with the same `name` keep one checked |
| Focus on open | From the keyboard, the first item.  From the mouse, it stays on the button |
| Styling hooks | `:popover-open` on the list, `:checked`, `:open` on a submenu's item while its list is open, `::checkmark`, `::expand-icon` |

### How MUI's Menu maps

| MUI | Here |
|---|---|
| Menu's Paper | `menulist`: elevation 8, radius 4, white, `max-height: calc(100dvh - 96px)`, scrolls |
| MenuList | `padding: 8px 0`, body1 |
| MenuItem | `menuitem`, `menuitemcheckbox`, `menuitemradio`: `padding: 6px 16px`, `min-height: 48px` below 600px and auto from there.  Hover `action.hover`, keyboard focus `action.focus` (no outline, as MUI), disabled 0.38 |
| `selected` | A checked `menuitemradio`: primary at 8%, 12% on hover, 20% with keyboard focus |
| ListItemIcon | `<tm-list-item-icon>`, 36px, `action.active`, as tm-list-item already uses it |
| The shortcut in MUI's icon menu demo | `<kbd>`: body2, `text.secondary`, at the end |
| Divider | `<hr>`, `margin: 8px 0` |
| ListSubheader, for grouped menus | `<fieldset><legend>`: 48px line height, 500 weight, `text.secondary` |
| `dense` | `<tm-menu dense>`: 32px items, body2 |
| Grow | `@starting-style` and transitions: opacity, and `scale(0.75, 0.5625)` over two thirds of the time.  Closing uses MUI's exit timing, with the scale a third late.  None under reduced motion |
| Nested menus | MUI has none.  `<submenu>` gets the same look, with MUI's ChevronRight in `::expand-icon` |

`<tm-menu>` wraps the `<menulist>`, as `<tm-link>` wraps an `<a>`, and is never defined.  It carries the attributes: `dense` and `checkmark=none` (below).  MUI's theme variables reach in, as elsewhere.

### Choices I made

1. **The check.**  The browser's `::checkmark` is drawn as MUI's Check icon, in a ListItemIcon's 36px.  Unchecked items keep the space, as MUI's dense demo insets its text.  So a checked radio item has both the check and MUI's selected background.  `checkmark=none` drops the check for MUI's own single-choice look (the demo's "Selected menu", "Max height" and "Themed").  I kept the check on by default because it doesn't rely on color alone.
2. **Placement.**  The browser opens the list on whichever side has more room (`position-try-order: most-block-size`).  MUI opens below whenever it fits, so the stylesheet sets `normal`.  MUI's `anchorOrigin` and `transformOrigin` aren't ported: CSS's `position-area` does that job, for anyone who wants another placement.
3. **The Grow's duration** is a fixed 300ms.  MUI's "auto" depends on the list's height (about 240 to 310ms for typical menus).  `--tm-menu-transition-duration` changes it.
4. **Browsers without the elements.**  There, `<menulist>` is an unknown inline element, so the items would spill into the page.  The stylesheet hides any list that isn't `:popover-open`, which in those browsers is all of them.  The buttons then do nothing, and the demo's banner explains why.

### Where it differs from MUI

1. No ripple.  It's CSS only, and I'd rather not add script to something the browser runs.
2. Opening with the mouse leaves focus on the button, where MUI focuses the list.  That's the browser's choice, and the keyboard path matches MUI.
3. The grow starts at the top corner.  When the browser flips the list above its button, MUI would grow it from the bottom.  CSS can't yet tell from the list itself which way it flipped.
4. `<menubar>` isn't styled: MUI has none.

### Browser behavior worth knowing

1. **Focus on a submenu's item opens the submenu after about 0.3 seconds,** as hovering does.  So ArrowLeft closes a submenu and returns focus to its item, then the submenu opens again.  The APG menu pattern opens submenus only on Right, Enter or Space.  This could be worth raising with Open UI or on crbug; the tests note it and don't depend on it.
2. Playwright's ARIA snapshot works out roles itself, and doesn't know these elements yet (it shows them as text).  The tests read Chrome's own tree over CDP instead.
3. axe doesn't know them either, so it checks the contrast of a disabled `menuitemradio` as if it were enabled.  That's listed as known in the test, with the reason.

### The demo

[demo/menu.html](../demo/menu.html) follows MUI's Menu demos: Basic, Icon (icons and shortcuts), Dense (radio and checkbox items), Selected (one disabled option), Grouped, Max height (scrolling) and Themed, plus Nested, which MUI doesn't have.

At the top, a banner checks for `HTMLMenuListElement`.  If it's missing, the banner says to try Chrome 162 or later (Canary for now), and to turn on "Experimental Web Platform features" if the menus still don't open.  That's the demo's only script.

The triggers are plain `<button>`s in MUI's text-button look.  `tm-button` can't be one yet: `commandfor` names an ID, and its native button is in its shadow root.

I left your [experiments page](../demo/experiments/menu.html) as it is.  It isn't committed yet.

### Tests

1. **[tests/menu.spec.mjs](../tests/menu.spec.mjs), 16 tests.**  They cover the Paper, placement, items at both breakpoints, hover and focus, roles and states from Chrome's tree, the keyboard, disabled, radio and selected, the check's inset, dense, icons and shortcuts, dividers and groups, submenus, the Grow both ways, max height, theming, and axe with menus open.
2. **A `chrome-canary` project** in [playwright.config.ts](../playwright.config.ts).  It's added only when Canary is installed, and runs only the menu tests.  In Playwright's bundled Chromium they skip, with "needs the native menu elements: Chrome 162 or later".
3. **An axe scan of the page with menus closed** in [tests/a11y.spec.mjs](../tests/a11y.spec.mjs), as for every demo.
4. **Results.**  The full suite has 356 passed and 16 skipped (the menu tests in the bundled Chromium).  Repeated five times in Canary, the menu tests passed 80/80.

### Your call

1. **The check on radio items:** on by default with `checkmark=none` to drop it (as now), or off by default to match MUI?
2. **Your experiments page:** commit it with this, or leave it out?
3. **`tm-button` as a trigger:** forward `commandfor` and `command` to its inner button?  The ID would have to resolve from inside the shadow root, so it would need `commandForElement` set from script.  That makes it a small feature of its own.
4. **The submenu reopening on focus:** raise it upstream?
