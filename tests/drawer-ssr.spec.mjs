import { test, expect } from '@playwright/test';

/**
 * Holds back the matching requests until the returned function is called.
 * @param {string[]} globs
 */
async function hold(page, globs) {
    let release;
    const gate = new Promise(r => release = r);
    for (const glob of globs) {
        await page.route(glob, async route => { await gate; await route.continue(); });
    }
    return release;
}

/**
 * The boxes of what shows: every element in the docked drawers, the frames'
 * content beside them, and the buttons.
 */
const boxes = page => page.evaluate(() => {
    const box = el => {
        const r = el.getBoundingClientRect();
        return [r.x, r.y, r.width, r.height].map(Math.round).join(',');
    };
    const of = selector => [...document.querySelectorAll(selector)].map(box);
    return {
        persistent: of('#persistent *'),
        permanent: of('#permanent *'),
        content: of('.frame > .content, .frame > .content *'),
        buttons: of('tm-button, .text-button'),
    };
});

/** What shows of the temporary drawers' content: nothing, before and after. */
const temporaryShown = page => page.locator('#drawer-left, #drawer-right, #drawer-top, #drawer-bottom, #drawer-commands')
    .evaluateAll(els => els.flatMap(el => [...el.querySelectorAll('button')]).filter(b => b.checkVisibility()).length);

async function fontsLoaded(page) {
    await page.waitForFunction(() => [...document.fonts].some(f => f.family.includes('Roboto')));
    await page.evaluate(() => Promise.all(
        ['400 16px Roboto', '500 14px Roboto'].map(f => document.fonts.load(f))));
}

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('before any element is defined: docked drawers as the real ones, temporary ones out of sight', async ({ page }) => {
    const release = await hold(page, ['**/imp-h/imp-h.js', '**/el-maker/def.js']);
    await page.goto('./demo/drawer-ssr.html', { waitUntil: 'commit' });
    await expect(page.locator('#permanent')).toBeVisible();
    await fontsLoaded(page);

    expect(await page.evaluate(() => [...document.querySelectorAll('tm-drawer, tm-button')]
        .some(el => customElements.get(el.localName) || el.shadowRoot))).toBe(false);
    // the temporary drawers' lists don't show in the page
    expect(await temporaryShown(page)).toBe(0);
    // the docked ones look like the panel, and are readable as they are
    await expect(page.locator('#permanent')).toHaveCSS('border-right-width', '1px');
    await expect(page.locator('#persistent')).toHaveCSS('position', 'fixed');
    await expect(page.getByRole('navigation', { name: 'Mail folders, permanent' })).toBeVisible();
    const before = await boxes(page);

    release();
    await expect.poll(() => page.locator('tm-drawer').evaluateAll(els =>
        els.every(el => el.shadowRoot?.querySelector('.paper')?.parentElement?.matches('.dialog, .dock')))).toBe(true);
    await expect(page.locator('#persistent .dock > .paper')).toBeVisible();
    await expect(page.locator('#open-bottom button')).toBeVisible();
    await fontsLoaded(page);

    // no layout shift
    expect(await boxes(page)).toEqual(before);
    expect(await temporaryShown(page)).toBe(0);
    await expect(page.locator('style[be-gone-when-defined]')).toHaveCount(0);
    // and they work: the persistent drawer closes
    await page.locator('#toggle-persistent').click();
    await expect(page.locator('#persistent .paper')).toBeHidden();
});

test('the first drawer takes its shadow root from imp-h, and the rules let go of it', async ({ page }) => {
    const release = await hold(page, ['**/drawer/el-maker.json']);
    await page.goto('./demo/drawer-ssr.html', { waitUntil: 'commit' });
    await expect(page.locator('#drawer-left > script')).toHaveAttribute('type', 'cede');
    expect(await page.locator('#drawer-left').evaluate(el => !!el.shadowRoot && !customElements.get('tm-drawer'))).toBe(true);
    // its content is in a closed dialog meanwhile: still out of sight
    expect(await temporaryShown(page)).toBe(0);
    // the others still use the rules
    await expect(page.locator('#permanent')).toHaveCSS('border-right-width', '1px');
    await expect(page.locator('style[be-gone-when-defined=tm-button]')).toHaveCount(0);
    await expect(page.locator('style[be-gone-when-defined=tm-drawer]')).toHaveCount(1);
    release();
    await expect(page.locator('style[be-gone-when-defined=tm-drawer]')).toHaveCount(0);
    await expect(page.locator('#permanent')).toHaveCSS('border-right-width', '0px');
});
