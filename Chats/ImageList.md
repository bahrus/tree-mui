# ImageList

## Bruce's Ask

Please now add support for the MUI ImageList component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### Short answer

Three elements, as MUI has three components:

```html
<tm-image-list cols=3 row-height=164>
    <tm-image-list-item>
        <img src="breakfast.jpg" alt="Breakfast">
        <tm-image-list-item-bar>
            <span slot=title>Breakfast</span>
            <span slot=subtitle>@bkristastucchio</span>
            <tm-icon-button slot=action-icon aria-label="info about Breakfast">…</tm-icon-button>
        </tm-image-list-item-bar>
    </tm-image-list-item>
</tm-image-list>
```

The layout is all CSS, from the hosts' attributes, with typed `attr()`.  The configs only give the list and items their roles, reflect properties to attributes, and mark the title bar's empty slots.

### Files

| File | What |
|---|---|
| [image-list/](../image-list/) | `<tm-image-list>`: the grid (or columns, for masonry) |
| [image-list-item/](../image-list-item/) | `<tm-image-list-item>`: spans, height, and the `<img>` |
| [image-list-item-bar/](../image-list-item-bar/) | `<tm-image-list-item-bar>`: the title bar |
| [demo/image-list.html](../demo/image-list.html) | MUI's 8 demos: standard, quilted, woven, masonry, title bars, below (standard and masonry), custom |
| [demo/media/image-list/](../demo/media/image-list/) | Stand-in photos (SVG gradients), so the demo and tests don't need the network |
| [tests/image-list.spec.mjs](../tests/image-list.spec.mjs) | 10 tests, plus an axe scan in [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) |

`npm run build-image-list` builds all three configs.  README has a row and the demo URL.

### Attributes

| Element | Attribute | Values | MUI default |
|---|---|---|---|
| tm-image-list | `cols` | a number | 2 |
| | `gap` | px | 4 |
| | `row-height` | px, or auto | auto |
| | `variant` | standard, quilted, woven, masonry | standard |
| tm-image-list-item | `cols`, `rows` | spans | 1 |
| tm-image-list-item-bar | `position` | bottom, top, below | bottom |
| | `action-position` | left, right | right |
| | slots | `title`, `subtitle`, `action-icon` | |

### How it works

1. **The list** is `display: grid; grid-template-columns: repeat(attr(cols), 1fr); gap: attr(gap px)`.  Masonry is `column-count` and `column-gap` instead.  These are MUI's inline styles.
2. **MUI's React context** (rowHeight, gap, variant to the items) is custom properties here.  The list sets `--_tm-image-list-gap` and `--_tm-image-list-row-height` from its attributes, and the items inherit them.
3. **An item's height** is MUI's `rowHeight * rows + gap * (rows - 1)`, in `calc()`.  With no `row-height`, the calc is invalid, so the height is auto, as in MUI.
4. **Spans** are `grid-column-end: span attr(cols)` and the same for rows.
5. **The variant's rules for items** (a flex column for standard, 70% height on every other woven item, gap and `break-inside` for masonry) are in the list's stylesheet, on `::slotted(tm-image-list-item)`.  The list knows its variant; the item doesn't.  The list's rules win over the item's own `:host` rules, as an outer shadow tree's do.
6. **The `<img>`** gets MUI's `MuiImageListItem-img` styles through `::slotted(img)`: `object-fit: cover`, full width, and auto height in standard (100% otherwise).
7. **The title bar** has MUI's colors, padding and type sizes.  The subtitle and action icon hide when their slot is empty.  With an action icon, the title loses its padding on that side, as in MUI.  Empty is a class on the slot, set on slotchange (as in tm-card), because `:host(:has(...))` doesn't work in Chrome.  I checked.

### Found along the way

1. **The `<script type=precede>` took a grid cell.**  The list's first rule was `::slotted(*) { display: flex }`, which matched the script too.  So the rules now name `tm-image-list-item`.  A test checks that the first item is at 0,0.
2. **MUI's demos crop on the image server.**  The standard demo asks for 164×164 and the custom one for 250×200.  With uncropped photos, standard's auto image height overflows the fixed rows, in MUI too.  So the stand-ins come in three shapes: their own, square and 5:4.  Each demo uses the shape MUI asks for.
3. **axe: scrolling regions must be reachable by keyboard.**  Each 450px demo list scrolls, and has nothing focusable in it.  MUI's demos have the same problem.  I didn't make the component add `tabindex`: whether a list scrolls is the page's choice.  The demo adds `tabindex=0` and an `aria-label` to each scrolling list (and `role=region` to the masonry scroll boxes), and says why.

### Checked

1. Every demo against MUI's numbers: column widths, gaps, spans (Breakfast in quilted is 248×246, that is 121 × 2 + 4), woven's 70% centered, masonry's columns, and the bars' positions and padding.
2. Screenshots look like MUI's demos.
3. Full suite: 311 passed.  Image list tests and scan, 10 times each: 110/110.

### Limits

1. **Numbers arrive as strings at first.**  `list.cols` is `"3"` after upgrade, and becomes a number once set.  truth-sourcer can't infer the type during the upgrade (its README says so).  The CSS reads the attributes, so the layout doesn't care.
2. **Dashed attributes don't update their properties** (`row-height`, `action-position`), as with tm-icon.  Setting them still relayouts.
3. **Items must be `<tm-image-list-item>`s**, and the image a direct `<img>` child, as in MUI (which styles only `img` children).
4. **No `component` prop.**  The roles stand in for `<ul>` and `<li>`.
5. **Nested lists** would inherit the outer list's row height, if the inner one sets none.  MUI's context has the same scope, more or less.  I didn't test it.

### Not yet

1. **SSR.**  The items need the list's grid before they're defined.  A before-defined.css with the same rules on `:not(:defined)` would cover most of it.
2. **ListSubheader.**  The title bar demo's "December" is a styled `<div>`, not a component.
