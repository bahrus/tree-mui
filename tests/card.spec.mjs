import { test, expect } from '@playwright/test';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const rect = loc => loc.evaluate(el => el.getBoundingClientRect().toJSON());
/** A part of the shadow root. */
const part = (page, id, name) => name === 'root'
    ? page.locator(`#${id} > .root`).first()
    : page.locator(`#${id} .root > [part~=${name}]`).first();
/** Which sections show. */
const shown = (page, id) => page.locator(`#${id} .root > *`).evaluateAll(
    els => els.filter(e => e.checkVisibility()).map(e => e.className));

const shadow1 = 'rgba(0, 0, 0, 0.2) 0px 2px 1px -1px, rgba(0, 0, 0, 0.14) 0px 1px 1px 0px, rgba(0, 0, 0, 0.12) 0px 1px 3px 0px';

test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    page.errors = errors;
    await page.goto('./demo/card.html');
    await expect(page.locator('#learn-more button')).toBeVisible();
    await expect(page.locator('#settings button')).toBeVisible();
    await expect(page.locator('#basic .avatar slot')).toHaveClass(/empty/);
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('a Paper: elevation 1, rounded, overflow hidden', async ({ page }) => {
    const root = part(page, 'basic', 'root');
    expect(await css(root, 'boxShadow')).toBe(shadow1);
    expect(await css(root, 'borderRadius')).toBe('4px');
    expect(await css(root, 'overflow')).toBe('hidden');
    expect(await css(root, 'backgroundColor')).toBe('rgb(255, 255, 255)');
});

test('only the sections in use show', async ({ page }) => {
    expect(await shown(page, 'basic')).toEqual(['content', 'actions']);
    expect(await shown(page, 'complex')).toEqual(['header', 'media', 'content', 'actions']);
    expect(await shown(page, 'media')).toEqual(['media', 'content', 'actions']);
    expect(await shown(page, 'media-only')).toEqual(['media']);
    expect(await shown(page, 'themed')).toEqual(['header']);
    // The media-only card is exactly its image.
    expect((await rect(page.locator('#media-only'))).height).toBe(100);
});

test('a section appears when something is slotted later, and goes when it leaves', async ({ page }) => {
    const card = page.locator('#raised');
    await card.evaluate(el => {
        const t = document.createElement('span');
        t.slot = 'title';
        t.textContent = 'Added later';
        t.id = 'late-title';
        el.append(t);
    });
    await expect.poll(() => shown(page, 'raised')).toEqual(['header', 'content']);
    await page.locator('#late-title').evaluate(el => el.remove());
    await expect.poll(() => shown(page, 'raised')).toEqual(['content']);
});

test('content padding: 16px, 24px at the bottom without actions', async ({ page }) => {
    expect(await css(part(page, 'basic', 'content'), 'padding')).toBe('16px');
    expect(await css(part(page, 'raised', 'content'), 'padding')).toBe('16px 16px 24px');
});

test('header: avatar, title, subheader and action laid out as in MUI', async ({ page }) => {
    expect(await css(part(page, 'complex', 'header'), 'padding')).toBe('16px');
    const avatar = await rect(page.locator('#complex [slot=avatar]'));
    const title = await rect(page.locator('#complex [slot=title]'));
    const sub = await rect(page.locator('#complex [slot=subheader]'));
    const action = await rect(page.locator('#settings'));
    const card = await rect(page.locator('#complex'));
    expect(title.left - avatar.right).toBe(16);
    expect(sub.top).toBeGreaterThanOrEqual(title.bottom);
    // The action is at the top right, pulled 8px into the padding and 4px up.
    expect(card.right - action.right).toBe(8);
    expect(action.top - card.top).toBe(12);
    // With an avatar, title and subheader are body2.
    expect(await css(page.locator('#complex [slot=title]'), 'fontSize')).toBe('14px');
    expect(await css(page.locator('#complex [slot=subheader]'), 'color')).toBe('rgba(0, 0, 0, 0.6)');
    // Without one, the title is h5 and the subheader body1.
    expect(await css(page.locator('#complex-spacing [slot=title]'), 'fontSize')).toBe('24px');
    expect(await css(page.locator('#complex-spacing [slot=subheader]'), 'fontSize')).toBe('16px');
});

test('media fills the width at its own height, image or background', async ({ page }) => {
    const img = await rect(page.locator('#complex [slot=media]'));
    const card = await rect(page.locator('#complex'));
    expect(img.width).toBe(card.width);
    expect(img.height).toBe(194);
    expect(await css(page.locator('#complex [slot=media]'), 'objectFit')).toBe('cover');
    expect(await css(page.locator('#media-bg [slot=media]'), 'backgroundSize')).toBe('cover');
    expect((await rect(page.locator('#media-bg [slot=media]'))).width).toBe((await rect(page.locator('#media-bg'))).width);
});

test('actions: 8px padding, 8px apart, none with disable-spacing', async ({ page }) => {
    expect(await css(part(page, 'complex', 'actions'), 'padding')).toBe('8px');
    const gap = async id => {
        const [a, b] = await page.locator(`#${id} [slot=actions]`).evaluateAll(els => els.map(e => e.getBoundingClientRect().toJSON()));
        return b.left - a.right;
    };
    expect(await gap('complex')).toBe(8);
    expect(await gap('complex-spacing')).toBe(0);
    const card = page.locator('#complex-spacing');
    expect(await card.evaluate(el => el.disableSpacing)).toBe(true);
    await card.evaluate(el => el.disableSpacing = false);
    await expect(card).not.toHaveAttribute('disable-spacing');
    expect(await gap('complex-spacing')).toBe(8);
});

test('outlined, raised, square, as attributes and properties', async ({ page }) => {
    const outlined = part(page, 'outlined', 'root');
    expect(await css(outlined, 'boxShadow')).toBe('none');
    expect(await css(outlined, 'borderTopColor')).toBe('rgba(0, 0, 0, 0.12)');
    expect(await css(part(page, 'raised', 'root'), 'boxShadow')).toContain('0px 8px 10px 1px');
    expect(await css(part(page, 'square', 'root'), 'borderRadius')).toBe('0px');
    const basic = page.locator('#basic');
    expect(await basic.evaluate(el => [el.raised, el.variant, el.square])).toEqual([false, 'elevation', false]);
    await basic.evaluate(el => { el.raised = true; el.variant = 'outlined'; });
    await expect(basic).toHaveAttribute('raised', '');
    await expect(basic).toHaveAttribute('variant', 'outlined');
    await expect.poll(() => css(part(page, 'basic', 'root'), 'borderTopWidth')).toBe('1px');
});

test('theming through the MUI CSS variables', async ({ page }) => {
    const root = part(page, 'themed', 'root');
    expect(await css(root, 'backgroundColor')).toBe('rgb(243, 229, 245)');
    expect(await css(root, 'borderRadius')).toBe('16px');
    expect(await css(root, 'borderTopColor')).toBe('rgba(106, 27, 154, 0.3)');
});

test('the buttons in the card are reachable and named', async ({ page }) => {
    for (const name of ['settings', 'add to favorites', 'share']) {
        await expect(page.locator('#complex').getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(page.locator('#complex').getByRole('img', { name: 'Paella dish' })).toBeVisible();
});
