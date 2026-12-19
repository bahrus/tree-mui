import { test, expect } from '@playwright/test';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const rect = loc => loc.evaluate(el => el.getBoundingClientRect().toJSON());
/** The app bar's own <header>, not a nested button's root. */
const root = (page, id) => page.locator(`#${id} header.root`);
const toolbar = (page, id) => page.locator(`#${id} .toolbar`);

const shadow4 = 'rgba(0, 0, 0, 0.2) 0px 2px 4px -1px, rgba(0, 0, 0, 0.14) 0px 4px 5px 0px, rgba(0, 0, 0, 0.12) 0px 1px 10px 0px';

test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    page.errors = errors;
    await page.goto('./demo/app-bar.html');
    await expect(page.locator('#menu button')).toBeVisible();
    await expect(page.locator('#login button')).toBeVisible();
    await expect(page.locator('#basic')).toHaveAttribute('color', 'primary');
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('primary by default: MUI blue, white text, elevation 4, square', async ({ page }) => {
    const r = root(page, 'basic');
    expect(await css(r, 'backgroundColor')).toBe('rgb(25, 118, 210)');
    expect(await css(r, 'color')).toBe('rgb(255, 255, 255)');
    expect(await css(r, 'boxShadow')).toBe(shadow4);
    expect(await css(r, 'borderRadius')).toBe('0px');
    expect(await css(page.locator('#basic'), 'zIndex')).toBe('1100');
});

test('the toolbar: 64px tall, 24px gutters on desktop', async ({ page }) => {
    expect((await rect(page.locator('#basic'))).height).toBe(64);
    expect(await css(toolbar(page, 'basic'), 'padding')).toBe('0px 24px');
    expect((await rect(page.locator('#dense'))).height).toBe(48);
    expect(await css(toolbar(page, 'no-gutters'), 'padding')).toBe('0px');
});

test('the toolbar: 56px and 16px gutters on a phone, 48px in landscape', async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 800 });
    expect((await rect(page.locator('#basic'))).height).toBe(56);
    expect(await css(toolbar(page, 'basic'), 'padding')).toBe('0px 16px');
    // (A title-only bar: the large menu button is 52px, so that bar stays 52px, in MUI too.)
    await page.setViewportSize({ width: 590, height: 400 });
    expect((await rect(page.locator('#secondary'))).height).toBe(48);
});

test('layout: menu at the edge, title takes the free space, login at the end', async ({ page }) => {
    const bar = await rect(page.locator('#basic'));
    const menu = await rect(page.locator('#menu'));
    const title = await rect(page.locator('#basic [slot=title]'));
    const login = await rect(page.locator('#login'));
    // gutter 24px, less the edge=start icon button's 12px
    expect(menu.left - bar.left).toBe(12);
    expect(title.left - menu.right).toBe(16);
    expect(Math.round(bar.right - login.right)).toBe(24);
    expect(Math.round(login.left - title.right)).toBe(0);
    // vertically centered
    expect(Math.round(menu.top + menu.height / 2)).toBe(Math.round(bar.top + bar.height / 2));
    const t = page.locator('#basic [slot=title]');
    expect(await css(t, 'fontSize')).toBe('20px');
    expect(await css(t, 'fontWeight')).toBe('500');
    // color=inherit buttons take the bar's white
    expect(await css(page.locator('#login button'), 'color')).toBe('rgb(255, 255, 255)');
});

test('colors and elevation 0', async ({ page }) => {
    expect(await css(root(page, 'secondary'), 'backgroundColor')).toBe('rgb(156, 39, 176)');
    expect(await css(root(page, 'default'), 'backgroundColor')).toBe('rgb(245, 245, 245)');
    expect(await css(root(page, 'default'), 'color')).toBe('rgba(0, 0, 0, 0.87)');
    expect(await css(root(page, 'transparent'), 'backgroundColor')).toBe('rgba(0, 0, 0, 0)');
    expect(await css(root(page, 'transparent'), 'boxShadow')).toBe('none');
    expect(await css(root(page, 'transparent'), 'color')).toBe('rgba(0, 0, 0, 0.87)');
});

test('properties reflect to attributes', async ({ page }) => {
    const bar = page.locator('#secondary');
    expect(await bar.evaluate(el => [el.position, el.color, el.elevation, el.variant, el.disableGutters]))
        .toEqual(['static', 'secondary', 4, 'regular', false]);
    await bar.evaluate(el => { el.color = 'error'; el.elevation = 0; el.variant = 'dense'; el.disableGutters = true; });
    await expect(bar).toHaveAttribute('color', 'error');
    await expect(bar).toHaveAttribute('elevation', '0');
    await expect(bar).toHaveAttribute('variant', 'dense');
    await expect(bar).toHaveAttribute('disable-gutters');
    expect(await css(root(page, 'secondary'), 'backgroundColor')).toBe('rgb(211, 47, 47)');
    await expect.poll(() => css(root(page, 'secondary'), 'boxShadow')).toBe('none'); // after the transition
    expect((await rect(bar)).height).toBe(48);
});

test('fixed by default: stays at the top of the viewport', async ({ page }) => {
    await page.evaluate(() => {
        const b = document.createElement('tm-app-bar');
        b.id = 'fixed';
        b.innerHTML = '<span slot=title>Fixed</span>';
        document.body.append(b);
        document.body.style.height = '3000px';
    });
    await expect(page.locator('#fixed')).toHaveAttribute('position', 'fixed');
    await page.mouse.wheel(0, 1000);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(500);
    const r = await rect(page.locator('#fixed'));
    expect(r.top).toBe(0);
    expect(r.width).toBe(await page.evaluate(() => document.documentElement.clientWidth));
});

test('sticky and absolute, in their containers', async ({ page }) => {
    const frame = page.locator('#sticky-frame');
    await frame.evaluate(el => el.scrollTop = 120);
    const f = await rect(frame), s = await rect(page.locator('#sticky'));
    expect(Math.round(s.top - f.top)).toBe(1); // the frame's border
    const a = await rect(page.locator('#absolute'));
    const af = await rect(page.locator('#absolute').locator('xpath=..'));
    expect(Math.round(a.top - af.top)).toBe(1);
    expect(Math.round(af.right - a.right)).toBe(1);
});

test('a header: the banner landmark at the top of the page, none inside main', async ({ page }) => {
    await expect(page.getByRole('banner')).toHaveCount(0);
    await page.evaluate(() => {
        const b = document.createElement('tm-app-bar');
        b.id = 'top';
        b.setAttribute('position', 'static');
        b.innerHTML = '<span slot=title>Top</span>';
        document.body.prepend(b);
    });
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.locator('#top').getByRole('banner')).toBeVisible();
});

test('the buttons are named and reachable', async ({ page }) => {
    await expect(page.locator('#basic').getByRole('button', { name: 'menu' })).toBeVisible();
    await expect(page.locator('#basic').getByRole('button', { name: 'Login' })).toBeVisible();
    await expect(page.locator('#account').getByRole('button', { name: 'account of current user' })).toBeVisible();
});

test('theming through the MUI CSS variables', async ({ page }) => {
    expect(await css(root(page, 'themed'), 'backgroundColor')).toBe('rgb(106, 27, 154)');
});
