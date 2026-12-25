import { test, expect } from '@playwright/test';

/**
 * tm-image-list, tm-image-list-item and tm-image-list-item-bar against MUI's
 * ImageList layout: its grid (or columns, for masonry), and its item height,
 * rowHeight * rows + gap * (rows - 1).
 */

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    await page.goto('./demo/image-list.html');
    // the last ones on the page have upgraded
    await expect(page.locator('#custom-list tm-icon-button').last().locator('button')).toBeVisible();
    await expect(page.locator('#custom-list tm-image-list-item').last()).toHaveAttribute('role', 'listitem');
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

/** Each item's [left, top, width, height], relative to the list's content. */
const items = (page, id) => page.locator('#' + id).evaluate(l => {
    const p = l.getBoundingClientRect();
    return [...l.querySelectorAll(':scope > tm-image-list-item')].map(k => {
        const b = k.getBoundingClientRect();
        return [b.left - p.left, b.top - p.top + l.scrollTop, b.width, b.height].map(Math.round);
    });
});
const imgBox = (page, sel) => page.locator(sel).evaluate(i => {
    const b = i.getBoundingClientRect();
    return [Math.round(b.width), Math.round(b.height)];
});

test('a list of list items, as MUI\'s <ul> and <li>s', async ({ page }) => {
    await expect(page.locator('#standard-list')).toHaveAttribute('role', 'list');
    await expect(page.locator('#standard-list').getByRole('listitem')).toHaveCount(12);
    await expect(page.locator('#standard-list').getByRole('img', { name: 'Breakfast' })).toBeVisible();
});

test('standard: cols columns, row-height rows, gap between', async ({ page }) => {
    const list = page.locator('#standard-list');
    await expect(list).toHaveCSS('grid-template-columns', '164px 164px 164px');
    await expect(list).toHaveCSS('gap', '4px');
    await expect(list).toHaveCSS('overflow-y', 'auto');
    const k = await items(page, 'standard-list');
    expect(k[0]).toEqual([0, 0, 164, 164]);
    expect(k[1]).toEqual([168, 0, 164, 164]);
    expect(k[3]).toEqual([0, 168, 164, 164]);
    // the item is a column; the image fills it (here, a square crop)
    await expect(page.locator('#standard-list tm-image-list-item').first()).toHaveCSS('flex-direction', 'column');
    expect(await imgBox(page, '#standard-list tm-image-list-item:first-of-type img')).toEqual([164, 164]);
    await expect(page.locator('#standard-list img').first()).toHaveCSS('object-fit', 'cover');
});

test('quilted: items span cols and rows, MUI\'s height for each', async ({ page }) => {
    await expect(page.locator('#quilted-list')).toHaveCSS('grid-template-columns', '122px 122px 122px 122px');
    const k = await items(page, 'quilted-list');
    // Breakfast: 2 x 2, so 121 * 2 + 4
    expect(k[0]).toEqual([0, 0, 248, 246]);
    expect(k[1]).toEqual([252, 0, 122, 121]);
    // Coffee: 2 columns, 1 row
    expect(k[3]).toEqual([252, 125, 248, 121]);
    // the image fills the item, whatever its own shape
    expect(await imgBox(page, '#quilted-list tm-image-list-item:first-of-type img')).toEqual([248, 246]);
});

test('woven: every other item 70% high, centered in its row', async ({ page }) => {
    await expect(page.locator('#woven-list')).toHaveCSS('gap', '8px');
    const [a, b, c] = await items(page, 'woven-list');
    expect(b[3]).toBeCloseTo(a[3] * 0.7, -1);
    expect(b[1]).toBeCloseTo((a[3] - b[3]) / 2, -1);
    expect(c[3]).toBe(a[3]);
});

test('masonry: CSS columns, items in their own shape, gap below each', async ({ page }) => {
    const list = page.locator('#masonry-list');
    await expect(list).toHaveCSS('display', 'block');
    await expect(list).toHaveCSS('column-count', '3');
    await expect(list).toHaveCSS('column-gap', '8px');
    const item = page.locator('#masonry-list tm-image-list-item').first();
    await expect(item).toHaveCSS('margin-bottom', '8px');
    await expect(item).toHaveCSS('break-inside', 'avoid');
    const k = await items(page, 'masonry-list');
    // down the first column: the next starts 8px under the last
    expect(k[1][1]).toBe(k[0][1] + k[0][3] + 8);
    expect(k[0][3]).not.toBe(k[1][3]);
});

test('title bar: over the bottom, with title, subtitle and action', async ({ page }) => {
    const item = page.locator('#title-bar-list tm-image-list-item').nth(1);
    const bar = item.locator('tm-image-list-item-bar');
    await expect(bar).toHaveCSS('position', 'absolute');
    await expect(bar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.5)');
    const [ib, bb] = await Promise.all([item.boundingBox(), bar.boundingBox()]);
    expect(Math.round(bb.y + bb.height)).toBe(Math.round(ib.y + ib.height));
    expect(Math.round(bb.width)).toBe(Math.round(ib.width));
    await expect(bar.locator('.title-wrap')).toHaveCSS('padding', '12px 0px 12px 16px');
    await expect(bar.locator('.title-wrap')).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(bar.locator('.title')).toHaveCSS('font-size', '16px');
    await expect(bar.locator('.subtitle')).toHaveCSS('font-size', '12px');
    await expect(bar.locator('.title')).toHaveCSS('text-overflow', 'ellipsis');
    await expect(item.getByRole('button', { name: 'info about Breakfast' })).toBeVisible();
    // the subheader spans both columns
    const [sub] = await items(page, 'title-bar-list');
    expect(sub[2]).toBe(500);
});

test('title bar below: under the image, in the text color, no action', async ({ page }) => {
    const item = page.locator('#below-list tm-image-list-item').first();
    const bar = item.locator('tm-image-list-item-bar');
    await expect(bar).toHaveCSS('position', 'relative');
    await expect(bar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(bar.locator('.title-wrap')).toHaveCSS('padding', '6px 0px 12px');
    await expect(bar.locator('.title-wrap')).toHaveCSS('color', 'rgba(0, 0, 0, 0.87)');
    await expect(bar.locator('.action-icon')).toBeHidden();
    const [img, b] = await Promise.all([item.locator('img').boundingBox(), bar.boundingBox()]);
    expect(Math.round(b.y)).toBe(Math.round(img.y + img.height));
    // masonry, too
    const mbar = page.locator('#below-masonry-list tm-image-list-item-bar').first();
    await expect(mbar).toHaveCSS('position', 'relative');
    await expect(mbar.locator('.subtitle')).toBeHidden();
});

test('custom: bar at the top, action on the left, the page\'s gradient', async ({ page }) => {
    const item = page.locator('#custom-list tm-image-list-item').first();
    const bar = item.locator('tm-image-list-item-bar');
    const [ib, bb] = await Promise.all([item.boundingBox(), bar.boundingBox()]);
    expect(Math.round(bb.y)).toBe(Math.round(ib.y));
    await expect(bar).toHaveCSS('background-image', /linear-gradient/);
    await expect(bar.locator('.action-icon')).toHaveCSS('order', '-1');
    await expect(bar.locator('.title-wrap')).toHaveCSS('padding', '12px 16px 12px 0px');
    await expect(bar.locator('.subtitle')).toBeHidden();
    // featured: 2 x 2 at row-height 200, gap 1
    const k = await items(page, 'custom-list');
    expect(k[0]).toEqual([0, 0, 500, 401]);
    expect(k[1]).toEqual([0, 402, 250, 200]);
});

test('properties reflect to attributes, and attributes relayout', async ({ page }) => {
    const list = page.locator('#standard-list');
    // set during the upgrade, before truth-sourcer knows it's a number
    expect(await list.evaluate(l => Number(l.cols))).toBe(3);
    await expect(list).toHaveJSProperty('variant', 'standard');
    await list.evaluate(l => { l.cols = 4; l.gap = 10; l.rowHeight = 100; });
    await expect(list).toHaveAttribute('cols', '4');
    await expect(list).toHaveAttribute('row-height', '100');
    await expect(list).toHaveCSS('gap', '10px');
    let k = await items(page, 'standard-list');
    // (500 - 3 * 10) / 4 = 117.5 wide
    expect(k[3]).toEqual([383, 0, 118, 100]);
    // attributes are sources of truth
    await list.evaluate(l => l.setAttribute('cols', '2'));
    expect(await list.evaluate(l => Number(l.cols))).toBe(2);
    // an item's span
    const item = page.locator('#standard-list tm-image-list-item').first();
    await item.evaluate(i => { i.cols = 2; i.rows = 2; });
    await expect(item).toHaveAttribute('rows', '2');
    k = await items(page, 'standard-list');
    expect(k[0][3]).toBe(210);
    // a bar's position
    const bar = page.locator('#below-list tm-image-list-item-bar').first();
    await bar.evaluate(b => { b.position = 'top'; b.actionPosition = 'left'; });
    await expect(bar).toHaveAttribute('position', 'top');
    await expect(bar).toHaveAttribute('action-position', 'left');
    await expect(bar).toHaveCSS('position', 'absolute');
});

test('an action icon added later shows, and takes the title\'s padding on its side', async ({ page }) => {
    const bar = page.locator('#below-masonry-list tm-image-list-item-bar').first();
    await expect(bar.locator('.action-icon')).toBeHidden();
    await bar.evaluate(b => {
        const btn = document.createElement('button');
        btn.slot = 'action-icon';
        btn.textContent = 'i';
        b.append(btn);
        b.setAttribute('position', 'bottom');
    });
    await expect(bar.locator('.action-icon')).toBeVisible();
    await expect(bar.locator('.title-wrap')).toHaveCSS('padding-right', '0px');
});
