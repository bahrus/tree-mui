import { test, expect } from '@playwright/test';

/**
 * tm-radio is a stylesheet (radio/radio.css), a class on a native
 * <input type=radio>; the form pieces around it are form-control/form-control.css.
 * These check MUI's look, and that the browser's own radio behavior is kept.
 */

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') page.errors.push(m.text()); });
    await page.goto('./demo/radio.html');
    // the stylesheets have loaded
    await expect(page.locator('#basic input').first()).toHaveCSS('width', '42px');
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const primary = 'rgb(25, 118, 210)';
const textSecondary = 'rgba(0, 0, 0, 0.6)';
const disabled = 'rgba(0, 0, 0, 0.26)';
const textDisabled = 'rgba(0, 0, 0, 0.38)';
const errorMain = 'rgb(211, 47, 47)';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);
const radio = (page, group, value) => page.locator(`#${group} input[value="${value}"]`);

test('a native radio group, named by its legend: one checked, MUI\'s colors and 42px circle', async ({ page }) => {
    const group = page.getByRole('group', { name: 'Gender' }).first();
    await expect(group.getByRole('radio')).toHaveCount(3);
    await expect(group.getByRole('radio', { name: 'Female' })).toBeChecked();
    const female = radio(page, 'basic', 'female');
    const male = radio(page, 'basic', 'male');
    await expect(female).toHaveCSS('color', primary);
    await expect(male).toHaveCSS('color', textSecondary);
    await expect(male).toHaveCSS('height', '42px');
    await expect(male).toHaveCSS('border-radius', '50%');
    expect(await css(female, '--_tm-radio-dot')).toBe('1');
    expect(await css(male, '--_tm-radio-dot')).toBe('0');
    // the label pulls the circle out by its padding (MUI's FormControlLabel)
    await expect(page.locator('#basic .tm-form-control-label').first()).toHaveCSS('margin-left', '-11px');
    await expect(page.locator('#basic .tm-form-label')).toHaveCSS('color', textSecondary);
});

test('clicking a label checks its radio and unchecks the other; the dot scales in and out', async ({ page }) => {
    await page.getByText('Male', { exact: true }).first().click();
    const female = radio(page, 'basic', 'female');
    const male = radio(page, 'basic', 'male');
    await expect(male).toBeChecked();
    await expect(female).not.toBeChecked();
    await expect.poll(() => css(male, '--_tm-radio-dot')).toBe('1');
    await expect.poll(() => css(female, '--_tm-radio-dot')).toBe('0');
    await expect(male).toHaveCSS('color', primary);
});

test('the dot transitions: 150ms, easeOut in and easeIn out', async ({ page }) => {
    const female = radio(page, 'basic', 'female');
    const male = radio(page, 'basic', 'male');
    expect(await css(female, 'transition')).toContain('--_tm-radio-dot 0.15s cubic-bezier(0, 0, 0.2, 1)');
    expect(await css(male, 'transition')).toContain('--_tm-radio-dot 0.15s cubic-bezier(0.4, 0, 1, 1)');
    // part way through, the dot is between sizes
    await male.evaluate(e => { e.click(); });
    const mid = Number(await css(male, '--_tm-radio-dot'));
    expect(mid).toBeLessThan(1);
    await expect.poll(() => css(male, '--_tm-radio-dot')).toBe('1');
});

test('keyboard: Tab reaches the checked radio, arrows move and check, with MUI\'s focus ripple; the legend turns primary', async ({ page }) => {
    await page.locator('h1').click();
    await page.keyboard.press('Tab');
    const female = radio(page, 'basic', 'female');
    await expect(female).toBeFocused();
    await expect(page.locator('#basic .tm-form-label')).toHaveCSS('color', primary);
    // the focus ripple: a fourth background layer
    await expect.poll(() => css(female, 'background-image').then(v => v.split('radial-gradient').length - 1)).toBe(4);
    await page.keyboard.press('ArrowDown');
    const male = radio(page, 'basic', 'male');
    await expect(male).toBeFocused();
    await expect(male).toBeChecked();
    await expect(female).not.toBeChecked();
    // Tab leaves the group, rather than going to the next radio in it
    await page.keyboard.press('Tab');
    await expect(page.locator('#row input').first()).toBeFocused();
    await expect(page.locator('#basic .tm-form-label')).toHaveCSS('color', textSecondary);
});

test('no focus ripple on a mouse click; hover shows the color at 0.04', async ({ page }) => {
    const male = radio(page, 'basic', 'male');
    await male.click();
    expect((await css(male, 'background-image')).split('radial-gradient').length - 1).toBe(3);
    await male.hover();
    // primary at MUI's hoverOpacity (Chrome writes a relative color in color() form)
    await expect(male).toHaveCSS('background-color', 'color(srgb 0.0980392 0.462745 0.823529 / 0.04)');
    await page.mouse.move(600, 5);
    await expect(male).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('the click ripple grows from the center at 0.3 while pressed, and fades on release', async ({ page }) => {
    const other = radio(page, 'basic', 'other');
    const box = await other.boundingBox();
    await page.mouse.move(box.x + 21, box.y + 21);
    await page.mouse.down();
    await expect.poll(() => css(other, '--_tm-radio-ripple-opacity')).toBe('0.3');
    await page.mouse.up();
    await expect.poll(() => css(other, '--_tm-radio-ripple-opacity')).toBe('0');
});

test('direction: data-row lays the group out in a row; a disabled radio and its label are grayed', async ({ page }) => {
    await expect(page.locator('#row .tm-radio-group')).toHaveCSS('flex-direction', 'row');
    await expect(page.locator('#basic .tm-radio-group')).toHaveCSS('flex-direction', 'column');
    const off = radio(page, 'row', 'disabled');
    await expect(off).toBeDisabled();
    await expect(off).toHaveCSS('color', disabled);
    await expect(off).toHaveCSS('cursor', 'default');
    await expect(page.locator('#row .tm-form-control-label').last()).toHaveCSS('color', textDisabled);
    // no hover color on a disabled radio
    await off.hover({ force: true });
    await expect(off).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('controlled: the form holds the value, both ways', async ({ page }) => {
    await radio(page, 'controlled', 'male').check();
    await expect(page.locator('#controlled-value')).toHaveText('male');
    const value = await page.locator('#controlled-form').evaluate(f => {
        f.elements['controlled-radio-buttons-group'].value = 'female';
        return new FormData(f).get('controlled-radio-buttons-group');
    });
    expect(value).toBe('female');
    await expect(radio(page, 'controlled', 'female')).toBeChecked();
});

test('standalone: no labels, named by aria-label, still one group', async ({ page }) => {
    const b = page.locator('#standalone').getByRole('radio', { name: 'B' });
    await b.check();
    await expect(page.locator('#standalone').getByRole('radio', { name: 'A' })).not.toBeChecked();
});

test('size: small 38px, medium 42px, and --tm-radio-icon-size', async ({ page }) => {
    const sizes = await page.locator('#size input').evaluateAll(els => els.map(e => getComputedStyle(e).width));
    expect(sizes).toEqual(['38px', '42px', '46px']);
});

test('color: data-color when checked; default is action.active; a page color wins for both states', async ({ page }) => {
    const pick = async (value, expected) => {
        const r = radio(page, 'color', value);
        await r.check();
        await expect(r).toHaveCSS('color', expected);
    };
    await pick('b', 'rgb(156, 39, 176)');
    await pick('c', 'rgb(46, 125, 50)');
    await pick('d', 'rgba(0, 0, 0, 0.54)');
    await expect(radio(page, 'color', 'b')).toHaveCSS('color', textSecondary);
    const pink = radio(page, 'color', 'e');
    await expect(pink).toHaveCSS('color', 'rgb(173, 20, 87)');
    await pick('e', 'rgb(216, 27, 96)');
});

test('label placement: top, start, bottom and end', async ({ page }) => {
    const labels = page.locator('#placement .tm-form-control-label');
    const layout = await labels.evaluateAll(els => els.map(e => {
        const s = getComputedStyle(e);
        return [s.flexDirection, s.marginLeft, s.marginRight];
    }));
    expect(layout).toEqual([
        ['column-reverse', '16px', '0px'],
        ['row-reverse', '16px', '-11px'],
        ['column', '16px', '0px'],
        ['row', '-11px', '16px'],
    ]);
});

test('show error: MUI\'s pop quiz, with data-error coloring the legend and helper text', async ({ page }) => {
    const helper = page.locator('#quiz-helper');
    const legend = page.locator('#quiz .tm-form-label');
    await expect(helper).toHaveText('Choose wisely');
    await expect(helper).toHaveCSS('color', textSecondary);
    await expect(helper).toHaveCSS('font-size', '12px');
    const check = page.getByRole('button', { name: 'Check Answer' });
    // tm-button wires its submit a moment (up to ~50ms) after it shows: retry the first click until it has
    await expect(async () => {
        await check.click();
        await expect(helper).toHaveText('Please select an option.', { timeout: 200 });
    }).toPass();
    await expect(helper).toHaveCSS('color', errorMain);
    await expect(legend).toHaveCSS('color', errorMain);
    await page.getByText('The worst.').click();
    await expect(helper).toHaveText('Choose wisely');
    await expect(helper).toHaveCSS('color', textSecondary);
    await check.click();
    await expect(helper).toHaveText('Sorry, wrong answer!');
    await expect(helper).toHaveCSS('color', errorMain);
    await page.getByText('The best!').click();
    await check.click();
    await expect(helper).toHaveText('You got it!');
    await expect(helper).toHaveCSS('color', textSecondary);
});

test('required: the asterisk; the browser blocks an empty submit, and the group turns to the error color', async ({ page }) => {
    const legend = page.locator('#required .tm-form-label');
    expect(await legend.evaluate(e => getComputedStyle(e, '::after').content)).toBe('"\u2009*" / ""');
    await expect(legend).toHaveCSS('color', textSecondary);
    await page.locator('#required-submit').click();
    await expect(page.locator('#required-result')).toHaveText('');
    await expect(legend).toHaveCSS('color', errorMain);
    await page.getByText('Express').click();
    await expect(legend).not.toHaveCSS('color', errorMain);
    await page.locator('#required-submit').click();
    await expect(page.locator('#required-result')).toHaveText('Sent: express');
});

test('a disabled fieldset disables every radio and grays the legend, labels and helper text', async ({ page }) => {
    const group = page.locator('#disabled-group');
    for (const r of await group.locator('input').all()) await expect(r).toBeDisabled();
    await expect(group.locator('.tm-form-label')).toHaveCSS('color', textDisabled);
    await expect(group.locator('.tm-form-helper-text')).toHaveCSS('color', textDisabled);
    await expect(group.locator('.tm-form-control-label').first()).toHaveCSS('color', textDisabled);
    await expect(group.locator('input').first()).toHaveCSS('color', disabled);
});

test('customization: a page style replaces the icon; data-disable-ripple drops the hover and focus ripples', async ({ page }) => {
    const male = radio(page, 'customized', 'male');
    await expect(male).toHaveCSS('width', '34px'); // 16px icon + 18px
    await male.hover();
    await expect(male).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await male.focus();
    await male.evaluate(e => e.blur());
    await page.locator('#customized input[value=female]').focus();
    await page.keyboard.press('ArrowDown');
    await expect(male).toBeFocused();
    await expect(male).toHaveCSS('outline-style', 'auto');
    expect((await css(male, 'background-image')).split('radial-gradient').length - 1).toBe(2);
});

test('highlight the checked label (MUI\'s useRadioGroup demo), in CSS', async ({ page }) => {
    const labels = page.locator('#highlight .tm-form-control-label');
    await expect(labels.first()).toHaveCSS('color', primary);
    await expect(labels.last()).toHaveCSS('color', 'rgba(0, 0, 0, 0.87)');
    await labels.last().click();
    await expect(labels.last()).toHaveCSS('color', primary);
    await expect(labels.first()).toHaveCSS('color', 'rgba(0, 0, 0, 0.87)');
});

test('forced colors: the browser\'s own radio comes back', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(page.locator('#basic input').first()).toHaveCSS('appearance', 'auto');
    await expect(page.locator('#basic input').first()).toHaveCSS('background-image', 'none');
});

test('reduced motion: no transitions or ripple animations', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const male = radio(page, 'basic', 'male');
    await male.click();
    expect(await css(male, '--_tm-radio-dot')).toBe('1');
});
