# Chip

## Bruce's Ask

Please now add support for the MUI Chip component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### What I added or changed

| File | What |
|---|---|
| [chip/root.html](../chip/root.html) | The template.  No `<?start>`/`<?end>` markers. |
| [chip/el-maker.mjs](../chip/el-maker.mjs) → [el-maker.json](../chip/el-maker.json) | 8 merges, 3 compacts. |
| [chip/types.d.ts](../chip/types.d.ts) | The public API. |
| [demo/chip.html](../demo/chip.html) | MUI's demos: basic, actions, clickable and deletable, clickable link, custom delete icon, adornments, color, sizes, chip array.  Plus disabled chips. |
| [tests/chip.spec.mjs](../tests/chip.spec.mjs) | 9 tests. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | An axe scan of the demo.  No known violations. |
| package.json, README.md | `build-chip`, the components table row, the demo URL. |

### MUI to tm-chip

```html
<!-- MUI: <Chip label="Deletable" onClick={handleClick} onDelete={handleDelete} /> -->
<tm-chip label=Deletable clickable deletable></tm-chip>
```

| MUI | tm-chip |
|---|---|
| `label` | The children (rich content works), or the `label` attribute.  The attribute wins when both are there. |
| `variant` (`filled`, `outlined`) | The same.  Default `filled`. |
| `color`, `size` | The same.  MUI's theme CSS variables reach into the shadow root. |
| `onClick` | The `clickable` attribute, plus a normal `click` listener.  MUI makes a chip clickable when it has `onClick`.  HTML can't see a listener, so it's an attribute. |
| `onDelete` | The `deletable` attribute, plus a `delete` listener.  Same reason. |
| `component="a"` with `href` | `href`, with `target` and `rel`.  The chip becomes a real link. |
| `avatar` | `slot=avatar`.  tm-avatar works, at MUI's 24px (18px small). |
| `icon` | `slot=icon`. |
| `deleteIcon` | `slot=delete-icon`. |
| `disabled` | The same. |
| (none) | `delete-label`: the delete button's word.  Default "Delete".  See point 4 below. |

### How it works

1. **Three containers, one shown.**  The shadow root has a `<span>`, a `<button>` and an `<a>`.  A merge moves the content into one of them:
   - `href` set: the link;
   - `clickable` set: the button;
   - neither: the span.
   
   So the role is native.  Enter and Space on the button, Enter on the link, all come from the browser.  Changing `clickable` or `href` later moves the content again.  The CSS shows only the container that isn't empty.
2. **The delete button is a real button**, after the content.  A click on it fires `delete`, and doesn't reach the chip's `click`: the `+=` binding has `stopPropagation`.
3. **Backspace and Delete** on the focused chip fire `delete` too, as in MUI.  Only when `deletable` is set.
4. **Names for screen readers.**  The delete button is named "Delete" plus the chip's label, e.g. "Delete jQuery".  It uses `aria-labelledby` on two shadow elements, so it follows the label.  The custom delete icon demo uses `delete-label=Done`.
5. **The `delete` event** comes from a compact: the click or key sets `deleteRequestedAt`, and `when_deleteRequestedAt_changes_dispatch` fires `delete`.  The page decides what to do.  The chip array demo removes the `<li>`.
6. **aria-label** on the host is forwarded to the button or link only.  A static chip is a span, and a span with `aria-label` is not reliably announced.  So I left it there: "first do no harm".
7. **Disabled**: the button and delete button get `disabled`.  The link gets `aria-disabled=true` and `tabindex=-1`.  The host gets `pointer-events: none`, so clicks pass through, as in MUI.

### Differences from MUI

| What | MUI | tm-chip | Why |
|---|---|---|---|
| Delete button focus | Not focusable.  Backspace on the chip deletes. | Focusable.  A second tab stop. | A mouse-only target is hard for keyboard and screen reader users to discover.  Backspace works too. |
| `delete` event | A callback, run at once. | A non-bubbling event on the host, a moment later. | Compacts are async.  Listen on the chip itself. |
| Ripple | Yes, on clickable chips. | No. | Hover, focus and press colors only.  I can add one, as tm-checkbox has. |
| Escape | Blurs the chip. | Nothing. | Easy to add if you want it. |
| Static chip `aria-label` | Passed to the div. | Not forwarded. | See point 6. |

### Tests

1. The look: heights (32px, 24px), radius, colors, paddings, outlined border, a page theme.
2. The roles: span, button, link, and the accessible names.
3. Moving the content when `clickable` or `href` changes.
4. Click by mouse, Enter, Space.  Hover, focus and press colors.
5. Delete by the button (no `click`), Backspace, Delete, and the button by keyboard.  Nothing when not deletable, or for other keys.
6. The chip array.
7. Disabled, and enabled again.
8. Avatar and icon sizes and placement.  The custom delete icon.
9. `aria-label` forwarding, and the label attribute winning.

| Run | Result |
|---|---|
| tests/chip.spec.mjs | 9/9 |
| Repeated 25 times, 8 workers | 225/225 |
| Full suite | 242/242 (232 before, plus 10) |

### Not yet

1. **SSR.**  A chip is mostly static, so the card approach (`before-defined.css`) would fit.  I can add it if you like.
2. **Contrast.**  The demo uses MUI's default, primary and success colors, and axe passes.  MUI's filled `info` and `warning` (white on #0288d1, #ed6c02) fall below 4.5:1.  If they're used, they'd go on the known list.
