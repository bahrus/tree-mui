# Badge

## Bruce's Ask

Please now add support for the MUI Badge component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### What I added

| File | What |
|---|---|
| [badge/root.html](../badge/root.html) | The template.  No `<?start>`/`<?end>` markers. |
| [badge/el-maker.mjs](../badge/el-maker.mjs) → [el-maker.json](../badge/el-maker.json) | 6 merges.  No compacts. |
| [badge/types.d.ts](../badge/types.d.ts) | The public API. |
| [demo/badge.html](../demo/badge.html) | MUI's demos: basic, color, visibility, max, dot, overlap, alignment, accessibility.  Plus theming. |
| [tests/badge.spec.mjs](../tests/badge.spec.mjs) | 11 tests. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | An axe scan of the demo. |
| package.json, README.md | `build-badge`, the components table row, the demo URL. |

### MUI to tm-badge

| MUI | tm-badge |
|---|---|
| `badgeContent` | `badge-content` attribute, or `badgeContent` property. |
| `max` (99) | `max`.  A number over max shows as `max+`. |
| `showZero` | `show-zero`. |
| `invisible` | `invisible`. |
| `variant` (`standard`, `dot`) | `variant`. |
| `color` (`default`, palette colors) | `color`.  `default` has no background, as in MUI. |
| `overlap` (`rectangular`, `circular`) | `overlap`. |
| `anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}` | `anchor-origin="bottom left"`.  One string, not an object. |
| `children` | The default slot. |
| Theme | `--mui-palette-{color}-main` and `-contrastText`. |

### How "max+" works without code

1. MUI shows `max+` when `badgeContent > max`.  The declarative tools have no comparisons.
2. So the template has a hidden `<input type=number>`.  The config gives it the content as its `value`, and `max` as its `max`.
3. The input's `:out-of-range` does the comparing.  The CSS uses it:
   - `.count:out-of-range ~ .badge .content` is hidden;
   - `.count:out-of-range ~ .badge .max` shows.
4. Text that isn't a number ("new") sanitizes to an empty value, which is never out of range.  So it shows as it is, as in MUI.
5. Changing `max` at run time updates it at once.
6. The input is `display: none`, `tabindex=-1` and `aria-hidden`.  A test checks that there's no spinbutton in the accessibility tree.
7. The `+` is text in the template, not CSS `content`.  So it's part of what's read out ("999+").

### When the badge hides

As in MUI, the badge hides (scales to 0) when:

1. `invisible` is set;
2. the content is `0`, unless `show-zero`;
3. there's no content, unless it's a dot.

These are attribute selectors on the host, e.g. `:host([badge-content="0"]:not([show-zero]))`.

The transitions are MUI's: grow over 225ms, shrink over 195ms.  I reused the Backdrop fix:

- showing, `visibility` switches at once;
- hiding, it waits until the shrink ends, then goes hidden.

This is one improvement on MUI.  MUI leaves a hidden badge in the accessibility tree, so a hidden "0" can still be read out.  Here it isn't.

### Dashed attributes

1. truth-sourcer only reflects attributes whose name is the property name.  Its README says there's no dash support.
2. So `badge-content` and `anchor-origin` are reflected by merges with ` :=`, and `show-zero` with `toggleAttribute`.  Setting the property updates the attribute, which the CSS keys off.
3. **The other way only works at upgrade.**  Changing `badge-content` with `setAttribute` later doesn't update the property or the badge.  Use the property: `badge.badgeContent = 5`.
4. AppBar's `disable-gutters` and the other dashed attributes have the same limit.

### Accessibility

1. MUI's advice is to name the thing the badge is on in full, since the badge content can't be relied on to be announced.  The demo does this: `<tm-icon-button aria-label="more than 99 notifications">`.
2. I added no ARIA to the badge itself.  MUI adds none either.
3. axe: no violations.  "Incomplete":
   - the default-color "4", too short for axe to judge (black on white, so fine);
   - the demo's own −/+ buttons, whose names are "reduce"/"increase".

### Checks

| Check | Result |
|---|---|
| badge.spec.mjs | 11/11 |
| `--repeat-each 20 --workers 8` | 220/220 |
| Full suite | 180/180 |
| Full suite, `--repeat-each 3` | 540/540 |
| axe | No violations. |
| Template | 7,294 bytes |
| el-maker.json, minified | 1,938 bytes, 6 merges |

The tests cover:

- the badge's size, shape, type and corner position;
- colors, including `default` with no background;
- max: 99, 99+, 999+, text, and `max` changing at run time;
- the demo counter, through 0 and past max;
- hiding for 0, `show-zero`, no content and `invisible`, both ways;
- the scale transitions and their timing;
- dot;
- circular overlap;
- all four anchor corners, and `anchorOrigin` as a property;
- the button's full name, and the hidden input staying hidden;
- theming.

I also checked a screenshot of the whole demo.

### Differences from MUI

1. **`badgeContent` is text.**  MUI takes any node.  A `badge-content` slot is possible, but the hiding rules key off the attribute, so a slot would need its own rules.
2. **`anchorOrigin` is a string** (`"bottom left"`), not an object.  Easier to write as an attribute.
3. **Dashed attributes are read at upgrade**, as above.
4. **No exit "freeze".**  MUI keeps the old content showing while the badge shrinks.  Here it changes at once (e.g. to 0) as it shrinks.
5. **No `components`/`slotProps`.**  `::part(badge)` covers styling.
6. **A badge on its own** (no children) sits on a 0-size box, as in MUI.

### Next steps (your call)

1. Is `anchor-origin="bottom left"` OK, or should it be two attributes, `anchor-vertical` and `anchor-horizontal`?
2. A `badge-content` slot, for icons in the badge?
3. Live dashed attributes would help every component.  Is that something for truth-sourcer, maybe by mapping `badge-content` to `badgeContent`?
4. Avatar with badge (MUI's "online" dot), now that both exist.
