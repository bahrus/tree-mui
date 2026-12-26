import { test, expect } from '@playwright/test';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const rect = loc => loc.evaluate(el => el.getBoundingClientRect().toJSON());
const input = (page, id) => page.locator(`#${id} input`);
const inc = (page, id) => page.locator(`#${id} .increment`);
const dec = (page, id) => page.locator(`#${id} .decrement`);
const value = (page, id) => page.locator(`#${id}`).evaluate(el => el.value);

test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    page.errors = errors;
    await page.goto('./demo/number-field.html');
    await expect(input(page, 'amount')).toBeVisible();
    await expect(page.locator('#submit button')).toBeVisible();
    // The stepper states are set: the error field's value is over its max.
    await expect(inc(page, 'error')).toBeDisabled();
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('a spinbutton named by its label, with named steppers out of the tab order', async ({ page }) => {
    const box = page.getByRole('spinbutton', { name: 'Amount' });
    await expect(box).toBeVisible();
    await expect(box).toHaveAttribute('type', 'number');
    await expect(box).toHaveAttribute('autocomplete', 'off');
    await expect(box).toHaveAttribute('min', '10');
    await expect(box).toHaveAttribute('max', '40');
    for (const [b, name] of [[inc(page, 'amount'), 'Increase'], [dec(page, 'amount'), 'Decrease']]) {
        await expect(b).toHaveAttribute('tabindex', '-1');
        await expect(b).toHaveAttribute('aria-label', name);
        await expect(b).toHaveAttribute('type', 'button');
    }
    await expect(page.locator('#amount').getByRole('button', { name: 'Increase' })).toBeVisible();
});

test('the steppers step within min and max; from empty, they start at min', async ({ page }) => {
    expect(await value(page, 'amount')).toBeFalsy();
    await inc(page, 'amount').click();
    await expect.poll(() => value(page, 'amount')).toBe('10');
    await expect(input(page, 'amount')).toHaveValue('10');
    await inc(page, 'amount').click();
    await inc(page, 'amount').click();
    await expect.poll(() => value(page, 'amount')).toBe('12');
    await dec(page, 'amount').click();
    await expect.poll(() => value(page, 'amount')).toBe('11');
});

test('a stepper is disabled at the end it steps towards', async ({ page }) => {
    const el = page.locator('#amount');
    await el.evaluate(e => e.value = '40');
    await expect(inc(page, 'amount')).toBeDisabled();
    await expect(dec(page, 'amount')).toBeEnabled();
    await el.evaluate(e => e.value = '10');
    await expect(inc(page, 'amount')).toBeEnabled();
    await expect(dec(page, 'amount')).toBeDisabled();
    await el.evaluate(e => e.value = '');
    await expect(inc(page, 'amount')).toBeEnabled();
    await expect(dec(page, 'amount')).toBeEnabled();
    // Stepping up to the max disables increase.
    await page.locator('#quantity').evaluate(e => e.value = '9');
    await inc(page, 'quantity').click();
    await expect.poll(() => value(page, 'quantity')).toBe('10');
    await expect(inc(page, 'quantity')).toBeDisabled();
    // Changing max moves the end.
    await page.locator('#quantity').evaluate(e => e.max = '20');
    await expect(inc(page, 'quantity')).toBeEnabled();
});

test('a click fires input, then change, from the host, and keeps the focus in the input', async ({ page }) => {
    await page.locator('#amount').evaluate(el => {
        window.events = [];
        for (const type of ['input', 'change']) el.addEventListener(type, () => window.events.push(`${type}:${el.value}`));
    });
    await inc(page, 'amount').click();
    await inc(page, 'amount').click();
    await expect.poll(() => page.evaluate(() => window.events)).toEqual(['input:10', 'change:10', 'input:11', 'change:11']);
    expect(await page.locator('#amount').evaluate(el => el.shadowRoot.activeElement?.localName)).toBe('input');
});

test('fast clicks each step from the value before', async ({ page }) => {
    await page.locator('#weight').evaluate(el => {
        const b = el.shadowRoot.querySelector('.increment');
        for (let i = 0; i < 5; i++) b.click();
    });
    await expect.poll(() => value(page, 'weight')).toBe('75');
    await expect(input(page, 'weight')).toHaveValue('75');
});

test('step: the steppers and the arrow keys go by it', async ({ page }) => {
    await inc(page, 'price').click();
    await expect.poll(() => value(page, 'price')).toBe('1.75');
    await input(page, 'price').press('ArrowDown');
    await input(page, 'price').press('ArrowDown');
    await expect.poll(() => value(page, 'price')).toBe('1.25');
});

test('the arrow keys step natively, and the value follows', async ({ page }) => {
    await input(page, 'quantity').press('ArrowUp');
    await expect.poll(() => value(page, 'quantity')).toBe('2');
    await input(page, 'quantity').press('ArrowDown');
    await input(page, 'quantity').press('ArrowDown');
    await expect.poll(() => value(page, 'quantity')).toBe('0');
    await expect(dec(page, 'quantity')).toBeDisabled();
});

test('disabled and read only: no stepping', async ({ page }) => {
    for (const id of ['disabled', 'readonly']) {
        await expect(inc(page, id)).toBeDisabled();
        await expect(dec(page, id)).toBeDisabled();
    }
    await page.locator('#readonly').evaluate(el => el.readOnly = false);
    await expect(inc(page, 'readonly')).toBeEnabled();
    await page.locator('#disabled').evaluate(el => el.disabled = false);
    await expect(inc(page, 'disabled')).toBeEnabled();
});

test('min and max reach the form: rangeOverflow, rangeUnderflow, stepMismatch', async ({ page }) => {
    const flags = id => page.locator(`#${id}`).evaluate(el => {
        const v = el.faceUp.validity;
        return ['rangeOverflow', 'rangeUnderflow', 'stepMismatch', 'valueMissing'].filter(k => v[k]);
    });
    expect(await flags('error')).toEqual(['rangeOverflow']);
    await page.locator('#amount').evaluate(el => el.value = '5');
    await expect.poll(() => flags('amount')).toEqual(['rangeUnderflow']);
    await page.locator('#price').evaluate(el => el.value = '1.3');
    await expect.poll(() => flags('price')).toEqual(['stepMismatch']);
    await page.locator('#error').evaluate(el => el.value = '30');
    await expect.poll(() => flags('error')).toEqual([]);
});

test('in a form: required, the value submitted, reset', async ({ page }) => {
    expect(await page.locator('#form').evaluate(f => f.checkValidity())).toBe(false);
    await inc(page, 'guests').click();
    await inc(page, 'guests').click();
    await expect.poll(() => page.locator('#form').evaluate(f => new FormData(f).get('guests'))).toBe('2');
    expect(await page.locator('#form').evaluate(f => f.checkValidity())).toBe(true);
    await page.locator('#submit').click();
    await expect(page.locator('#submitted')).toHaveText('Submitted: guests=2');
    await page.locator('#form').evaluate(f => f.reset());
    await expect(input(page, 'guests')).toHaveValue('');
    expect(await page.locator('#form').evaluate(f => new FormData(f).get('guests'))).toBe(null);
});

test('outlined field: a column of arrows at the end, past a divider; no native spin buttons', async ({ page }) => {
    const field = await rect(page.locator('#amount .input-base'));
    const i = await rect(input(page, 'amount'));
    const up = await rect(inc(page, 'amount'));
    const down = await rect(dec(page, 'amount'));
    const col = await rect(page.locator('#amount .steppers'));
    expect(up.left).toBeGreaterThanOrEqual(i.right - 1);
    expect(Math.abs(up.left - down.left)).toBeLessThan(1);
    expect(down.top).toBeGreaterThanOrEqual(up.bottom - 1);
    // Full height, at the end.
    expect(Math.abs(col.top - field.top)).toBeLessThan(1);
    expect(Math.abs(col.bottom - field.bottom)).toBeLessThan(1);
    expect(Math.abs(col.right - field.right)).toBeLessThan(1);
    expect(await css(page.locator('#amount .steppers'), 'borderLeftWidth')).toBe('1px');
    expect(await css(input(page, 'amount'), 'appearance')).toBe('textfield');
    expect(await css(input(page, 'amount'), 'paddingRight')).toBe('0px');
    // The label floats as in a text field.
    expect(await css(page.locator('#amount .label'), 'position')).toBe('absolute');
    // An end adornment comes before the arrows.
    const kg = await rect(page.locator('#weight .adornment.end'));
    expect(kg.right).toBeLessThanOrEqual((await rect(inc(page, 'weight'))).left);
});

test('spinner field: the label above, minus on the left, plus on the right, centered value', async ({ page }) => {
    const label = await rect(page.locator('#quantity .label'));
    const field = await rect(page.locator('#quantity .input-base'));
    const i = await rect(input(page, 'quantity'));
    const minus = await rect(dec(page, 'quantity'));
    const plus = await rect(inc(page, 'quantity'));
    expect(label.bottom).toBeLessThanOrEqual(field.top + 1);
    expect(await css(page.locator('#quantity .label'), 'transform')).toBe('none');
    expect(await css(page.locator('#quantity .label'), 'fontWeight')).toBe('500');
    expect(minus.right).toBeLessThanOrEqual(i.left + 1);
    expect(plus.left).toBeGreaterThanOrEqual(i.right - 1);
    expect(Math.abs(minus.left - field.left)).toBeLessThan(1);
    expect(Math.abs(plus.right - field.right)).toBeLessThan(1);
    expect(Math.abs(minus.height - field.height)).toBeLessThan(1);
    expect(await css(input(page, 'quantity'), 'textAlign')).toBe('center');
    // Plus and minus icons, not arrows.
    expect(await css(page.locator('#quantity .increment .plus'), 'display')).not.toBe('none');
    expect(await css(page.locator('#quantity .increment .arrow'), 'display')).toBe('none');
    expect(await css(page.locator('#amount .increment .plus'), 'display')).toBe('none');
    // The outline frames the input only, between the buttons, with no gap
    // for a label: it's above.
    expect(await css(page.locator('#quantity .notch legend'), 'display')).toBe('none');
    const notch = await rect(page.locator('#quantity .notch'));
    expect(Math.abs(notch.left - minus.right)).toBeLessThan(1);
    expect(Math.abs(notch.right - plus.left)).toBeLessThan(1);
    expect(Math.abs(notch.top - field.top)).toBeLessThan(1);
});
