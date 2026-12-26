# Dialog

## Bruce's Ask

As suggested in the [Modal](./Modal.md#your-call) chat, let's please add support for Dialog.

## Claude's Implementation Notes I

### Short answer

`<dialog class=tm-dialog>`, a stylesheet like tm-modal: [dialog/dialog.css](../dialog/dialog.css).  The `<dialog>` is MUI's Paper.  It brings its own backdrop, fade and scroll lock, so it doesn't need tm-modal, just as MUI's Dialog wraps its Modal for you.  The parts are classes, each named after MUI's component.

```html
<button commandfor=alert command=show-modal>Open alert dialog</button>
<dialog id=alert class=tm-dialog closedby=any aria-labelledby=alert-title aria-describedby=alert-text>
    <h2 id=alert-title class=tm-dialog-title>Use Google's location service?</h2>
    <div class=tm-dialog-content>
        <p id=alert-text class=tm-dialog-content-text>Let Google help apps determine location.</p>
    </div>
    <form method=dialog class=tm-dialog-actions>
        <tm-button type=submit>Disagree</tm-button>
        <tm-button type=submit>Agree</tm-button>
    </form>
</dialog>
```

### How MUI's Dialog maps

| MUI | Here |
|---|---|
| Dialog's Paper | `dialog.tm-dialog`: elevation 24, radius 4, a flex column.  32px from the viewport's edges, as MUI's margin: `max-height: calc(100% - 64px)` |
| `maxWidth` | `data-max-width`: xs (444px), sm (600px, the default), md, lg, xl, or `false`.  Each is capped at `calc(100% - 64px)`, which covers MUI's "below the width plus 64px" rule |
| `fullWidth` | `data-full-width` |
| `fullScreen` | `data-full-screen`.  With a breakpoint (`data-full-screen=md`), only below it: MUI's responsive demo needs `useMediaQuery`, and here it's CSS |
| The Fade and Backdrop | Both fade in over 225ms and out over 195ms.  The dialog stays in the top layer until it's done.  None under reduced motion |
| The Modal underneath | The native dialog: focus trap and return, inert page, Escape and a click outside (`closedby=any`), `cancel` and `close`.  The scroll lock is a stylesheet rule, as in tm-modal |
| DialogTitle | `.tm-dialog-title`, on an `<h2>`: h6, `padding: 16px 24px` |
| DialogContent | `.tm-dialog-content`: `padding: 20px 24px`, no top padding after a title, and it scrolls.  `data-dividers`: `16px 24px` with borders |
| DialogContentText | `.tm-dialog-content-text`, on a `<p>`: body1, `text.secondary` |
| DialogActions | `.tm-dialog-actions`: flex, at the end, `padding: 8px`, 8px between actions.  `data-disable-spacing` drops the spacing |
| `scroll="paper"` | The default, as MUI's: the content scrolls, and the title and actions stay |

### Closing from the actions

The buttons are `tm-button type=submit` in a `<form method=dialog>`.  The form's submit closes the dialog, with no page script.  `tm-button` already submits its form (`requestSubmit()`), and that works with `method=dialog`.

A `<form>` straight inside the dialog lays out as if it weren't there (`display: contents`), so it can wrap the title, content and actions, as MUI's form dialog does.  That rule has no specificity (`:where()`), so a form that is itself a part (`<form method=dialog class=tm-dialog-actions>`) keeps its flex layout.  The first version didn't, and stacked the alert's buttons; the screenshots caught it.

The openers are plain `<button>`s again: `commandfor` names an ID, which a `tm-button`'s inner button can't reach.

### Where it differs from MUI

1. **`scroll="body"` isn't supported.**  MUI scrolls the whole container, with the paper in it.  Here the dialog *is* the paper, so there's nothing around it to scroll, short of a wrapper inside that a click outside wouldn't count as outside.  The content scrolls instead (MUI's default).
2. **Which button gets focus.**  MUI's alert demo puts `autoFocus` on Agree.  The browser focuses the first focusable thing in the dialog, here Disagree's inner button.  `autofocus` on a `tm-button` doesn't help: the host isn't focusable itself (its shadow root doesn't delegate focus).
3. **Which button closed it.**  A `tm-button` submits with `requestSubmit()` and no submitter, so the dialog's `returnValue` doesn't say which button it was.  A native `<button value=agree>` would.  This is worth a look in button-base: it could pass a submitter, or set `returnValue`.
4. **No `TransitionComponent`.**  It's always the Fade.  MUI's Slide demo could be a `data-transition=slide` later.
5. `open`, `onClose`, `disableEscapeKeyDown` and the rest are as in tm-modal: the commands or `showModal()`, `cancel` and `close`, and `closedby`.

### The demo

[demo/dialog.html](../demo/dialog.html) follows MUI's Dialog demos:
- Alerts;
- Form dialogs, with a `tm-text-field`;
- Optional sizes, with a select and a checkbox that set the data attributes;
- Full-screen, with a `tm-app-bar`, its close `tm-icon-button` and save `tm-button` submitting the form;
- Responsive full-screen (`data-full-screen=md`);
- Scrolling long content.

One thing I got wrong first: I left out the page's `<be-hive>` element, so no element was defined.  The screenshots showed the buttons as plain text.

### Tests

1. **[tests/dialog.spec.mjs](../tests/dialog.spec.mjs), 13 tests.**  They cover:
   - the role, name and description, and the Paper;
   - each part's styles, and the actions' places;
   - closing by a `tm-button` submit, Escape and a click outside, with focus return;
   - focus moved in and trapped, and the page inert;
   - the fade both ways, with the backdrop, and the scroll lock;
   - reduced motion;
   - the form dialog;
   - each max width, full width or not, and a narrow viewport;
   - full screen, and responsive full screen either side of 900px;
   - `scroll=paper` with dividers;
   - theming, and axe with three dialogs open.
2. **An axe scan of the page with dialogs closed** in [tests/a11y.spec.mjs](../tests/a11y.spec.mjs).
3. **Chrome reports `justify-content: flex-end` as "flow-end"**, as in the list, so the tests check the buttons' positions instead.
4. **Results.**  The dialog tests passed 140/140, repeated 10 times.  The full suite has 384 passed and 16 skipped (the menu tests in the bundled Chromium, as before).

### Your call

1. **`returnValue`:** have button-base pass the `tm-button` as the submitter, so `<tm-button type=submit value=agree>` sets the dialog's `returnValue`?
2. **Focus:** give tm-button `delegatesFocus`, so `autofocus` on the host works, in a dialog and elsewhere?
3. **`scroll="body"`:** worth a wrapper element (`.tm-dialog-paper`) as an option, or leave it out?
4. **Slide:** add `data-transition=slide` for MUI's Transitions demo?
