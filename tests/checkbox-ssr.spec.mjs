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

/** Each stand-in: the box its checkbox stands for (18px and 12px around it), and its text. */
const standInBoxes = page => page.evaluate(() =>
    [...document.querySelectorAll('.stand-in')].map(d => {
        const i = d.querySelector('input').getBoundingClientRect();
        const t = d.querySelector('span').getBoundingClientRect();
        return [i.x - 12, i.y - 12, i.width + 24, i.height + 24, t.x, t.y].map(Math.round);
    }));

/** Each tm-checkbox: the round box around its icon, and its label. */
const checkboxBoxes = page => page.evaluate(() =>
    [...document.querySelectorAll('tm-checkbox')].map(el => {
        const b = el.shadowRoot.querySelector('.button').getBoundingClientRect();
        const t = el.shadowRoot.querySelector('.label').getBoundingClientRect();
        return [b.x, b.y, b.width, b.height, t.x, t.y].map(Math.round);
    }));

const formData = page => page.locator('#form').evaluate(f => [...new FormData(f)].map(([k, v]) => `${k}=${v}`));

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('stand-ins work before any JavaScript, and what was checked carries over', async ({ page }) => {
    // Hold back be-hive (so no id generation, no enhancements) and the definition.
    const release = await hold(page, ['**/be-hive/be-hive.js', '**/checkbox/el-maker.json']);
    await page.goto('./demo/checkbox-ssr.html', { waitUntil: 'commit' });

    // the stand-ins are plain, working checkboxes from the start
    await expect(page.locator('.stand-in')).toHaveCount(3);
    await expect(page.locator('tm-checkbox').first()).toBeHidden();
    // ...and already part of the form, with their names and values
    expect(await formData(page)).toEqual(['newsletter=yes']);
    expect(await page.locator('#form').evaluate(f => f.checkValidity())).toBe(false);

    // the label wraps its checkbox, so it names it, and clicking the text toggles it
    await expect(page.getByRole('checkbox', { name: 'Email me the newsletter' })).toBeChecked();
    await page.getByText('Email me the newsletter').click();
    await page.getByText('I accept the terms').click();
    expect(await formData(page)).toEqual(['terms=on']);
    // Measure once Roboto has loaded: the swap from the fallback font moves
    // things on its own, and that isn't what this test is about.
    await page.evaluate(() => document.fonts.ready);
    const before = await standInBoxes(page);

    release();

    // the stand-ins and their wrappers are gone, the real checkboxes are shown
    await expect(page.locator('.stand-in')).toHaveCount(0);
    await expect(page.locator('fieldset.fields > div')).toHaveCount(0);
    await expect(page.locator('tm-checkbox').first()).toBeVisible();

    const boxes = await page.locator('tm-checkbox').evaluateAll(els =>
        els.map(el => ({ name: el.name, checked: el.checked, value: el.value, label: el.label })));
    expect(boxes).toEqual([
        { name: 'newsletter', checked: false, value: 'yes', label: 'Email me the newsletter' },
        { name: 'offers', checked: false, value: 'yes', label: 'Send me offers from partners' },
        { name: 'terms', checked: true, value: 'on', label: 'I accept the terms' },
    ]);
    await expect(page.locator('#terms .control')).toBeChecked();
    await expect(page.locator('#newsletter .control')).not.toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'I accept the terms' })).toBeChecked();
    expect(await formData(page)).toEqual(['terms=on']);

    // no layout shift: each box and label is where its stand-in's was
    expect(await checkboxBoxes(page)).toEqual(before);
});

test('after hydration the checkboxes submit, and reset goes back to the server-rendered defaults', async ({ page }) => {
    await page.goto('./demo/checkbox-ssr.html');
    await expect(page.locator('.stand-in')).toHaveCount(0);
    await expect(page.locator('#terms .label-text')).toHaveText('I accept the terms');
    await page.waitForFunction(() => document.getElementById('terms').formEl);

    // terms is required, and the form knows it right away
    expect(await page.locator('#form').evaluate(f => f.checkValidity())).toBe(false);
    await page.locator('#terms').click();
    await page.locator('#offers').click();
    await page.locator('#newsletter').click();
    expect(await formData(page)).toEqual(['offers=yes', 'terms=on']);
    expect(await page.locator('#form').evaluate(f => f.checkValidity())).toBe(true);

    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.locator('#newsletter')).toHaveJSProperty('checked', true);
    await expect(page.locator('#offers')).toHaveJSProperty('checked', false);
    await expect(page.locator('#terms')).toHaveJSProperty('checked', false);
    expect(await formData(page)).toEqual(['newsletter=yes']);
});
