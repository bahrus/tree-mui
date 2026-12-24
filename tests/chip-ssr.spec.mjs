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
 * Every chip's box, the box of each element child (avatar, icons), and the
 * box of its text, by chip.  A chip given its label as an attribute has no
 * text in the light DOM: its host box stands for it.
 */
const boxes = page => page.evaluate(() => Object.fromEntries(
    [...document.querySelectorAll('tm-chip')].map((chip, i) => {
        const box = r => [r.x, r.y, r.width, r.height].map(Math.round).join(',');
        const parts = [...chip.children].filter(el => el.localName !== 'script')
            .map(el => `${el.getAttribute('slot')} ${box(el.getBoundingClientRect())}`);
        const text = [...chip.childNodes].filter(n => n.nodeType === 3 && n.data.trim());
        if (text.length) {
            const range = document.createRange();
            range.setStartBefore(text[0]);
            range.setEndAfter(text.at(-1));
            // the text itself, not the whitespace around it
            const rects = [...range.getClientRects()].filter(r => r.width > 4);
            parts.push(`text ${rects.map(box).join(' ')}`);
        }
        return [chip.id || chip.getAttribute('label') || i, [box(chip.getBoundingClientRect()), ...parts]];
    })));

/** The chips' font, so a late font doesn't count as a shift. */
async function fontsLoaded(page) {
    await page.waitForFunction(() => [...document.fonts].some(f => f.family.includes('Roboto')));
    await page.evaluate(() => Promise.all(
        ['400 13px Roboto', '400 32px Roboto'].map(f => document.fonts.load(f))));
}

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('before any element is defined, the light DOM is laid out exactly as the real chips', async ({ page }) => {
    const release = await hold(page, ['**/imp-h/imp-h.js', '**/el-maker/def.js']);
    await page.goto('./demo/chip-ssr.html', { waitUntil: 'commit' });
    await expect(page.locator('#disabled-link')).toBeVisible();
    await fontsLoaded(page);

    // nothing is defined, and nothing has a shadow root
    expect(await page.evaluate(() => [...document.querySelectorAll('tm-chip, tm-avatar')]
        .some(el => customElements.get(el.localName) || el.shadowRoot))).toBe(false);
    // the chips look like chips
    const chip = page.locator('#filled');
    await expect(chip).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.08)');
    await expect(chip).toHaveCSS('border-radius', '16px');
    await expect(page.locator('#primary')).toHaveCSS('background-color', 'rgb(25, 118, 210)');
    await expect(page.locator('#themed')).toHaveCSS('background-color', 'rgb(0, 105, 92)');
    await expect(page.locator('#outlined')).toHaveCSS('border-top-color', 'rgb(189, 189, 189)');
    await expect(page.locator('#disabled')).toHaveCSS('opacity', '0.38');
    // the label attribute shows, and the default delete icon is drawn
    expect(await page.locator('tm-chip[label=Angular]').evaluate(el => getComputedStyle(el, '::before').content))
        .toBe('"Angular"');
    expect(await page.locator('#deletable').evaluate(el => getComputedStyle(el, '::after').width)).toBe('22px');
    expect(await page.locator('#done').evaluate(el => getComputedStyle(el, '::after').content)).toBe('none');
    expect(await page.locator('#clickable').evaluate(el => getComputedStyle(el, '::after').content)).toBe('none');
    // the avatars are circles with their letter
    await expect(page.locator('#avatar-image tm-avatar')).toHaveCSS('border-radius', '50%');
    await expect(page.locator('#avatar-letter tm-avatar')).toHaveCSS('color', 'rgb(97, 97, 97)');
    const before = await boxes(page);

    release();
    await expect(page.locator('#disabled-link a.main')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('#chip-array tm-chip').last().locator('.label-text')).toHaveText('Vue.js');
    await expect(page.locator('#avatar-image img')).toHaveAttribute('src', /person-1/);
    await fontsLoaded(page);

    // no layout shift: every chip, and every part of every chip
    expect(await boxes(page)).toEqual(before);
    // and the before-defined styles are gone, each once its element is defined
    await expect(page.locator('style[be-gone-when-defined]')).toHaveCount(0);
});

test('the default delete icon is where the real one will be', async ({ page }) => {
    const release = await hold(page, ['**/imp-h/imp-h.js', '**/el-maker/def.js']);
    await page.goto('./demo/chip-ssr.html', { waitUntil: 'commit' });
    await expect(page.locator('#disabled-link')).toBeVisible();
    await fontsLoaded(page);
    // ::after has no box of its own: the host's right edge, less its padding and the margin
    const ids = ['deletable', 'deletable-outlined', 'both', 'small-deletable', 'primary-both'];
    const expected = await page.evaluate(ids => Object.fromEntries(ids.map(id => {
        const el = document.getElementById(id), host = el.getBoundingClientRect();
        const after = getComputedStyle(el, '::after');
        const right = host.right - parseFloat(getComputedStyle(el).paddingRight)
            - parseFloat(getComputedStyle(el).borderRightWidth) - parseFloat(after.marginRight);
        return [id, [right - parseFloat(after.width), right].map(Math.round)];
    })), ids);
    release();
    await expect(page.locator('#disabled-link a.main')).toHaveAttribute('aria-disabled', 'true');
    await fontsLoaded(page);
    const actual = await page.evaluate(ids => Object.fromEntries(ids.map(id => {
        const r = document.getElementById(id).shadowRoot.querySelector('.delete').getBoundingClientRect();
        return [id, [r.left, r.right].map(Math.round)];
    })), ids);
    expect(actual).toEqual(expected);
});

test('the first chip takes its shadow root from imp-h, and the rules let go of it', async ({ page }) => {
    // imp-h runs, but tm-chip isn't defined yet (el-maker waits for its config)
    const release = await hold(page, ['**/chip/el-maker.json']);
    await page.goto('./demo/chip-ssr.html', { waitUntil: 'commit' });
    await expect(page.locator('#filled > script')).toHaveAttribute('type', 'cede');
    expect(await page.locator('#filled').evaluate(el => !!el.shadowRoot && !customElements.get('tm-chip'))).toBe(true);
    // the light DOM rules are off for it: the shadow DOM lays it out
    await expect(page.locator('#filled')).toHaveCSS('padding-left', '0px');
    // ...and still on for the others
    await expect(page.locator('#outlined')).toHaveCSS('padding-left', '11px');
    // tm-chip's styles stay until tm-chip is defined; tm-avatar's go with tm-avatar
    await expect(page.locator('style[be-gone-when-defined=tm-avatar]')).toHaveCount(0);
    await expect(page.locator('style[be-gone-when-defined=tm-chip]')).toHaveCount(1);
    // an avatar in a chip keeps the chip's size meanwhile
    const avatar = await page.locator('#avatar-image tm-avatar').boundingBox();
    expect([avatar.width, avatar.height]).toEqual([24, 24]);
    release();
    await expect(page.locator('#outlined')).toHaveCSS('padding-left', '0px');
    await expect(page.locator('style[be-gone-when-defined=tm-chip]')).toHaveCount(0);
});
