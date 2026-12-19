import { test, expect } from '@playwright/test';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const rect = loc => loc.evaluate(el => el.getBoundingClientRect().toJSON());
/** The parts of the shadow root. */
const part = (page, id, name) => page.locator(`#${id} [part~=${name}]`);
/** The default icon showing: one of the slot's fallback, unless the slot is filled. */
const shownIcon = (page, id) => page.locator(`#${id} .icon svg.default`).evaluateAll(
    svgs => svgs.filter(s => s.checkVisibility()).map(s => s.classList[1]));

test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    page.errors = errors;
    await page.goto('./demo/alert.html');
    await expect(page.locator('#closable .close')).toBeVisible();
    await expect(page.locator('#undo button')).toBeVisible();
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('standard colors, padding and typography match MUI', async ({ page }) => {
    const root = part(page, 'basic-success', 'root');
    expect(await css(root, 'padding')).toBe('6px 16px');
    expect(await css(root, 'borderRadius')).toBe('4px');
    expect(await css(root, 'fontSize')).toBe('14px');
    expect(await css(root, 'color')).toBe('rgb(30, 70, 32)');
    expect(await css(root, 'backgroundColor')).toBe('rgb(237, 247, 237)');
    expect(await css(part(page, 'basic-success', 'icon'), 'color')).toBe('rgb(46, 125, 50)');
    expect(await css(part(page, 'basic-error', 'root'), 'backgroundColor')).toBe('rgb(253, 237, 237)');
    expect(await css(part(page, 'basic-info', 'root'), 'color')).toBe('rgb(1, 67, 97)');
    expect(await css(part(page, 'basic-warning', 'root'), 'backgroundColor')).toBe('rgb(255, 244, 229)');
    // MUI's standard alert with one line of text is 48px tall.
    expect((await rect(page.locator('#basic-success'))).height).toBeCloseTo(48, 0);
});

test('the default icon follows the severity', async ({ page }) => {
    expect(await shownIcon(page, 'basic-success')).toEqual(['success']);
    expect(await shownIcon(page, 'basic-info')).toEqual(['info']);
    expect(await shownIcon(page, 'basic-warning')).toEqual(['warning']);
    expect(await shownIcon(page, 'basic-error')).toEqual(['error']);
    // color changes the colors, not the icon (MUI's iconMapping is by severity)
    expect(await shownIcon(page, 'color-info')).toEqual(['success']);
    expect(await css(part(page, 'color-info', 'root'), 'backgroundColor')).toBe('rgb(229, 246, 253)');
});

test('severity and variant are properties that reflect to attributes', async ({ page }) => {
    const alert = page.locator('#basic-info');
    expect(await alert.evaluate(el => [el.severity, el.variant, el.closable])).toEqual(['info', 'standard', false]);
    await alert.evaluate(el => { el.severity = 'error'; el.variant = 'filled'; });
    await expect(alert).toHaveAttribute('severity', 'error');
    await expect(alert).toHaveAttribute('variant', 'filled');
    await expect.poll(() => shownIcon(page, 'basic-info')).toEqual(['error']);
    expect(await css(part(page, 'basic-info', 'root'), 'backgroundColor')).toBe('rgb(211, 47, 47)');
    await alert.evaluate(el => el.setAttribute('severity', 'warning'));
    await expect.poll(() => alert.evaluate(el => el.severity)).toBe('warning');
});

test('the title is AlertTitle: medium weight, body1, gutter below', async ({ page }) => {
    const title = page.locator('#title-success [slot=title]');
    expect(await css(title, 'display')).toBe('block');
    expect(await css(title, 'fontWeight')).toBe('500');
    expect(await css(title, 'fontSize')).toBe('16px');
    expect(await css(title, 'marginTop')).toBe('-2px');
    const t = await rect(title);
    const text = await page.locator('#title-success').evaluate(el => {
        const r = document.createRange();
        r.selectNodeContents(el);
        r.setStartAfter(el.querySelector('[slot=title]'));
        return r.getBoundingClientRect().toJSON();
    });
    expect(text.top).toBeGreaterThan(t.bottom);
});

test('outlined and filled variants', async ({ page }) => {
    const outlined = part(page, 'outlined-success', 'root');
    expect(await css(outlined, 'backgroundColor')).toBe('rgba(0, 0, 0, 0)');
    expect(await css(outlined, 'borderTopColor')).toBe('rgb(76, 175, 80)');
    expect(await css(outlined, 'borderTopWidth')).toBe('1px');
    const filled = part(page, 'filled-success', 'root');
    expect(await css(filled, 'backgroundColor')).toBe('rgb(46, 125, 50)');
    expect(await css(filled, 'color')).toBe('rgb(255, 255, 255)');
    expect(await css(filled, 'fontWeight')).toBe('500');
    expect(await css(part(page, 'filled-success', 'icon'), 'color')).toBe('rgb(255, 255, 255)');
});

test('without an action and not closable, nothing is on the right', async ({ page }) => {
    await expect(part(page, 'basic-success', 'action')).toBeHidden();
    await expect(page.locator('#basic-success .close')).toBeHidden();
    expect(await page.getByRole('button', { name: 'Close' }).count()).toBe(1);
});

test('closable: a named close button that fires close at the host', async ({ page }) => {
    const alert = page.locator('#closable');
    const close = page.getByRole('button', { name: 'Close' });
    await expect(close).toBeVisible();
    await expect(close).toHaveAttribute('title', 'Close');
    // On the right, 8px into the padding (MUI's action margin-right: -8px).
    const a = await rect(alert), c = await rect(close);
    expect(Math.round(a.right - c.right)).toBe(8);
    expect(c.width).toBe(30);
    // The event: once, at the host, not bubbling past it.
    await page.evaluate(() => {
        window.closeLog = [];
        const a = document.querySelector('#closable');
        a.addEventListener('close', e => closeLog.push(['host', e.target.id, e.bubbles]));
        document.body.addEventListener('close', () => closeLog.push(['body']));
    });
    await close.click();
    expect(await page.evaluate(() => closeLog)).toEqual([['host', 'closable', false]]);
    // The demo's onclose hides it.
    await expect(alert).toBeHidden();
});

test('the close button works from the keyboard', async ({ page }) => {
    await page.evaluate(() => {
        window.closeCount = 0;
        document.querySelector('#closable').addEventListener('close', () => closeCount++);
        document.querySelector('#closable').removeAttribute('onclose');
    });
    await page.getByRole('button', { name: 'Close' }).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    expect(await page.evaluate(() => closeCount)).toBe(2);
});

test('close-text names the close button', async ({ page }) => {
    const dismiss = page.getByRole('button', { name: 'Dismiss' });
    await expect(dismiss).toBeVisible();
    await expect(dismiss).toHaveAttribute('title', 'Dismiss');
    await page.locator('#close-text').evaluate(el => el.closeText = 'Hide');
    await expect(page.getByRole('button', { name: 'Hide' })).toBeVisible();
});

test('an action replaces the close button', async ({ page }) => {
    await expect(page.locator('#with-action .close')).toBeHidden();
    await expect(page.getByRole('button', { name: 'UNDO' })).toBeVisible();
    await expect(part(page, 'with-action', 'action')).toHaveClass(/filled/);
    // Added later: the action area appears.
    await page.locator('#basic-error').evaluate(el => {
        const b = document.createElement('tm-button');
        b.slot = 'action';
        b.textContent = 'RETRY';
        el.append(b);
    });
    await expect(part(page, 'basic-error', 'action')).toBeVisible();
    await expect(page.getByRole('button', { name: 'RETRY' })).toBeVisible();
});

test('custom icon, and icon=false', async ({ page }) => {
    await expect(page.locator('#custom-icon [slot=icon]')).toBeVisible();
    expect(await css(page.locator('#custom-icon [slot=icon]'), 'width')).toBe('22px');
    expect(await shownIcon(page, 'custom-icon')).toEqual([]);
    await expect(part(page, 'no-icon', 'icon')).toBeHidden();
});

test('the alert role, with the message as its content', async ({ page }) => {
    // role=alert is on the shadow root's root part; the slotted message is its content.
    await expect(page.locator('#basic-error').getByRole('alert')).toHaveCount(1);
    await expect(page.getByRole('alert')).toHaveCount(await page.locator('tm-alert').count());
    expect(await page.locator('#title-error').ariaSnapshot()).toContain('alert');
    expect(await page.locator('#title-error').ariaSnapshot()).toContain('This is an error Alert with a scary title.');
    // Icons are decorative.
    await expect(page.getByRole('img')).toHaveCount(0);
});

test('a new alert is announced: role=alert is in place when inserted', async ({ page }) => {
    await page.evaluate(() => {
        const a = document.createElement('tm-alert');
        a.id = 'late';
        a.setAttribute('severity', 'warning');
        a.textContent = 'Inserted later.';
        document.querySelector('#basic').append(a);
    });
    await expect(page.locator('#late').getByRole('alert')).toBeVisible();
    expect(await shownIcon(page, 'late')).toEqual(['warning']);
});

test('theming through the MUI CSS variables', async ({ page }) => {
    const root = part(page, 'themed', 'root');
    expect(await css(root, 'color')).toBe('rgb(49, 27, 146)');
    expect(await css(root, 'backgroundColor')).toBe('rgb(237, 231, 246)');
    expect(await css(root, 'borderRadius')).toBe('12px');
    expect(await css(part(page, 'themed', 'icon'), 'color')).toBe('rgb(103, 58, 183)');
});
