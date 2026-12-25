# Grid

## Bruce's Ask

You mentioned that [Grid might provide little value-add over just css](./Box.md#what-might-help-your-call)?

I so, please now add support for the MUI Grid component equivalent, and provide implementation notes below.
## Claude's Implementation Notes I

### Short answer

In Box.md I said "Grid is plain CSS grid".  That undersold it.  MUI's Grid (v2) is flexbox plus some column math: an item's width subtracts its share of the gaps, and a nested container is sized by its parent's columns and spacing while it sets its own.  That math is the value-add, and it's fiddly to get right by hand.

But it still needs no script.  So tm-grid is a stylesheet, not a component: [grid/grid.css](../grid/grid.css).  `<tm-grid>` is never defined.  No shadow root, no el-maker, no SSR work.

```html
<link rel=stylesheet href="grid/grid.css">
<tm-grid container spacing=2>
    <tm-grid size=12 size-md=6>…</tm-grid>
    <tm-grid size=12 size-md=6>…</tm-grid>
</tm-grid>
```

### Files

| File | What |
|---|---|
| [grid/build.mjs](../grid/build.mjs) | Writes grid.css.  `npm run build-grid` |
| [grid/grid.css](../grid/grid.css) | Generated: don't edit |
| [demo/grid.html](../demo/grid.html) | MUI's doc demos: basic, breakpoints, spacing, row and column spacing, responsive values, auto-layout, variable width, nested, columns, offset, direction, nowrap, theme spacing |
| [tests/grid.spec.mjs](../tests/grid.spec.mjs) | 12 tests, plus an axe scan in [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) |

README has a row, the demo URL and the build script.

### Attributes

MUI's props, with a breakpoint suffix for responsive values (`size-md=6` for `size={{ md: 6 }}`).

| Attribute | Values | MUI default |
|---|---|---|
| `container` | boolean | |
| `columns`, `columns-{sm,md,lg,xl}` | 1 to 24 | 12 |
| `spacing`, `row-spacing`, `column-spacing` (and suffixes) | 0 to 12, in steps of 0.5, times `--mui-spacing` (8px) | 0; row and column default to `spacing` |
| `direction` (and suffixes) | row, row-reverse, column, column-reverse | row |
| `wrap` | nowrap, wrap-reverse | wrap |
| `size` (and suffixes) | a number, `auto` or `grow` | |
| `offset` (and suffixes) | a number, or `auto` | |

Breakpoints are MUI's: sm 600px, md 900px, lg 1200px, xl 1536px, all min-width.

### How it works

1. A container is `display: flex; flex-wrap: wrap; gap: var(--Grid-rowSpacing) var(--Grid-columnSpacing)`.  Those are MUI's own variable names.
2. It passes `--Grid-parent-columns`, `--Grid-parent-rowSpacing` and `--Grid-parent-columnSpacing` to its children, as MUI does.
3. An item's width is MUI's formula, reading its own attribute with typed `attr()`:
   - `--_size: attr(size-md type(<number>))`;
   - `width: calc(100% * size / columns - (columns - size) * (columnSpacing / columns))`.
4. Offset is `margin-left: calc(100% * offset / columns + columnSpacing * offset / columns)`.
5. `grow` and `auto` are MUI's: flex-grow 1 with basis 0, or a content width that doesn't shrink.
6. A nested container keeps its parent's spacing and has 12 columns, unless it says otherwise.  The top-level container has spacing 0.

### Why 1,297 rules

Size and offset use typed `attr()`: one rule per breakpoint.  Columns and spacing can't.  A nested container is both an item (sized by the parent's values) and a container (setting its own).  CSS can't read an inherited variable on the element that also sets it.  So each container hands its values to its children as literal values: one rule per value, per breakpoint.

That's why columns stop at 24 and spacing at 12 in steps of 0.5.  build.mjs has the lists if you need more.  The file is 175 KB, but 9 KB gzipped.

### Checked

1. Widths, offsets and gaps match MUI's formulas at 500, 700, 1000 and 1300px wide, including inside media queries.
2. A bug the probe found: the top-level "spacing 0" default outranked `row-spacing` on specificity.  It's in `:where()` now, and a test covers it.
3. Full suite: 291 passed.  Grid tests and scan, 10 times each: 130/130.

### Limits

1. No `component` prop.  The rules select `tm-grid`, so other elements (a `<ul>`, say) don't get them.
2. Typed `attr()` is Chrome 133+.  Elsewhere, sizes and offsets are ignored and items stack.  The rest (flex, gaps, columns) works.
3. Spacing as a string (`spacing="2rem"`) isn't supported.  Use a theme unit, or set `--Grid-columnSpacing` and `--Grid-rowSpacing` yourself (children need the `--Grid-parent-*` ones too).
4. No custom breakpoints.  They're fixed in build.mjs.

### Your call

Classes instead of (or as well as) the element?  `<div class=grid container>` reads less like a component that never arrives.
