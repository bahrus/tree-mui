import { test, expect } from '@playwright/test';

/** The <button> or <a> an element shows. */
const shown = (page, sel) => page.locator(sel).locator('.root').locator('visible=true');
const style = (page, sel, prop) => shown(page, sel).evaluate((el, p) => getComputedStyle(el)[p], prop);
const size = (page, sel) => page.locator(sel).evaluate(el => {
    const r = el.getBoundingClientRect();
    return [r.width, r.height];
});
/** A computed color as rgba(...).  Relative colors compute as color(srgb r g b / a). */
const rgba = c => {
    const m = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/.exec(c);
    if (!m) return c;
    const [r, g, b] = m.slice(1, 4).map(v => Math.round(Number(v) * 255));
    return `rgba(${r}, ${g}, ${b}, ${m[4] ?? 1})`;
};

test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.errors = errors;
    await page.goto('./demo/icon-button.html');
    await expect(page.locator('#delete button')).toBeVisible();
    // The link is the last to settle (its content moves into the <a>).
    await expect(page.locator('#to-top a .content')).toBeAttached();
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('sizes match MUI', async ({ page }) => {
    // 8px padding around a 1.5rem icon; small 5px around 1.125rem, large 12px around 1.75rem.
    const sizes = await page.locator('#sizes tm-icon-button').evaluateAll(els => els.map(e => e.getBoundingClientRect().height));
    // The last has a 1.5rem icon of its own, as MUI's SvgIcon does by default.
    expect(sizes).toEqual([28, 40, 52, 34]);
    expect(await size(page, '#delete')).toEqual([40, 40]);
    expect(await style(page, '#delete', 'borderRadius')).toBe('50%');
});

test('font icons (tm-icon): their own 1.5rem, or the button\'s size with font-size=inherit; the button\'s color', async ({ page }) => {
    const icon = id => page.locator(`#${id} tm-icon`);
    await expect(icon('font-color')).toHaveAttribute('aria-hidden', 'true');
    await expect(icon('font-small')).toHaveCSS('font-size', '24px');
    await expect(icon('font-small-inherit')).toHaveCSS('font-size', '18px');
    await expect(icon('font-large-inherit')).toHaveCSS('font-size', '28px');
    await expect(icon('font-color')).toHaveCSS('color', 'rgb(156, 39, 176)');
    // the button's padding around a 1em icon: 5 + 18 + 5
    const box = await page.locator('#font-small-inherit button.root').boundingBox();
    expect(Math.round(box.width)).toBe(28);
    // the label names the button; the ligature text isn't read
    await expect(page.locator('#font-small-inherit button.root')).toHaveAccessibleName('delete');
    await expect(page.locator('#font-icons + .row')).toMatchAriaSnapshot(`
        - button "delete"
        - button "delete"
        - button "delete"
        - button "add to favorites"
    `);
});

test('colors: action.active by default, the palette, inherit, disabled', async ({ page }) => {
    expect(await style(page, '#delete', 'color')).toBe('rgba(0, 0, 0, 0.54)');
    expect(await style(page, '#alarm', 'color')).toBe('rgb(156, 39, 176)');
    expect(await style(page, '#cart', 'color')).toBe('rgb(25, 118, 210)');
    expect(await style(page, '#color-inherit tm-icon-button', 'color')).toBe('rgb(255, 255, 255)');
    expect(await style(page, '#delete-disabled', 'color')).toBe('rgba(0, 0, 0, 0.26)');
    // The icon takes the color.
    expect(await page.locator('#cart > svg').evaluate(s => getComputedStyle(s).fill)).toBe('rgb(25, 118, 210)');
});

test('MUI theme variables apply', async ({ page }) => {
    expect(await style(page, '#themed-default', 'color')).toBe('rgb(0, 105, 92)');
    expect(await style(page, '#themed-primary', 'color')).toBe('rgb(106, 27, 154)');
});

test('hover tints the background, unless disable-ripple', async ({ page }) => {
    await page.locator('#delete').hover();
    await expect.poll(async () => rgba(await style(page, '#delete', 'backgroundColor'))).toBe('rgba(0, 0, 0, 0.04)');
    await page.locator('#cart').hover();
    await expect.poll(async () => rgba(await style(page, '#cart', 'backgroundColor'))).toBe('rgba(25, 118, 210, 0.04)');
    await page.locator('#cart').evaluate(el => el.disableRipple = true);
    await expect(page.locator('#cart')).toHaveAttribute('disable-ripple');
    await expect.poll(async () => rgba(await style(page, '#cart', 'backgroundColor'))).toBe('rgba(0, 0, 0, 0)');
});

test('edge: a negative margin on that side', async ({ page }) => {
    const margins = sel => page.locator(sel).evaluate(e => [getComputedStyle(e).marginLeft, getComputedStyle(e).marginRight]);
    expect(await margins('#color-inherit tm-icon-button')).toEqual(['-12px', '0px']);
    expect(await margins('#edge-end')).toEqual(['0px', '-12px']);
    await page.locator('#edge-end').evaluate(el => el.size = 'small');
    await expect.poll(() => margins('#edge-end')).toEqual(['0px', '-3px']);
    await page.locator('#edge-end').evaluate(el => el.edge = null);
    await expect.poll(() => margins('#edge-end')).toEqual(['0px', '0px']);
});

test('setting properties updates the attributes the CSS keys off', async ({ page }) => {
    const el = page.locator('#delete');
    await expect(el).toHaveAttribute('color', 'default');
    await expect(el).toHaveAttribute('size', 'medium');
    await el.evaluate(e => { e.color = 'error'; e.size = 'large'; });
    await expect(el).toHaveAttribute('color', 'error');
    await expect.poll(() => size(page, '#delete')).toEqual([52, 52]);
    expect(await style(page, '#delete', 'color')).toBe('rgb(211, 47, 47)');
});

test('the ripple is centered, as MUI\'s centerRipple, and fades when released', async ({ page }) => {
    const b = await page.locator('#delete').boundingBox();
    await page.mouse.move(b.x + 5, b.y + 5);
    await page.mouse.down();
    const ripple = page.locator('#delete .ripple');
    await expect.poll(() => ripple.evaluate(r => Number(getComputedStyle(r).opacity))).toBeGreaterThan(0.1);
    const [left, top, width] = await ripple.evaluate(r => ['left', 'top', 'width'].map(p => parseFloat(getComputedStyle(r)[p])));
    expect([left, top]).toEqual([20, 20]);
    // sqrt((2w² + h²) / 3), which is 40 for a 40px square
    expect(Math.abs(width - 40)).toBeLessThan(0.5);
    await page.mouse.up();
    await expect.poll(() => ripple.evaluate(r => Number(getComputedStyle(r).opacity))).toBe(0);
});

test('keyboard focus shows the focus ripple, and host.focus() focuses the button', async ({ page }) => {
    await page.locator('#delete').evaluate(el => el.focus());
    expect(await page.evaluate(() => document.activeElement.shadowRoot?.activeElement?.localName)).toBe('button');
    await page.keyboard.press('Tab'); // skips the disabled one
    await expect(page.locator('#alarm .focus-ripple')).toBeVisible();
    await page.locator('#alarm').evaluate(el => el.disableFocusRipple = true);
    await expect(page.locator('#alarm .focus-ripple')).toBeHidden();
});

test('the aria-label names the button, which has no text of its own', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'add to shopping cart' })).toBeVisible();
    await expect(page.locator('#basic').getByRole('button', { name: 'delete', exact: true })).toHaveCount(2);
    await expect(page.getByRole('link', { name: 'back to top' })).toBeVisible();
});

test('a toggle (aria-pressed) and a menu button (aria-expanded) follow their attribute', async ({ page }) => {
    const aria = page.locator('#aria');
    await expect(aria.getByRole('button', { name: 'favorite', pressed: false })).toBeVisible();
    await page.locator('#favorite').click();
    await expect(aria.getByRole('button', { name: 'favorite', pressed: true })).toBeVisible();
    expect(await style(page, '#favorite', 'color')).toBe('rgb(211, 47, 47)');
    await expect(aria.getByRole('button', { name: 'more options', expanded: false })).toBeVisible();
    await page.locator('#more').click();
    await expect(aria.getByRole('button', { name: 'more options', expanded: true })).toBeVisible();
    await expect(page.locator('#more button')).toHaveAttribute('aria-haspopup', 'menu');
});

test('disabled: no clicks', async ({ page }) => {
    const el = page.locator('#delete-disabled');
    await expect(el.locator('button')).toBeDisabled();
    await el.evaluate(e => { window.clicks = 0; e.addEventListener('click', () => clicks++); });
    await el.click({ force: true });
    expect(await page.evaluate(() => clicks)).toBe(0);
});

test('loading hides the icon, shows the spinner and disables the button', async ({ page }) => {
    const el = page.locator('#loading-default');
    await expect(el.locator('button')).toBeDisabled();
    await expect(el.locator('.spinner')).toBeVisible();
    expect(await style(page, '#loading-default', 'color')).toBe('rgba(0, 0, 0, 0)');
    // centered
    const [sb, bb] = await Promise.all([el.locator('.spinner').boundingBox(), el.boundingBox()]);
    expect(Math.abs(sb.x + sb.width / 2 - (bb.x + bb.width / 2))).toBeLessThan(1);
    expect(Math.abs(sb.y + sb.height / 2 - (bb.y + bb.height / 2))).toBeLessThan(1);
    // a custom indicator
    await expect(page.locator('#loading-custom [slot=loading-indicator]')).toBeVisible();
    await expect(page.locator('#loading-custom .spinner')).toBeHidden();
    // and off again
    await page.locator('#toggle-loading').click();
    await expect(el.locator('button')).toBeEnabled();
    await expect(el.locator('.spinner')).toBeHidden();
    expect(await style(page, '#loading-default', 'color')).toBe('rgba(0, 0, 0, 0.54)');
});

test('href renders a link', async ({ page }) => {
    const el = page.locator('#to-top');
    await expect(el.locator('a')).toBeVisible();
    await expect(el.locator('button')).toBeHidden();
    await expect(el.locator('a')).toHaveAttribute('href', '#basic');
    await expect(el.locator('a slot:not([name])')).toBeAttached();
});

test('type=submit submits the form and type=reset resets it', async ({ page }) => {
    await page.locator('#search').click();
    await expect(page.locator('#form .log')).toHaveText('submitted query');
    await page.locator('#form input').fill('changed');
    await page.locator('#clear').click();
    await expect(page.locator('#form .log')).toHaveText('reset');
    await expect(page.locator('#form input')).toHaveValue('query');
});
