import { test, expect } from '@playwright/test';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const rect = loc => loc.evaluate(el => el.getBoundingClientRect().toJSON());
/** The badge part of a tm-badge. */
const badge = (page, id) => page.locator(`#${id} .badge`);
/** What the badge shows, as rendered text ('' when nothing). */
const shows = (page, id) => badge(page, id).evaluate(el => el.innerText);
const isShown = (page, id) => badge(page, id).evaluate(el => getComputedStyle(el).visibility === 'visible');

test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
        if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text());
    });
    page.errors = errors;
    await page.goto('./demo/badge.html');
    await expect.poll(() => shows(page, 'basic')).toBe('4');
    await expect.poll(() => shows(page, 'max-100')).toBe('99+');
    await expect(page.locator('#notifications button')).toBeVisible();
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('the badge: 20px pill, 12px medium text, centered on the top right corner', async ({ page }) => {
    const b = badge(page, 'basic');
    const box = await rect(b);
    expect(box.height).toBe(20);
    expect(box.width).toBe(20);
    expect(await css(b, 'borderRadius')).toBe('10px');
    expect(await css(b, 'fontSize')).toBe('12px');
    expect(await css(b, 'fontWeight')).toBe('500');
    expect(await css(b, 'paddingLeft')).toBe('6px');
    // centered on the child's top right corner
    const host = await rect(page.locator('#basic'));
    expect(box.x + box.width / 2).toBeCloseTo(host.x + host.width, 0);
    expect(box.y + box.height / 2).toBeCloseTo(host.y, 0);
    // the host wraps the 24px icon
    expect(host).toMatchObject({ width: 24, height: 24 });
});

test('colors: MUI palette, white text; default has no background', async ({ page }) => {
    expect(await css(badge(page, 'basic'), 'backgroundColor')).toBe('rgb(25, 118, 210)');
    expect(await css(badge(page, 'basic'), 'color')).toBe('rgb(255, 255, 255)');
    expect(await css(badge(page, 'secondary'), 'backgroundColor')).toBe('rgb(156, 39, 176)');
    expect(await css(badge(page, 'success'), 'backgroundColor')).toBe('rgb(46, 125, 50)');
    expect(await css(badge(page, 'default'), 'backgroundColor')).toBe('rgba(0, 0, 0, 0)');
    expect(await page.locator('#default').evaluate(el => el.color)).toBe('default');
});

test('max: numbers over max show max+, others as they are', async ({ page }) => {
    expect(await shows(page, 'max-99')).toBe('99');
    expect(await shows(page, 'max-100')).toBe('99+');
    expect(await shows(page, 'max-1000')).toBe('999+');
    expect(await shows(page, 'text')).toBe('new');
    expect(await page.locator('#max-100').evaluate(el => el.max)).toBe(99);
    // max changes at run time
    await page.locator('#max-100').evaluate(el => el.max = 100);
    await expect.poll(() => shows(page, 'max-100')).toBe('100');
    await page.locator('#max-100').evaluate(el => el.max = 9);
    await expect.poll(() => shows(page, 'max-100')).toBe('9+');
    // what's read out is what shows (the hidden part isn't in the accessibility tree)
    expect(await page.locator('#max-1000').ariaSnapshot()).toContain('999+');
    expect(await page.locator('#max-1000').ariaSnapshot()).not.toContain('1000');
});

test('badgeContent changes: the visibility demo counter', async ({ page }) => {
    await page.locator('#increase').click();
    await expect.poll(() => shows(page, 'counter')).toBe('2');
    await expect(page.locator('#counter')).toHaveAttribute('badge-content', '2');
    await page.locator('#reduce').click();
    await page.locator('#reduce').click();
    // 0 hides it
    await expect(page.locator('#counter')).toHaveAttribute('badge-content', '0');
    await expect.poll(() => isShown(page, 'counter')).toBe(false);
    expect(await css(badge(page, 'counter'), 'transform')).toBe('matrix(0, 0, 0, 0, 0, 0)');
    await page.locator('#increase').click();
    await expect.poll(() => isShown(page, 'counter')).toBe(true);
    await expect.poll(() => css(badge(page, 'counter'), 'transform')).toBe('matrix(1, 0, 0, 1, 10, -10)');
    // past max at run time
    await page.locator('#counter').evaluate(el => el.badgeContent = 150);
    await expect.poll(() => shows(page, 'counter')).toBe('99+');
});

test('hidden when 0 (unless show-zero), when empty, or when invisible', async ({ page }) => {
    expect(await isShown(page, 'zero')).toBe(false);
    expect(await isShown(page, 'show-zero')).toBe(true);
    expect(await shows(page, 'show-zero')).toBe('0');
    await page.locator('#zero').evaluate(el => el.showZero = true);
    await expect(page.locator('#zero')).toHaveAttribute('show-zero', '');
    await expect.poll(() => isShown(page, 'zero')).toBe(true);
    // no content
    await page.locator('#basic').evaluate(el => el.badgeContent = null);
    await expect(page.locator('#basic')).not.toHaveAttribute('badge-content');
    await expect.poll(() => isShown(page, 'basic')).toBe(false);
    // invisible, as a property and an attribute
    await page.locator('#secondary').evaluate(el => el.invisible = true);
    await expect(page.locator('#secondary')).toHaveAttribute('invisible', '');
    await expect.poll(() => isShown(page, 'secondary')).toBe(false);
    await page.locator('#secondary').evaluate(el => el.removeAttribute('invisible'));
    await expect.poll(() => page.locator('#secondary').evaluate(el => el.invisible)).toBe(false);
    await expect.poll(() => isShown(page, 'secondary')).toBe(true);
});

test('the show badge switch: scales out over 195ms, in over 225ms', async ({ page }) => {
    const b = badge(page, 'toggled');
    expect(await css(b, 'transitionDuration')).toBe('0.225s, 0s');
    await page.locator('#show-badge').uncheck();
    await expect(page.locator('#toggled')).toHaveAttribute('invisible', '');
    expect(await css(b, 'transitionDuration')).toBe('0.195s, 0.195s');
    expect(await b.evaluate(el => el.getAnimations().map(a => a.transitionProperty).sort())).toEqual(['transform', 'visibility']);
    // still visible while it shrinks
    expect(await css(b, 'visibility')).toBe('visible');
    await expect.poll(() => css(b, 'visibility')).toBe('hidden');
    await page.locator('#show-badge').check();
    // shows at once, then grows
    expect(await css(b, 'visibility')).toBe('visible');
    await expect.poll(() => css(b, 'transform')).toBe('matrix(1, 0, 0, 1, 4, -4)');
});

test('dot: an 8px dot with no content, shown without badgeContent', async ({ page }) => {
    const b = badge(page, 'dot');
    expect(await rect(b)).toMatchObject({ width: 8, height: 8 });
    expect(await css(b, 'borderRadius')).toBe('4px');
    expect(await isShown(page, 'dot')).toBe(true);
    expect(await shows(page, 'dot')).toBe('');
    // content is hidden on a dot
    await page.locator('#dot').evaluate(el => el.badgeContent = 5);
    await expect(page.locator('#dot')).toHaveAttribute('badge-content', '5');
    expect(await shows(page, 'dot')).toBe('');
});

test('overlap: circular moves the badge in to 14% from the corner', async ({ page }) => {
    for (const [id, inset] of [['overlap-rect', 0], ['overlap-circle', 40 * 0.14]]) {
        const host = await rect(page.locator(`#${id}`));
        const box = await rect(badge(page, id));
        expect(box.x + box.width / 2).toBeCloseTo(host.x + host.width - inset, 0);
        expect(box.y + box.height / 2).toBeCloseTo(host.y + inset, 0);
    }
});

test('anchorOrigin: each corner', async ({ page }) => {
    for (const [id, h, v] of [['top-right', 1, 0], ['top-left', 0, 0], ['bottom-right', 1, 1], ['bottom-left', 0, 1]]) {
        const host = await rect(page.locator(`#${id}`));
        const box = await rect(badge(page, id));
        expect(box.x + box.width / 2, id).toBeCloseTo(host.x + h * host.width, 0);
        expect(box.y + box.height / 2, id).toBeCloseTo(host.y + v * host.height, 0);
    }
    expect(await page.locator('#top-right').evaluate(el => el.anchorOrigin)).toBe('top right');
    await expect(page.locator('#top-right')).toHaveAttribute('anchor-origin', 'top right');
    // as a property
    await page.locator('#top-right').evaluate(el => el.anchorOrigin = 'bottom left');
    await expect(page.locator('#top-right')).toHaveAttribute('anchor-origin', 'bottom left');
    const host = await rect(page.locator('#top-right'));
    await expect.poll(async () => { const b = await rect(badge(page, 'top-right')); return Math.round(b.x + b.width / 2 - host.x); }).toBe(0);
});

test('accessibility: the button is named in full, the hidden input is out of reach', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'more than 99 notifications' })).toBeVisible();
    // The comparing input is not focusable or exposed.
    const count = page.locator('#basic .count');
    expect(await css(count, 'display')).toBe('none');
    await expect(page.getByRole('spinbutton')).toHaveCount(0);
    // A badge hidden for 0 isn't read out.
    const snapshot = await page.locator('#zero').ariaSnapshot();
    expect(snapshot).not.toContain('0');
});

test('theming: palette variables', async ({ page }) => {
    expect(await css(badge(page, 'themed'), 'backgroundColor')).toBe('rgb(0, 105, 92)');
});
