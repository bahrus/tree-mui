import { test, expect } from '@playwright/test';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const rect = loc => loc.evaluate(el => el.getBoundingClientRect().toJSON());
/** An action's label element, by the radio's name. */
const action = (page, id, name) => page.locator(`#${id} .action`).filter({ has: page.getByRole('radio', { name }) });
const label = (page, id, name) => action(page, id, name).locator('.label');
/** Which radio is checked, by value. */
const checked = (page, id) => page.locator(`#${id}`).evaluate(el =>
    [...(el.shadowRoot?.querySelectorAll('.radio') ?? [])].filter(r => r.checked).map(r => r.value));

test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
        if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text());
    });
    page.errors = errors;
    await page.goto('./demo/bottom-navigation.html');
    await expect.poll(() => checked(page, 'simple')).toEqual(['recents']);
    await expect.poll(() => checked(page, 'themed')).toEqual(['favorites']);
    await expect.poll(() => checked(page, 'no-label')).toEqual(['recents']);
    await expect(page.locator('#fixed .action')).toHaveCount(3);
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('the bar: 56px, paper background, actions sized as MUI', async ({ page }) => {
    const bar = page.locator('#simple');
    expect((await rect(bar)).height).toBe(56);
    expect(await css(bar, 'backgroundColor')).toBe('rgb(255, 255, 255)');
    await expect(page.locator('#simple .action')).toHaveCount(3);
    // flex: 1 within min 80 / max 168: a 500px bar gives 3 × 166.67
    for (const name of ['Recents', 'Favorites', 'Nearby']) {
        expect((await rect(action(page, 'simple', name))).width).toBeCloseTo(500 / 3, 0);
    }
    // icons are 24px, in the action's color
    const icon = page.locator('#simple > svg[slot=recents]');
    expect(await rect(icon)).toMatchObject({ width: 24, height: 24 });
});

test('selected: primary color and 14px label; others secondary text, 12px', async ({ page }) => {
    const on = action(page, 'simple', 'Recents');
    const off = action(page, 'simple', 'Favorites');
    await expect.poll(() => css(on, 'color')).toBe('rgb(25, 118, 210)');
    expect(await css(off, 'color')).toBe('rgba(0, 0, 0, 0.6)');
    await expect.poll(() => css(label(page, 'simple', 'Recents'), 'fontSize')).toBe('14px');
    expect(await css(label(page, 'simple', 'Favorites'), 'fontSize')).toBe('12px');
    // the icon takes the color
    expect(await page.locator('#simple > svg[slot=recents]').evaluate(el => getComputedStyle(el).fill)).toBe('rgb(25, 118, 210)');
});

test('a click picks: value, the attribute, a change event after value is set', async ({ page }) => {
    const nav = page.locator('#simple');
    await nav.evaluate(el => {
        window.changes = [];
        el.addEventListener('change', e => window.changes.push([e.target.id, el.value]));
    });
    await page.getByRole('radio', { name: 'Nearby' }).first().click();
    await expect.poll(() => nav.evaluate(el => el.value)).toBe('nearby');
    await expect(nav).toHaveAttribute('value', 'nearby');
    expect(await checked(page, 'simple')).toEqual(['nearby']);
    await expect.poll(() => page.evaluate(() => window.changes)).toEqual([['simple', 'nearby']]);
    // the demo's onchange read the new value
    await expect(page.locator('#simple-value')).toHaveText('nearby');
    // clicking the label text or the icon picks too (they're inside the label)
    await action(page, 'simple', 'Favorites').click({ position: { x: 80, y: 40 } });
    await expect.poll(() => nav.evaluate(el => el.value)).toBe('favorites');
    await expect.poll(() => page.evaluate(() => window.changes.length)).toBe(2);
});

test('setting value selects, with no change event', async ({ page }) => {
    const nav = page.locator('#no-label');
    await nav.evaluate(el => {
        window.changes = 0;
        el.addEventListener('change', () => window.changes++);
        el.value = 'folder';
    });
    await expect.poll(() => checked(page, 'no-label')).toEqual(['folder']);
    await nav.evaluate(el => el.setAttribute('value', 'nearby'));
    await expect.poll(() => checked(page, 'no-label')).toEqual(['nearby']);
    expect(await nav.evaluate(el => el.value)).toBe('nearby');
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => window.changes)).toBe(0);
    // Picking the action that was picked before value changed still fires change.
    await page.getByRole('radio', { name: 'Recents' }).nth(1).click();
    await expect.poll(() => page.evaluate(() => window.changes)).toBe(1);
    await nav.evaluate(el => el.value = 'favorites');
    // Setting value checks its radio asynchronously; wait, or the click lands on a checked radio.
    await expect.poll(() => checked(page, 'no-label')).toEqual(['favorites']);
    await page.getByRole('radio', { name: 'Recents' }).nth(1).click();
    await expect.poll(() => page.evaluate(() => window.changes)).toBe(2);
});

test('keyboard: one tab stop, arrows pick, as radios do', async ({ page }) => {
    const nav = page.locator('#simple');
    await page.locator('#simple-value').evaluate(el => el.tabIndex = -1);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio', { name: 'Recents' }).first()).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => nav.evaluate(el => el.value)).toBe('favorites');
    await expect(page.locator('#simple-value')).toHaveText('favorites');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => nav.evaluate(el => el.value)).toBe('nearby');
    // focus shows on the action
    expect(await css(action(page, 'simple', 'Nearby'), 'backgroundColor')).toBe('rgba(0, 0, 0, 0.12)');
    // one tab stop: the next Tab leaves the bar
    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio', { name: 'Nearby' }).first()).not.toBeFocused();
});

test('accessibility: radios named by their labels, the selected one checked', async ({ page }) => {
    expect(await page.locator('#simple').ariaSnapshot()).toBe([
        '- radio "Recents" [checked]',
        '- text: Recents',
        '- radio "Favorites"',
        '- text: Favorites',
        '- radio "Nearby"',
        '- text: Nearby',
    ].join('\n'));
    // icons are decorative
    expect(await page.locator('#simple > svg').first().getAttribute('aria-hidden')).toBe('true');
});

test('without show-labels: only the selected action has its label, others shift down', async ({ page }) => {
    const nav = 'no-label';
    await expect.poll(() => checked(page, nav)).toEqual(['recents']);
    await expect.poll(() => css(label(page, nav, 'Recents'), 'opacity')).toBe('1');
    await expect.poll(() => css(label(page, nav, 'Favorites'), 'opacity')).toBe('0');
    expect(await css(action(page, nav, 'Favorites'), 'paddingTop')).toBe('14px');
    expect(await css(action(page, nav, 'Recents'), 'paddingTop')).toBe('0px');
    // still named for screen readers
    await expect(page.locator('#no-label').getByRole('radio', { name: 'Favorites' })).toHaveCount(1);
    // picking moves the label
    await page.locator('#no-label').getByRole('radio', { name: 'Favorites' }).click();
    await expect.poll(() => css(label(page, nav, 'Favorites'), 'opacity')).toBe('1');
    await expect.poll(() => css(label(page, nav, 'Recents'), 'opacity')).toBe('0');
    // with show-labels set as a property, all show
    await page.locator('#no-label').evaluate(el => el.showLabels = true);
    await expect(page.locator('#no-label')).toHaveAttribute('show-labels', '');
    await expect.poll(() => css(label(page, nav, 'Recents'), 'opacity')).toBe('1');
    expect(await css(action(page, nav, 'Recents'), 'paddingTop')).toBe('0px');
});

test('no value: nothing selected', async ({ page }) => {
    expect(await checked(page, 'fixed')).toEqual([]);
    expect(await page.locator('#fixed').evaluate(el => el.value)).toBeUndefined();
});

test('actions can change: new ones rendered, value kept', async ({ page }) => {
    const nav = page.locator('#simple');
    await nav.evaluate(el => {
        const icon = el.querySelector('svg[slot=nearby]').cloneNode(true);
        icon.setAttribute('slot', 'archive');
        el.append(icon);
        el.actions = [...el.actions, { value: 'archive', label: 'Archive' }];
    });
    await expect(page.locator('#simple .action')).toHaveCount(4);
    await expect(nav.getByRole('radio', { name: 'Archive' })).toHaveCount(1);
    await expect.poll(() => checked(page, 'simple')).toEqual(['recents']);
    await nav.getByRole('radio', { name: 'Archive' }).click();
    await expect.poll(() => nav.evaluate(el => el.value)).toBe('archive');
});

test('theming: palette variables', async ({ page }) => {
    expect(await css(page.locator('#themed'), 'backgroundColor')).toBe('rgb(245, 245, 245)');
    await expect.poll(() => css(action(page, 'themed', 'Favorites'), 'color')).toBe('rgb(0, 105, 92)');
});
