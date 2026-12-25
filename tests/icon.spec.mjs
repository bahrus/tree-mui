import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    await page.goto('./demo/icon.html');
    // the last one on the page has upgraded
    await expect(page.locator('#dynamic-icon')).toHaveAttribute('aria-hidden', 'true');
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const css = (page, id, prop) => page.locator('#' + id).evaluate((el, p) => getComputedStyle(el)[p], prop);
const box = (page, id) => page.locator('#' + id).evaluate(el => {
    const b = el.getBoundingClientRect();
    return [Math.round(b.width), Math.round(b.height)];
});

test('a font icon: Material Icons, with ligatures, in a 1em box', async ({ page }) => {
    const icon = page.locator('#plain');
    await expect(icon).toHaveCSS('font-family', '"Material Icons"');
    await expect(icon).toHaveCSS('font-feature-settings', '"liga"');
    await expect(icon).toHaveCSS('font-size', '24px');
    await expect(icon).toHaveCSS('user-select', 'none');
    await expect(icon).toHaveCSS('overflow', 'hidden');
    await expect(icon).toHaveCSS('flex-shrink', '0');
    expect(await box(page, 'plain')).toEqual([24, 24]);
});

test('aria-hidden and translate=no, as MUI; the page\'s own aria-hidden stays', async ({ page }) => {
    for (const id of ['plain', 'primary', 'decorative']) {
        await expect(page.locator('#' + id)).toHaveAttribute('aria-hidden', 'true');
        await expect(page.locator('#' + id)).toHaveAttribute('translate', 'no');
    }
    await expect(page.locator('#meaningful')).toHaveAttribute('aria-hidden', 'false');
    await expect(page.getByRole('img', { name: 'Favorite' })).toHaveCount(1);
    // the decorative ones aren't in the accessibility tree
    for (const row of ['#font-icons + .row', '#colors + .row', '#sizes + .row']) {
        expect(await page.locator(row).ariaSnapshot()).not.toMatch(/add_circle|star|home/);
    }
    await expect(page.locator('#accessibility ~ .row').first()).toMatchAriaSnapshot('- img "Favorite"');
});

test('font size: small, medium, large (MUI\'s 20, 24 and 36px) and inherit', async ({ page }) => {
    expect(await box(page, 's-small')).toEqual([20, 20]);
    expect(await box(page, 's-medium')).toEqual([24, 24]);
    expect(await box(page, 's-large')).toEqual([36, 36]);
    expect(await css(page, 's-inherit', 'fontSize')).toBe('32px');
});

test('colors: the palette, action and disabled; inherit; and the theme variable', async ({ page }) => {
    const expected = {
        primary: 'rgb(25, 118, 210)',
        secondary: 'rgb(156, 39, 176)',
        'c-error': 'rgb(211, 47, 47)',
        'c-info': 'rgb(2, 136, 209)',
        'c-success': 'rgb(46, 125, 50)',
        'c-warning': 'rgb(237, 108, 2)',
        'c-action': 'rgba(0, 0, 0, 0.54)',
        'c-disabled': 'rgba(0, 0, 0, 0.26)',
        'c-themed': 'rgb(0, 105, 92)',
        plain: 'rgba(0, 0, 0, 0.87)',
        green: 'rgb(76, 175, 80)',
    };
    for (const [id, color] of Object.entries(expected)) {
        await expect(page.locator('#' + id)).toHaveCSS('color', color);
    }
});

test('base-class-name picks the font family', async ({ page }) => {
    await expect(page.locator('#b-filled')).toHaveCSS('font-family', '"Material Icons"');
    await expect(page.locator('#b-outlined')).toHaveCSS('font-family', '"Material Icons Outlined"');
    await expect(page.locator('#b-two-tone')).toHaveCSS('font-family', '"Material Icons Two Tone"');
    await expect(page.locator('#b-symbols')).toHaveCSS('font-family', '"Material Symbols Rounded"');
});

test('properties reflect to attributes, and attributes restyle', async ({ page }) => {
    const icon = page.locator('#dynamic-icon');
    await expect(icon).toHaveJSProperty('color', 'inherit');
    await page.locator('#cycle').click();
    await expect(icon).toHaveAttribute('color', 'primary');
    await expect(icon).toHaveCSS('color', 'rgb(25, 118, 210)');
    await icon.evaluate(el => { el.fontSize = 'large'; el.baseClassName = 'material-icons-outlined'; });
    await expect(icon).toHaveAttribute('font-size', 'large');
    await expect(icon).toHaveAttribute('base-class-name', 'material-icons-outlined');
    await expect(icon).toHaveCSS('font-size', '36px');
    await expect(icon).toHaveCSS('font-family', '"Material Icons Outlined"');
    // color is a source of truth: the attribute sets the property
    await icon.evaluate(el => el.setAttribute('color', 'error'));
    await expect(icon).toHaveJSProperty('color', 'error');
    await expect(icon).toHaveCSS('color', 'rgb(211, 47, 47)');
    // dashed attributes restyle through the CSS
    await icon.evaluate(el => el.setAttribute('font-size', 'small'));
    await expect(icon).toHaveCSS('font-size', '20px');
});

test('in a button: the button\'s icon slot sizes it, as MUI\'s does', async ({ page }) => {
    const icon = page.locator('#send tm-icon');
    await expect(icon).toHaveCSS('font-size', '20px');
    await expect(icon).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
});
