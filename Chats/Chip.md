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

## Bruce's Response I

Please add support for SSR. 


## Claude's Implementation Notes II

### What I added or changed

| File | What |
|---|---|
| [chip/before-defined.css](../chip/before-defined.css) | Lays out the chip's light DOM like the real chip, until it is defined. |
| [avatar/before-defined.css](../avatar/before-defined.css) | The same for tm-avatar: the circle and its letter.  The chip demo needs it. |
| [demo/chip-ssr.html](../demo/chip-ssr.html) | The chip demo, plus the two files, each in a `<style be-gone-when-defined>`. |
| [tests/chip-ssr.spec.mjs](../tests/chip-ssr.spec.mjs) | 3 tests. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | An axe scan of the new demo.  No known violations. |
| [docs/SSR.md](../docs/SSR.md) | The chip as a second example, one new tip, two known limitations. |
| README.md | The components table row, the demo URL. |

### How it works

It's the card approach: no stand-ins, nothing sent twice.  A chip is mostly light DOM already.  Four things weren't:

| Missing before definition | What the CSS does |
|---|---|
| The label's padding.  The text is a bare text node, with no box to pad. | The host gets the padding.  The avatar, icon and delete icon take it back with their margins: the real margin, less (or plus) the padding. |
| The `label` attribute's text (the chip array). | `::before { content: attr(label) }`. |
| The default delete icon. | `::after`, with MUI's CancelIcon path as a mask.  Only when `deletable`, and no `delete-icon` child. |
| The order of the parts. | `order`: avatar and icon first, delete icon last, as the slots do. |

The first chip gets its shadow root from imp-h early.  Its precede script then becomes `cede`, and the rules let go of it, as for the card.

### tm-avatar

The chip demo has avatars, so tm-avatar needed a file too.  Two details:

1. **The image can't show** until tm-avatar is defined.  It's in the shadow DOM, and CSS can't turn the `src` attribute into an image.  Until then it's a gray circle of the same size.  No shift.
2. **In a chip's avatar slot, the chip sets the size and color.**  So the avatar file leaves those alone for `[slot=avatar]`.  Otherwise its page CSS would beat the chip's `::slotted` rules, once the chip is defined but the avatar isn't.

### Tests

| Test | What |
|---|---|
| Before and after | Nothing defined: the chips look right (colors, radius, border, opacity, the label attribute, the delete icon).  Then every chip, every child and the text of every chip are at the same pixel after definition.  The styles are gone. |
| The delete icon | `::after` has no box of its own.  So its position comes from the host's edge, padding and margin.  It matches the real delete button's, to the pixel. |
| In between | tm-chip's config held back: the first chip has its shadow root, the others still use the light DOM rules.  tm-avatar's style is gone, tm-chip's stays.  An avatar in a chip keeps its 24px meanwhile. |

| Run | Result |
|---|---|
| tests/chip-ssr.spec.mjs and the two chip axe scans, repeated 20 times, 8 workers | 100/100 |
| Full suite | 246/246 (242 before, plus 4) |

I also compared screenshots before and after definition.  They're the same, except the two avatar images appearing.

### Limitations

1. **Before definition, a chip only looks like a chip.**  It isn't a button or a link yet, and its delete icon isn't a button.  The card's buttons are the same.  For a chip that must work without JavaScript, the server could render a real `<a>` or `<button>` around it.  I didn't, since it would be sent twice.
2. **Both a `label` attribute and children text**: the real chip shows only the attribute.  The CSS shows both.  Rare, so I left it as an assumption in the file.
3. **Avatar and icon together** in one chip aren't handled.  MUI doesn't show both either.
4. **A colored chip with an avatar**, once the chip is defined but the avatar isn't, shows the avatar's gray instead of the chip's dark color.  Only for that moment.

### One mistake of mine, no harm done

While editing docs/SSR.md, I put text with backticks in a double-quoted shell command.  Bash ran them as commands.  One was `label`, which on Windows is the volume-label command.  It showed drive C's label and prompted for a new one.  With no input, it changed nothing: I checked, and the label is still "OS".  No file was changed by that command.  I made the edits again from a script file.
