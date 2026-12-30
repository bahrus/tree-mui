import { test, expect } from '@playwright/test';

/**
 * tm-switch is a stylesheet (switch/switch.css), a class on a native
 * <input type=checkbox role=switch>: these check MUI's look for each prop,
 * against the values in MUI's source, and that the browser's checkbox
 * behavior is all there.
 */

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') page.errors.push(m.text()); });
    await page.goto('./demo/switch.html');
    await expect(page.locator('#basic input').first()).toHaveCSS('width', '58px');
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const css = (loc, prop, pseudo) => loc.evaluate((el, [p, ps]) => getComputedStyle(el, ps).getPropertyValue(p), [prop, pseudo ?? null]);
/** A computed color as [r, g, b, a], whether Chrome writes it as rgb() or color(srgb …). */
const rgba = c => {
    let m = c.match(/^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/);
    if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
    m = c.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/);
    if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] === undefined ? 1 : +m[4]];
    throw new Error(`not a color: ${c}`);
};
const near = (actual, expected) => {
    const a = rgba(actual);
    expected.forEach((v, i) => expect(a[i]).toBeCloseTo(v, i === 3 ? 2 : -0.5));
};
/** The thumb's rings: each box-shadow layer as its color and spread. */
const rings = async loc => (await css(loc, 'box-shadow', '::after'))
    .split(/,(?![^(]*\))/)
    .map(s => s.trim().match(/^(.*\)) 0px 0px 0px (-?[\d.]+)px$/))
    .filter(Boolean)
    .map(m => ({ color: rgba(m[1]), spread: Number(m[2]) }));
const shadow1 = 'rgba(0, 0, 0, 0.2) 0px 2px 1px -1px, rgba(0, 0, 0, 0.14) 0px 1px 1px 0px, rgba(0, 0, 0, 0.12) 0px 1px 3px 0px';

test('medium: 58 x 38, a 34 x 14 track with 7px corners, a 20px thumb in a 38px circle', async ({ page }) => {
    const s = page.locator('#basic input').nth(1);
    await expect(s).toHaveCSS('height', '38px');
    expect(await css(s, 'width', '::before')).toBe('34px');
    expect(await css(s, 'height', '::before')).toBe('14px');
    expect(await css(s, 'top', '::before')).toBe('12px');
    expect(await css(s, 'border-radius', '::before')).toBe('7px');
    expect(await css(s, 'width', '::after')).toBe('20px');
    expect(await css(s, 'top', '::after')).toBe('9px');
    expect(await css(s, 'left', '::after')).toBe('9px');
    expect(await css(s, 'border-radius', '::after')).toBe('50%');
    // the thumb's own shadow is MUI's shadows[1], under the (empty) rings
    expect(await css(s, 'box-shadow', '::after')).toContain(shadow1);
});

test('small: 40 x 24, a 26 x 10 track, a 16px thumb that moves 16px', async ({ page }) => {
    const s = page.getByRole('switch', { name: 'Small' });
    await expect(s).toHaveCSS('width', '40px');
    await expect(s).toHaveCSS('height', '24px');
    expect(await css(s, 'width', '::before')).toBe('26px');
    expect(await css(s, 'height', '::before')).toBe('10px');
    expect(await css(s, 'width', '::after')).toBe('16px');
    expect(await css(s, 'top', '::after')).toBe('4px');
    expect(await css(s, 'translate', '::after')).toBe('16px');
});

test('off: a white thumb on a black track at 0.38; on: the thumb in primary, moved 20px, the track primary at 0.5', async ({ page }) => {
    const off = page.locator('#basic input').nth(1);
    await expect(off).toHaveCSS('color', 'rgb(255, 255, 255)');
    expect(await css(off, 'background-color', '::after')).toBe('rgb(255, 255, 255)');
    expect(await css(off, 'background-color', '::before')).toBe('rgb(0, 0, 0)');
    expect(await css(off, 'opacity', '::before')).toBe('0.38');
    expect(await css(off, 'translate', '::after')).toBe('0px');
    const on = page.locator('#basic input').first();
    expect(await css(on, 'background-color', '::after')).toBe('rgb(25, 118, 210)');
    expect(await css(on, 'translate', '::after')).toBe('20px');
    expect(await css(on, 'background-color', '::before')).toBe('rgb(25, 118, 210)');
    expect(await css(on, 'opacity', '::before')).toBe('0.5');
});

test('what screen readers get, from Chrome\'s own tree: a switch, named, on or off', async ({ page }) => {
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const node = name => nodes.find(n => !n.ignored && n.name?.value === name);
    const checked = n => n.properties.find(p => p.name === 'checked')?.value.value;
    expect(node('Switch demo').role.value).toBe('switch');
    expect(checked(node('Switch demo'))).toBe('true');
    expect(checked(node('Switch demo 2'))).toBe('false');
    // labelled by its <label>
    expect(node('Gilad Gray').role.value).toBe('switch');
});

test('a click or Space toggles it; the thumb slides over 150ms', async ({ page }) => {
    const s = page.getByRole('switch', { name: 'Switch demo 2', exact: true });
    await expect(s).not.toBeChecked();
    expect(await css(s, 'transition-duration', '::after')).toMatch(/^0\.15s/);
    await s.click();
    await expect(s).toBeChecked();
    await expect.poll(() => css(s, 'translate', '::after')).toBe('20px');
    await page.keyboard.press('Space');
    await expect(s).not.toBeChecked();
    // a click on the label toggles it too
    const label = page.getByText('Jason Killian');
    await label.click();
    await expect(page.getByRole('switch', { name: 'Jason Killian' })).toBeChecked();
});

test('disabled: the thumb grey[100] (MUI\'s lighten(main, 0.62) when on), the track at 0.12, no toggling', async ({ page }) => {
    const off = page.getByRole('switch', { name: 'Switch demo 3' });
    await expect(off).toBeDisabled();
    await expect(off).toHaveCSS('color', 'rgb(245, 245, 245)');
    expect(await css(off, 'opacity', '::before')).toBe('0.12');
    await off.click({ force: true });
    await expect(off).not.toBeChecked();
    const on = page.getByRole('switch', { name: 'Switch demo 4' });
    // #1976d2 lightened by 0.62: 25 + 230 * 0.62, 118 + 137 * 0.62, 210 + 45 * 0.62
    near(await css(on, 'color'), [167.6, 202.9, 237.9, 1]);
    expect(await css(on, 'opacity', '::before')).toBe('0.12');
    expect(await css(on, 'background-color', '::before')).toBe('rgb(25, 118, 210)');
});

test('hover: a 38px circle in action.active at 0.04, in the color when on', async ({ page }) => {
    const off = page.getByRole('switch', { name: 'Switch demo 2', exact: true });
    await off.hover();
    // a 9px ring around the 20px thumb: the 38px circle
    await expect.poll(async () => (await rings(off)).some(r => r.spread === 9 && r.color.join() === '0,0,0,0.04')).toBe(true);
    const on = page.getByRole('switch', { name: 'Switch demo', exact: true });
    await on.hover();
    await expect.poll(async () => (await rings(on)).some(r => r.spread === 9 && r.color[3] === 0.04 && Math.round(r.color[2]) === 210)).toBe(true);
    // not when disabled
    await page.getByRole('switch', { name: 'Switch demo 3' }).hover({ force: true });
    expect((await rings(page.getByRole('switch', { name: 'Switch demo 3' }))).filter(r => r.color[3] > 0)).toEqual([]);
});

test('keyboard focus: MUI\'s pulsing focus ripple, visible when off too (gray, not MUI\'s white)', async ({ page }) => {
    await page.getByRole('switch', { name: 'Switch demo', exact: true }).focus();
    await page.keyboard.press('Tab');
    const off = page.getByRole('switch', { name: 'Switch demo 2', exact: true });
    await expect(off).toBeFocused();
    expect(await css(off, 'animation-name', '::after')).toBe('tm-switch-focus-enter, tm-switch-pulsate');
    await page.waitForTimeout(600);
    // the focus ring: action.active at 0.3, out to about the 38px circle
    const ring = (await rings(off)).find(r => r.color[3] === 0.3);
    expect(ring.color.slice(0, 3)).toEqual([0, 0, 0]);
    expect(ring.spread).toBeGreaterThan(7);
});

test('colors: secondary, warning; default keeps a white thumb and black track when on', async ({ page }) => {
    expect(await css(page.getByRole('switch', { name: 'Secondary' }), 'background-color', '::after')).toBe('rgb(156, 39, 176)');
    expect(await css(page.getByRole('switch', { name: 'Warning' }), 'background-color', '::before')).toBe('rgb(237, 108, 2)');
    const def = page.getByRole('switch', { name: 'Default' });
    expect(await css(def, 'background-color', '::after')).toBe('rgb(255, 255, 255)');
    expect(await css(def, 'background-color', '::before')).toBe('rgb(0, 0, 0)');
    expect(await css(def, 'opacity', '::before')).toBe('0.5');
    expect(await css(def, 'translate', '::after')).toBe('20px');
});

test('a page\'s own color on :checked sets the thumb and the track (MUI\'s pink switch)', async ({ page }) => {
    const pink = page.getByRole('switch', { name: 'Color switch demo' });
    expect(await css(pink, 'background-color', '::after')).toBe('rgb(216, 27, 96)');
    expect(await css(pink, 'background-color', '::before')).toBe('rgb(216, 27, 96)');
});

test('forms: the value goes with the form, required is the browser\'s, and its label gets MUI\'s asterisk', async ({ page }) => {
    const required = page.getByRole('switch', { name: 'Required' });
    expect(await required.evaluate(e => e.validity.valueMissing)).toBe(true);
    // the asterisk is hidden from screen readers (empty alt text)
    const label = page.locator('#label label').nth(1);
    expect(await css(label, 'content', '::after')).toBe('"\u2009*" / ""');
    await expect(required).toHaveAccessibleName('Required');
    // a label whose switch isn't required has none
    expect(await css(page.locator('#label label').first(), 'content', '::after')).toBe('none');
    const data = await page.evaluate(() => {
        const form = document.createElement('form');
        form.append(document.getElementById('group').cloneNode(true));
        return [...new FormData(form).keys()];
    });
    expect(data).toEqual(['gilad', 'antoine']);
});

test('the label asterisk is for checkboxes and switches: a required radio group\'s options don\'t get one', async ({ page }) => {
    await page.goto('./demo/radio.html');
    const label = page.locator('#required label').first();
    await expect(label.locator('input')).toHaveAttribute('required', '');
    expect(await css(label, 'content', '::after')).toBe('none');
});

test('FormGroup: a column; data-row side by side', async ({ page }) => {
    await expect(page.locator('#label')).toHaveCSS('flex-direction', 'column');
    await expect(page.locator('#placement .tm-form-group')).toHaveCSS('flex-direction', 'row');
});

test('edge: start and end pull it out by 8px', async ({ page }) => {
    await expect(page.getByRole('switch', { name: 'Edge start' })).toHaveCSS('margin-left', '-8px');
    await expect(page.getByRole('switch', { name: 'Edge end' })).toHaveCSS('margin-right', '-8px');
});

test('the controlled demo reads the state from the input', async ({ page }) => {
    await page.getByRole('switch', { name: 'Controlled' }).click();
    await expect(page.locator('#controlled-value')).toHaveText('false');
});

test('customization: the page\'s iOS switch, 42 x 26, green when on', async ({ page }) => {
    const ios = page.getByRole('switch', { name: 'iOS style' });
    await expect(ios).toHaveCSS('width', '42px');
    await expect(ios).toHaveCSS('height', '26px');
    expect(await css(ios, 'background-color', '::before')).toBe('rgb(101, 196, 102)');
    expect(await css(ios, 'opacity', '::before')).toBe('1');
    expect(await css(ios, 'translate', '::after')).toBe('16px');
    expect(await css(ios, 'box-shadow', '::after')).toBe('none');
});

test('forced colors: system colors for the thumb and the track, and a focus outline', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const s = page.getByRole('switch', { name: 'Switch demo 2', exact: true });
    await expect(s).toHaveCSS('forced-color-adjust', 'none');
    expect(await css(s, 'border-top-style', '::before')).toBe('solid');
    await s.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(s).toHaveCSS('outline-style', 'solid');
});

test('reduced motion: the thumb jumps, and no ripples', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const s = page.getByRole('switch', { name: 'Switch demo 2', exact: true });
    expect(await css(s, 'transition-duration', '::after')).toBe('0s');
    await page.getByRole('switch', { name: 'Switch demo', exact: true }).focus();
    await page.keyboard.press('Tab');
    expect(await css(s, 'animation-name', '::after')).toBe('none');
});
