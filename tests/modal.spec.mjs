import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * tm-modal is a stylesheet (modal/modal.css), a class on a native <dialog>: these
 * check MUI's backdrop, its fade and the scroll lock, and that the dialog's
 * own behavior comes through.
 */

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    await page.goto('./demo/modal.html');
    await expect(page.locator('#basic-button')).toBeVisible();
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const backdrop = (page, id) => page.locator(`#${id}`).evaluate(e => getComputedStyle(e, '::backdrop').backgroundColor);
/** The transitions running on a dialog and on its backdrop: [property, duration, pseudo]. */
const transitions = (page, id) => page.locator(`#${id}`).evaluate(e => document.getAnimations()
    .filter(a => a.effect.target === e)
    .map(a => [a.transitionProperty, a.effect.getTiming().duration, a.effect.pseudoElement ?? '']));

test('it\'s a native dialog with a class, opened by a button with no script', async ({ page }) => {
    expect(await page.locator('#basic').evaluate(e => [e.localName, e.className])).toEqual(['dialog', 'tm-modal']);
    await page.locator('#basic-button').click();
    const dialog = page.getByRole('dialog', { name: 'Text in a modal' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAccessibleDescription('Duis mollis, est non commodo luctus, nisi erat porttitor ligula.');
    expect(await dialog.evaluate(e => e.matches(':modal'))).toBe(true);
});

test('the dialog brings no look of its own, and sits in the middle of the viewport', async ({ page }) => {
    await page.locator('#basic-button').click();
    const dialog = page.locator('#basic');
    await expect(dialog).toHaveCSS('padding', '0px');
    await expect(dialog).toHaveCSS('border-top-width', '0px');
    await expect(dialog).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    // the box is the dialog's size: the page's content, unpadded
    const [d, box] = [await dialog.boundingBox(), await dialog.locator('.box').boundingBox()];
    expect(d).toEqual(box);
    const vp = page.viewportSize();
    expect(Math.abs(d.x + d.width / 2 - vp.width / 2)).toBeLessThan(1);
    expect(Math.abs(d.y + d.height / 2 - vp.height / 2)).toBeLessThan(1);
});

test('MUI\'s Backdrop: rgba(0, 0, 0, 0.5), fading in over 225ms; gone at once on close', async ({ page }) => {
    await page.locator('#basic-button').click();
    expect(await transitions(page, 'basic')).toContainEqual(['background-color', 225, '::backdrop']);
    await expect.poll(() => backdrop(page, 'basic')).toBe('rgba(0, 0, 0, 0.5)');
    // without fade, as MUI's Modal with a plain child: the content shows at once
    await expect(page.locator('#basic')).toHaveCSS('opacity', '1');
    expect((await transitions(page, 'basic')).filter(([p]) => p === 'opacity')).toEqual([]);
    await page.keyboard.press('Escape');
    expect(await transitions(page, 'basic')).toEqual([]);
    await expect(page.locator('#basic')).toBeHidden();
});

test('closing: Escape and a click outside close it, a click inside doesn\'t; focus goes back', async ({ page }) => {
    const button = page.locator('#basic-button');
    const dialog = page.locator('#basic');
    await button.click();
    await expect(dialog).toBeVisible();
    await dialog.locator('p').click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();

    await button.click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
});

test('the page behind: inert, and its scroll locked', async ({ page }) => {
    await page.locator('#basic-button').click();
    await expect(page.locator('#basic')).toBeVisible();
    // a click on the page lands on the backdrop, which is the dialog's
    const hit = await page.evaluate(() => { const r = document.getElementById('fade-button').getBoundingClientRect(); return document.elementFromPoint(r.x + 5, r.y + 5)?.id; });
    expect(hit).toBe('basic');
    await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
    await page.mouse.move(500, 600);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.keyboard.press('Escape');
    await expect(page.locator('html')).toHaveCSS('overflow', 'visible');
});

test('data-disable-scroll-lock: the page behind still scrolls', async ({ page }) => {
    await page.locator('#scroll-button').click();
    await expect(page.locator('#scrolls')).toBeVisible();
    await expect(page.locator('html')).toHaveCSS('overflow', 'visible');
    const before = await page.evaluate(() => scrollY);
    await page.mouse.move(5, 5);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before);
});

test('nested: the child stacks on top with its own backdrop; Escape closes it first', async ({ page }) => {
    await page.locator('#parent-button').click();
    await page.locator('#child-button').click();
    const [parent, child] = [page.locator('#parent'), page.locator('#child')];
    await expect(child).toBeVisible();
    // the browser moved focus into the child, to its button
    await expect(page.locator('#child-close')).toBeFocused();
    expect(await page.evaluate(() => { const r = document.getElementById('child').getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + 10)?.closest('dialog')?.id; })).toBe('child');
    await page.keyboard.press('Escape');
    await expect(child).toBeHidden();
    await expect(parent).toBeVisible();
    await expect(page.locator('#child-button')).toBeFocused();
    // and its close command
    await page.locator('#child-button').click();
    await page.locator('#child-close').click();
    await expect(child).toBeHidden();
    await expect(parent).toBeVisible();
});

test('data-fade: the content and backdrop fade in over 225ms and out over 195ms', async ({ page }) => {
    await page.locator('#fade-button').click();
    expect(await transitions(page, 'faded')).toEqual(expect.arrayContaining([
        ['opacity', 225, ''], ['background-color', 225, '::backdrop'],
    ]));
    await expect(page.locator('#faded')).toHaveCSS('opacity', '1');
    await page.keyboard.press('Escape');
    expect(await transitions(page, 'faded')).toEqual(expect.arrayContaining([
        ['opacity', 195, ''], ['background-color', 195, '::backdrop'],
    ]));
    // still there while it fades out, then gone
    expect(await page.locator('#faded').evaluate(e => getComputedStyle(e).display)).toBe('block');
    await expect(page.locator('#faded')).toBeHidden();
});

test('data-hide-backdrop: no dimming; a click outside still closes it', async ({ page }) => {
    await page.locator('#hidden-button').click();
    await expect(page.locator('#no-backdrop')).toBeVisible();
    await page.waitForTimeout(300);
    expect(await backdrop(page, 'no-backdrop')).toBe('rgba(0, 0, 0, 0)');
    await page.mouse.click(5, 5);
    await expect(page.locator('#no-backdrop')).toBeHidden();
});

test('closedby=closerequest: a click outside does nothing; Escape and request-close fire cancel, then close', async ({ page }) => {
    const dialog = page.locator('#escape-only');
    await page.locator('#escape-button').click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(5, 5);
    await page.waitForTimeout(100);
    await expect(dialog).toBeVisible();
    await page.locator('#escape-close').click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('#events')).toHaveText('cancel close');
    await page.locator('#escape-button').click();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.locator('#events')).toHaveText('cancel close cancel close');
});

test('the theme reaches in: --mui-palette-Backdrop-bg', async ({ page }) => {
    await page.locator('#themed-button').click();
    await expect.poll(() => backdrop(page, 'themed')).toBe('rgba(25, 118, 210, 0.4)');
});

test('reduced motion: no fades', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('#fade-button').click();
    expect(await transitions(page, 'faded')).toEqual([]);
    expect(await backdrop(page, 'faded')).toBe('rgba(0, 0, 0, 0.5)');
    await page.keyboard.press('Escape');
    await expect(page.locator('#faded')).toBeHidden();
});

test('no accessibility violations with a modal open', async ({ page }) => {
    await page.locator('#parent-button').click();
    await page.locator('#child-button').click();
    await expect(page.locator('#child')).toBeVisible();
    await page.waitForTimeout(300);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' ')}`)).toEqual([]);
});
