# Breadcrumbs

## Bruce's Ask

Please now add support for the MUI Breadcrumbs component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### What I added

| File | What |
|---|---|
| [breadcrumbs/root.html](../breadcrumbs/root.html) | The template.  No `<?start>`/`<?end>` markers. |
| [breadcrumbs/el-maker.mjs](../breadcrumbs/el-maker.mjs) → [el-maker.json](../breadcrumbs/el-maker.json) | 6 merges, 2 compacts. |
| [breadcrumbs/types.d.ts](../breadcrumbs/types.d.ts) | The public API. |
| [demo/breadcrumbs.html](../demo/breadcrumbs.html) | MUI's demos: basic, active last, custom separators, with icons, collapsed.  Plus 2-and-2 collapsing and theming. |
| [tests/breadcrumbs.spec.mjs](../tests/breadcrumbs.spec.mjs) | 10 tests. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | An axe scan of the demo. |
| package.json, README.md | `build-breadcrumbs`, the components table row, the demo URL. |

### MUI to tm-breadcrumbs

```html
<tm-breadcrumbs aria-label=breadcrumb>
    <a href="/">MUI</a>
    <a href="/core">Core</a>
    <span aria-current=page>Breadcrumbs</span>
</tm-breadcrumbs>
```

| MUI | tm-breadcrumbs |
|---|---|
| `aria-label` (on the nav) | `aria-label` on the host, forwarded to the inner `<nav>`. |
| `<Link underline="hover" color="inherit">` | A plain `<a>`.  These are the default styles for slotted links. |
| `<Typography color="text.primary">` (current page) | Any element with `aria-current=page`. |
| `separator="›"` or an icon | CSS: `--tm-breadcrumbs-separator: "›"` or `url(…)`. |
| `maxItems` (8) | `max-items`. |
| `itemsBeforeCollapse`, `itemsAfterCollapse` (1) | `items-before-collapse`, `items-after-collapse`, 0 to 3. |
| `expandText` ("Show path") | `expand-text`. |
| Theme | `--mui-palette-text-secondary`, `-text-primary`, `-grey-100/200/700`. |

### How it works

1. **One slot for all the breadcrumbs**, in a wrapping flex row.  MUI wraps each child in an `<li>`.  Here a slot per child would need the config to name slots by position.  manageTemplateList doesn't expose an index, and templateMaker can't make a manual-slot shadow root.
2. **Separators are `::slotted(…)::before`**, positioned absolutely in the gap to the left of each child but the first.  Because of that:
   - they're not part of the link: no underline, and `pointer-events: none`, so a click there hits nothing;
   - their alt text is empty (`content: "/" / ""`), so they're not read, and the links' names stay "Core", not "/ Core";
   - the glyph sits centered in a box, `--tm-breadcrumbs-separator-width` (0.5em), with MUI's 8px either side.  CSS can't measure the glyph, so the gap is 24px, against MUI's 8 + glyph + 8 (about 20px for "/").
3. **Collapsing reuses tm-badge's trick.**  A hidden number input holds the child count, with `max-items` as its max.  `:out-of-range` does the comparing.  The CSS then:
   - hides the middle children, via `:nth-child(n+B+1 of :not(script)):nth-last-child(n+A+1)`, with rules generated for B and A from 0 to 3;
   - shows the "…" button and moves it between them with flex `order`;
   - uses `reading-flow: flex-visual`, so Tab goes Home → "…" → Belts, in visual order.
4. **The "…" button** expands the path for good, and moves the focus to the first breadcrumb, as in MUI.
5. **`of :not(script)`** keeps the first instance's precede script out of the position counts.

### Accessibility

1. A named `nav` landmark with links, and the current page marked `aria-current=page` by the page.  The same as MUI's, except for the list (below).
2. **No list semantics.**  MUI's `<ol>`/`<li>` makes screen readers say "list, 3 items".  One slot can't give that.  The ARIA breadcrumb pattern suggests a list but doesn't need one.
3. **Reading order when collapsed.**  `reading-flow` fixes the Tab order, but Chrome's accessibility tree keeps DOM order: Home, Belts, "Show path".  So a screen reader in browse mode reads the button last.  I checked this in the full AX tree over CDP.
4. axe: no violations, after one demo fix.  The demo has nine breadcrumb trails, so I named each apart (`landmark-unique`).  A real page has one.

### Checks

| Check | Result |
|---|---|
| breadcrumbs.spec.mjs | 10/10 |
| `--repeat-each 30 --workers 8` | 300/300 |
| Full suite | 202/202 |
| axe | No violations. |
| Template | 10,667 bytes (16 generated collapse rules) |
| el-maker.json, minified | 2,027 bytes, 6 merges, 2 compacts |

The tests cover:

- the landmark and its name, including a later `aria-label` change;
- the type and colors, hover underline, and `aria-current` in text.primary;
- separators: where they are, the gap, and that they're not clickable, underlined or read;
- custom separators: text and an image;
- MUI's collapsed demo: the button between, its look, a separator either side;
- the Tab order through a collapsed trail;
- expanding by click and by keyboard, and the focus move;
- items before and after collapse, as attributes and properties, including 0;
- `maxItems` changes, and children added later;
- theming.

I also checked a screenshot of the whole demo.

### Differences from MUI

1. **No `<ol>`/`<li>`**, and **the reading order when collapsed**, as above.
2. **The separator is CSS**, not a `separator` attribute.  `content` can't read the host's attributes, and the config can't build a quoted CSS string.
3. **Collapse counts are 0 to 3.**  Each pair needs its own rule.
4. **Children must be elements.**  A bare text node can't take a separator or styles.
5. **The first instance's precede script is counted** in the child count, so that trail collapses one child early.  The demo's first trail is short.  Also, expanding focuses the first child, which there is the script, so the focus wouldn't move there.
6. **Dashed attributes are read at upgrade**, as in the other components.  Change them later through the properties.
7. **No CollapsedIcon slot.**  `::part(collapsed)` covers styling.

### Next steps (your call)

1. Is losing the list semantics acceptable?  The alternative is asking pages to write the `<ol>`/`<li>` themselves, which the shadow DOM then can't style past the `<ol>`.
2. A way for el-maker to make manual-slot shadow roots (`shadowrootslotassignment`)?  `slot.assign()` per child would give both the `<li>` wrappers and the right reading order.
3. A `separator` attribute, if the config could write a CSS custom property with quotes.
4. The chat file is named `Bredcrumbs.md`.  Rename it to `Breadcrumbs.md`?
