# Drawer

## Bruce's Ask

Please now add support for the MUI Drawer component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### What I added or changed

| File | What |
|---|---|
| [drawer/root.html](../drawer/root.html) | The template.  No `<?start>`/`<?end>` markers. |
| [drawer/el-maker.mjs](../drawer/el-maker.mjs) → [el-maker.json](../drawer/el-maker.json) | 6 merges, 2 compacts. |
| [drawer/types.d.ts](../drawer/types.d.ts) | The public API. |
| [demo/drawer.html](../demo/drawer.html) | MUI's demos: temporary (all four anchors), persistent, permanent. |
| [tests/drawer.spec.mjs](../tests/drawer.spec.mjs) | 10 tests. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | An axe scan of the demo.  No known violations. |
| package.json, README.md | `build-drawer`, the components table row, the demo URL. |

### MUI to tm-drawer

```html
<!-- MUI: <Drawer open={open} onClose={() => setOpen(false)}>…</Drawer> -->
<tm-drawer id=nav aria-label="Mail folders">…</tm-drawer>
<!-- page code: nav.open = true -->
```

| MUI | tm-drawer |
|---|---|
| `open` | The same, property or attribute. |
| `onClose` | The `close` event.  The drawer has already closed itself.  See point 3 below. |
| `anchor` | The same: `left` (default), `right`, `top`, `bottom`. |
| `variant` | The same: `temporary` (default), `persistent`, `permanent`. |
| `hideBackdrop` | `hide-backdrop`. |
| `children` | The children. |
| `PaperProps`, `sx` on the paper | `::part(paper)`, e.g. `tm-drawer::part(paper) { width: 240px }`. |
| `transitionDuration` | `--tm-drawer-enter-duration` and `--tm-drawer-exit-duration`, as for tm-backdrop. |
| `elevation` | Not an attribute: `::part(paper) { box-shadow: … }`.  The default is MUI's 16. |

### How it works

1. **Temporary is a native `<dialog>`, opened with `showModal()`.** The browser gives what MUI's Modal builds by hand:
   - the top layer, above everything;
   - the page behind made inert (no clicks, no Tab, hidden from screen readers);
   - the focus moved in, kept in, and given back on close;
   - with `closedby=any`: closing on Escape, or on a click outside the paper.
   
   The backdrop is the dialog's `::backdrop`, faded with MUI's durations.
2. **Persistent and permanent are not dialogs.**  A merge moves the paper out of the `<dialog>` into a plain `<div>`, as tm-chip moves its content.  So a docked drawer has no dialog role, and the page around it stays usable.  The demo wraps its content in a `<nav>`.
3. **It closes itself**, like a native dialog, and then fires `close` (MUI: `onClose`).  MUI leaves closing to the page.  Here no page code is needed.  `close` fires only when the user closes it (Escape, a click outside), not when the page sets `open` to false.  It doesn't bubble.
4. **MUI's slide**: in over 225ms, easing out; out over 195ms, sharp.  The dialog stays in the top layer while it slides out (`transition-behavior: allow-discrete` on `overlay` and `display`).  Persistent slides the same way, and is hidden once out, as MUI's Slide does.
5. **Docked papers are fixed to the viewport's edge**, as in MUI.  The page gives the host a width to keep the room, as MUI's demos do with `sx`.

### A race I found and fixed

The dialog's `close` event is queued, so it comes a moment after the close.  My first version set `open` to false on that event.  If the page closed the drawer and opened it again quickly, the late event closed it again.

The fix:
- the drawer's own closes pass a mark as the dialog's `returnValue`;
- the close listener only sets `open` to false when the mark isn't there, and the dialog is still closed;
- it's a `+=` listener, which runs at once.  A compact would run later still.

A test reopens the drawer in the same microtask as the close.  It fails with the first version, 3 times out of 3, and passes with the fix.

### Accessibility

| What | MUI | tm-drawer |
|---|---|---|
| Temporary role | None.  The Modal root is `role=presentation`. | `dialog`, with `aria-modal`, from the `<dialog>` element. |
| Name | Whatever the page puts on the paper. | `aria-label` on the host is forwarded to the dialog.  `aria-labelledby` can't reach into the shadow root. |
| Focus when opened | The paper. | The first focusable child (the browser's choice).  The paper if there's none. |
| Page behind | `aria-hidden` on its siblings. | Inert, by the browser. |

### Differences from MUI

| What | MUI | tm-drawer | Why |
|---|---|---|---|
| Who closes it | The page, in `onClose`. | The drawer itself. | A native dialog closes itself.  No page code needed. |
| Scroll lock | `overflow: hidden` on the body. | None. | A shadow root can't style the page.  A page can add `html:has(tm-drawer[open]:not([variant=persistent], [variant=permanent])) { overflow: hidden }`. |
| `hide-backdrop` | No backdrop, and no closing on a click outside. | No dimming.  A click outside still closes it. | `closedby=any`. |
| Closed temporary content | Unmounted (unless `keepMounted`). | Kept, and hidden. | It's light DOM, the page's. |
| `ModalProps`, `SlideProps`, `elevation` | Yes. | No. | Parts and the duration variables cover the common cases. |
| Swipe | SwipeableDrawer, a separate component. | No. | el-maker has a `swipeDismiss` feature, which could make it later. |

### Tests

| Test | What |
|---|---|
| Temporary | A modal dialog, named.  Focus moved in and trapped.  The page inert.  MUI's place, size, shadow and backdrop. |
| Anchors | Right, top and bottom: place and size. |
| Closing | Escape, and a click outside, close it and fire `close` once.  Focus goes back to the button.  A click inside doesn't close it. |
| The page | `open` by property and by attribute.  No `close` event for those.  MUI's demo: choosing an item closes it. |
| The race | Reopened before the close event comes: stays open. |
| Slide | The enter and exit transitions, and the dialog still there while it slides out. |
| Persistent | Docked, no dialog, page usable, slides in and out, content moves over. |
| Permanent | Always there, whatever `open` says. |
| Variant change | While open: the paper moves, and it stays open. |
| Open in the HTML | Opens when it upgrades.  `hide-backdrop`. |

| Run | Result |
|---|---|
| tests/drawer.spec.mjs and the axe scan, repeated 30 times, 8 workers | 300/300 (before the race test was added) |
| The race test, repeated 10 times | 10/10 |
| Full suite | 265/265 (254 before, plus 11) |

### Not yet

1. **SSR.**  The temporary drawer shows nothing until opened, so it needs none.  A permanent one could use a `before-defined.css`, as the card does.
2. **Opening without script.**  The page sets `open`.  Invoker commands (`commandfor`, `command=--open`) could open it from a plain `<button>`, with no page code.  I can add that if you like.
