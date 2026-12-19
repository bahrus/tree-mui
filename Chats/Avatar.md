# Avatar

## Bruce's Ask

Please now add support for the MUI Avatar component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

`<tm-avatar>` follows the same pattern as the other components.  There's no ARIA forwarding; axe found nothing, but see the contrast note below.

### Files

| File | What |
|---|---|
| [avatar/root.html](../avatar/root.html) | The template and CSS.  No `<?start>`/`<?end>` markers. |
| [avatar/el-maker.mjs](../avatar/el-maker.mjs) | Generates `avatar/el-maker.json` (`npm run build-avatar`). |
| [avatar/types.d.ts](../avatar/types.d.ts) | Props, parts and slots. |
| [demo/avatar.html](../demo/avatar.html) | MUI's demos: image, letter, sizes, icon, variants, fallbacks.  Plus theming. |
| [demo/media/person-1.svg](../demo/media/person-1.svg) (and 2, 3) | Simple portraits, so nothing needs the network. |
| [tests/avatar.spec.mjs](../tests/avatar.spec.mjs) | 12 tests. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | An `avatar` scan. |

README lists the element, the demo and the build script.

### What it supports

| MUI | tm-avatar |
|---|---|
| `src`, `srcSet`, `sizes`, `alt` | `src`, `srcset`, `sizes`, `alt` attributes and properties.  Forwarded to the inner `<img>`. |
| `variant` | `circular` (default), `rounded`, `square`. |
| `children` | The default slot: letters or an icon. |
| `sx={{ width, height, bgcolor }}` | Page CSS on the host: `tm-avatar { width: 56px; background-color: … }`.  The host is the box. |
| Fallbacks | The same order as MUI (below). |
| Theme | `--mui-palette-Avatar-defaultBg`, `--mui-palette-background-default`, `--mui-shape-borderRadius`. |

### What shows

As in MUI, the first that applies:

1. the image, while it hasn't failed;
2. the children;
3. the first letter of `alt`, when there was an image;
4. a person icon.

How:

1. All four layers are in the template.  CSS picks one.
2. Two classes on the root drive it:
   - `failed`, from the image's `error` event (removed by `load`, so a new src that works brings the image back);
   - `no-children`, from the slot's assigned *nodes* (letters are text, so elements alone won't do), on upgrade and on `slotchange`.
3. The host's `src` and `alt` attributes do the rest.
4. The el-maker config has 4 merges and 3 compacts:
   - capture the parts;
   - forward `src`/`srcset`/`sizes`/`alt` with ` :=`, so unset ones aren't `"null"`;
   - set the letter (`?.alt?.0`);
   - toggle `no-children`;
   - the `error`, `load` and `slotchange` compacts.

### Why the host is the box

1. MUI users size and color avatars with `sx`, on the root.
2. Here, the same CSS on `tm-avatar` just works, since page styles beat `:host` styles.
3. The root inside is `display: contents`.

### Checks

| Check | Result |
|---|---|
| avatar.spec.mjs | 12/12 |
| `--repeat-each 5` | 60/60 |
| Full suite | 157/157 |
| axe | No violations.  One "incomplete" (below). |
| Template | 3,780 bytes |
| el-maker.json, minified | 1,637 bytes, 4 merges |

The tests cover:

- the box (size, circle, MUI grey, white 1.25rem text, centered);
- image avatars filling the box, named by alt;
- page CSS sizing and coloring;
- letters and icons;
- the variants, as attributes and properties;
- the full fallback chain on broken images;
- a new src that loads, then one that fails;
- removing src;
- children added and removed later;
- srcset/sizes/alt forwarding, with no `"null"` attributes;
- decorative icons and a readable letter;
- theming.

### Contrast (axe can't see it)

1. MUI's default letter avatar is white on `#bdbdbd`.  That's about 1.9:1, well under 4.5:1.
2. axe doesn't flag it.  It skips one- and two-letter text as "too short to determine if it is actual text content", and reports it as incomplete.
3. It's MUI's own default, so I kept it, as with the text-field and alert colors.
4. The demo's colored avatars (deep orange, purple, green, pink) are what MUI's docs use.  They aren't all 4.5:1 either.

### Differences from MUI

1. **The first instance's `<script type=precede>` counts as a child**, as would whitespace-only text.  If that avatar's image failed, it would show blank instead of the letter or icon.  The check counts assigned nodes, and the declarative tools can't skip whitespace or scripts.
2. **A removed `src` leaves `src=""`** on the inner image (truth-sourcer gives removed attributes `''`).  Nothing is fetched and the image is hidden, so it's harmless.
3. **The grey background stays under a loaded image.**  MUI drops `colorDefault` when the image shows.  It only shows through transparent images.  Fixing it needs a host attribute (`:host(:has())` doesn't work in Chrome).
4. **No `imgProps`/`slotProps.img`.**  `::part(img)` covers styling.
5. **No AvatarGroup.**  Its `max`/`total` and the "+N" surplus need counting and hiding children.  Overlap and the white ring are CSS, so a basic group is possible.
6. **No Badge demo.**  It needs a Badge element first.

### Next steps (your call)

1. AvatarGroup: CSS-only overlap now, `max`/surplus later?
2. Drop the grey under loaded images via a host attribute (e.g. `img-shown`)?
3. Badge, then MUI's "with badge" demos.
