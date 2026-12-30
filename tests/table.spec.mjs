import { test, expect } from '@playwright/test';

/**
 * The table elements are a stylesheet (table/table.css) over the native
 * table elements.  These check MUI's look for each prop, against the values
 * in MUI's source, and the demo page's sorting, selection and pagination,
 * which the page does, as MUI's demos do.
 */

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') page.errors.push(m.text()); });
    await page.goto('./demo/table.html');
    // the stylesheet, and the checkboxes and icon buttons
    await expect(page.locator('#basic thead th').first()).toHaveCSS('font-weight', '500');
    await page.evaluate(() => Promise.all([customElements.whenDefined('tm-checkbox'), customElements.whenDefined('tm-icon-button')]));
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const height = loc => loc.evaluate(e => e.getBoundingClientRect().height);
const after = (loc, prop) => loc.evaluate((e, p) => getComputedStyle(e, '::after').getPropertyValue(p), prop);
const border = '1px solid rgb(224, 224, 224)';
// primary.main (#1976d2) at an alpha: Chrome writes relative colors as color(srgb …)
const primary = alpha => new RegExp(`^(rgba\\(25, 118, 210, ${alpha}\\)|color\\(srgb 0\\.098\\d* 0\\.462\\d* 0\\.823\\d* / ${alpha}\\))$`);

test('cells: body2, 16px padding, the TableCell border; head cells medium weight with a 24px line', async ({ page }) => {
    const head = page.locator('#basic thead th').first();
    await expect(head).toHaveCSS('padding', '16px');
    await expect(head).toHaveCSS('font-weight', '500');
    await expect(head).toHaveCSS('line-height', '24px');
    await expect(head).toHaveCSS('border-bottom', border);
    await expect(head).toHaveCSS('text-align', 'left');
    const rowHeader = page.locator('#basic tbody th').first();
    // a <th> in the body is a body cell: not bold, not centered (the browser's defaults)
    await expect(rowHeader).toHaveCSS('font-weight', '400');
    await expect(rowHeader).toHaveCSS('text-align', 'left');
    await expect(rowHeader).toHaveCSS('font-size', '14px');
    await expect(rowHeader).toHaveCSS('color', 'rgba(0, 0, 0, 0.87)');
    await expect(rowHeader).toHaveCSS('border-bottom', border);
    // MUI's row heights: 53px in the body
    expect(await height(page.locator('#captioned tbody tr').first())).toBeCloseTo(53, 0);
    // the page's own rule: no border under the last row
    await expect(page.locator('#basic tbody tr:last-child th')).toHaveCSS('border-bottom-width', '0px');
});

test('align right: right-aligned text, and the reversed flex direction a sort label inherits', async ({ page }) => {
    const cell = page.locator('#basic tbody td').first();
    await expect(cell).toHaveCSS('text-align', 'right');
    await expect(cell).toHaveCSS('flex-direction', 'row-reverse');
    await expect(page.locator('#enhanced th[data-sort=calories] button')).toHaveCSS('flex-direction', 'row-reverse');
    await expect(page.locator('#enhanced th[data-sort=name] button')).toHaveCSS('flex-direction', 'row');
    await expect(page.locator('#grouping thead th[colspan="2"]')).toHaveCSS('text-align', 'center');
});

test('dense (data-size=small): 6px 16px padding, 33px rows; the checkbox cell 24px wide', async ({ page }) => {
    const cell = page.locator('#dense tbody td').first();
    await expect(cell).toHaveCSS('padding', '6px 16px');
    expect(await height(page.locator('#dense tbody tr').first())).toBeCloseTo(33, 0);
    // a checkbox cell in a small table
    await page.getByText('Dense padding').click();
    await expect(page.locator('#enhanced')).toHaveAttribute('data-size', 'small');
    const box = page.locator('#enhanced tbody td[data-padding=checkbox]').first();
    await expect(box).toHaveCSS('padding', '0px 12px 0px 16px');
    await expect(box).toHaveCSS('width', '24px');
});

test('padding: checkbox cells 48px wide with 4px on the left; none has none', async ({ page }) => {
    const box = page.locator('#enhanced tbody td[data-padding=checkbox]').first();
    await expect(box).toHaveCSS('padding', '0px 0px 0px 4px');
    await expect(box).toHaveCSS('width', '48px');
    await expect(page.locator('#enhanced tbody th').first()).toHaveCSS('padding', '0px');
    // in the head too
    await expect(page.locator('#enhanced thead td')).toHaveCSS('width', '48px');
});

test('caption: under the table, body2 in text.secondary, 16px padding', async ({ page }) => {
    const caption = page.locator('#captioned caption');
    await expect(caption).toHaveCSS('caption-side', 'bottom');
    await expect(caption).toHaveCSS('color', 'rgba(0, 0, 0, 0.6)');
    await expect(caption).toHaveCSS('padding', '16px');
    await expect(caption).toHaveCSS('text-align', 'left');
    await expect(page.getByRole('table', { name: 'A basic table example with a caption' })).toBeVisible();
});

test('rows: data-hover shows action.hover; data-selected primary at 8%, 12% on hover', async ({ page }) => {
    const row = page.locator('#sticky tbody tr').first();
    await expect(row).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await row.hover();
    await expect(row).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.04)');
    // the basic table's rows don't have it
    const plain = page.locator('#basic tbody tr').first();
    await plain.hover();
    await expect(plain).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');

    const selected = page.locator('#enhanced tbody tr[data-name=Eclair]');
    await selected.locator('td').nth(2).click();
    await expect(selected).toHaveAttribute('data-selected', '');
    await expect(selected).toHaveCSS('background-color', primary(0.12)); // still hovered
    await page.mouse.move(0, 0);
    await expect(selected).toHaveCSS('background-color', primary(0.08));
});

test('sort label: a button named by its text; the cell\'s aria-sort makes it active, with the arrow up for ascending', async ({ page }) => {
    const header = page.locator('#enhanced').getByRole('columnheader', { name: 'Calories' });
    await expect(header).toHaveAttribute('aria-sort', 'ascending');
    const label = header.getByRole('button', { name: 'Calories' });
    await expect(label).toBeVisible();
    await expect(label).toHaveCSS('color', 'rgba(0, 0, 0, 0.87)');
    expect(await after(label, 'opacity')).toBe('1');
    expect(await after(label, 'transform')).toBe('matrix(-1, 0, 0, -1, 0, 0)'); // rotate(180deg)
    expect(await after(label, 'background-color')).toBe('rgba(0, 0, 0, 0.6)');
    expect(await after(label, 'width')).toBe('18px');
    // an inactive label: no arrow until hovered, then half
    const fat = page.getByRole('button', { name: 'Fat (g)' });
    expect(await after(fat, 'opacity')).toBe('0');
    await fat.hover();
    await expect.poll(() => after(fat, 'opacity')).toBe('0.5');
    await expect(fat).toHaveCSS('color', 'rgba(0, 0, 0, 0.6)');
});

test('sorting: a click turns the order over, another column starts ascending; the rows follow', async ({ page }) => {
    const names = () => page.locator('#enhanced tbody tr[data-name]:not([hidden]) th').allTextContents();
    expect(await names()).toEqual(['Frozen yoghurt', 'Ice cream sandwich', 'Eclair', 'Cupcake', 'Marshmallow']);

    const calories = page.locator('#enhanced').getByRole('columnheader', { name: 'Calories' });
    await calories.getByRole('button').click();
    await expect(calories).toHaveAttribute('aria-sort', 'descending');
    await expect.poll(() => after(calories.getByRole('button'), 'transform')).toBe('matrix(1, 0, 0, 1, 0, 0)');
    expect(await names()).toEqual(['KitKat', 'Donut', 'Oreo', 'Honeycomb', 'Lollipop']);

    const dessert = page.locator('#enhanced').getByRole('columnheader', { name: 'Dessert (100g serving)' });
    await dessert.getByRole('button').click();
    await expect(dessert).toHaveAttribute('aria-sort', 'ascending');
    await expect(calories).not.toHaveAttribute('aria-sort');
    expect(await names()).toEqual(['Cupcake', 'Donut', 'Eclair', 'Frozen yoghurt', 'Gingerbread']);
});

test('selection: a row click or its checkbox selects it; the toolbar counts; select all is indeterminate, then all', async ({ page }) => {
    const selectAll = page.getByRole('checkbox', { name: 'select all desserts' });
    const title = page.locator('#enhanced-title');
    await page.locator('#enhanced tbody tr[data-name=Cupcake] th').click();
    await expect(title).toHaveText('1 selected');
    await expect(page.getByRole('checkbox', { name: 'Cupcake' })).toBeChecked();
    await expect(page.locator('#enhanced-toolbar')).toHaveCSS('background-color', primary(0.12));
    await expect(page.getByRole('button', { name: 'Delete' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Filter list' })).toBeHidden();
    await expect.poll(() => page.locator('#select-all').evaluate(e => e.indeterminate)).toBe(true);

    await page.getByRole('checkbox', { name: 'Eclair' }).click();
    await expect(title).toHaveText('2 selected');
    await expect(page.locator('#enhanced tbody tr[data-name=Eclair]')).toHaveAttribute('data-selected', '');

    await selectAll.click();
    await expect(title).toHaveText('13 selected');
    await expect(page.locator('#enhanced tbody tr[data-selected]')).toHaveCount(13);
    await selectAll.click();
    await expect(title).toHaveText('Nutrition');
    await expect(page.locator('#enhanced tbody tr[data-selected]')).toHaveCount(0);
});

test('pagination: MUI\'s toolbar, select and labels', async ({ page }) => {
    const pager = page.locator('#enhanced-pagination');
    await expect(pager).toHaveCSS('min-height', '52px');
    await expect(pager).toHaveCSS('padding-right', '2px');
    await expect(pager).toHaveCSS('font-size', '14px');
    const select = pager.getByRole('combobox', { name: 'Rows per page:' });
    await expect(select).toHaveValue('5');
    await expect(select).toHaveCSS('margin', '0px 32px 0px 8px');
    expect(await height(select)).toBeCloseTo(29.125, 1);
    await expect(page.locator('#enhanced-pagination .tm-table-pagination-actions')).toHaveCSS('margin-left', '20px');
    await expect(pager.locator('p')).toHaveText('1–5 of 13');
    // the label, the select, the count and the buttons sit at the end
    const [box, actions] = await Promise.all([pager.boundingBox(), pager.locator('.tm-table-pagination-actions').boundingBox()]);
    expect(box.x + box.width - (actions.x + actions.width)).toBeCloseTo(2, 0);
    await expect(page.getByRole('button', { name: 'Go to previous page' }).first()).toBeDisabled();
});

test('pagination: next and previous turn the page; rows per page starts again at the first', async ({ page }) => {
    const pager = page.locator('#enhanced-pagination');
    const next = pager.getByRole('button', { name: 'Go to next page' });
    const previous = pager.getByRole('button', { name: 'Go to previous page' });
    await next.click();
    await expect(pager.locator('p')).toHaveText('6–10 of 13');
    await expect(previous).toBeEnabled();
    await expect(page.locator('#enhanced tbody tr[data-name]:not([hidden])')).toHaveCount(5);
    await next.click();
    await expect(pager.locator('p')).toHaveText('11–13 of 13');
    await expect(next).toBeDisabled();
    // a short last page keeps the table's height with an empty row (MUI: 53px for each missing row)
    await expect(page.locator('#enhanced .empty-rows')).toBeVisible();
    expect(await height(page.locator('#enhanced .empty-rows'))).toBeCloseTo(106, 0);
    await previous.click();
    await expect(pager.locator('p')).toHaveText('6–10 of 13');

    await pager.getByRole('combobox', { name: 'Rows per page:' }).selectOption('10');
    await expect(pager.locator('p')).toHaveText('1–10 of 13');
    await expect(previous).toBeDisabled();
    await expect(page.locator('#enhanced tbody tr[data-name]:not([hidden])')).toHaveCount(10);
});

test('pagination: when the focused button turns disabled, focus moves to one that isn\'t (as in MUI)', async ({ page }) => {
    const pager = page.locator('#enhanced-pagination');
    const next = pager.getByRole('button', { name: 'Go to next page' });
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(pager.locator('p')).toHaveText('6–10 of 13');
    await expect(next).toBeFocused();
    // tm-icon-button passes disabled to its inner button a few milliseconds later: wait, as a person would
    const previous = pager.getByRole('button', { name: 'Go to previous page' });
    await expect(previous).toBeEnabled();
    await page.keyboard.press('Enter');
    await expect(next).toBeDisabled();
    await expect(previous).toBeFocused();
});

test('custom pagination actions: in the footer cell, first and last, and All', async ({ page }) => {
    const cell = page.locator('#custom-pagination tfoot td');
    // the cell gives the toolbar all its room, and the pagination's own color and size
    await expect(cell).toHaveCSS('padding', '0px');
    await expect(cell).toHaveCSS('color', 'rgba(0, 0, 0, 0.87)');
    await expect(cell).toHaveCSS('font-size', '14px');
    const pager = page.locator('#custom-pagination-pager');
    const shown = pager.locator('p');
    await expect(pager.getByRole('button', { name: 'Go to first page' })).toBeDisabled();
    await pager.getByRole('button', { name: 'Go to last page' }).click();
    await expect(shown).toHaveText('11–13 of 13');
    await expect(pager.getByRole('button', { name: 'Go to last page' })).toBeDisabled();
    await expect(pager.getByRole('button', { name: 'Go to first page' })).toBeEnabled();
    await pager.getByRole('button', { name: 'Go to first page' }).click();
    await expect(shown).toHaveText('1–5 of 13');
    await pager.getByRole('combobox', { name: 'Rows per page:' }).selectOption('All');
    await expect(shown).toHaveText('1–13 of 13');
    await expect(page.locator('#custom-pagination tbody tr:not(.empty-rows):not([hidden])')).toHaveCount(13);
    await expect(pager.getByRole('button', { name: 'Go to next page' })).toBeDisabled();
});

test('dense padding switch: the table turns small, and the empty row is 33px a row', async ({ page }) => {
    await page.getByText('Dense padding').click();
    expect(await height(page.locator('#enhanced tbody tr[data-name]:not([hidden])').first())).toBeCloseTo(33, 0);
    const next = page.locator('#enhanced-pagination').getByRole('button', { name: 'Go to next page' });
    await next.click();
    await next.click();
    expect(await height(page.locator('#enhanced .empty-rows'))).toBeCloseTo(66, 0);
});

test('sticky header: head cells stay at the top of the scrolled container, on background.default', async ({ page }) => {
    const table = page.locator('#sticky');
    await expect(table).toHaveCSS('border-collapse', 'separate');
    const head = table.locator('thead th').first();
    await expect(head).toHaveCSS('position', 'sticky');
    await expect(head).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(head).toHaveCSS('z-index', '2');
    // body cells aren't sticky
    await expect(table.locator('tbody th').first()).toHaveCSS('position', 'static');
    // all 15 rows, scrolled inside the 440px container
    await page.locator('#sticky-pagination').getByRole('combobox', { name: 'Rows per page:' }).selectOption('25');
    const container = page.locator('#sticky').locator('xpath=..');
    expect(await height(container)).toBeCloseTo(440, 0);
    const top = (await container.boundingBox()).y;
    await container.evaluate(e => { e.scrollTop = 200; });
    await expect.poll(async () => (await head.boundingBox()).y).toBeCloseTo(top, 0);
    // the numbers, formatted as MUI's demo does
    await expect(table.locator('tbody tr').first()).toContainText('1,324,171,354');
    await expect(table.locator('tbody tr').first().locator('td').last()).toHaveText('402.82');
});

test('column grouping: the second head row is sticky under the first, at 57px', async ({ page }) => {
    const firstRow = page.locator('#grouping thead tr').first();
    expect(await height(firstRow)).toBeCloseTo(57, 0);
    const second = page.locator('#grouping thead tr').nth(1).locator('th').first();
    await expect(second).toHaveCSS('top', '57px');
    await expect(page.locator('#grouping').getByRole('columnheader', { name: 'Details' })).toHaveAttribute('colspan', '3');
});

test('collapsible: the button expands its row\'s history table, a small table nested in a cell', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Eclair history' });
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    const history = page.locator('#history-2');
    await expect(history).toBeHidden();
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(history).toBeVisible();
    const purchases = page.getByRole('table', { name: 'Eclair purchases' });
    await expect(purchases.locator('tbody tr').first()).toContainText('11091700');
    await expect(purchases.locator('tbody tr').first().locator('td').last()).toHaveText('11.37');
    // the nested table is small, whatever the table around it is
    await expect(purchases.locator('tbody td').first()).toHaveCSS('padding', '6px 16px');
    // the outer table's cell around it: no padding above or below
    await expect(page.locator('#collapsible .detail-cell').nth(2)).toHaveCSS('padding-top', '0px');
    await button.click();
    await expect(history).toBeHidden();
});

test('spanning: the totals line up under the Sum column', async ({ page }) => {
    const sum = await page.locator('#spanning').getByRole('columnheader', { name: 'Sum' }).boundingBox();
    const total = await page.locator('#spanning tbody tr').last().locator('td').last().boundingBox();
    expect(total.x + total.width).toBeCloseTo(sum.x + sum.width, 0);
    await expect(page.locator('#spanning tbody tr').last().locator('td').last()).toHaveText('653.64');
});

test('customization: the page\'s styles win over the stylesheet\'s (the tm layer)', async ({ page }) => {
    const head = page.locator('#customized thead th').first();
    await expect(head).toHaveCSS('background-color', 'rgb(0, 0, 0)');
    await expect(head).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(page.locator('#customized tbody tr').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.04)');
    await expect(page.locator('#customized tbody tr').nth(1)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('forced colors: the arrows are drawn in ButtonText, and a selected row is outlined', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const label = page.locator('#enhanced').getByRole('button', { name: 'Calories' });
    expect(await after(label, 'forced-color-adjust')).toBe('none');
    await page.locator('#enhanced tbody tr[data-name=Eclair] th').click();
    await expect(page.locator('#enhanced tbody tr[data-name=Eclair]')).toHaveCSS('outline-style', 'solid');
});

test('reduced motion: the arrow appears without a transition', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await after(page.locator('#enhanced').getByRole('button', { name: 'Calories' }), 'transition-duration')).toBe('0s');
});

test('the scrolling containers are named regions the keyboard can focus and scroll', async ({ page }) => {
    const region = page.getByRole('region', { name: 'Countries', exact: true });
    await page.locator('#sticky-pagination').getByRole('combobox', { name: 'Rows per page:' }).selectOption('25');
    await region.focus();
    await page.keyboard.press('PageDown');
    await expect.poll(() => region.evaluate(e => e.scrollTop)).toBeGreaterThan(0);
});
