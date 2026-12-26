# Modal

## Bruce's Ask

Please now add support for the MUI Modal component equivalent, and provide implementation notes below.

I'm thinking it would be ideal if this relied on the native Dialog element, but feel free to push back on that.

## Claude's Implementation Notes I

### Short answer

Yes, the native `<dialog>`, and I agree it's the right base.  The one place I'd push back is on *how* it's built.  I made it a stylesheet, as Link and Menu are, rather than an element with the dialog in its shadow root, as the temporary drawer is.  `<tm-modal>` is never defined.  It wraps the page's own `<dialog>`: [modal/modal.css](../modal/modal.css).

### Why a stylesheet, not a shadow root

MUI's Modal has no look of its own.  It's behavior plus a backdrop, and the dialog already has the behavior.  A dialog in a shadow root loses two things MUI's Modal does, which the drawer notes already list:

| What | Dialog in a shadow root (tm-drawer) | The page's dialog (tm-modal) |
|---|---|---|
| `aria-labelledby`, `aria-describedby` (as in all of MUI's Modal demos) | Can't reach in: only `aria-label` is forwarded | Work as written |
| Scroll lock | A shadow root can't style the page | `:root:has(tm-modal > dialog:modal) { overflow: hidden }` |
| Opening from a button with no script | Custom commands (`--open`), handled by the element | The browser's own: `command=show-modal`, `close`, `request-close` |
| `open` as an attribute | Yes | No: in markup, a dialog's `open` attribute opens it *non*-modally.  The page uses the commands, or `showModal()` |
| `close` event (MUI's `onClose`) | Fired by the element | The dialog's own `cancel` (preventable) and `close` |
| Script | el-maker config | None |

Losing the `open` attribute is the cost.  In MUI, `open` is how you open it.  Here the page writes `<button commandfor=… command=show-modal>`, which needs no script.

### What it does

| MUI | Here |
|---|---|
| The modal root: fixed, z-index 1300, over everything | The top layer |
| Focus trap, focus return, `aria-hidden` on siblings | The browser's: the page behind is inert |
| Escape, backdrop click, `onClose` and its reason | `closedby=any` on the dialog.  `closedby=closerequest` is Escape only (MUI: ignoring `backdropClick`).  `cancel` comes first, and can be prevented |
| Backdrop: `rgba(0, 0, 0, 0.5)`, fading in over 225ms | `::backdrop`, the same, from `--mui-palette-Backdrop-bg` |
| A child with no transition: shows and goes at once | The same, and the backdrop goes with it |
| A Fade child (MUI's Transitions demo) | `<tm-modal fade>`: content and backdrop fade in over 225ms and out over 195ms.  The dialog stays in the top layer while it fades out (`allow-discrete`) |
| `hideBackdrop` | `hide-backdrop` |
| `disableScrollLock` | `disable-scroll-lock` |
| Nested modals | Native: each stacks with its own backdrop, and Escape closes the top one |
| Content placement | The page's content, centered in the viewport.  MUI leaves placing to the child, and nearly all its demos center it with `top: 50%; left: 50%; transform`.  To place it elsewhere, style the dialog |

Durations: `--tm-modal-enter-duration` and `--tm-modal-exit-duration`.  None under reduced motion.

### Where it differs from MUI

1. **No `open` attribute**, as above.
2. **No `disableEscapeKeyDown` on its own.**  `closedby` has "both", "Escape only" and "neither", but not "a click outside only".  It would take script on `cancel`, which can't tell Escape from a click outside.
3. **The scroll lock doesn't pad the body for the scrollbar**, which MUI does.  On Windows, with classic scrollbars, the page can shift sideways when it opens.  A page can set `scrollbar-gutter: stable` on its root to avoid that.
4. **No `keepMounted`, `disablePortal`, `container` or the focus props** (`disableAutoFocus`, `disableEnforceFocus`, `disableRestoreFocus`).  The content is the page's and always in the DOM, the top layer replaces the portal, and the focus handling is the browser's.
5. **Focus on open:** the browser focuses the first focusable element (or the dialog).  MUI focuses the child.

### The demo

[demo/modal.html](../demo/modal.html) has MUI's Basic, Nested and Transitions demos, with MUI's demo Box (400px, a 2px black border, elevation 24).  It adds Hide backdrop, Closing (`closedby=closerequest`, with a log of `cancel` and `close`), Themed and Scroll lock.  The buttons are plain `<button>`s, as on the menu page: `tm-button` can't be a `commandfor` invoker yet.  Its only script is that event log.

### Tests

1. **[tests/modal.spec.mjs](../tests/modal.spec.mjs), 13 tests.**  They cover:
   - the role, name and description;
   - no look of its own, centered;
   - the backdrop's color and fade, and closing at once without `fade`;
   - Escape, a click outside and a click inside, with focus return;
   - the page inert and its scroll locked, and `disable-scroll-lock`;
   - nesting;
   - `fade` both ways;
   - `hide-backdrop`, `closedby=closerequest` and its events;
   - theming, reduced motion, and axe with nested modals open.
2. **An axe scan of the page with modals closed** in [tests/a11y.spec.mjs](../tests/a11y.spec.mjs).
3. **Results.**  The modal tests passed 140/140, repeated 10 times.  The full suite has 370 passed and 16 skipped (the menu tests in the bundled Chromium, as before).

### Your call

1. **Stylesheet or element?**  If you'd rather have MUI's `open` attribute, I could make it an el-maker element instead.  That would follow the temporary drawer, and lose `aria-labelledby` and the scroll lock.  I think the stylesheet is the better trade.
2. **The drawer:** should its temporary variant offer the same scroll lock?  It would need a page-level rule, like this one, for `tm-drawer[open]`.
3. **Dialog next?**  MUI's Dialog (title, content, actions, sizes) would build on this.  It would be a stylesheet too, with `<tm-modal>`'s backdrop.

## Bruce's Response I

I'm sorry I didn't think about this earlier -- what are your thoughts if the "components" that are css only use a class instead of a tag name with a dash in it?  Ideally the class could be applied directly to the native element (dialog in this case).  What are your thoughts?

The ultimate goal is to be able to easily convert a react based application using mui into a more "native" html-first solution and vice versa?
## Claude's Thoughts I

### Short answer

Yes, I think a class on the native element is better, for every CSS-only component.  I'd do it now, while there are only four: tm-grid, tm-link, tm-menu and tm-modal.  I'd put the props in `data-` attributes, not bare attributes or extra classes.

```html
<!-- now -->
<tm-modal fade><dialog closedby=any aria-labelledby=t>…</dialog></tm-modal>
<tm-link underline=hover><a href="/docs">Docs</a></tm-link>

<!-- proposed -->
<dialog class=tm-modal data-fade closedby=any aria-labelledby=t>…</dialog>
<a class=tm-link data-underline=hover href="/docs">Docs</a>
```

### Why a class is better

1. **It's one element, as MUI renders it.**  MUI's `<Link>` renders one `<a>`, and its `<Modal>` one root.  A wrapper adds an element that MUI doesn't have.  That matters in flex and grid layouts, in `>` selectors, and in `:first-child`.  `display: contents` hides the box, but not the element.
2. **It converts both ways, one to one.**  For your goal:
   - **React to HTML:** `<Link underline="hover">` becomes `<a class=tm-link data-underline=hover>`.  The component name becomes the class, and each prop a `data-` attribute.
   - **HTML to React:** the class names the MUI component, and the `data-` attributes are its props.

   With a wrapper, a converter has to add or remove an element, and work out which child it wraps.
3. **MUI's `component` prop comes for free.**  `<Link component="button">` is just `<button class=tm-link>`.  Today that's `<tm-link><button>`.
4. **Classes combine.**  MUI's Link *is* a Typography.  A class lets one element be both, if we ever want `class="tm-link tm-typography"`.
5. **No unknown element.**  Before CSS loads, or in tools that don't know our tags, it's still a plain `<a>` or `<dialog>`.

### Why `data-` attributes for the props

Bare attributes look nicer, and match our custom elements (`<tm-button variant=contained>`).  But on a native element they can clash with real attributes, now or later:

| MUI prop | Clash on the native element |
|---|---|
| Modal `open` | `<dialog open>` means open *non*-modally: a different thing |
| Link `color` | An obsolete presentational attribute |
| Menu, Modal `disabled`, `hidden`, `title` and so on | Real global or element attributes |

Validators flag unknown attributes too.  `data-` attributes are valid, can't clash, and convert mechanically: `hideBackdrop` becomes `data-hide-backdrop`, as `dataset.hideBackdrop` already spells it.

I'd rather not use modifier classes (`tm-link--underline-hover`, or MUI's own `MuiLink-underlineHover`).  Props with values (`size="6"`, `color="secondary"`) would become one class per value.  The grid already reads its sizes with typed `attr()`, which needs attributes.

### The prefix

I'd keep `tm-`, lowercase.  Then `tm-x` always means MUI's X: as a tag when it needs script or a shadow root, and as a class when it's CSS on a native element.  A converter needs one table: which components are elements, and which are classes on which native element.

I wouldn't use MUI's own class names (`MuiLink-root`).  While an app is part converted, MUI's own components carry those classes, with its own styles, so our rules would land on them too.  Our own prefix keeps the two apart.

### What changes

| Component | Now | Proposed |
|---|---|---|
| Grid | `<tm-grid container spacing=2>`, `<tm-grid size=6>` | `<div class=tm-grid data-container data-spacing=2>`, `<div class=tm-grid data-size=6>`.  The build reads `attr(data-size…)` instead |
| Link | `<tm-link underline=hover><a>` | `<a class=tm-link data-underline=hover>` |
| Menu | `<tm-menu dense><menulist>` | `<menulist class=tm-menu data-dense>`.  Items, dividers and groups are styled through it, as now |
| Modal | `<tm-modal fade><dialog>` | `<dialog class=tm-modal data-fade>`, and the scroll lock keys off `dialog.tm-modal:modal` |
| ListItemIcon, ListItemAvatar | `<tm-list-item-icon>`, `<tm-list-item-avatar>`: undefined elements, styled by `::slotted` in the list items and by menu.css | `<span class=tm-list-item-icon>`.  `::slotted(.tm-list-item-icon)` works the same |

The selectors, demos, tests, README and notes change with them.  Nothing is released, so I'd make a clean break, with no aliases for the old tags.

### One more thought: cascade layers

While converting, MUI's emotion styles and ours could sit on one page.  If each stylesheet put its rules in `@layer tm`, page styles would always win over ours without specificity fights.  That includes a page's own overrides, as MUI's `sx` would.  It's a small change, and I'd do it in the same pass.

### Your call

1. **Classes on native elements** for the CSS-only components?  (I suggest yes.)
2. **Props as `data-` attributes**, or bare attributes despite the clashes?  (I suggest `data-`.)
3. **The prefix:** `tm-`, as now?
4. **`@layer tm`** in the same pass?
5. **Order:** convert all four, and the list icon and avatar, in one commit before Dialog?  Or each one separately?

## Bruce's Response II

> 1. **Classes on native elements**

Yes

> 2. **Props as `data-` attributes**

Yes

> 3. **The prefix:** `tm-`, as now?

Yes

> 4. **`@layer tm`** in the same pass?

Yes

> 5. **Order:** convert all four, and the list icon and avatar, in one commit before Dialog?

Yes
## Claude's Implementation Notes II

All five, in one pass: the four CSS-only components are now classes on native elements, with `data-` props and their rules in `@layer tm`.  ListItemIcon and ListItemAvatar are classes too.

### What changed

| Component | Before | Now |
|---|---|---|
| Grid | `<tm-grid container spacing=2>`, `<tm-grid size=6>` | `<div class=tm-grid data-container data-spacing=2>`, `<div class=tm-grid data-size=6>`.  [grid/build.mjs](../grid/build.mjs) writes `.tm-grid[data-…]` selectors and reads `attr(data-size…)` and `attr(data-offset…)`.  [grid.css](../grid/grid.css) is regenerated |
| Link | `<tm-link underline=hover><a>` | `<a class=tm-link data-underline=hover>`.  `component="button"` is `<button class=tm-link>` |
| Menu | `<tm-menu dense><menulist>` | `<menulist class=tm-menu data-dense>`.  The list rules reach submenus' lists inside it: `:is(.tm-menu, .tm-menu menulist)` |
| Modal | `<tm-modal fade><dialog>` | `<dialog class=tm-modal data-fade>`.  The scroll lock keys off `dialog.tm-modal:modal` |
| ListItemIcon, ListItemAvatar | `<tm-list-item-icon>`, `<tm-list-item-avatar>` | `<div class=tm-list-item-icon>`, `<div class=tm-list-item-avatar>` (MUI renders `<div>`s).  `::slotted(.tm-list-item-icon)` in [list-item](../list-item/root.html) and [list-item-button](../list-item-button/root.html), and `.tm-menu .tm-list-item-icon` in menu.css |

The demos, tests, README and the types' slot notes changed with them.  The README now states the rule: script or a shadow root makes a `<tm-x>` element, with attributes; CSS only makes a `tm-x` class on the native element MUI renders, with `data-` attributes.

### The layer

Each stylesheet is wrapped in `@layer tm { … }`.  Unlayered styles, the page's own, now win over ours whatever their specificity.  Inside the layer, specificity works as before, so the rules' order among themselves didn't change.  The components with shadow roots aren't in the layer: their styles are inside their own shadow trees, which a page can't reach anyway, except through `::part` and custom properties.

### Things I noticed along the way

1. **`:is(.tm-menu, .tm-menu menulist)` has class-level specificity,** where the old `tm-menu menulist` had element-level.  Every menu rule moved up together, so nothing reordered.  The submenu's `transform-origin` rule (`.tm-menu submenu > menulist`) still wins where it should.
2. **Theme variables set on the element itself still work.**  `class="tm-link themed"` sets `--mui-palette-primary-main` on the same element that reads it, and a dialog's `::backdrop` picks up `--mui-palette-Backdrop-bg` from the dialog.
3. **One test premise moved:** the menu demo's intro got a line shorter, which moved a button above the viewport's middle.  The test now measures its premise (more room above than below, enough below) instead of using a fixed number.
4. The old notes in Chats/ still show the old markup.  I left them as history.

### Tests

| Run | Result |
|---|---|
| Full suite | 370 passed, 16 skipped (the menu tests in the bundled Chromium, as before) |
| Grid, link, list, modal and menu specs, repeated 5 times | 290 passed (80 skipped: menu in the bundled Chromium) |

### Your call

1. **Dialog next,** as `<dialog class=tm-dialog>`?  It would build on the modal's backdrop: one dialog with both classes, `class="tm-modal tm-dialog"`, or tm-dialog bringing its own.  I'd lean to tm-dialog standing alone, since MUI's Dialog wraps its Modal for you.
