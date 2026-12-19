import { test, expect } from '@playwright/test';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const rect = loc => loc.evaluate(el => el.getBoundingClientRect().toJSON());
/** The CSS transitions running on the host, by property. */
const running = loc => loc.evaluate(el => el.getAnimations().map(a => a.transitionProperty).sort());

test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
        if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text());
    });
    page.errors = errors;
    await page.goto('./demo/backdrop.html');
    await expect(page.locator('#show button')).toBeVisible();
    await expect.poll(() => page.locator('#basic').evaluate(el => !!el.shadowRoot && 'open' in el)).toBe(true);
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('closed by default: hidden, out of the accessibility tree, no clicks taken', async ({ page }) => {
    const b = page.locator('#basic');
    expect(await b.evaluate(el => el.open)).toBe(false);
    await expect(b).not.toHaveAttribute('open');
    expect(await css(b, 'visibility')).toBe('hidden');
    expect(await css(b, 'opacity')).toBe('0');
    await expect(page.getByRole('progressbar')).toHaveCount(0);
    // A click where the backdrop lies reaches the page under it.
    const at = await page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.id);
    expect(at).not.toBe('basic');
});

test('open: covers the viewport, half-black, content centered (MUI demo)', async ({ page }) => {
    await page.locator('#show').click();
    const b = page.locator('#basic');
    await expect(b).toHaveAttribute('open', '');
    expect(await b.evaluate(el => el.open)).toBe(true);
    await expect.poll(() => css(b, 'opacity')).toBe('1');
    expect(await css(b, 'visibility')).toBe('visible');
    expect(await css(b, 'position')).toBe('fixed');
    const vp = page.viewportSize();
    expect(await rect(b)).toMatchObject({ x: 0, y: 0, width: vp.width, height: vp.height });
    expect(await css(b, 'backgroundColor')).toBe('rgba(0, 0, 0, 0.5)');
    // the demo's sx: white, above the drawer
    expect(await css(b, 'color')).toBe('rgb(255, 255, 255)');
    expect(await css(b, 'zIndex')).toBe('1201');
    const spinner = page.getByRole('progressbar', { name: 'Loading' });
    await expect(spinner).toBeVisible();
    const s = await rect(spinner);
    expect(Math.abs(s.x + s.width / 2 - vp.width / 2)).toBeLessThan(1);
    expect(Math.abs(s.y + s.height / 2 - vp.height / 2)).toBeLessThan(1);
});

test('a click on it closes it (MUI: onClick={handleClose}), and it can open again', async ({ page }) => {
    const b = page.locator('#basic');
    await page.locator('#show').click();
    await expect.poll(() => css(b, 'opacity')).toBe('1');
    await page.mouse.click(10, 10);
    await expect(b).not.toHaveAttribute('open');
    expect(await b.evaluate(el => el.open)).toBe(false);
    await expect.poll(() => css(b, 'visibility')).toBe('hidden');
    expect(await css(b, 'opacity')).toBe('0');
    await expect(page.getByRole('progressbar')).toHaveCount(0);
    await page.locator('#show').click();
    await expect.poll(() => css(b, 'opacity')).toBe('1');
});

test('fades: 225ms in, 195ms out, MUI easing', async ({ page }) => {
    const b = page.locator('#basic');
    expect(await css(b, 'transitionProperty')).toBe('opacity, visibility');
    expect(await css(b, 'transitionDuration')).toBe('0.195s, 0.195s');
    expect(await css(b, 'transitionTimingFunction')).toContain('cubic-bezier(0.4, 0, 0.2, 1)');
    await page.locator('#show').click();
    // Visibility switches at once on opening, so the first click lands.
    expect(await css(b, 'transitionDuration')).toBe('0.225s, 0s');
    expect(await css(b, 'visibility')).toBe('visible');
    // It fades rather than jumping: the opacity transition is running right after opening.
    expect(await running(b)).toEqual(['opacity']);
    await expect.poll(() => css(b, 'opacity')).toBe('1');
    await page.mouse.click(10, 10);
    expect(await running(b)).toEqual(['opacity', 'visibility']);
    // While fading out it's still visible.
    expect(await css(b, 'visibility')).toBe('visible');
    await expect.poll(() => css(b, 'visibility')).toBe('hidden');
});

test('transitionDuration: CSS variables for enter and exit', async ({ page }) => {
    const b = page.locator('#slow');
    expect(await css(b, 'transitionDuration')).toBe('0.5s, 0.5s');
    await page.locator('#show-slow').click();
    expect(await css(b, 'transitionDuration')).toBe('1s, 0s');
    // The running fade takes the custom time.
    expect(await b.evaluate(el => el.getAnimations().map(a => a.effect.getTiming().duration))).toEqual([1000]);
});

test('open from the start fades in too (MUI: Fade appear)', async ({ page }) => {
    const opacity = await page.evaluate(async () => {
        const b = document.createElement('tm-backdrop');
        b.setAttribute('open', '');
        b.style.setProperty('--tm-backdrop-enter-duration', '2s');
        document.body.append(b);
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const o = Number(getComputedStyle(b).opacity);
        b.remove();
        return o;
    });
    expect(opacity).toBeGreaterThanOrEqual(0);
    expect(opacity).toBeLessThan(1);
});

test('invisible: transparent, but still takes the click (a click-away layer)', async ({ page }) => {
    const b = page.locator('#click-away');
    const menu = page.locator('#menu');
    await expect(b).toHaveAttribute('invisible', '');
    expect(await b.evaluate(el => el.invisible)).toBe(true);
    await expect(menu).toBeHidden();
    await page.locator('#show-menu').click();
    await expect(menu).toBeVisible();
    expect(await css(b, 'backgroundColor')).toBe('rgba(0, 0, 0, 0)');
    // Right away, with no wait for a frame: a click there would hit the backdrop.
    expect(await page.evaluate(() => document.elementFromPoint(600, 400)?.id)).toBe('click-away');
    // The click away lands on the backdrop, not on the button under it.
    await page.mouse.click(600, 400);
    await expect(menu).toBeHidden();
    await expect(b).not.toHaveAttribute('open');
});

test('properties and attributes stay in step', async ({ page }) => {
    const b = page.locator('#themed');
    await b.evaluate(el => { el.open = true; el.invisible = true; });
    await expect(b).toHaveAttribute('open', '');
    await expect(b).toHaveAttribute('invisible', '');
    expect(await css(b, 'backgroundColor')).toBe('rgba(0, 0, 0, 0)');
    await b.evaluate(el => { el.removeAttribute('invisible'); el.toggleAttribute('open', false); });
    await expect.poll(() => b.evaluate(el => [el.open, el.invisible])).toEqual([false, false]);
    await expect.poll(() => css(b, 'visibility')).toBe('hidden');
});

test('theming: --mui-palette-Backdrop-bg', async ({ page }) => {
    const b = page.locator('#themed');
    await page.locator('#show-themed').click();
    await expect.poll(() => css(b, 'opacity')).toBe('1');
    expect(await css(b, 'backgroundColor')).toBe('rgba(25, 118, 210, 0.4)');
    await expect(b).toHaveText('Click anywhere to close');
    await b.click();
    await expect(b).not.toHaveAttribute('open');
});

test('hidden attribute: display none', async ({ page }) => {
    const b = page.locator('#basic');
    await b.evaluate(el => { el.open = true; el.hidden = true; });
    expect(await css(b, 'display')).toBe('none');
});
