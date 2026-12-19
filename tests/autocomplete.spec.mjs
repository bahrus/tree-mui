import { test, expect } from '@playwright/test';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const rect = loc => loc.evaluate(el => el.getBoundingClientRect().toJSON());
/** The <option>s the input suggests. */
const suggestions = (page, id) => page.locator(`#${id}`).evaluate(el =>
    [...el.shadowRoot.querySelector('input').list.options].map(o => o.value));
const input = (page, id) => page.locator(`#${id} input`);

test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    page.errors = errors;
    await page.goto('./demo/autocomplete.html');
    await expect(input(page, 'movie')).toBeVisible();
    await expect(page.locator('#submit button')).toBeVisible();
    await expect.poll(() => suggestions(page, 'movie')).toHaveLength(10);
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('options become the input\'s suggestions: objects by label, or strings', async ({ page }) => {
    expect((await suggestions(page, 'movie')).slice(0, 3)).toEqual(['The Shawshank Redemption', 'The Godfather', 'The Godfather: Part II']);
    expect(await suggestions(page, 'fruit')).toEqual(['Apple', 'Banana', 'Cherry', 'Date', 'Elderberry', 'Fig', 'Grape']);
    expect(await page.locator('#movie').evaluate(el => el.options[1])).toEqual({ label: 'The Godfather', year: 1972 });
});

test('setting options replaces the suggestions', async ({ page }) => {
    await page.locator('#fruit').evaluate(el => el.options = ['Kiwi', { label: 'Lemon' }]);
    await expect.poll(() => suggestions(page, 'fruit')).toEqual(['Kiwi', 'Lemon']);
    await page.locator('#fruit').evaluate(el => el.options = []);
    await expect.poll(() => suggestions(page, 'fruit')).toEqual([]);
});

test('a combobox named by its label, without the browser\'s autofill', async ({ page }) => {
    const box = page.getByRole('combobox', { name: 'Movie' });
    await expect(box).toBeVisible();
    await expect(box).toHaveAttribute('autocomplete', 'off');
    // The indicators are out of the tab order (MUI's tabIndex -1), but named.
    for (const [cls, name] of [['clear', 'Clear'], ['popup', 'Open']]) {
        const b = page.locator(`#fruit .${cls}`);
        await expect(b).toHaveAttribute('tabindex', '-1');
        await expect(b).toHaveAttribute('aria-label', name);
    }
    await expect(page.locator('#fruit').getByRole('button', { name: 'Open' })).toBeVisible();
});

/**
 * Chrome's own suggestions popup isn't drawn in headless mode, so picking
 * from it can't be automated.  What can be checked: Chrome exposes the list
 * to assistive technology, which is what MUI sets up with ARIA.
 */
test('Chrome announces a list of suggestions (autocomplete: list, popup: listbox)', async ({ page }) => {
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const box = nodes.find(n => n.role?.value === 'combobox' && n.name?.value === 'Movie');
    const prop = name => box.properties.find(p => p.name === name)?.value.value;
    expect(prop('autocomplete')).toBe('list');
    expect(prop('hasPopup')).toBe('listbox');
});

test('a typed value reaches the host, with input and change events', async ({ page }) => {
    await page.locator('#movie').evaluate(el => {
        window.events = [];
        el.addEventListener('input', () => events.push('input'));
        el.addEventListener('change', () => events.push('change'));
    });
    const box = page.getByRole('combobox', { name: 'Movie' });
    await box.fill('Pulp Fiction');
    await box.blur();
    expect(await page.locator('#movie').evaluate(el => el.value)).toBe('Pulp Fiction');
    expect(await page.evaluate(() => events)).toEqual(['input', 'change']);
});

test('the text field look: label, outline, height, and room for the indicators', async ({ page }) => {
    expect((await rect(page.locator('#movie .input-base'))).height).toBe(56);
    expect(await css(input(page, 'movie'), 'paddingRight')).toBe('39px');
    expect(await css(input(page, 'fruit'), 'paddingRight')).toBe('65px');
    // The popup indicator: 9px from the right edge, centered.
    const base = await rect(page.locator('#movie .input-base'));
    const popup = await rect(page.locator('#movie .popup'));
    expect(Math.round(base.right - popup.right)).toBe(7); // right 9px, less its -2px margin
    expect(popup.width).toBe(28);
    expect(Math.round(popup.top + popup.height / 2)).toBe(Math.round(base.top + base.height / 2));
});

test('the clear indicator: only with a value, while hovered or focused; it empties the value', async ({ page }) => {
    await expect(page.locator('#movie .clear')).toBeHidden(); // no value
    const clear = page.locator('#fruit .clear');
    await expect(clear).toBeHidden(); // a value, but not hovered or focused
    await page.locator('#fruit .input-base').hover();
    await expect(clear).toBeVisible();
    await clear.click();
    await expect(input(page, 'fruit')).toHaveValue('');
    expect(await page.locator('#fruit').evaluate(el => el.value)).toBe('');
    await expect(input(page, 'fruit')).toBeFocused();
    await expect(page.locator('#fruit .clear')).toBeHidden();
});

test('the popup indicator focuses the input and asks for the suggestions', async ({ page }) => {
    await page.locator('#movie').evaluate(el => {
        const input = el.shadowRoot.querySelector('input');
        const real = input.showPicker.bind(input);
        window.pickerCalls = 0;
        input.showPicker = () => { pickerCalls++; real(); };
    });
    await page.locator('#movie .popup').click();
    await expect(input(page, 'movie')).toBeFocused();
    await expect.poll(() => page.evaluate(() => pickerCalls)).toBe(1);
});

test('clear-text and open-text name the indicators', async ({ page }) => {
    await page.locator('#movie').evaluate(el => { el.clearText = 'Effacer'; el.openText = 'Ouvrir'; });
    await expect(page.locator('#movie .clear')).toHaveAttribute('aria-label', 'Effacer');
    await expect(page.locator('#movie .clear')).toHaveAttribute('title', 'Effacer');
    await expect(page.locator('#movie').getByRole('button', { name: 'Ouvrir' })).toHaveAttribute('title', 'Ouvrir');
});

test('variants and sizes keep text field\'s look', async ({ page }) => {
    expect(await css(page.locator('#filled .input-base'), 'backgroundColor')).toBe('rgba(0, 0, 0, 0.06)');
    expect(await css(input(page, 'standard'), 'paddingRight')).toBe('30px');
    const std = await rect(page.locator('#standard .input-base'));
    expect(Math.round(std.right - (await rect(page.locator('#standard .popup'))).right)).toBe(-2);
    expect((await rect(page.locator('#small .input-base'))).height).toBe(40);
});

test('disabled and read only: no indicators', async ({ page }) => {
    await expect(page.locator('#disabled .indicators')).toBeHidden();
    await expect(page.locator('#readonly .indicators')).toBeHidden();
    await expect(input(page, 'disabled')).toBeDisabled();
});

test('in a form: required, submitted by name', async ({ page }) => {
    const valid = () => page.locator('#form').evaluate(f => f.checkValidity());
    expect(await valid()).toBe(false);
    const box = page.getByRole('combobox', { name: 'Color' });
    await box.fill('Green');
    expect(await valid()).toBe(true);
    expect(await page.locator('#form').evaluate(f => new FormData(f).get('color'))).toBe('Green');
});

test('helper text describes the combobox', async ({ page }) => {
    await expect(page.getByRole('combobox', { name: 'Country' })).toHaveAccessibleDescription('Pick or type a country');
});
