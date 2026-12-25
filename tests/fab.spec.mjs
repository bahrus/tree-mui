import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    await page.goto('./demo/fab.html');
    // the last ones on the page have upgraded
    await expect(page.locator('#link-disabled a.root')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('#floating button.root')).toHaveAttribute('aria-label', 'add item');
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

/** The shown root: the <button>, or the <a> with an href. */
const root = (page, id) => page.locator(`#${id} .root:visible`);
const css = (page, id, prop) => root(page, id).evaluate((el, p) => getComputedStyle(el)[p], prop);
const size = async (page, id) => {
    const box = await root(page, id).boundingBox();
    return [Math.round(box.width), Math.round(box.height)];
};
const shadow6 = 'rgba(0, 0, 0, 0.2) 0px 3px 5px -1px, rgba(0, 0, 0, 0.14) 0px 6px 10px 0px, rgba(0, 0, 0, 0.12) 0px 1px 18px 0px';
const shadow12 = 'rgba(0, 0, 0, 0.2) 0px 7px 8px -4px, rgba(0, 0, 0, 0.14) 0px 12px 17px 2px, rgba(0, 0, 0, 0.12) 0px 5px 22px 4px';

test('MUI\'s sizes: circular 40, 48, 56 (the default); extended 34, 40, 48 high, a pill', async ({ page }) => {
    expect(await size(page, 'small')).toEqual([40, 40]);
    expect(await size(page, 'medium')).toEqual([48, 48]);
    expect(await size(page, 'large')).toEqual([56, 56]);
    expect(await size(page, 'add')).toEqual([56, 56]);
    expect(await css(page, 'add', 'borderRadius')).toBe('50%');
    for (const [id, height, padding] of [['extended-small', 34, '8px'], ['extended-medium', 40, '16px'], ['extended-large', 48, '16px']]) {
        expect((await size(page, id))[1]).toBe(height);
        expect(await css(page, id, 'borderRadius')).toBe(`${height / 2}px`);
        expect(await css(page, id, 'paddingLeft')).toBe(padding);
    }
    // the label: MUI's button typography
    expect(await css(page, 'navigate', 'textTransform')).toBe('uppercase');
    expect(await css(page, 'navigate', 'fontWeight')).toBe('500');
    expect(await css(page, 'navigate', 'fontSize')).toBe('14px');
    // the icon is MUI's SvgIcon size
    const icon = await page.locator('#add > svg').boundingBox();
    expect([icon.width, icon.height]).toEqual([24, 24]);
    // a property changes the attribute, and the look
    await page.locator('#add').evaluate(el => { el.size = 'small'; el.variant = 'extended'; });
    await expect(page.locator('#add')).toHaveAttribute('variant', 'extended');
    // 34px high; the icon and the padding make it 40px wide
    await expect.poll(() => size(page, 'add')).toEqual([40, 34]);
});

test('MUI\'s colors, shadows and states', async ({ page }) => {
    expect(await css(page, 'default', 'backgroundColor')).toBe('rgb(224, 224, 224)');
    expect(await css(page, 'default', 'color')).toBe('rgba(0, 0, 0, 0.87)');
    expect(await css(page, 'primary', 'backgroundColor')).toBe('rgb(25, 118, 210)');
    expect(await css(page, 'primary', 'color')).toBe('rgb(255, 255, 255)');
    expect(await css(page, 'warning', 'backgroundColor')).toBe('rgb(237, 108, 2)');
    expect(await css(page, 'inherit', 'color')).toBe('rgb(194, 24, 91)');
    expect(await css(page, 'themed', 'backgroundColor')).toBe('rgb(0, 105, 92)');
    expect(await css(page, 'add', 'boxShadow')).toBe(shadow6);
    expect(await css(page, 'add', 'zIndex')).toBe('1050');

    // hover: dark, or grey.A100 for default
    await page.locator('#primary').hover();
    await expect.poll(() => css(page, 'primary', 'backgroundColor')).toBe('rgb(21, 101, 192)');
    await page.locator('#default').hover();
    await expect.poll(() => css(page, 'default', 'backgroundColor')).toBe('rgb(245, 245, 245)');
    // pressed: shadow 12
    await page.mouse.down();
    await expect.poll(() => css(page, 'default', 'boxShadow')).toBe(shadow12);
    await page.mouse.up();

    // disabled
    expect(await css(page, 'like', 'backgroundColor')).toBe('rgba(0, 0, 0, 0.12)');
    expect(await css(page, 'like', 'color')).toBe('rgba(0, 0, 0, 0.26)');
    expect(await css(page, 'like', 'boxShadow')).toBe('none');
});

test('a button, named by its aria-label or its label; a link with href', async ({ page }) => {
    await expect(page.locator('#add')).toMatchAriaSnapshot('- button "add"');
    await expect(page.locator('#navigate')).toMatchAriaSnapshot('- button "Navigate"');
    await expect(page.locator('#like')).toMatchAriaSnapshot('- button "like" [disabled]');
    await expect(page.locator('#link')).toMatchAriaSnapshot(`
        - link "To the top":
          - /url: "#basic-fab"
    `);
    await expect(page.locator('#link-disabled a.root')).toHaveAttribute('tabindex', '-1');
    // the icons are hidden from assistive technology
    await expect(page.locator('#add > svg')).toHaveAttribute('aria-hidden', 'true');
});

test('clicks: the mouse, Enter, Space; not when disabled', async ({ page }) => {
    await page.locator('tm-fab').evaluateAll(els => {
        window.clicks = [];
        for (const el of els) el.addEventListener('click', () => window.clicks.push(el.id));
    });
    await page.locator('#edit').click();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await page.locator('#like').click({ force: true });
    expect(await page.evaluate(() => window.clicks)).toEqual(['edit', 'edit', 'edit']);
    await expect(page.locator('#click-log')).toHaveText('Clicked edit');
    // the link follows its href
    await page.locator('#link').click();
    await expect(page).toHaveURL(/#basic-fab$/);
});

test('the ripple starts where the pointer goes down; the focus ripple, from the keyboard', async ({ page }) => {
    const ripple = id => page.locator(`#${id} .ripple`).evaluate(el => {
        const r = el.getBoundingClientRect(), b = el.closest('.root').getBoundingClientRect();
        return [Math.round(r.x + r.width / 2 - b.x), Math.round(r.y + r.height / 2 - b.y)];
    });
    const box = await root(page, 'extended-large').boundingBox();
    await page.mouse.move(box.x + 20, box.y + 10);
    await page.mouse.down();
    await expect.poll(() => ripple('extended-large')).toEqual([20, 10]);
    expect(await page.locator('#extended-large .ripple').evaluate(el => getComputedStyle(el).opacity)).not.toBe('0');
    await page.mouse.up();

    await page.locator('#large button').focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator('#large .focus-ripple')).toBeVisible();
    await page.locator('#large').evaluate(el => { el.disableFocusRipple = true; });
    await expect(page.locator('#large .focus-ripple')).toBeHidden();
});
