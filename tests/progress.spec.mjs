import { test, expect } from '@playwright/test';

/**
 * demo/progress.html: the parts of MUI's Progress page that combine the two
 * progress elements with others (page code, as in MUI's demos).  Each
 * element's own props are tested in circular-progress.spec and
 * linear-progress.spec.
 */

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') page.errors.push(m.text()); });
    await page.goto('./demo/progress.html');
    await expect.poll(() => page.locator('tm-fab, tm-button, tm-circular-progress, tm-linear-progress').evaluateAll(els =>
        els.every(e => e.matches(':defined') && e.shadowRoot))).toBe(true);
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const box = loc => loc.evaluate(e => {
    const r = e.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
});
const green500 = 'rgb(76, 175, 80)';
const green700 = 'rgb(56, 142, 60)';

/** MUI's success look: green[500], green[700] on hover. */
const isGreen = async (page, el) => {
    await page.mouse.move(0, 0);
    await expect(el).toHaveCSS('background-color', green500);
    await el.hover();
    await expect(el).toHaveCSS('background-color', green700);
};

test('interactive integration, Fab: a 68px ring 6px around it while loading, then green with a check', async ({ page }) => {
    const fab = page.locator('#save');
    const ring = page.locator('#save-progress');
    await expect(ring).toBeHidden();
    await fab.click();
    await expect(ring).toBeVisible();
    await expect(ring).toHaveAccessibleName('Loading…');
    const [f, r] = [await box(fab), await box(ring)];
    expect([r.w, r.h]).toEqual([68, 68]);
    expect([r.x - f.x, r.y - f.y]).toEqual([-6, -6]);
    await expect(ring).toHaveCSS('color', green500);
    // a second click while loading doesn't restart it
    await fab.click();
    await expect(ring).toBeHidden({ timeout: 2500 });
    await isGreen(page, fab.locator('button.root'));
    await expect(fab.locator('svg.check')).toBeVisible();
    await expect(fab.locator('svg.save')).toBeHidden();
});

test('interactive integration, Button: disabled with a centered 24px spinner, then enabled and green', async ({ page }) => {
    const button = page.locator('#accept');
    const spinner = page.locator('#accept-progress');
    await button.click();
    await expect(button.getByRole('button', { name: 'Accept terms' })).toBeDisabled();
    const [b, s] = [await box(button), await box(spinner)];
    expect([s.w, s.h]).toEqual([24, 24]);
    expect(s.x + s.w / 2).toBeCloseTo(b.x + b.w / 2, 0);
    expect(s.y + s.h / 2).toBeCloseTo(b.y + b.h / 2, 0);
    await expect(spinner).toBeHidden({ timeout: 2500 });
    await expect(button.getByRole('button', { name: 'Accept terms' })).toBeEnabled();
    await isGreen(page, button.locator('button.root'));
});

test('linear with custom value text: aria-valuetext set by the page, kept alongside aria-valuenow', async ({ page }) => {
    const bar = page.getByRole('progressbar', { name: 'Elevator' });
    await expect(bar).toHaveAttribute('aria-valuemin', '1');
    await expect(bar).toHaveAttribute('aria-valuemax', '10');
    await expect(bar).toHaveAttribute('aria-valuenow', /^([2-9]|10)$/, { timeout: 2000 });
    const [now, text] = await bar.evaluate(e => [e.getAttribute('aria-valuenow'), e.getAttribute('aria-valuetext')]);
    expect(text).toBe(`Elevator at floor ${now} out of 10.`);
});

test('delaying appearance: the spinner stays hidden (and out of the accessibility tree) for 800ms, then fades in', async ({ page }) => {
    const toggle = page.locator('#toggle-loading');
    const spinner = page.locator('#delayed');
    const clicked = await toggle.evaluate(e => { e.click(); return performance.now(); });
    // still within the delay
    const early = await spinner.evaluate(e => [getComputedStyle(e).visibility, performance.now()]);
    expect(early[1] - clicked).toBeLessThan(800);
    expect(early[0]).toBe('hidden');
    await expect(toggle).toHaveText('Stop loading');
    await expect(spinner).toBeVisible();
    await expect(spinner).toHaveCSS('opacity', '1');
    await expect(spinner).toHaveAccessibleName('Loading…');
    await toggle.click();
    await expect(spinner).toBeHidden();
    await expect(toggle).toHaveText('Loading');
});

test('delaying appearance: a simulated 2 second load ends in "Success!", and Reset starts over', async ({ page }) => {
    const button = page.locator('#simulate');
    await button.click();
    await expect(button).toHaveText('Reset');
    await expect(page.locator('#query')).toBeVisible();
    await expect(page.locator('#success-text')).toBeVisible({ timeout: 2500 });
    await expect(page.locator('#query')).toBeHidden();
    await button.click();
    await expect(page.locator('#success-text')).toBeHidden();
    await expect(button).toHaveText('Simulate a load');
});

test('high frequency updates: ::part(bar1) turns the bar\'s transition off', async ({ page }) => {
    const transition = id => page.locator(`#${id}`).evaluate(e => getComputedStyle(e.shadowRoot.querySelector('.bar1')).transitionProperty);
    expect(await transition('eased')).toBe('transform');
    expect(await transition('frequent')).toBe('none');
});

test('high CPU load: disable-shrink, named', async ({ page }) => {
    await expect(page.locator('#no-shrink')).toHaveAttribute('role', 'progressbar');
    await expect(page.locator('#no-shrink')).toHaveAccessibleName('Loading…');
});
