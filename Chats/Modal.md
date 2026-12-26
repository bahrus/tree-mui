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
