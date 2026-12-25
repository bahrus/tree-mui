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

/** Every Fab's box, its icon's, and its label's (the text), by id. */
const boxes = page => page.evaluate(() => Object.fromEntries(
    [...document.querySelectorAll('tm-fab')].map(fab => {
        const box = r => [r.x, r.y, r.width, r.height].map(Math.round).join(',');
        const parts = [...fab.querySelectorAll(':scope > svg')].map(el => `svg ${box(el.getBoundingClientRect())}`);
        const text = [...fab.childNodes].filter(n => n.nodeType === 3 && n.data.trim());
        if (text.length) {
            const range = document.createRange();
            range.selectNodeContents(text[0]);
            parts.push(`text ${[...range.getClientRects()].map(box).join(' ')}`);
        }
        return [fab.id, [box(fab.getBoundingClientRect()), ...parts]];
    })));

/** The label's font, so a late font doesn't count as a shift. */
async function fontsLoaded(page) {
    await page.waitForFunction(() => [...document.fonts].some(f => f.family.includes('Roboto')));
    await page.evaluate(() => Promise.all(['500 14px Roboto', '400 16px Roboto'].map(f => document.fonts.load(f))));
}

const colors = page => page.evaluate(() => Object.fromEntries(
    ['add', 'navigate', 'like', 'warning', 'inherit', 'themed'].map(id => {
        const el = document.getElementById(id);
        const root = el.shadowRoot ? [...el.shadowRoot.querySelectorAll('.root')].find(r => r.checkVisibility()) : el;
        const cs = getComputedStyle(root);
        return [id, [cs.color, cs.backgroundColor, cs.boxShadow, cs.borderRadius].join(' | ')];
    })));

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('before the element is defined, the light DOM is laid out exactly as the real Fabs', async ({ page }) => {
    const release = await hold(page, ['**/imp-h/imp-h.js', '**/el-maker/def.js']);
    await page.goto('./demo/fab-ssr.html', { waitUntil: 'commit' });
    await expect(page.locator('#floating')).toBeVisible();
    await fontsLoaded(page);

    expect(await page.evaluate(() => [...document.querySelectorAll('tm-fab')]
        .some(el => customElements.get('tm-fab') || el.shadowRoot))).toBe(false);
    // the icons are icons, not the width of the page
    const icon = await page.locator('#add > svg').boundingBox();
    expect([icon.width, icon.height]).toEqual([24, 24]);
    const before = await boxes(page);
    const beforeColors = await colors(page);

    release();
    await expect(page.locator('#link-disabled a.root')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('#floating button.root')).toHaveAttribute('aria-label', 'add item');
    await fontsLoaded(page);

    // no layout shift: every Fab, icon and label
    expect(await boxes(page)).toEqual(before);
    // the same colors, shadows and shapes
    expect(await colors(page)).toEqual(beforeColors);
    await expect(page.locator('style[be-gone-when-defined]')).toHaveCount(0);
    // the floating Fab is where the page put it, before and after
    const frame = await page.locator('.frame').boundingBox();
    const floating = await page.locator('#floating').boundingBox();
    expect(Math.round(frame.x + frame.width - floating.x - floating.width)).toBe(17);
});

test('the first Fab takes its shadow root from imp-h, and the rules let go of it', async ({ page }) => {
    const release = await hold(page, ['**/fab/el-maker.json']);
    await page.goto('./demo/fab-ssr.html', { waitUntil: 'commit' });
    await expect(page.locator('#add > script')).toHaveAttribute('type', 'cede');
    expect(await page.locator('#add').evaluate(el => !!el.shadowRoot && !customElements.get('tm-fab'))).toBe(true);
    // the light DOM rules are off for it: the shadow DOM lays it out
    await expect(page.locator('#add')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    // ...and still on for the others
    await expect(page.locator('#edit')).toHaveCSS('background-color', 'rgb(156, 39, 176)');
    await expect(page.locator('style[be-gone-when-defined=tm-fab]')).toHaveCount(1);
    release();
    await expect(page.locator('style[be-gone-when-defined=tm-fab]')).toHaveCount(0);
    await expect(page.locator('#edit')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});
