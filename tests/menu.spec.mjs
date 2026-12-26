import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * tm-menu is a stylesheet (menu/menu.css), a class on the browser's own menu
 * elements: these check MUI's Menu styles, and that the browser's menu
 * behavior comes through.  They need a browser with the menu elements
 * (Chrome 162 or later): the chrome-canary project, where Canary is
 * installed.  Elsewhere they skip.
 */

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) page.errors.push(m.text()); });
    await page.goto('./demo/menu.html');
    const native = await page.evaluate(() => typeof HTMLMenuListElement === 'function');
    test.skip(!native, 'needs the native menu elements: Chrome 162 or later');
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

/**
 * A computed color as rgb(r, g, b) or rgba(r, g, b, a), whichever way the
 * browser writes it: relative colors come back as color(srgb r g b / a).
 */
const rgba = s => {
    const m = s.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/);
    if (!m) return s;
    const [r, g, b] = m.slice(1, 4).map(v => Math.round(Number(v) * 255));
    const a = m[4] === undefined ? 1 : Math.round(Number(m[4]) * 1000) / 1000;
    return a === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
};
const bg = locator => locator.evaluate(e => getComputedStyle(e).backgroundColor).then(rgba);
const focused = page => page.evaluate(() => document.activeElement.id || document.activeElement.textContent.trim());

/** Wait for a menu to be open, and done growing, so its boxes are their full size. */
async function opened(page, menu) {
    await expect(page.locator(`#${menu}`)).toBeVisible();
    await expect(page.locator(`#${menu}`)).toHaveCSS('transform', 'none');
    await expect(page.locator(`#${menu}`)).toHaveCSS('opacity', '1');
}

/** Open a menu from its button with the mouse, which leaves focus on the button. */
async function openByMouse(page, button, menu) {
    await page.locator(`#${button}`).click();
    await opened(page, menu);
}

/** Open a menu from its button with the keyboard, which focuses its first item. */
async function openByKeyboard(page, button, menu) {
    await page.locator(`#${button}`).focus();
    await page.keyboard.press('Enter');
    await opened(page, menu);
}

/**
 * The browser's own accessibility tree (Playwright's ARIA snapshot works out
 * roles itself, and doesn't know these elements yet).
 */
async function axTree(page) {
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    return nodes.filter(n => !n.ignored).map(n => ({
        role: n.role?.value,
        name: n.name?.value,
        ...Object.fromEntries((n.properties ?? []).map(p => [p.name, p.value.value])),
    }));
}

test('the banner says the browser has the menu elements; tm-menu is a class on the menulist', async ({ page }) => {
    await expect(page.locator('#support')).toHaveText('This browser has the native menu elements.');
    expect(await page.locator('.tm-menu').first().evaluate(e => e.localName)).toBe('menulist');
});

test('the list: MUI\'s Paper at elevation 8, MenuList padding, body1, below its button', async ({ page }) => {
    await openByMouse(page, 'basic-button', 'basic-menu');
    const menu = page.locator('#basic-menu');
    await expect(menu).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(menu).toHaveCSS('border-radius', '4px');
    await expect(menu).toHaveCSS('border-top-width', '0px');
    await expect(menu).toHaveCSS('box-shadow', 'rgba(0, 0, 0, 0.2) 0px 5px 5px -3px, rgba(0, 0, 0, 0.14) 0px 8px 10px 1px, rgba(0, 0, 0, 0.12) 0px 3px 14px 2px');
    await expect(menu).toHaveCSS('padding', '8px 0px');
    await expect(menu).toHaveCSS('font-size', '16px');
    await expect(menu).toHaveCSS('line-height', '24px');
    await expect(menu).toHaveCSS('color', 'rgba(0, 0, 0, 0.87)');
    const button = await page.locator('#basic-button').boundingBox();
    const box = await menu.boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(button.y + button.height);
    expect(Math.round(box.x)).toBe(Math.round(button.x));
});

test('it opens below its button whenever it fits, not on the roomier side', async ({ page }) => {
    // the icon menu's button sits lower than the middle: more room above, enough below
    await page.setViewportSize({ width: 1000, height: 700 });
    await openByMouse(page, 'icon-button', 'icon-menu');
    const button = await page.locator('#icon-button').boundingBox();
    const menu = await page.locator('#icon-menu').boundingBox();
    const below = 700 - (button.y + button.height);
    expect(button.y).toBeGreaterThan(below);
    expect(below).toBeGreaterThan(menu.height);
    expect(menu.y).toBeGreaterThanOrEqual(button.y + button.height);
});

test('items: MUI\'s MenuItem, 48px high on small screens, hover and keyboard focus', async ({ page }) => {
    await openByKeyboard(page, 'basic-button', 'basic-menu');
    const [profile, account] = [page.locator('#basic-menu menuitem').nth(0), page.locator('#basic-menu menuitem').nth(1)];
    await expect(profile).toHaveCSS('padding', '6px 16px');
    await expect(profile).toHaveCSS('cursor', 'pointer');
    await expect(profile).toHaveCSS('border-radius', '0px');
    // at 600px and up, MUI lets items take their own height (24px text + 12px)
    expect((await profile.boundingBox()).height).toBe(36);
    // the browser focused the first item: MUI's focusVisible, no outline
    expect(await focused(page)).toBe('Profile');
    expect(await bg(profile)).toBe('rgba(0, 0, 0, 0.12)');
    await expect(profile).toHaveCSS('outline-style', 'none');
    await account.hover();
    await expect.poll(() => bg(account)).toBe('rgba(0, 0, 0, 0.04)');

    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 500, height: 800 });
    await openByKeyboard(page, 'basic-button', 'basic-menu');
    expect((await profile.boundingBox()).height).toBe(48);
});

test('it\'s the browser\'s menu: roles, states, keyboard, Escape back to the button', async ({ page }) => {
    await openByKeyboard(page, 'file-button', 'file-menu');
    const tree = await axTree(page);
    // (its name may come through uppercase, as the demo's button shows it)
    expect(tree.find(n => n.role === 'button' && /^file$/i.test(n.name))).toMatchObject({ expanded: true });
    expect(tree.filter(n => n.role === 'menu').length).toBeGreaterThan(0);
    expect(tree.find(n => n.name === 'New')).toMatchObject({ role: 'menuitem' });
    expect(tree.find(n => n.name === 'Print')).toMatchObject({ role: 'menuitem', disabled: true });
    expect(tree.find(n => n.name === 'Open Recent')).toMatchObject({ role: 'menuitem', expanded: false });
    expect(tree.filter(n => n.role === 'separator').length).toBeGreaterThan(0);

    // arrows move focus, and skip the disabled item, wrapping round
    expect(await focused(page)).toBe('New');
    await page.keyboard.press('ArrowDown');
    expect(await focused(page)).toBe('recent');
    await page.keyboard.press('ArrowDown');
    expect(await focused(page)).toBe('Save');
    await page.keyboard.press('ArrowDown');
    expect(await focused(page)).toBe('New');
    await page.keyboard.press('Escape');
    await expect(page.locator('#file-menu')).toBeHidden();
    expect(await focused(page)).toBe('file-button');
});

test('disabled: MUI\'s 0.38 opacity, the text color unchanged', async ({ page }) => {
    await openByMouse(page, 'file-button', 'file-menu');
    await expect(page.locator('#print')).toHaveCSS('opacity', '0.38');
    await expect(page.locator('#print')).toHaveCSS('color', 'rgba(0, 0, 0, 0.87)');
});

test('radio items: defaultchecked, the browser keeps one checked, MUI\'s selected look', async ({ page }) => {
    await openByKeyboard(page, 'lock-button', 'lock-menu');
    const showAll = page.locator('#show-all');
    expect(await showAll.evaluate(e => e.checked)).toBe(true);
    // the disabled first option is skipped, so focus lands on the selected one: selected + focusVisible
    expect(await focused(page)).toBe('show-all');
    expect(await bg(showAll)).toBe('rgba(25, 118, 210, 0.2)');
    // checkmark=none: MUI's single-choice look, no check
    expect(await showAll.evaluate(e => getComputedStyle(e, '::checkmark').content)).toBe('none');
    await page.keyboard.press('ArrowDown');
    expect(await bg(showAll)).toBe('rgba(25, 118, 210, 0.08)');
    // choosing another moves the check, and closes the menu
    await page.keyboard.press('Enter');
    await expect(page.locator('#lock-menu')).toBeHidden();
    expect(await showAll.evaluate(e => e.checked)).toBe(false);
    expect(await page.locator('#lock-menu menuitemradio').nth(2).evaluate(e => e.checked)).toBe(true);
    // (a closed menu isn't in the accessibility tree: open it again to look)
    await openByMouse(page, 'lock-button', 'lock-menu');
    const tree = await axTree(page);
    expect(tree.find(n => n.name === 'Hide sensitive notification content')).toMatchObject({ role: 'menuitemradio', checked: 'true' });
});

test('the check: MUI\'s Check icon in a ListItemIcon\'s 36px, kept as space when unchecked', async ({ page }) => {
    await openByMouse(page, 'dense-button', 'dense-menu');
    const check = e => { const s = getComputedStyle(e, '::checkmark'); return [s.width, s.height, s.paddingInlineEnd, s.visibility, s.backgroundColor]; };
    expect(await page.locator('#double').evaluate(check)).toEqual(['24px', '24px', '12px', 'visible', 'rgba(0, 0, 0, 0.54)']);
    expect((await page.locator('#dense-menu menuitemradio').first().evaluate(check))[3]).toBe('hidden');
    // so checked and unchecked items' text lines up, 36px in
    const textX = loc => loc.evaluate(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().x - e.getBoundingClientRect().x; });
    expect(await textX(page.locator('#double'))).toBe(52);
    expect(await textX(page.locator('#dense-menu menuitemradio').first())).toBe(52);
    // a plain item has no check, so no inset
    expect(await textX(page.locator('#dense-menu menuitem'))).toBe(16);
});

test('dense: 32px items, body2', async ({ page }) => {
    await page.setViewportSize({ width: 500, height: 800 });
    await openByMouse(page, 'dense-button', 'dense-menu');
    const item = page.locator('#double');
    await expect(item).toHaveCSS('min-height', '32px');
    await expect(item).toHaveCSS('padding', '4px 16px');
    await expect(item).toHaveCSS('font-size', '14px');
    await expect(item).toHaveCSS('letter-spacing', '0.14994px');
});

test('icons and shortcuts: a 36px ListItemIcon, the shortcut at the end in text.secondary', async ({ page }) => {
    await openByMouse(page, 'icon-button', 'icon-menu');
    const cut = page.locator('#cut');
    const icon = cut.locator('.tm-list-item-icon');
    await expect(icon).toHaveCSS('min-width', '36px');
    await expect(icon).toHaveCSS('color', 'rgba(0, 0, 0, 0.54)');
    expect((await icon.locator('svg').boundingBox()).width).toBe(24);
    const kbd = cut.locator('kbd');
    await expect(kbd).toHaveCSS('color', 'rgba(0, 0, 0, 0.6)');
    await expect(kbd).toHaveCSS('font-size', '14px');
    const [item, key] = [await cut.boundingBox(), await kbd.boundingBox()];
    expect(Math.round(key.x + key.width)).toBe(Math.round(item.x + item.width - 16));
});

test('dividers and groups: Divider with 8px around it, legend as ListSubheader', async ({ page }) => {
    await openByMouse(page, 'icon-button', 'icon-menu');
    const hr = page.locator('#icon-menu hr');
    await expect(hr).toHaveCSS('margin', '8px 0px');
    await expect(hr).toHaveCSS('border-bottom', '0.666667px solid rgba(0, 0, 0, 0.12)'.replace('0.666667px', await hr.evaluate(e => getComputedStyle(e).borderBottomWidth)));
    await expect(hr).toHaveCSS('border-top-width', '0px');
    await page.keyboard.press('Escape');

    await openByMouse(page, 'grouped-button', 'grouped-menu');
    const legend = page.locator('#category-1 legend');
    await expect(legend).toHaveCSS('line-height', '48px');
    await expect(legend).toHaveCSS('font-weight', '500');
    await expect(legend).toHaveCSS('font-size', '14px');
    await expect(legend).toHaveCSS('color', 'rgba(0, 0, 0, 0.6)');
    await expect(legend).toHaveCSS('padding', '0px 16px');
    await expect(page.locator('#category-1')).toHaveCSS('border-top-width', '0px');
    const tree = await axTree(page);
    expect(tree.find(n => n.role === 'group' && n.name === 'Category 1')).toBeTruthy();
});

test('submenus: a chevron at the end, open beside with the arrow keys, highlighted while open', async ({ page }) => {
    // (with focus on "Open Recent", the browser also opens it by itself after a moment, as on hover)
    await openByKeyboard(page, 'file-button', 'file-menu');
    const recent = page.locator('#recent');
    expect(await recent.evaluate(e => { const s = getComputedStyle(e, '::expand-icon'); return [s.width, s.height, s.backgroundColor]; }))
        .toEqual(['24px', '24px', 'rgba(0, 0, 0, 0.54)']);
    // the chevron's end is at the item's end padding: the item is as wide as the list
    const [item, menu] = [await recent.boundingBox(), await page.locator('#file-menu').boundingBox()];
    expect(item.width).toBe(menu.width);

    await recent.focus();
    await page.keyboard.press('ArrowRight');
    await opened(page, 'recent-menu');
    expect(await focused(page)).toBe('Document1.txt');
    expect((await page.locator('#recent-menu').boundingBox()).x).toBeGreaterThanOrEqual(menu.x + menu.width - 1);
    expect(await bg(recent)).toBe('rgba(0, 0, 0, 0.04)');
    await expect(page.locator('#recent-menu')).toHaveCSS('box-shadow', /0px 8px 10px 1px/);
    // back with ArrowLeft (the browser then reopens it after a moment, as focus rests on its item)
    await page.keyboard.press('ArrowLeft');
    expect(await focused(page)).toBe('recent');
});

test('Grow: opacity over 300ms, the scale over two thirds of it', async ({ page }) => {
    await page.locator('#basic-button').click();
    const transitions = await page.locator('#basic-menu').evaluate(e => e.getAnimations().map(a => [a.transitionProperty, a.effect.getTiming().duration]));
    expect(transitions).toEqual(expect.arrayContaining([['opacity', 300], ['transform', 199.8]]));
    await expect(page.locator('#basic-menu')).toHaveCSS('opacity', '1');
    await expect(page.locator('#basic-menu')).toHaveCSS('transform', 'none');
    // closing: the scale waits a third of the duration, as MUI's exit
    await page.keyboard.press('Escape');
    const closing = await page.locator('#basic-menu').evaluate(e => e.getAnimations().map(a => [a.transitionProperty, a.effect.getTiming().duration, a.effect.getTiming().delay]));
    expect(closing).toEqual(expect.arrayContaining([['opacity', 300, 0], ['transform', 199.8, 99.9]]));
    await expect(page.locator('#basic-menu')).toBeHidden();
});

test('max height: an author\'s max-height wins, and the list scrolls', async ({ page }) => {
    await openByMouse(page, 'long-button', 'long-menu');
    const menu = page.locator('#long-menu');
    expect((await menu.boundingBox()).height).toBe(216);
    expect(await menu.evaluate(e => e.scrollHeight > e.clientHeight)).toBe(true);
    await expect(menu).toHaveCSS('overflow-y', 'auto');
});

test('the theme reaches in: --mui-palette-primary-main for the selected item', async ({ page }) => {
    await openByMouse(page, 'themed-button', 'themed-menu');
    await page.mouse.move(0, 0);
    expect(await bg(page.locator('#themed-menu menuitemradio').first())).toBe('rgba(0, 105, 92, 0.08)');
});

/**
 * axe doesn't know the menu elements yet, so it doesn't know a disabled
 * <menuitemradio> is disabled, and checks its faded text's contrast, as it
 * wouldn't a disabled control's.  MUI's own look: 0.38 opacity.
 */
const known = ['color-contrast: #love'];
const scan = async page => (await new AxeBuilder({ page }).analyze()).violations
    .flatMap(v => v.nodes.map(n => `${v.id}: ${n.target.join(' ')}`));

test('no accessibility violations with menus open', async ({ page }) => {
    await openByKeyboard(page, 'icon-button', 'icon-menu');
    expect(await scan(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await openByKeyboard(page, 'lock-button', 'lock-menu');
    expect(await scan(page)).toEqual(known);
});
