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

const inputBoxes = page => page.evaluate(() =>
    [...document.querySelectorAll('.stand-in input')].map(i => {
        const r = i.getBoundingClientRect();
        return [r.x, r.y, r.width, r.height].map(Math.round);
    }));

const fieldBoxes = page => page.evaluate(() =>
    [...document.querySelectorAll('tm-text-field')].map(el => {
        const r = el.shadowRoot.querySelector('.input-base').getBoundingClientRect();
        return [r.x, r.y, r.width, r.height].map(Math.round);
    }));

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('stand-ins work before any JavaScript, and what was typed carries over', async ({ page }) => {
    // Hold back be-hive (so no id generation, no enhancements) and the definition.
    const release = await hold(page, ['**/be-hive/be-hive.js', '**/text-field/el-maker.json']);
    await page.goto('./demo/text-field-ssr.html', { waitUntil: 'commit' });

    // the stand-ins are plain, working inputs from the start
    await expect(page.locator('fieldset.fields')).toBeEnabled();
    await expect(page.locator('.stand-in')).toHaveCount(3);
    await expect(page.locator('tm-text-field').first()).toBeHidden();
    // ...and already part of the form, with their names
    expect(await page.locator('#form').evaluate(f => Object.fromEntries(new FormData(f))))
        .toEqual({ firstName: '', lastName: 'Smith', email: '' });

    // the label wraps its input, so the input is named by it, and clicking the
    // label text (which, as in MUI, lets the pointer through) focuses it
    await expect(page.getByRole('textbox', { name: 'First name' })).toBeVisible();
    await page.getByText('First name', { exact: true }).click({ force: true });
    await expect(page.locator('.stand-in input').first()).toBeFocused();
    await page.keyboard.type('Ada');
    await page.locator('.stand-in input[type=email]').fill('ada@example.com');
    // Measure once Roboto has loaded: the swap from the fallback font moves
    // things on its own, and that isn't what this test is about.
    await page.evaluate(() => document.fonts.ready);
    const before = await inputBoxes(page);

    release();

    // the stand-ins and their wrappers are gone, the real fields are shown
    await expect(page.locator('.stand-in')).toHaveCount(0);
    await expect(page.locator('fieldset.fields > div')).toHaveCount(0);
    await expect(page.locator('tm-text-field').first()).toBeVisible();

    const fields = await page.locator('tm-text-field').evaluateAll(els =>
        els.map(el => ({ name: el.name, value: el.value, label: el.label, helperText: el.helperText })));
    expect(fields).toEqual([
        { name: 'firstName', value: 'Ada', label: 'First name', helperText: 'As it appears on your passport' },
        { name: 'lastName', value: 'Smith', label: 'Last name', helperText: '' },
        { name: 'email', value: 'ada@example.com', label: 'Email', helperText: '' },
    ]);
    await expect(page.locator('#first-name input')).toHaveValue('Ada');
    await expect(page.locator('#first-name .label-text')).toHaveText('First name');
    await expect(page.locator('#first-name .helper')).toHaveText('As it appears on your passport');

    // no layout shift: each real input box is where its stand-in was
    expect(await fieldBoxes(page)).toEqual(before);
});

test('after hydration the fields submit, and reset goes back to the server-rendered values', async ({ page }) => {
    await page.goto('./demo/text-field-ssr.html');
    await expect(page.locator('.stand-in')).toHaveCount(0);
    const formData = () => page.locator('#form').evaluate(f => Object.fromEntries(new FormData(f)));

    // first name is required.  With face-up's `control`, validity is read from the inner
    // <input>, which gets `required` from a merge just after hydration, so wait for it.
    await expect.poll(() => page.locator('#form').evaluate(f => f.checkValidity())).toBe(false);
    await page.locator('#first-name input').fill('Grace');
    await page.locator('#last-name input').fill('Hopper');
    expect(await formData()).toEqual({ firstName: 'Grace', lastName: 'Hopper', email: '' });
    expect(await page.locator('#form').evaluate(f => f.checkValidity())).toBe(true);

    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.locator('#last-name input')).toHaveValue('Smith');
    await expect(page.locator('#first-name input')).toHaveValue('');
});
