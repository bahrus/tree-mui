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

/** Every card's box, and the box of each of its children, by id and slot. */
const boxes = page => page.evaluate(() => Object.fromEntries(
    [...document.querySelectorAll('tm-card')].map(card => {
        const box = el => {
            const r = el.getBoundingClientRect();
            return [r.x, r.y, r.width, r.height].map(Math.round).join(',');
        };
        const parts = [...card.children].filter(el => el.localName !== 'script')
            .map(el => `${el.getAttribute('slot') ?? el.localName} ${box(el)}`);
        return [card.id, [box(card), ...parts]];
    })));

/**
 * The fonts the cards and buttons use, so a late font doesn't count as a
 * shift.  Waits for the Roboto stylesheet first: until its font faces exist,
 * document.fonts.load() has nothing to load and resolves at once.
 */
async function fontsLoaded(page) {
    await page.waitForFunction(() => [...document.fonts].some(f => f.family.includes('Roboto')));
    await page.evaluate(() => Promise.all(
        ['400 16px Roboto', '500 13px Roboto'].map(f => document.fonts.load(f))));
}

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('before any element is defined, the light DOM is laid out exactly as the real cards', async ({ page }) => {
    const release = await hold(page, ['**/imp-h/imp-h.js', '**/el-maker/def.js']);
    await page.goto('./demo/card-ssr.html', { waitUntil: 'commit' });
    await expect(page.locator('#themed')).toBeVisible();
    await fontsLoaded(page);

    // nothing is defined, and nothing has a shadow root
    expect(await page.evaluate(() => [...document.querySelectorAll('tm-card, tm-button, tm-icon-button')]
        .some(el => customElements.get(el.localName) || el.shadowRoot))).toBe(false);
    // the cards look like cards
    const card = page.locator('#basic');
    await expect(card).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(card).toHaveCSS('border-radius', '4px');
    await expect(page.locator('#outlined')).toHaveCSS('border-top-width', '1px');
    // the icon buttons' SVGs are icons, not the width of the page
    const icon = await page.locator('#favorite > svg').boundingBox();
    expect([icon.width, icon.height]).toEqual([24, 24]);
    await expect(page.locator('#learn-more')).toHaveCSS('text-transform', 'uppercase');
    // the content is all there, readable and named, before any script
    await expect(page.getByRole('img', { name: 'Paella dish' }).first()).toBeVisible();
    const before = await boxes(page);

    release();
    await expect(page.locator('#themed')).toHaveJSProperty('variant', 'outlined');
    await expect(page.locator('#favorite button')).toBeVisible();
    await expect(page.locator('#media-only .header')).toBeHidden(); // empty sections marked
    await fontsLoaded(page);

    // no layout shift: every card, and every part of every card
    expect(await boxes(page)).toEqual(before);
    // and the before-defined styles are gone, each once its element is defined
    await expect(page.locator('style[be-gone-when-defined]')).toHaveCount(0);
});

test('the first card takes its shadow root from imp-h, and the rules let go of it', async ({ page }) => {
    // imp-h runs, but tm-card isn't defined yet (el-maker waits for its config)
    const release = await hold(page, ['**/card/el-maker.json']);
    await page.goto('./demo/card-ssr.html', { waitUntil: 'commit' });
    await expect(page.locator('#basic > script')).toHaveAttribute('type', 'cede');
    expect(await page.locator('#basic').evaluate(el => !!el.shadowRoot && !customElements.get('tm-card'))).toBe(true);
    // the light DOM rules are off for it: the shadow DOM lays it out
    await expect(page.locator('#basic')).toHaveCSS('display', 'block');
    // ...and still on for the others
    await expect(page.locator('#outlined')).toHaveCSS('display', 'grid');
    // tm-card's styles stay until tm-card is defined; tm-button's go with tm-button
    await expect(page.locator('style[be-gone-when-defined=tm-button]')).toHaveCount(0);
    await expect(page.locator('style[be-gone-when-defined=tm-card]')).toHaveCount(1);
    release();
    await expect(page.locator('#outlined')).toHaveCSS('display', 'block');
    await expect(page.locator('style[be-gone-when-defined=tm-card]')).toHaveCount(0);
});
