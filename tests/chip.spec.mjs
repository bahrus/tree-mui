import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    await page.goto('./demo/chip.html');
    // the last chips on the page have upgraded
    await expect(page.locator('#disabled-link a.main')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('#chip-array tm-chip').last().locator('.label-text')).toHaveText('Vue.js');
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

/** The container the content went to: span, button or a. */
const container = (page, id) => page.locator(`#${id}`).evaluate(el =>
    [...el.shadowRoot.querySelectorAll('.main')].find(m => m.childElementCount)?.localName);
const css = (page, selector, prop) => page.locator(selector).evaluate((el, p) => getComputedStyle(el)[p], prop);

/** Records the chips' click and delete events, by id. */
const recordEvents = page => page.evaluate(() => {
    window.events = [];
    for (const chip of document.querySelectorAll('tm-chip')) {
        for (const type of ['click', 'delete']) {
            chip.addEventListener(type, e => window.events.push(`${type} ${chip.id || chip.label} ${e.bubbles}`));
        }
    }
});
const events = page => page.evaluate(() => window.events);

test('MUI\'s look: filled and outlined, sizes, colors', async ({ page }) => {
    const box = await page.locator('#filled .root').boundingBox();
    expect(box.height).toBe(32);
    expect(await css(page, '#filled .root', 'borderRadius')).toBe('16px');
    expect(await css(page, '#filled .root', 'backgroundColor')).toBe('rgba(0, 0, 0, 0.08)');
    expect(await css(page, '#filled .root', 'fontSize')).toBe('13px');
    expect(await css(page, '#filled .label', 'paddingLeft')).toBe('12px');
    expect(await css(page, '#outlined .root', 'borderTopColor')).toBe('rgb(189, 189, 189)');
    expect(await css(page, '#outlined .label', 'paddingLeft')).toBe('11px');
    expect((await page.locator('#small .root').boundingBox()).height).toBe(24);
    expect(await css(page, '#small .label', 'paddingLeft')).toBe('8px');
    expect(await css(page, '#primary .root', 'backgroundColor')).toBe('rgb(25, 118, 210)');
    expect(await css(page, '#primary .root', 'color')).toBe('rgb(255, 255, 255)');
    expect(await css(page, '#success-outlined .root', 'color')).toBe('rgb(46, 125, 50)');
    // a page theme (MUI CSS variables) reaches into the shadow root
    expect(await css(page, '#themed .root', 'backgroundColor')).toBe('rgb(0, 105, 92)');
});

test('static, clickable and link chips are a span, a button and a link', async ({ page }) => {
    expect(await container(page, 'filled')).toBe('span');
    expect(await container(page, 'deletable')).toBe('span');
    expect(await container(page, 'clickable')).toBe('button');
    expect(await container(page, 'link')).toBe('a');
    await expect(page.locator('#filled')).toMatchAriaSnapshot('- text: Chip Filled');
    await expect(page.locator('#clickable')).toMatchAriaSnapshot('- button "Clickable"');
    await expect(page.locator('#link')).toMatchAriaSnapshot(`
        - link "Clickable Link":
          - /url: "#basic-chip"
    `);
    // the delete button is named by its word and the label
    await expect(page.locator('#both')).toMatchAriaSnapshot(`
        - button "Clickable Deletable"
        - button "Delete Clickable Deletable"
    `);
    await expect(page.locator('#done')).toMatchAriaSnapshot(`
        - button "Custom delete icon"
        - button "Done Custom delete icon"
    `);
});

test('changing clickable or href at run time moves the content', async ({ page }) => {
    await page.locator('#filled').evaluate(el => { el.clickable = true; });
    await expect.poll(() => container(page, 'filled')).toBe('button');
    await page.locator('#filled').evaluate(el => { el.href = '#x'; });
    await expect.poll(() => container(page, 'filled')).toBe('a');
    await expect(page.locator('#filled a.main')).toHaveAttribute('href', '#x');
    await page.locator('#filled').evaluate(el => { el.href = null; el.clickable = false; });
    await expect.poll(() => container(page, 'filled')).toBe('span');
    await expect(page.locator('#filled a.main')).not.toHaveAttribute('href');
});

test('a clickable chip clicks, with the mouse, Enter and Space, and shows hover, focus and press', async ({ page }) => {
    await recordEvents(page);
    await page.locator('#clickable').click();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    expect(await events(page)).toEqual(['click clickable true', 'click clickable true', 'click clickable true']);

    await page.locator('#clickable-outlined button.main').focus();
    await expect.poll(() => css(page, '#clickable-outlined .root', 'backgroundColor')).toBe('rgba(0, 0, 0, 0.12)');
    await page.locator('#primary-both button.main').focus();
    await expect.poll(() => css(page, '#primary-both .root', 'backgroundColor')).toBe('rgb(21, 101, 192)');
    await page.mouse.move(0, 0);
    await page.locator('#outlined').hover();
    await page.locator('#clickable').hover();
    // 0.08 + 0.04, computed by a relative color, so not exact
    await expect.poll(() => css(page, '#clickable .root', 'backgroundColor')).toMatch(/^color\(srgb 0 0 0 \/ 0\.1[12]\d*\)$/);
    // a static chip has no hover
    await page.locator('#filled').hover();
    await expect.poll(() => css(page, '#filled .root', 'backgroundColor')).toBe('rgba(0, 0, 0, 0.08)');
    expect(await css(page, '#filled .root', 'cursor')).toBe('auto');
});

test('delete: the button fires delete and not click; Backspace and Delete on a focused chip do too', async ({ page }) => {
    await recordEvents(page);
    await page.locator('#both .delete').click();
    await expect.poll(() => events(page)).toEqual(['delete both false']);

    await page.locator('#both button.main').focus();
    await page.keyboard.press('Backspace');
    await expect.poll(() => events(page)).toHaveLength(2);
    await page.keyboard.press('Delete');
    await expect.poll(() => events(page)).toHaveLength(3);
    // the delete button itself, from the keyboard
    await page.keyboard.press('Tab');
    await expect(page.locator('#both .delete')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect.poll(() => events(page)).toEqual(Array(4).fill('delete both false'));

    // not on a chip that isn't deletable, and not for other keys
    await page.locator('#clickable button.main').focus();
    await page.keyboard.press('Backspace');
    await page.keyboard.press('a');
    await page.locator('#both button.main').focus();
    await page.keyboard.press('a');
    await page.waitForTimeout(100);
    expect(await events(page)).toHaveLength(4);
});

test('the chip array: a chip asks to be deleted, and the page removes it', async ({ page }) => {
    const labels = () => page.locator('#chip-array tm-chip').evaluateAll(els => els.map(el => el.label));
    expect(await labels()).toEqual(['Angular', 'jQuery', 'Polymer', 'React', 'Vue.js']);
    await page.getByRole('button', { name: 'Delete jQuery' }).click();
    await expect.poll(labels).toEqual(['Angular', 'Polymer', 'React', 'Vue.js']);
    // React isn't deletable
    await expect(page.getByRole('button', { name: 'Delete React' })).toHaveCount(0);
    await expect(page.locator('#chip-array tm-chip[label=React] .delete')).toBeHidden();
});

test('disabled: dimmed, no events, out of the tab order', async ({ page }) => {
    await recordEvents(page);
    expect(await css(page, '#disabled-both .root', 'opacity')).toBe('0.38');
    await expect(page.locator('#disabled-both button.main')).toBeDisabled();
    await expect(page.locator('#disabled-both .delete')).toBeDisabled();
    await page.locator('#disabled-both').click({ force: true });
    await expect(page.locator('#disabled-link a.main')).toHaveAttribute('tabindex', '-1');
    await expect(page.locator('#disabled-link')).toMatchAriaSnapshot('- link "Disabled link" [disabled]');
    expect(await events(page)).toEqual([]);
    // and back
    await page.locator('#disabled-both').evaluate(el => { el.disabled = false; });
    await expect(page.locator('#disabled-both button.main')).toBeEnabled();
    await expect(page.locator('#disabled-both')).not.toHaveAttribute('disabled');
});

test('adornments: avatar and icon, sized and placed as in MUI; custom delete icons', async ({ page }) => {
    const avatar = await page.locator('#avatar-letter tm-avatar').boundingBox();
    expect([avatar.width, avatar.height]).toEqual([24, 24]);
    const small = await page.locator('#small-avatar tm-avatar').boundingBox();
    expect([small.width, small.height]).toEqual([18, 18]);
    const chip = await page.locator('#avatar-letter .root:has(.content)').boundingBox();
    expect(avatar.x - chip.x).toBe(5);
    const icon = await page.locator('#with-icon > svg').boundingBox();
    expect([icon.width, icon.height]).toEqual([24, 24]);
    expect(await css(page, '#with-icon > svg', 'color')).toBe('rgb(97, 97, 97)');
    // the custom delete icon replaces the default one
    await expect(page.locator('#done .delete slot svg')).toBeHidden();
    const done = await page.locator('#done svg[slot=delete-icon]').boundingBox();
    expect([done.width, done.height]).toEqual([22, 22]);
    expect(await css(page, '#deletable .delete', 'color')).toBe('color(srgb 0 0 0 / 0.26)');
});

test('aria-label goes to the button or link, and the label attribute wins over the children', async ({ page }) => {
    await page.locator('#clickable').evaluate(el => el.setAttribute('aria-label', 'Pick me'));
    await expect(page.locator('#clickable button.main')).toHaveAttribute('aria-label', 'Pick me');
    await page.locator('#outlined').evaluate(el => { el.label = 'Renamed'; });
    await expect(page.locator('#outlined .label-text')).toHaveText('Renamed');
    expect(await css(page, '#outlined .label-slot', 'display')).toBe('none');
});
