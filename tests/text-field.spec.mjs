import { test, expect } from '@playwright/test';

/** The native control inside an element's shadow root. */
const control = (page, id) => page.locator(`#${id}`).locator('input, textarea').locator('visible=true');

test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.errors = errors;
    await page.goto('./demo/text-field.html');
    await expect(page.locator('#outlined-basic input')).toBeVisible();
    // The demo has an autofocus field; let it take focus before tests move it.
    await expect(page.locator('#color tm-text-field[autofocus] input')).toBeFocused();
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const height = (page, sel) => page.locator(sel).evaluate(el => el.getBoundingClientRect().height);

test('heights match MUI for each variant and size', async ({ page }) => {
    // MUI: outlined 56 / small 40, filled 56 / small 48, standard 48 / small 45 (with a label)
    expect(await height(page, '#outlined-basic')).toBe(56);
    expect(await height(page, '#filled-basic')).toBe(56);
    expect(await height(page, '#standard-basic')).toBe(48);
    const sizes = await page.locator('#sizes tm-text-field').evaluateAll(els => els.map(e => e.getBoundingClientRect().height));
    expect(sizes).toEqual([40, 56, 48, 56, 45, 48]);
});

test('typing updates value and fires a composed input event', async ({ page }) => {
    await page.evaluate(() => {
        window.seen = [];
        document.getElementById('outlined-basic').addEventListener('input', e => seen.push(e.target.value));
    });
    await control(page, 'outlined-basic').pressSequentially('abc');
    expect(await page.evaluate(() => window.seen)).toEqual(['a', 'ab', 'abc']);
    await expect(page.locator('#outlined-basic')).toHaveJSProperty('value', 'abc');
});

test('change reaches the host once, when the edit is committed', async ({ page }) => {
    await page.evaluate(() => {
        window.changes = [];
        document.getElementById('outlined-basic').addEventListener('change', e => changes.push(e.target.value));
    });
    await control(page, 'outlined-basic').pressSequentially('xy');
    expect(await page.evaluate(() => window.changes)).toEqual([]);
    await control(page, 'outlined-basic').blur();
    expect(await page.evaluate(() => window.changes)).toEqual(['xy']);
});

test('setting value updates the native control', async ({ page }) => {
    await page.locator('#outlined-basic').evaluate(el => el.value = 'from code');
    await expect(control(page, 'outlined-basic')).toHaveValue('from code');
});

test('the label floats on focus and when filled, and the notch opens', async ({ page }) => {
    const label = page.locator('#outlined-basic .label');
    const legend = page.locator('#outlined-basic legend');
    const scale = () => label.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a);
    await expect.poll(scale).toBe(1);
    await control(page, 'outlined-basic').focus();
    await expect.poll(scale).toBeCloseTo(0.75);
    await expect.poll(() => legend.evaluate(el => el.getBoundingClientRect().width)).toBeGreaterThan(30);
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    await expect.poll(scale).toBe(1);
    // a value keeps it floated without focus
    await page.locator('#outlined-basic').evaluate(el => el.value = 'x');
    await expect.poll(scale).toBeCloseTo(0.75);
});

test('focus colors the label and outline with the primary color', async ({ page }) => {
    await control(page, 'outlined-basic').focus();
    await expect(page.locator('#outlined-basic .label')).toHaveCSS('color', 'rgb(25, 118, 210)');
    await expect(page.locator('#outlined-basic .notch')).toHaveCSS('border-color', 'rgb(25, 118, 210)');
});

test('error colors the label, outline and helper text, even when focused', async ({ page }) => {
    const red = 'rgb(211, 47, 47)';
    await expect(page.locator('#outlined-error-helper-text .notch')).toHaveCSS('border-color', red);
    await expect(page.locator('#outlined-error-helper-text .helper')).toHaveCSS('color', red);
    await control(page, 'outlined-error-helper-text').focus();
    await expect(page.locator('#outlined-error-helper-text .label')).toHaveCSS('color', red);
    await expect(page.locator('#outlined-error-helper-text .notch')).toHaveCSS('border-color', red);
});

test('required, disabled and readonly reach the native control', async ({ page }) => {
    await expect(control(page, 'outlined-required')).toHaveAttribute('required', '');
    await expect(page.locator('#outlined-required .asterisk').first()).toBeVisible();
    await expect(control(page, 'outlined-disabled')).toBeDisabled();
    await expect(control(page, 'outlined-read-only-input')).toHaveJSProperty('readOnly', true);
    await expect(control(page, 'outlined-password-input')).toHaveAttribute('type', 'password');
});

test('properties reflect to the attributes that drive the CSS', async ({ page }) => {
    const el = page.locator('#outlined-basic');
    await el.evaluate(el => { el.variant = 'filled'; el.error = true; el.fullWidth = true; });
    await expect(el).toHaveAttribute('variant', 'filled');
    await expect(el).toHaveAttribute('error', '');
    await expect(el).toHaveAttribute('full-width', '');
    await expect(page.locator('#outlined-basic .input-base')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.06)');
    await el.evaluate(el => { el.error = false; });
    await expect(el).not.toHaveAttribute('error');
});

test('label and helperText properties update the text', async ({ page }) => {
    const el = page.locator('#outlined-basic');
    await el.evaluate(el => { el.label = 'Renamed'; el.helperText = 'Help!'; });
    await expect(page.locator('#outlined-basic .label-text')).toHaveText('Renamed');
    await expect(page.locator('#outlined-basic .legend-text')).toHaveText('Renamed');
    await expect(page.locator('#outlined-basic .helper')).toHaveText('Help!');
});

test('multiline grows with its content up to max-rows', async ({ page }) => {
    expect(await height(page, '#multiline-max')).toBe(56);
    const ta = control(page, 'multiline-max');
    await ta.fill('1\n2');
    await expect.poll(() => height(page, '#multiline-max')).toBe(56 + 23);
    await ta.fill('1\n2\n3\n4\n5\n6');
    await expect.poll(() => height(page, '#multiline-max')).toBe(56 + 3 * 23);
    await expect(page.locator('#multiline-max')).toHaveJSProperty('value', '1\n2\n3\n4\n5\n6');
    // rows=4 is fixed: 4 lines of 23px + 33px padding
    expect(await height(page, '#multiline-static')).toBe(125);
    await expect(page.locator('#multiline-static label')).toHaveAttribute('for', 'textarea');
});

test('a start adornment floats the label; adornments can be added later', async ({ page }) => {
    await expect(page.locator('#adornment-kg .label')).toHaveCSS('transform', /matrix\(0\.75/);
    await expect(page.locator('#adornment-kg .adornment.start')).toBeVisible();
    await expect(page.locator('#outlined-basic .adornment.start')).toBeHidden();
    await page.locator('#outlined-basic').evaluate(el => {
        const s = document.createElement('span');
        s.slot = 'start-adornment';
        s.textContent = '$';
        el.append(s);
    });
    await expect(page.locator('#outlined-basic .adornment.start')).toBeVisible();
    await expect(page.locator('#outlined-basic .label')).toHaveCSS('transform', /matrix\(0\.75/);
});

test('the show-password adornment can change the type', async ({ page }) => {
    await page.locator('#adornment-password button').click();
    await expect(control(page, 'adornment-password')).toHaveAttribute('type', 'text');
});

test('aria-label names the native control, and follows later changes', async ({ page }) => {
    // A field with no visible label, as in MUI's adornment demo.
    await expect(page.getByRole('textbox', { name: 'weight', exact: true })).toBeVisible();
    const host = page.locator('#adornment-weight');
    // The native property sets the attribute, which is forwarded.
    await host.evaluate(el => el.ariaLabel = 'weight in kg');
    await expect(page.getByRole('textbox', { name: 'weight in kg' })).toBeVisible();
    // On a multiline field it reaches the textarea.
    await host.evaluate(el => el.multiline = true);
    await expect(host.locator('textarea')).toHaveAttribute('aria-label', 'weight in kg');
    // A labelled field: removing aria-label gives the name back to the label.
    const labelled = page.locator('#outlined-basic');
    await labelled.evaluate(el => el.setAttribute('aria-label', 'Override'));
    await expect(page.getByRole('textbox', { name: 'Override' })).toBeVisible();
    await labelled.evaluate(el => el.removeAttribute('aria-label'));
    await expect(page.getByRole('textbox', { name: 'Outlined', exact: true })).toBeVisible();
});

test('autofocus focuses the native control', async ({ page }) => {
    await expect(page.locator('#color tm-text-field[autofocus] input')).toBeFocused();
});

test('autofocus on a multiline field focuses the textarea', async ({ page }) => {
    await page.evaluate(() => {
        const el = document.createElement('tm-text-field');
        el.id = 'auto-multi';
        el.setAttribute('multiline', '');
        el.setAttribute('autofocus', '');
        document.body.append(el);
    });
    await expect(page.locator('#auto-multi textarea')).toBeFocused();
});

test('host.focus() focuses the shown control, not a slotted adornment', async ({ page }) => {
    await page.locator('#outlined-basic').evaluate(el => el.focus());
    await expect(control(page, 'outlined-basic')).toBeFocused();
    await page.locator('#multiline-max').evaluate(el => el.focus());
    await expect(page.locator('#multiline-max textarea')).toBeFocused();
    // a focusable start adornment comes first in the flat tree, but isn't in the shadow tree
    await page.evaluate(() => {
        const el = document.createElement('tm-text-field');
        el.id = 'with-button';
        el.innerHTML = '<button slot=start-adornment>b</button>';
        document.body.append(el);
    });
    await expect(page.locator('#with-button input')).toBeVisible();
    await page.locator('#with-button').evaluate(el => el.focus());
    await expect(page.locator('#with-button input')).toBeFocused();
});

test('every instance delegates focus, not only the first', async ({ page }) => {
    const all = await page.locator('tm-text-field').evaluateAll(els => els.map(e => e.shadowRoot.delegatesFocus));
    expect(all.length).toBeGreaterThan(1);
    expect(all.every(Boolean)).toBe(true);
});

test('participates in forms: value, required validity, reset', async ({ page }) => {
    const formData = () => page.locator('#form').evaluate(f => Object.fromEntries(new FormData(f)));
    expect(await page.locator('#form').evaluate(f => f.checkValidity())).toBe(false);
    await control(page, 'first-name').fill('Ada');
    expect(await page.locator('#form').evaluate(f => f.checkValidity())).toBe(true);
    expect(await formData()).toEqual({ firstName: 'Ada', lastName: 'Smith' });
    await control(page, 'last-name').fill('Lovelace');
    expect(await formData()).toEqual({ firstName: 'Ada', lastName: 'Lovelace' });

    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(control(page, 'first-name')).toHaveValue('');
    await expect(control(page, 'last-name')).toHaveValue('Smith');
    expect(await formData()).toEqual({ lastName: 'Smith' });
});

test('a disabled fieldset disables the native control', async ({ page }) => {
    await page.getByLabel('Disable the fieldset').check();
    await expect(control(page, 'first-name')).toBeDisabled();
    await expect(page.locator('#first-name .label')).toHaveCSS('color', 'rgba(0, 0, 0, 0.38)');
    await page.getByLabel('Disable the fieldset').uncheck();
    await expect(control(page, 'first-name')).toBeEnabled();
});

test('MUI CSS variables theme the element', async ({ page }) => {
    await control(page, 'themed').focus();
    await expect(page.locator('#themed tm-text-field .notch')).toHaveCSS('border-color', 'rgb(106, 27, 154)');
    await expect(page.locator('#themed tm-text-field .notch')).toHaveCSS('border-radius', '12px');
});

test('the inner control\'s validity reaches the form (type=email)', async ({ page }) => {
    const field = page.locator('#email');
    const state = () => field.evaluate(el => ({
        hostValid: el.matches(':valid'),
        typeMismatch: el.faceUp.validity.typeMismatch,
        message: el.faceUp.validity.valid ? '' : el.shadowRoot.querySelector('input').validationMessage,
    }));
    await control(page, 'email').fill('not-an-email');
    const bad = await state();
    expect(bad.hostValid).toBe(false);
    expect(bad.typeMismatch).toBe(true);
    expect(bad.message).not.toBe('');
    await control(page, 'email').fill('ada@example.com');
    expect((await state()).hostValid).toBe(true);
});

test('typing leaves the value attribute alone; it is the default a reset goes back to', async ({ page }) => {
    const lastName = page.locator('#last-name');
    await control(page, 'last-name').fill('Lovelace');
    await expect(lastName).toHaveAttribute('value', 'Smith');
    expect(await lastName.evaluate(el => el.defaultValue)).toBe('Smith');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(control(page, 'last-name')).toHaveValue('Smith');
    expect(await lastName.evaluate(el => el.value)).toBe('Smith');
});

/** Adds a <tm-text-field> with these attributes in a new form, and returns its locator. */
async function addField(page, id, attrs) {
    await page.evaluate(([id, attrs]) => {
        const form = document.createElement('form');
        form.id = `${id}-form`;
        const el = document.createElement('tm-text-field');
        el.id = id;
        for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
        form.append(el);
        document.body.append(form);
    }, [id, attrs]);
    const el = page.locator(`#${id}`);
    await expect(el.locator('.control[data-active]')).toBeVisible();
    return el;
}
const validity = (el) => el.evaluate(e => {
    const v = e.faceUp.validity;
    const flags = [];
    for (const k in v) if (k !== 'valid' && v[k]) flags.push(k);
    return { valid: v.valid, flags, formValid: e.closest('form').checkValidity() };
});

test('pattern reaches the input, and its mismatch the form', async ({ page }) => {
    const el = await addField(page, 'digits', { pattern: '[0-9]+', label: 'Digits' });
    await expect(el.locator('input')).toHaveAttribute('pattern', '[0-9]+');
    await el.locator('input').fill('abc');
    expect(await validity(el)).toEqual({ valid: false, flags: ['patternMismatch'], formValid: false });
    expect(await el.evaluate(e => e.shadowRoot.querySelector('input').validationMessage)).not.toBe('');
    await el.locator('input').fill('123');
    expect((await validity(el)).valid).toBe(true);
});

test('min, max and step reach the input, and range and step errors the form', async ({ page }) => {
    const el = await addField(page, 'qty', { type: 'number', min: '1', max: '10', step: '2', label: 'Quantity' });
    const input = el.locator('input');
    await expect(input).toHaveAttribute('min', '1');
    await expect(input).toHaveAttribute('max', '10');
    await expect(input).toHaveAttribute('step', '2');
    await input.fill('11');
    expect((await validity(el)).flags).toContain('rangeOverflow');
    await input.fill('-1');
    expect((await validity(el)).flags).toContain('rangeUnderflow');
    await input.fill('4');
    expect((await validity(el)).flags).toEqual(['stepMismatch']); // steps from min: 1, 3, 5, ...
    await input.fill('5');
    expect((await validity(el)).valid).toBe(true);
});

test('minlength gives tooShort after typing, on the input and the textarea', async ({ page }) => {
    const el = await addField(page, 'short', { minlength: '3', label: 'At least 3' });
    await expect(el.locator('input')).toHaveAttribute('minlength', '3');
    await el.locator('input').pressSequentially('ab');
    expect(await validity(el)).toEqual({ valid: false, flags: ['tooShort'], formValid: false });
    await el.locator('input').pressSequentially('c');
    expect((await validity(el)).valid).toBe(true);

    const multi = await addField(page, 'short-multi', { minlength: '3', multiline: '', label: 'At least 3' });
    await expect(multi.locator('textarea')).toHaveAttribute('minlength', '3');
    await multi.locator('textarea').pressSequentially('ab');
    expect((await validity(multi)).flags).toEqual(['tooShort']);
});

test('maxlength stops typing, in the textarea too', async ({ page }) => {
    const el = await addField(page, 'max3', { maxlength: '3', multiline: '', label: 'At most 3' });
    await expect(el.locator('textarea')).toHaveAttribute('maxlength', '3');
    await el.locator('textarea').pressSequentially('abcdef');
    expect(await el.evaluate(e => e.value)).toBe('abc');
});

test('a constraint set and removed at run time revalidates, and removing it removes the attribute', async ({ page }) => {
    const el = await addField(page, 'later', { label: 'Later' });
    await el.locator('input').fill('abc');
    expect((await validity(el)).valid).toBe(true);
    await el.evaluate(e => { e.pattern = '[0-9]+'; });
    await expect.poll(async () => (await validity(el)).flags).toEqual(['patternMismatch']);
    await el.evaluate(e => { e.pattern = null; e.maxLength = 5; });
    await expect(el.locator('input')).not.toHaveAttribute('pattern');
    await expect(el.locator('input')).toHaveAttribute('maxlength', '5');
    expect((await validity(el)).valid).toBe(true);
    await el.evaluate(e => { e.maxLength = null; });
    await expect(el.locator('input')).not.toHaveAttribute('maxlength');
    await expect(el.locator('textarea')).not.toHaveAttribute('maxlength');
});

test('no constraint or autocomplete attributes when none are set', async ({ page }) => {
    for (const sel of ['#outlined-basic input', '#outlined-basic textarea']) {
        const attrs = await page.locator(sel).evaluate(c => c.getAttributeNames());
        for (const a of ['pattern', 'minlength', 'maxlength', 'min', 'max', 'step', 'autocomplete']) {
            expect(attrs).not.toContain(a);
        }
    }
});

test('multiline switches which control face-up reads, including its validity', async ({ page }) => {
    const el = page.locator('#first-name');
    // required and empty: invalid through the <input>
    expect(await el.evaluate(e => e.faceUp.validity.valueMissing)).toBe(true);
    await el.evaluate(e => { e.multiline = true; });
    await expect(el.locator('textarea')).toBeVisible();
    await expect(el.locator('textarea')).toHaveAttribute('data-active', '');
    await expect(el.locator('input')).not.toHaveAttribute('data-active', '');
    // typing in the textarea reaches value, and clears valueMissing
    await el.locator('textarea').fill('Ada');
    expect(await el.evaluate(e => [e.value, e.faceUp.validity.valid])).toEqual(['Ada', true]);
});
