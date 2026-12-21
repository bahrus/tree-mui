import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    await page.goto('./demo/checkbox.html');
    // the last checkbox on the page has upgraded, and found its form
    await expect(page.locator('#terms')).toHaveJSProperty('childText', 'I accept the terms');
    await page.waitForFunction(() => document.getElementById('terms').formEl);
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

/** Which of the three icons is shown. */
const shownIcon = (page, id) => page.locator(`#${id}`).evaluate(el =>
    [...el.shadowRoot.querySelectorAll('.icon')]
        .filter(i => getComputedStyle(i).display !== 'none')
        .map(i => i.classList[1]).join());

const formData = page => page.locator('#form').evaluate(f => [...new FormData(f)].map(([k, v]) => `${k}=${v}`));

test('the checked attribute sets the initial state, shown with MUI\'s icons and colors', async ({ page }) => {
    expect(await shownIcon(page, 'basic-checked')).toBe('checked');
    expect(await shownIcon(page, 'basic')).toBe('unchecked');
    await expect(page.locator('#basic-checked')).toHaveJSProperty('checked', true);
    await expect(page.locator('#basic')).toHaveJSProperty('checked', false);
    const color = id => page.locator(`#${id} .button`).evaluate(b => getComputedStyle(b).color);
    expect(await color('basic-checked')).toBe('rgb(25, 118, 210)');
    expect(await color('basic')).toBe('rgba(0, 0, 0, 0.6)');
    expect(await color('basic-disabled-checked')).toBe('rgba(0, 0, 0, 0.26)');
    expect(await color('color-secondary')).toBe('rgb(156, 39, 176)');
    expect(await color('color-success')).toBe('rgb(46, 125, 50)');
    expect(await color('color-default')).toBe('rgba(0, 0, 0, 0.54)');
    // a page theme (MUI CSS variables) reaches into the shadow root
    expect(await color('color-themed')).toBe('rgb(216, 27, 96)');
    // the round box: 9px padding around the icon
    const box = await page.locator('#basic .button').boundingBox();
    expect([box.width, box.height]).toEqual([42, 42]);
});

test('sizes: small, medium, large, and any size through a custom property', async ({ page }) => {
    const iconWidth = id => page.locator(`#${id} .icon.checked`).evaluate(i => i.getBoundingClientRect().width);
    expect(await iconWidth('size-small')).toBe(20);
    expect(await iconWidth('size-medium')).toBe(24);
    expect(await iconWidth('size-large')).toBe(35);
    expect(await iconWidth('size-custom')).toBe(28);
});

test('the inner checkbox is what assistive technology sees, named by the label or aria-label', async ({ page }) => {
    await expect(page.locator('#basic-checked')).toMatchAriaSnapshot('- checkbox "Checkbox demo" [checked]');
    await expect(page.locator('#label-plain')).toMatchAriaSnapshot('- checkbox "Label" [checked]');
    // the label prop names it too; the asterisk is hidden from the name
    await expect(page.locator('#label-required')).toMatchAriaSnapshot('- checkbox "Required"');
    await expect(page.locator('#label-disabled')).toMatchAriaSnapshot('- checkbox "Disabled" [disabled]');
    await expect(page.locator('#parent')).toMatchAriaSnapshot('- checkbox "Parent" [checked=mixed]');
    // aria-label goes to the inner checkbox, and follows later changes
    await page.locator('#basic').evaluate(el => el.setAttribute('aria-label', 'Renamed'));
    await expect(page.locator('#basic .control')).toHaveAttribute('aria-label', 'Renamed');
});

test('a click toggles it, and the host\'s input and change events already see the new state and form data', async ({ page }) => {
    await page.locator('#form').evaluate(f => {
        window.seen = [];
        for (const type of ['input', 'change']) {
            f.addEventListener(type, e => window.seen.push(
                `${type} ${e.target.id} ${e.target.checked} ${[...new FormData(f)].map(([, v]) => v).join('+')}`));
        }
    });
    await page.locator('#gilad').click();   // uncheck
    await page.locator('#jason').click();   // check
    await page.locator('#jason').click();   // uncheck again, right away
    expect(await page.evaluate(() => window.seen)).toEqual([
        'input gilad false antoine',
        'change gilad false antoine',
        'input jason true jason+antoine',
        'change jason true jason+antoine',
        'input jason false antoine',
        'change jason false antoine',
    ]);
    expect(await shownIcon(page, 'gilad')).toBe('unchecked');
    // the checked attribute is the default: clicking leaves it alone
    await expect(page.locator('#gilad')).toHaveAttribute('checked', '');
});

test('the label text toggles it, and so do the keyboard and Space', async ({ page }) => {
    await page.getByText('Child 2').click();
    await expect(page.locator('#child-2')).toHaveJSProperty('checked', true);
    await page.locator('#basic .control').focus();
    await page.keyboard.press('Space');
    await expect(page.locator('#basic')).toHaveJSProperty('checked', true);
    // the host delegates focus to the inner checkbox
    await page.locator('#size-small').evaluate(el => el.focus());
    await expect(page.locator('#size-small .control')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator('#size-small .focus-ripple')).toBeVisible();
});

test('disabled: a click does nothing, and a disabled fieldset disables it too', async ({ page }) => {
    await page.locator('#basic-disabled').click({ force: true });
    await expect(page.locator('#basic-disabled')).toHaveJSProperty('checked', false);
    await expect(page.locator('#basic-disabled .control')).toBeDisabled();

    await page.getByLabel('Disable the toppings').check();
    await expect(page.locator('#gilad .control')).toBeDisabled();
    // a disabled control isn't submitted
    expect(await formData(page)).toEqual([]);
    expect(await page.locator('#gilad .label').evaluate(l => getComputedStyle(l).color)).toBe('rgba(0, 0, 0, 0.38)');
    await page.getByLabel('Disable the toppings').uncheck();
    await expect(page.locator('#gilad .control')).toBeEnabled();
    expect(await formData(page)).toEqual(['toppings=gilad', 'toppings=antoine']);
});

test('the form gets name=value when checked, required is enforced, and reset goes back to the checked attribute', async ({ page }) => {
    expect(await formData(page)).toEqual(['toppings=gilad', 'toppings=antoine']);
    const valid = () => page.locator('#form').evaluate(f => f.checkValidity());
    expect(await valid()).toBe(false);
    expect(await page.locator('#terms').evaluate(el => el.matches(':invalid'))).toBe(true);

    await page.locator('#terms').click();
    await page.locator('#jason').click();
    await page.locator('#antoine').click();
    expect(await valid()).toBe(true);
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.locator('#form-output')).toHaveText(
        JSON.stringify([['toppings', 'gilad'], ['toppings', 'jason'], ['terms', 'on']]));

    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.locator('#jason')).toHaveJSProperty('checked', false);
    await expect(page.locator('#antoine')).toHaveJSProperty('checked', true);
    await expect(page.locator('#terms')).toHaveJSProperty('checked', false);
    await expect(page.locator('#antoine .control')).toBeChecked();
    expect(await formData(page)).toEqual(['toppings=gilad', 'toppings=antoine']);
    expect(await valid()).toBe(false);
});

test('setting checked or value from script updates the box and the form, without events', async ({ page }) => {
    await page.locator('#form').evaluate(f => {
        window.events = 0;
        f.addEventListener('change', () => window.events++);
    });
    await page.locator('#jason').evaluate(el => { el.checked = true; });
    await expect(page.locator('#jason .control')).toBeChecked();
    await expect.poll(() => formData(page)).toEqual(['toppings=gilad', 'toppings=jason', 'toppings=antoine']);
    await page.locator('#jason').evaluate(el => { el.value = 'jk'; });
    await expect.poll(() => formData(page)).toEqual(['toppings=gilad', 'toppings=jk', 'toppings=antoine']);
    await page.locator('#terms').evaluate(el => { el.checked = true; });
    await expect.poll(() => page.locator('#form').evaluate(f => f.checkValidity())).toBe(true);
    expect(await page.evaluate(() => window.events)).toBe(0);
});

test('indeterminate: shown whatever checked is, and a click clears it', async ({ page }) => {
    expect(await shownIcon(page, 'parent')).toBe('indeterminate');
    await expect(page.locator('#parent')).toHaveAttribute('indeterminate', '');
    await expect(page.locator('#parent .button')).toHaveCSS('color', 'rgb(25, 118, 210)');

    // the demo's page code: checking the parent checks all the children
    await page.locator('#parent').click();
    await expect(page.locator('#parent')).toHaveJSProperty('indeterminate', false);
    await expect(page.locator('#parent')).not.toHaveAttribute('indeterminate');
    expect(await shownIcon(page, 'parent')).toBe('checked');
    await expect(page.locator('#child-2')).toHaveJSProperty('checked', true);

    // ...and a child sets it back
    await page.locator('#child-1').click();
    await expect(page.locator('#parent')).toHaveJSProperty('indeterminate', true);
    await expect(page.locator('#parent .control')).toHaveJSProperty('indeterminate', true);
    expect(await shownIcon(page, 'parent')).toBe('indeterminate');
});

test('custom icons go in the icon and checked-icon slots', async ({ page }) => {
    const shownSlotted = () => page.locator('#icon-heart').evaluate(el =>
        [...el.querySelectorAll('svg')].filter(s => s.getBoundingClientRect().width > 0).map(s => s.slot).join());
    expect(await shownSlotted()).toBe('icon');
    await page.locator('#icon-heart').click();
    expect(await shownSlotted()).toBe('checked-icon');
    await expect(page.locator('#icon-heart')).toHaveJSProperty('checked', true);
});

test('label placement, with FormControlLabel\'s margins', async ({ page }) => {
    const parts = async id => {
        const [b, l] = await page.locator(`#${id}`).evaluate(el =>
            ['.button', '.label'].map(s => el.shadowRoot.querySelector(s).getBoundingClientRect().toJSON()));
        return { b, l };
    };
    const end = await parts('placement-end');
    expect(end.l.left).toBeGreaterThanOrEqual(end.b.right);
    const start = await parts('placement-start');
    expect(start.b.left).toBeGreaterThanOrEqual(start.l.right);
    const top = await parts('placement-top');
    expect(top.b.top).toBeGreaterThanOrEqual(top.l.bottom);
    const bottom = await parts('placement-bottom');
    expect(bottom.l.top).toBeGreaterThanOrEqual(bottom.b.bottom);
    // labelled: pulled left by 11px, so the icon lines up with the text around it
    expect(await page.locator('#label-plain .root').evaluate(r => getComputedStyle(r).marginLeft)).toBe('-11px');
    expect(await page.locator('#basic .root').evaluate(r => getComputedStyle(r).marginLeft)).toBe('0px');
});
