import { test, expect } from '@playwright/test';

/**
 * tm-list, tm-list-item, tm-list-item-button, tm-list-item-text and
 * tm-list-subheader against MUI's List styles; the tm-list-item-icon and
 * tm-list-item-avatar classes (on plain <div>s) are styled by the item they sit in.
 */

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    await page.goto('./demo/list.html');
    // the last ones on the page have upgraded
    await expect(page.locator('#themed-selected button')).toBeVisible();
    await expect(page.locator('#gutterless-3')).toHaveAttribute('role', 'listitem');
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const shadow = (page, sel, inner, prop) => page.locator(sel).evaluate((h, [i, p]) =>
    getComputedStyle(h.shadowRoot.querySelector(i))[p], [inner, prop]);
const css = (page, sel, prop) => page.locator(sel).evaluate((e, p) => getComputedStyle(e)[p], prop);
const box = async (page, sel) => {
    const b = await page.locator(sel).boundingBox();
    return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
};
/** A computed color as rgba(), whichever way the browser writes it. */
const rgba = s => {
    const m = s.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/);
    if (!m) return s;
    const [r, g, b] = m.slice(1, 4).map(v => Math.round(Number(v) * 255));
    return m[4] === undefined ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${Number(m[4])})`;
};

test('roles: a list of list items, or the page\'s own role; buttons and links inside', async ({ page }) => {
    await expect(page.locator('#basic-list')).toHaveAttribute('role', 'list');
    await expect(page.locator('#basic-list').getByRole('listitem')).toHaveCount(2);
    await expect(page.getByRole('navigation', { name: 'main mailbox folders' }).getByRole('button', { name: 'Inbox' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Spam' })).toHaveAttribute('href', '#basic');
    // the page's role stays: MUI's component="nav"
    await expect(page.locator('#nested-list')).toHaveAttribute('role', 'navigation');
    await expect(page.getByRole('navigation', { name: 'Nested List Items' })).toBeVisible();
});

test('list and item: MUI\'s padding, 48px rows, icon and text', async ({ page }) => {
    expect(await shadow(page, '#basic-list', '.root', 'padding')).toBe('8px 0px');
    const btn = await box(page, '#inbox');
    expect(btn.h).toBe(48);
    expect(await shadow(page, '#inbox', 'button', 'padding')).toBe('8px 16px');
    const icon = page.locator('#inbox .tm-list-item-icon');
    await expect(icon).toHaveCSS('min-width', '36px');
    await expect(icon).toHaveCSS('color', 'rgba(0, 0, 0, 0.54)');
    const text = page.locator('#inbox tm-list-item-text');
    expect(await shadow(page, '#inbox tm-list-item-text', '.primary', 'fontSize')).toBe('16px');
    expect(await shadow(page, '#inbox tm-list-item-text', '.root', 'margin')).toBe('4px 0px');
    expect((await text.boundingBox()).x - (await icon.boundingBox()).x).toBe(36);
});

test('text: secondary in body2 and text.secondary, with MUI\'s two-line margins; inset', async ({ page }) => {
    const t = '#folder-list tm-list-item-text >> nth=0';
    expect(await shadow(page, t, '.secondary', 'display')).toBe('block');
    expect(await shadow(page, t, '.secondary', 'fontSize')).toBe('14px');
    expect(await shadow(page, t, '.secondary', 'color')).toBe('rgba(0, 0, 0, 0.6)');
    expect(await shadow(page, t, '.root', 'margin')).toBe('6px 0px');
    expect((await box(page, '#folder-list tm-list-item >> nth=0')).h).toBe(72);
    await expect(page.locator('#folder-list .tm-list-item-avatar').first()).toHaveCSS('min-width', '56px');
    // inset lines up with the text beside an icon
    await expect(page.locator('#inset-list tm-list-item-text[inset]')).toHaveCSS('padding-left', '56px');
});

test('secondary action: at the right, with room for it; gutterless puts it at the edge', async ({ page }) => {
    expect(await shadow(page, '#interactive-0', '.root', 'paddingRight')).toBe('48px');
    const item = await box(page, '#interactive-0');
    const action = await box(page, '#interactive-0 tm-icon-button');
    // edge=end: MUI's -12px margin, from 16px in
    expect(action.x + action.w).toBe(item.x + item.w - 16 + 12);
    expect(action.y + action.h / 2).toBeCloseTo(item.y + item.h / 2, 0);
    // none on an item without one
    expect(await shadow(page, '#folder-list tm-list-item >> nth=0', '.secondary-action', 'display')).toBe('none');
    const g = await box(page, '#gutterless-1');
    const ga = await box(page, '#gutterless-1 tm-icon-button');
    expect(ga.x + ga.w).toBe(g.x + g.w);
    expect(await shadow(page, '#gutterless-1', '.root', 'paddingLeft')).toBe('0px');
});

test('dense: from the list to its items and text; the secondary text comes and goes', async ({ page }) => {
    await page.locator('#dense-switch').check();
    await expect(page.locator('#interactive-list')).toHaveAttribute('dense', '');
    await expect.poll(() => shadow(page, '#interactive-0', '.root', 'paddingTop')).toBe('4px');
    expect(await shadow(page, '#interactive-0 tm-list-item-text', '.primary', 'fontSize')).toBe('14px');
    await page.locator('#secondary-switch').check();
    await expect.poll(() => shadow(page, '#interactive-0 tm-list-item-text', '.root', 'marginTop')).toBe('6px');
    await page.locator('#secondary-switch').uncheck();
    await expect.poll(() => shadow(page, '#interactive-0 tm-list-item-text', '.secondary', 'display')).toBe('none');
    await expect.poll(() => shadow(page, '#interactive-0 tm-list-item-text', '.root', 'marginTop')).toBe('4px');
    // a dense item of its own
    await page.locator('#folder-list tm-list-item').first().evaluate(i => { i.dense = true; });
    await expect.poll(() => shadow(page, '#folder-list tm-list-item >> nth=0', '.root', 'paddingTop')).toBe('4px');
});

test('selected: primary at 8%, more on hover; a click selects, as in MUI\'s demo', async ({ page }) => {
    const bg = sel => shadow(page, sel, 'button', 'backgroundColor').then(rgba);
    expect(await bg('#sel-inbox')).toBe('rgba(25, 118, 210, 0.08)');
    expect(await bg('#sel-drafts')).toBe('rgba(0, 0, 0, 0)');
    await page.locator('#sel-inbox').hover();
    await expect.poll(() => bg('#sel-inbox')).toBe('rgba(25, 118, 210, 0.12)');
    await page.locator('#sel-drafts').hover();
    await expect.poll(() => bg('#sel-drafts')).toBe('rgba(0, 0, 0, 0.04)');
    await page.locator('#sel-drafts').click();
    await expect(page.locator('#sel-drafts')).toHaveAttribute('selected', '');
    await expect(page.locator('#sel-drafts')).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('#sel-inbox')).not.toHaveAttribute('selected');
    // a page theme
    expect(await bg('#themed-selected')).toBe('rgba(0, 105, 92, 0.08)');
});

test('keyboard: focus shows MUI\'s focus background; Enter presses', async ({ page }) => {
    const bg = () => shadow(page, '#toggle-inbox', 'button', 'backgroundColor').then(rgba);
    await page.locator('#nested-list tm-list-item-button').nth(1).focus();
    await page.keyboard.press('Tab');
    await expect.poll(bg).toBe('rgba(0, 0, 0, 0.12)');
    await expect(page.locator('#inbox-children')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.locator('#toggle-inbox')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#inbox-children')).toBeHidden();
});

test('the ripple starts where the pointer goes down', async ({ page }) => {
    const ripple = () => page.locator('#sel-drafts .ripple').evaluate(el => {
        const r = el.getBoundingClientRect(), b = el.closest('.root').getBoundingClientRect();
        return [Math.round(r.x + r.width / 2 - b.x), Math.round(r.y + r.height / 2 - b.y)];
    });
    // the mouse doesn't scroll: bring it into view first
    await page.locator('#sel-drafts').scrollIntoViewIfNeeded();
    const bb = await page.locator('#sel-drafts').boundingBox();
    await page.mouse.move(bb.x + 100, bb.y + 10);
    await page.mouse.down();
    await expect.poll(ripple).toEqual([100, 10]);
    expect(await page.locator('#sel-drafts .ripple').evaluate(el => getComputedStyle(el).opacity)).not.toBe('0');
    await page.mouse.up();
    // no focus ripple: MUI's ListItemButton has none
    expect(await page.locator('#sel-drafts .focus-ripple').count()).toBe(0);
});

test('align-items flex-start: avatars and icons stay at the top', async ({ page }) => {
    await expect(page.locator('#align-1 .tm-list-item-avatar')).toHaveCSS('margin-top', '8px');
    // the avatar at the top: the item's padding, then its own margin
    const item = await box(page, '#align-1');
    const avatar = await box(page, '#align-1 .tm-list-item-avatar');
    expect(avatar.y - item.y).toBe(16);
    await expect(page.locator('#folder-list .tm-list-item-avatar').first()).toHaveCSS('margin-top', '0px');
});

test('subheader: MUI\'s type, sticky in a scrolling list, and no list padding above it', async ({ page }) => {
    const s = page.locator('#nested-list-subheader');
    await expect(s).toHaveCSS('line-height', '48px');
    await expect(s).toHaveCSS('font-size', '14px');
    await expect(s).toHaveCSS('font-weight', '500');
    await expect(s).toHaveCSS('color', 'rgba(0, 0, 0, 0.6)');
    await expect(s).toHaveCSS('position', 'sticky');
    expect(await shadow(page, '#nested-list', '.root', 'paddingTop')).toBe('0px');
    // pinned: the section's subheader stays at the top as the list scrolls
    const list = page.locator('#pinned-list');
    await list.evaluate(l => { l.scrollTop = 100; });
    const lb = await list.boundingBox();
    const first = await page.locator('#pinned-list tm-list-subheader').first().boundingBox();
    expect(Math.round(first.y)).toBe(Math.round(lb.y));
});

test('properties reflect to the attributes the CSS keys off', async ({ page }) => {
    const item = page.locator('#folder-list tm-list-item').first();
    await item.evaluate(i => { i.divider = true; i.disableGutters = true; i.alignItems = 'flex-start'; });
    await expect(item).toHaveAttribute('divider', '');
    await expect(item).toHaveAttribute('disable-gutters', '');
    await expect(item).toHaveAttribute('align-items', 'flex-start');
    expect(await shadow(page, '#folder-list tm-list-item >> nth=0', '.root', 'borderBottomWidth')).toBe('1px');
    const btn = page.locator('#sel-trash');
    await btn.evaluate(b => { b.disabled = true; });
    await expect(btn).toHaveAttribute('disabled', '');
    expect(await shadow(page, '#sel-trash', 'button', 'opacity')).toBe('0.38');
    await page.locator('#basic-list').evaluate(l => { l.disablePadding = true; });
    await expect(page.locator('#basic-list')).toHaveAttribute('disable-padding', '');
    await expect.poll(() => shadow(page, '#basic-list', '.root', 'paddingTop')).toBe('0px');
});
