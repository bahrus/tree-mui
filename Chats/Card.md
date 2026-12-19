# Card

## Bruce's Ask

Please now add support for the MUI Card component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

`<tm-card>` follows the same pattern as the other components. axe found nothing, so there's no ARIA forwarding.

### Files

| File | What |
|---|---|
| [card/root.html](../card/root.html) | The template and CSS.  No `<?start>`/`<?end>` markers. |
| [card/el-maker.mjs](../card/el-maker.mjs) | Generates `card/el-maker.json` (`npm run build-card`). |
| [card/types.d.ts](../card/types.d.ts) | Props, parts and slots. |
| [demo/card.html](../demo/card.html) | MUI's demos: basic, outlined, complex, media.  Plus raised, square and theming. |
| [demo/media/](../demo/media/) | Two simple SVG pictures, so the demo and tests need no network. |
| [tests/card.spec.mjs](../tests/card.spec.mjs) | 10 tests. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | A `card` scan. |

README lists the element, the demo and the build script.

### What it supports

MUI builds a card from sub-components.  tm-card has one slot per sub-component part, in MUI's usual order.

| MUI | tm-card |
|---|---|
| `Card` | The host.  Paper, elevation 1, overflow hidden. |
| `raised` | `raised` attribute and property.  Elevation 8. |
| `variant="outlined"` | `variant` attribute and property. |
| `square` | `square` (from Paper). |
| `CardHeader` `avatar` | `slot=avatar`. |
| `CardHeader` `title` | `slot=title`.  h5, or body2 with an avatar, as in MUI. |
| `CardHeader` `subheader` | `slot=subheader`.  Secondary color. |
| `CardHeader` `action` | `slot=header-action`. |
| `CardMedia` | `slot=media`.  An `<img>` (object-fit cover), or an element with a background image (MUI's `image` prop).  You set the height. |
| `CardContent` | The default slot.  16px padding, 24px at the bottom when there are no actions. |
| `CardActions` | `slot=actions`.  8px padding, 8px between items. |
| `CardActions` `disableSpacing` | `disable-spacing` attribute, `disableSpacing` property. |
| Theme | `--mui-palette-background-paper`, `--mui-palette-divider`, `--mui-shape-borderRadius`, `--mui-shadows-1`/`8`. |

### Empty sections

MUI renders only the sub-components you use.  So a section with nothing slotted must take no room.

1. I tried pure CSS first.  Neither works in Chrome 160:
   - `:has-slotted`, which Chrome doesn't support yet;
   - `:host(:has(> [slot=media]))`, which matched nothing.
2. So the el-maker config marks each slot with no element in it `empty`.  The CSS hides that section, e.g. `.media:has(slot.empty)`.
3. One compact listens for `slotchange` on the root.  It bubbles, so one listener covers all seven slots.
4. One merge toggles `empty` on all seven slots, on upgrade and on each slotchange.  It's generated with `Object.fromEntries` in el-maker.mjs.
5. Without script, nothing is marked empty.  So everything shows, and content is never hidden.  Empty sections show only their padding.
6. When Chrome ships `:has-slotted`, this can become pure CSS.  The accordion's and alert's `filled` class could go the same way.

### Checks

| Check | Result |
|---|---|
| card.spec.mjs | 10/10 |
| card tests + scan, `--repeat-each 5` | 55/55 |
| Full suite | 118/118 |
| axe | No violations. |
| Template | 5,987 bytes |
| el-maker.json, minified | 2,372 bytes, 3 merges, 1 compact |

The tests cover:

- the Paper look;
- which sections show for each demo card, including a media-only card that is exactly its image;
- a section appearing and going when a title is added and removed later;
- content padding;
- the header layout (avatar gap, action position, title size with and without an avatar);
- media width, height and fit, for an image and a background;
- action spacing and `disable-spacing`;
- outlined, raised and square, as attributes and properties;
- theming;
- named buttons and the image.

### Differences from MUI

1. The order is fixed: header, media, content, actions.  MUI lets you put CardMedia anywhere, e.g. after the content.
2. Text in the default slot must be in an element.  The emptiness check counts elements, so bare text would be hidden once script runs.  MUI users wrap text in Typography anyway.
3. No CardActionArea.  It wraps content in a button, which would mean a different element per mode, or ARIA plus keyboard handling.  A follow-up, if you want it.
4. No "UI controls" demo (media beside the content).  `::part(root)` with `display: flex` gets close, but the sections aren't grouped for it.
5. The complex demo has no expand/collapse.  MUI uses Collapse, which tree-mui doesn't have.  A `<tm-accordion>` or a `<details>` in the content could stand in.
6. No Typography or Avatar elements yet.  The demo uses page CSS classes for the text styles and a styled span for the avatar.

### Next steps (your call)

1. CardActionArea: worth it?  Possible approaches:
   - an `href` that makes the area a link;
   - an `action-area` attribute that makes it a button.
2. Should the media slot be allowed after the content (e.g. `media-position=bottom`)?
3. `tm-avatar` and `tm-typography` would round out the demos.
4. Switch to `:has-slotted` once Chrome supports it.  That would drop the merge and the compact.
