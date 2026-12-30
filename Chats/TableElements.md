# Table Elements

## Bruce's Ask

Please now add support for the MUI Table Elements component equivalent, and provide implementation notes below.

I suspect this may include things like TableContainer, TableCell, TablePagination, TableSortLabel and possibly others.

## Claude's Implementation Notes I

### One stylesheet, over the native table elements

Every MUI Table component renders a native element: Table is a `<table>`, TableHead a `<thead>`, TableRow a `<tr>`, TableCell a `<td>` or `<th>`.  None of them has behavior; MUI's sorting and paging are the app's job (`onRequestSort`, `onPageChange`).  So they follow the README's rule for CSS-only components: classes, `data-` attributes, `@layer tm`, no script.  They're one stylesheet, [table/table.css](../table/table.css), as Dialog's parts are.

Only the outer pieces need a class.  The sections, rows and cells inside a `tm-table` are styled as they are:

```html
<div class="tm-table-container tm-paper">
  <table class=tm-table data-size=small aria-label="a dense table">
    <thead><tr><th scope=col>Dessert</th><th scope=col data-align=right>Calories</th></tr></thead>
    <tbody><tr data-hover><th scope=row>Cupcake</th><td data-align=right>305</td></tr></tbody>
  </table>
</div>
```

| MUI | Here |
|---|---|
| TableContainer | `class=tm-table-container` (`width: 100%; overflow-x: auto`), with `tm-paper` for `component={Paper}` |
| Table `size`, `padding`, `stickyHeader` | `data-size=small`, `data-padding=checkbox\|none`, `data-sticky-header` on the table.  As in MUI, they're every cell's default. |
| TableHead, TableBody, TableFooter | `<thead>`, `<tbody>`, `<tfoot>`.  A cell's look (head, body, footer) comes from its section, as MUI's context does. |
| TableRow `hover`, `selected` | `data-hover`, `data-selected` |
| TableCell `align`, `padding`, `size`, `variant` | `data-align`, `data-padding`, `data-size`, `data-variant`, which win over the table's |
| TableCell `sortDirection` | `aria-sort` on the header cell (MUI renders that too) |
| TableSortLabel | `<button class=tm-table-sort-label>` |
| TablePagination | `class=tm-table-pagination`, around a `<label>`, a `<select>`, a `<p>` and `class=tm-table-pagination-actions` |

### What I added

| File | What |
|---|---|
| [table/table.css](../table/table.css) | The stylesheet. |
| [demo/table.html](../demo/table.html) | MUI's demos, in MUI's order: basic, dense, sorting & selecting, customization, custom pagination actions, sticky header, column grouping, collapsible, spanning, accessibility (caption).  A short script does the sorting, selecting and paging, as MUI's demos do. |
| [tests/table.spec.mjs](../tests/table.spec.mjs) | 22 tests. |
| tests/a11y.spec.mjs | An axe scan of the demo. |
| README | The table row and the demo link. |

I left out two of MUI's demos.  The "Data table" is MUI X's DataGrid, a separate product.  The "Virtualized table" is built on react-virtuoso.

### How it matches MUI

I read MUI's current source for all seven components and copied the values: body2 text, 16px padding (6px 16px small), the `TableCell.border` color (224 gray), and the medium weight and 24px line for head cells.  Footer cells are 12px in `text.secondary`.  The checkbox cell is 48px wide (24px small), and the caption goes under the table.  Selected rows are primary at 8%, and 12% on hover.  The sticky head is on `background.default`.  The tests check these values, and row heights of 53px (33px dense) and a head row of 57px, as in MUI.

Some details worth knowing:

1. **Sort label.**
   - The header cell's `aria-sort` makes its label active, with the arrow pointing up for ascending and down for descending.  So one attribute drives both the look and what screen readers announce.  Outside such a cell, `data-active` and `data-direction` do the same.
   - The arrow is MUI's ArrowDownward, drawn by the stylesheet, so the button holds only its text and its accessible name is just "Calories".  MUI's demo adds a hidden "sorted descending" to the label; with `aria-sort` on the cell, that isn't needed.
   - In a right-aligned column the arrow goes before the text, as in MUI.  The cell's `flex-direction: row-reverse` is inherited by the label.
2. **Header cells need `scope=col`.**  MUI adds it to every head cell by default.  The tests found why it matters.  In the sorting table, a checkbox `<td>` comes first, and without `scope=col` Chrome took the "Dessert" header for a row header.  The demo's head cells all have it.
3. **The rows per page select** is a native `<select>`, styled as MUI's: no underline, MUI's ArrowDropDown, and 29px tall.  In Chrome it uses the new customizable select (`appearance: base-select`).  So its menu is MUI's Menu: elevation 8, 6px 16px items, the selected item in primary at 8%, and the arrow turning over while open.  Other browsers get the native menu.  MUI's own "custom pagination actions" demo also uses a native select.
4. **Small checkbox cells.**  MUI takes the padding off what's in the cell, so the checkbox fits in 24px.  For tm-checkbox that padding is on its `button` part, so the rule reaches it through `::part(button)`.
5. **Pagination in a table footer** (MUI's default, a `<td>`): put the toolbar in the cell.  A cell that holds one has no padding, and the toolbar's own color and size.

### Accessibility

- **Things MUI does that I kept:** `aria-sort`, the "Go to next page" labels and tooltips (as `aria-label` and `title`), and MUI's handling when the focused page button becomes disabled.  MUI moves focus to a button that is still enabled.  The demo moves it before disabling the button, because once a tm-icon-button is disabled, the focus has already gone to the page.
- **Things MUI does that I didn't copy:**
  - MUI's sorting demo gives each row `role="checkbox"` and `aria-checked`.  That puts a checkbox inside a checkbox, and it hides the row's cells.  Here the rows stay rows, and the checkbox in each row is the checkbox, named by the row's dessert.  A click anywhere on the row still selects it, as in MUI.
  - MUI's collapsible demo names every row's button "expand row".  Here they're "Eclair history" and so on, with `aria-expanded`.
- **Beyond MUI:**
  - The sort label shows a focus ring for keyboard users.  MUI only changes its color, from 87% to 60% black.
  - In forced colors (Windows high contrast) the arrows are drawn in `ButtonText`, so they don't disappear, and a selected row gets an outline because its background is gone.
  - The two 440px containers that scroll (sticky header, column grouping) are focusable, named regions, so the keyboard can scroll them.  axe flagged this, and MUI's demos have the same gap.  Recent Chrome makes scrolling areas focusable on its own, but other browsers and axe don't.

The axe scan finds no violations.

### Something I found in tm-icon-button

tm-icon-button passes a change to its `disabled` attribute to its inner button a few milliseconds later, not right away.  A person can't press a key that fast, but a test can, so the focus test waits as a person would.  I haven't changed tm-icon-button.

### Results

- table tests, 5 runs each: 105 / 105 passed.  (The keyboard-scrolling test came last, and passed on its own.)
- Full suite with 2 workers: 481 passed, 16 skipped.

### Your call

1. **TablePagination as an element?**  Here it's markup plus the page's own script.  The page keeps the page number, which MUI's TablePagination also leaves to the app.  But the page also writes "6–10 of 13" and disables the buttons at the ends, which MUI does for it.  A `<tm-table-pagination count page rows-per-page>` element could do that.  It would need arithmetic, though, and el-maker configs can't compute values (the same limit as the number attribute bug I found in Progress).  So it would need element-specific JS, or a new el-maker feature.  Leave it to the page for now?
2. **Sort labels without a cell's `aria-sort`.**  `data-active` and `data-direction` are there for a sort label outside a header cell.  Inside one, `aria-sort` is enough.  Keep both, or only `aria-sort`?
3. **The customizable select** needs Chrome 135 or later.  The README asks for 146+, so every supported browser gets MUI's menu.  Should the pagination select stay native-looking elsewhere, as it does now?
