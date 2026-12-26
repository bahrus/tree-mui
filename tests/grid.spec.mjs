import { test, expect } from '@playwright/test';

/**
 * tm-grid is a stylesheet (grid/grid.css), a class on plain <div>s: these check its layout against
 * MUI's Grid formulas, at viewports either side of the breakpoints.
 *
 * MUI's item width, for size s of a parent's c columns with column spacing g:
 *   100% * s / c - (c - s) * (g / c)
 * and its offset, o columns: 100% * o / c + g * o / c.
 */

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const open = async (page, width) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./demo/grid.html');
    await expect(page.locator('#basic')).toHaveCSS('display', 'flex');
};

/** The container's content width, and each child's [width, left, top], relative to it. */
const layout = (page, id) => page.locator('#' + id).evaluate(g => {
    const p = g.getBoundingClientRect();
    return {
        width: p.width,
        kids: [...g.children].map(k => {
            const b = k.getBoundingClientRect();
            return [b.width, b.left - p.left, b.top - p.top];
        }),
    };
});

const itemWidth = (w, s, c, g) => w * s / c - (c - s) * (g / c);
const near = (actual, expected) => expect(actual).toBeCloseTo(expected, 0);

test('basic grid: sizes of 12 columns, with spacing 2 (16px)', async ({ page }) => {
    await open(page, 1000);
    await expect(page.locator('#basic')).toHaveCSS('gap', '16px');
    const { width, kids } = await layout(page, 'basic');
    near(kids[0][0], itemWidth(width, 8, 12, 16));
    near(kids[1][0], itemWidth(width, 4, 12, 16));
    // 8 + 4 fills the row: the third item wraps
    near(kids[1][1] + kids[1][0], width);
    expect(kids[2][1]).toBe(0);
    expect(kids[2][2]).toBeGreaterThan(0);
});

test('multiple breakpoints: size, then size-md from 900px', async ({ page }) => {
    await open(page, 800);
    let { width, kids } = await layout(page, 'breakpoints');
    for (const k of kids) near(k[0], itemWidth(width, 6, 12, 16));
    await page.setViewportSize({ width: 1000, height: 900 });
    ({ width, kids } = await layout(page, 'breakpoints'));
    near(kids[0][0], itemWidth(width, 8, 12, 16));
    near(kids[1][0], itemWidth(width, 4, 12, 16));
});

test('spacing: theme units of --mui-spacing, and a changed attribute', async ({ page }) => {
    await open(page, 1000);
    const grid = page.locator('#spacing-grid');
    await expect(grid).toHaveCSS('gap', '16px');
    await page.locator('#spacing-select').selectOption('0.5');
    await expect(grid).toHaveCSS('gap', '4px');
    await page.locator('#spacing-select').selectOption('12');
    await expect(grid).toHaveCSS('gap', '96px');
    await page.locator('#spacing-select').selectOption('0');
    await expect(grid).toHaveCSS('gap', '0px');
    // a theme's spacing unit: 4px here
    await expect(page.locator('#themed-grid')).toHaveCSS('gap', '8px');
    const { width, kids } = await layout(page, 'themed-grid');
    near(kids[0][0], itemWidth(width, 4, 12, 8));
});

test('row and column spacing', async ({ page }) => {
    await open(page, 1000);
    await expect(page.locator('#row-column')).toHaveCSS('gap', '8px 24px');
    const { width, kids } = await layout(page, 'row-column');
    near(kids[0][0], itemWidth(width, 6, 12, 24));
    near(kids[1][1], kids[0][0] + 24);
    near(kids[2][2], kids[0][2] + (await page.locator('#row-column > *').first().evaluate(e => e.offsetHeight)) + 8);
});

test('responsive values: columns and spacing change at sm and md', async ({ page }) => {
    // xs: 4 columns, size 2, spacing 2
    await open(page, 500);
    let { width, kids } = await layout(page, 'responsive');
    near(kids[0][0], itemWidth(width, 2, 4, 16));
    // sm: 8 columns, size-sm 4
    await page.setViewportSize({ width: 700, height: 900 });
    ({ width, kids } = await layout(page, 'responsive'));
    near(kids[0][0], itemWidth(width, 4, 8, 16));
    // md: 12 columns, size-sm 4 still, spacing-md 3
    await page.setViewportSize({ width: 1000, height: 900 });
    await expect(page.locator('#responsive')).toHaveCSS('gap', '24px');
    ({ width, kids } = await layout(page, 'responsive'));
    near(kids[0][0], itemWidth(width, 4, 12, 24));
    expect(kids[2][2]).toBe(0); // three to a row
});

test('auto-layout: grow shares what size=6 leaves; auto fits its content', async ({ page }) => {
    await open(page, 1000);
    let { width, kids } = await layout(page, 'auto-layout-grid');
    const six = itemWidth(width, 6, 12, 24);
    near(kids[1][0], six);
    near(kids[0][0], (width - six - 2 * 24) / 2);
    near(kids[2][0], kids[0][0]);
    ({ width, kids } = await layout(page, 'variable'));
    const content = await page.locator('#variable > :first-child > .item').evaluate(e => e.scrollWidth);
    near(kids[0][0], content);
    near(kids[2][0], width - kids[0][0] - itemWidth(width, 6, 12, 24) - 2 * 24);
});

test('nested grid: a container in a container, sized by its parent', async ({ page }) => {
    await open(page, 1300);
    let { width, kids } = await layout(page, 'nested');
    near(kids[0][0], itemWidth(width, 4, 12, 16));
    near(kids[1][0], itemWidth(width, 8, 12, 16));
    // A has no spacing of its own: it keeps its parent's, and 12 columns
    await expect(page.locator('#nested-a')).toHaveCSS('gap', '16px');
    ({ width, kids } = await layout(page, 'nested-a'));
    near(kids[0][0], width);
    // B has 2 columns and spacing 4 of its own
    await expect(page.locator('#nested-b')).toHaveCSS('gap', '32px');
    ({ width, kids } = await layout(page, 'nested-b'));
    near(kids[0][0], itemWidth(width, 1, 2, 32));
    near(kids[1][1], kids[0][0] + 32);
    // below md, each takes the whole row
    await page.setViewportSize({ width: 800, height: 900 });
    ({ width, kids } = await layout(page, 'nested'));
    near(kids[0][0], width);
    near(kids[1][0], width);
});

test('columns: 16', async ({ page }) => {
    await open(page, 1000);
    const { width, kids } = await layout(page, 'columns-grid');
    near(kids[0][0], itemWidth(width, 8, 16, 16));
    expect(kids[1][2]).toBe(0);
});

test('offset: columns, auto, and 0 at a breakpoint', async ({ page }) => {
    await open(page, 500);
    let { width, kids } = await layout(page, 'offset-grid');
    // xs: item 3 is offset 6
    near(kids[2][1], width * 6 / 12 + 24 * 6 / 12);
    await page.setViewportSize({ width: 1000, height: 900 });
    ({ width, kids } = await layout(page, 'offset-grid'));
    const two = itemWidth(width, 2, 12, 24);
    near(kids[0][0], two);
    near(kids[0][1], width * 2 / 12 + 24 * 2 / 12);
    // offset-md=auto pushes 2 (and 3, offset-md=0, beside it) to the right
    near(kids[2][1] + kids[2][0], width);
    near(kids[1][1], width - two - 24 - two);
    // item 4 is on the next row, offset 2
    near(kids[3][1], width * 2 / 12 + 24 * 2 / 12);
    expect(kids[3][2]).toBeGreaterThan(0);
});

test('direction: column, then row from sm', async ({ page }) => {
    await open(page, 500);
    await expect(page.locator('#direction-grid')).toHaveCSS('flex-direction', 'column');
    let { kids } = await layout(page, 'direction-grid');
    expect(kids.map(k => Math.round(k[1]))).toEqual([0, 0, 0]);
    expect(kids[1][2]).toBeGreaterThan(kids[0][2]);
    await page.setViewportSize({ width: 700, height: 900 });
    await expect(page.locator('#direction-grid')).toHaveCSS('flex-direction', 'row');
    ({ kids } = await layout(page, 'direction-grid'));
    expect(kids.map(k => Math.round(k[2]))).toEqual([0, 0, 0]);
});

test('wrap=nowrap keeps one row', async ({ page }) => {
    await open(page, 1000);
    await expect(page.locator('#nowrap')).toHaveCSS('flex-wrap', 'nowrap');
    const { width, kids } = await layout(page, 'nowrap');
    expect(kids.map(k => Math.round(k[2]))).toEqual([0, 0, 0]);
    near(kids[2][1] + kids[2][0], width);
});

test('a class on plain divs, and items have MUI base styles', async ({ page }) => {
    await open(page, 1000);
    expect(await page.locator('#basic').evaluate(e => e.localName)).toBe('div');
    const item = page.locator('#basic > .tm-grid').first();
    await expect(item).toHaveCSS('box-sizing', 'border-box');
    await expect(item).toHaveCSS('min-width', '0px');
});
