import { test, expect } from '@playwright/test';

/**
 * tm-link is a stylesheet (link/link.css) over a native <a> or <button>:
 * these check MUI's Link styles, and that the native element keeps its own
 * behavior.
 */

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    await page.goto('./demo/link.html');
    await expect(page.locator('#plain a')).toHaveCSS('color', 'rgb(25, 118, 210)');
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const el = (page, id) => page.locator(`#${id} > :is(a, button)`);

/**
 * A computed color as rgba(r, g, b, a), whichever way the browser writes it:
 * relative colors (the underline) come back as color(srgb r g b / a).
 */
const rgba = s => {
    const m = s.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/);
    if (!m) return s;
    const [r, g, b] = m.slice(1, 4).map(v => Math.round(Number(v) * 255));
    return m[4] === undefined ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${Number(m[4])})`;
};
const decoColor = (page, id) => el(page, id).evaluate(e => getComputedStyle(e).textDecorationColor).then(rgba);

test('a link: primary, underlined at 40% of its color, in the surrounding font', async ({ page }) => {
    const a = el(page, 'plain');
    await expect(a).toHaveCSS('text-decoration-line', 'underline');
    expect(await decoColor(page, 'plain')).toBe('rgba(25, 118, 210, 0.4)');
    await expect(a).toHaveCSS('font-size', '16px');
    await expect(a).toHaveCSS('letter-spacing', '0.15008px');
    // hover: the underline takes the link's full color
    await a.hover();
    await expect.poll(() => decoColor(page, 'plain')).toBe('rgb(25, 118, 210)');
});

test('it stays a native link: role, name, href, keyboard', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Link', exact: true })).toHaveAttribute('href', '#links');
    expect(await page.evaluate(() => customElements.get('tm-link'))).toBeUndefined();
    await page.locator('#plain a').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#links$/);
});

test('underline: none, hover (on hover only), always', async ({ page }) => {
    await expect(el(page, 'u-none')).toHaveCSS('text-decoration-line', 'none');
    await el(page, 'u-none').hover();
    await expect(el(page, 'u-none')).toHaveCSS('text-decoration-line', 'none');
    const hover = el(page, 'u-hover');
    await expect(hover).toHaveCSS('text-decoration-line', 'none');
    await hover.hover();
    await expect(hover).toHaveCSS('text-decoration-line', 'underline');
    await expect(el(page, 'u-always')).toHaveCSS('text-decoration-line', 'underline');
});

test('colors: the palette, text colors, inherit, and a page theme; underlines at 40%', async ({ page }) => {
    const expected = {
        'c-secondary': ['rgb(156, 39, 176)', 'rgba(156, 39, 176, 0.4)'],
        'c-error': ['rgb(211, 47, 47)', 'rgba(211, 47, 47, 0.4)'],
        'c-info': ['rgb(2, 136, 209)', 'rgba(2, 136, 209, 0.4)'],
        'c-success': ['rgb(46, 125, 50)', 'rgba(46, 125, 50, 0.4)'],
        'c-warning': ['rgb(237, 108, 2)', 'rgba(237, 108, 2, 0.4)'],
        'c-text-primary': ['rgba(0, 0, 0, 0.87)', 'rgba(0, 0, 0, 0.4)'],
        'c-text-secondary': ['rgba(0, 0, 0, 0.6)', 'rgba(0, 0, 0, 0.4)'],
        'c-themed': ['rgb(0, 105, 92)', 'rgba(0, 105, 92, 0.4)'],
    };
    for (const [id, [color, line]] of Object.entries(expected)) {
        await expect(el(page, id)).toHaveCSS('color', color);
        expect(await decoColor(page, id), id).toBe(line);
    }
    // inherit: the text around it, underlined in the same
    await expect(el(page, 'inherit')).toHaveCSS('color', 'rgba(0, 0, 0, 0.87)');
    expect(await decoColor(page, 'inherit')).toBe('rgba(0, 0, 0, 0.87)');
    // textDisabled: its own color, not at 40%
    await page.locator('#plain').evaluate(l => l.setAttribute('color', 'textDisabled'));
    await expect.poll(() => decoColor(page, 'plain')).toBe('rgba(0, 0, 0, 0.38)');
});

test('variants: MUI\'s typography', async ({ page }) => {
    const v = {
        body2: ['14px', '400', '20.02px', 'none'],
        'v-h5': ['24px', '400', '32.016px', 'none'],
        'v-subtitle2': ['14px', '500', '21.98px', 'none'],
        'v-caption': ['12px', '400', '19.92px', 'none'],
        'v-button': ['14px', '500', '24.5px', 'uppercase'],
        'v-overline': ['12px', '400', '31.92px', 'uppercase'],
    };
    for (const [id, [size, weight, lh, tt]] of Object.entries(v)) {
        const a = el(page, id);
        await expect(a).toHaveCSS('font-size', size);
        await expect(a).toHaveCSS('font-weight', weight);
        await expect(a).toHaveCSS('line-height', lh);
        await expect(a).toHaveCSS('text-transform', tt);
    }
});

test('button link: a button that reads as a link, and still acts as a button', async ({ page }) => {
    const b = el(page, 'as-button');
    await expect(b).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(b).toHaveCSS('border-top-width', '0px');
    await expect(b).toHaveCSS('padding-top', '0px');
    await expect(b).toHaveCSS('color', 'rgb(25, 118, 210)');
    await expect(b).toHaveCSS('text-decoration-line', 'underline');
    await expect(b).toHaveCSS('font-size', '14px');
    await expect(b).toHaveCSS('cursor', 'pointer');
    await page.getByRole('button', { name: 'Button Link' }).click();
    await expect(page.locator('#clicks')).toHaveText('Clicked 1 time');
    // keyboard focus shows the outline; Space presses it
    await page.locator('#as-button button').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(b).toHaveCSS('outline-style', 'auto');
    await page.keyboard.press('Space');
    await expect(page.locator('#clicks')).toHaveText('Clicked 2 times');
});
