import { test, expect } from '@playwright/test';

/** The <button> or <a> an element shows. */
const shown = (page, sel) => page.locator(sel).locator('.root').locator('visible=true');

test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.errors = errors;
    await page.goto('./demo/button.html');
    await expect(page.locator('#text-basic button')).toBeVisible();
    // The link buttons are the last to settle (their content moves into the <a>).
    await expect(page.locator('#text tm-button[href] a .content')).toBeAttached();
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const box = (page, sel) => page.locator(sel).evaluate(el => {
    const r = el.getBoundingClientRect();
    return [r.width, r.height];
});
/**
 * A computed color as rgba(...).  Colors made with relative color syntax
 * compute as color(srgb r g b / a) instead, with channels from 0 to 1.
 */
const rgba = c => {
    const m = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/.exec(c);
    if (!m) return c;
    const [r, g, b] = m.slice(1, 4).map(v => Math.round(Number(v) * 255));
    return `rgba(${r}, ${g}, ${b}, ${m[4] ?? 1})`;
};
const style = (page, sel, prop) => shown(page, sel).evaluate((el, p) => getComputedStyle(el)[p], prop);

/** Adds a form with the given HTML, and returns a locator for it. */
async function addForm(page, id, html, hasButton = true) {
    await page.evaluate(([id, html]) => {
        const form = document.createElement('form');
        form.id = id;
        form.innerHTML = html;
        form.addEventListener('submit', e => { e.preventDefault(); form.dataset.submits = String(Number(form.dataset.submits ?? 0) + 1); });
        document.body.append(form);
    }, [id, html]);
    const form = page.locator(`#${id}`);
    if (hasButton) await expect(form.locator('tm-button button').first()).toBeVisible();
    else await expect(form).toBeAttached();
    return form;
}

test('heights match MUI for each variant and size', async ({ page }) => {
    // MUI: small 30.75, medium 36.5, large 42.25, whatever the variant
    const heights = await page.locator('#sizes tm-button, #sizes-outlined tm-button, #sizes-contained tm-button')
        .evaluateAll(els => els.map(e => e.getBoundingClientRect().height));
    expect(heights).toEqual([30.75, 36.5, 42.25, 30.75, 36.5, 42.25, 30.75, 36.5, 42.25]);
    // MUI's minimum width
    expect((await box(page, '#text-basic'))[0]).toBe(64);
});

test('variants look like MUI', async ({ page }) => {
    expect(await style(page, '#text-basic', 'backgroundColor')).toBe('rgba(0, 0, 0, 0)');
    expect(await style(page, '#text-basic', 'color')).toBe('rgb(25, 118, 210)');
    expect(await style(page, '#text-basic', 'textTransform')).toBe('uppercase');
    expect(await style(page, '#text-basic', 'fontWeight')).toBe('500');
    expect(await style(page, '#contained-basic', 'backgroundColor')).toBe('rgb(25, 118, 210)');
    expect(await style(page, '#contained-basic', 'color')).toBe('rgb(255, 255, 255)');
    expect(await style(page, '#contained-basic', 'boxShadow')).toContain('rgba(0, 0, 0, 0.2) 0px 3px 1px -2px');
    expect(await style(page, '#outlined-basic', 'borderTopWidth')).toBe('1px');
    expect(rgba(await style(page, '#outlined-basic', 'borderTopColor'))).toBe('rgba(25, 118, 210, 0.5)');
    expect(await style(page, '#disable-elevation', 'boxShadow')).toBe('none');
});

test('hover darkens a contained button and tints a text button', async ({ page }) => {
    await page.locator('#contained-basic').hover();
    await expect.poll(() => style(page, '#contained-basic', 'backgroundColor')).toBe('rgb(21, 101, 192)');
    await page.locator('#text-basic').hover();
    await expect.poll(async () => rgba(await style(page, '#text-basic', 'backgroundColor'))).toBe('rgba(25, 118, 210, 0.04)');
});

test('color sets the palette, and inherit takes the surrounding color', async ({ page }) => {
    const colors = await page.locator('#color tm-button').evaluateAll(els => els.map(e => {
        const cs = getComputedStyle([...e.shadowRoot.querySelectorAll('.root')].find(r => r.checkVisibility()));
        return [cs.color, cs.backgroundColor];
    }));
    expect(colors).toEqual([
        ['rgb(156, 39, 176)', 'rgba(0, 0, 0, 0)'],
        ['rgb(255, 255, 255)', 'rgb(46, 125, 50)'],
        ['rgb(211, 47, 47)', 'rgba(0, 0, 0, 0)'],
        ['rgb(255, 255, 255)', 'rgb(2, 136, 209)'],
        ['rgb(237, 108, 2)', 'rgba(0, 0, 0, 0)'],
    ]);
    const inherit = page.locator('#color-inherit tm-button');
    expect(await inherit.nth(0).locator('button').evaluate(e => getComputedStyle(e).color)).toBe('rgb(255, 255, 255)');
    expect(await inherit.nth(1).locator('button').evaluate(e => getComputedStyle(e).borderTopColor)).toBe('rgb(255, 255, 255)');
    expect(await inherit.nth(2).locator('button').evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgb(224, 224, 224)');
});

test('MUI theme variables apply', async ({ page }) => {
    const themed = page.locator('#theming tm-button').first();
    expect(await themed.locator('button').evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgb(106, 27, 154)');
    expect(await themed.locator('button').evaluate(e => getComputedStyle(e).borderTopLeftRadius)).toBe('12px');
});

test('setting properties updates the attributes the CSS keys off', async ({ page }) => {
    const btn = page.locator('#text-basic');
    await btn.evaluate(el => { el.variant = 'contained'; el.size = 'large'; el.fullWidth = true; el.disableElevation = true; });
    await expect(btn).toHaveAttribute('variant', 'contained');
    await expect(btn).toHaveAttribute('size', 'large');
    await expect(btn).toHaveAttribute('full-width', '');
    await expect(btn).toHaveAttribute('disable-elevation', '');
    await expect.poll(() => style(page, '#text-basic', 'backgroundColor')).toBe('rgb(25, 118, 210)');
    expect(await style(page, '#text-basic', 'boxShadow')).toBe('none');
    expect((await box(page, '#text-basic'))[1]).toBe(42.25);
    await btn.evaluate(el => { el.fullWidth = false; });
    await expect(btn).not.toHaveAttribute('full-width');
});

test('clicks reach the host', async ({ page }) => {
    await page.locator('#click-me').click();
    await page.locator('#click-me').click();
    await expect(page.locator('#clicks output')).toHaveText('clicked 2');
});

test('disabled: no clicks, and the inner button is disabled', async ({ page }) => {
    const disabled = page.locator('#text tm-button').nth(1);
    await expect(disabled.locator('button')).toBeDisabled();
    expect(await disabled.evaluate(el => el.matches(':disabled'))).toBe(true);
    await disabled.evaluate(el => { window.clicks = 0; el.addEventListener('click', () => clicks++); });
    await disabled.click({ force: true });
    expect(await page.evaluate(() => clicks)).toBe(0);
    // and back
    await disabled.evaluate(el => el.disabled = false);
    await expect(disabled.locator('button')).toBeEnabled();
    await expect(disabled).not.toHaveAttribute('disabled');
});

test('type=submit submits the form, type=reset resets it, and the default does neither', async ({ page }) => {
    await page.locator('#submit-btn').click();
    await expect(page.locator('#form .log')).toHaveText('submitted query');
    await page.locator('#form input').fill('changed');
    await page.locator('#reset-btn').click();
    await expect(page.locator('#form .log')).toHaveText('reset');
    await expect(page.locator('#form input')).toHaveValue('query');
    await page.locator('#form .log').evaluate(o => o.textContent = '');
    await page.locator('#plain-btn').click();
    await page.waitForTimeout(50);
    await expect(page.locator('#form .log')).toHaveText('');
});

test('preventDefault in a click listener cancels the submit, as on a native button', async ({ page }) => {
    await page.locator('#submit-btn').evaluate(el => el.addEventListener('click', e => e.preventDefault(), { once: true }));
    await page.locator('#submit-btn').click();
    await page.waitForTimeout(50);
    await expect(page.locator('#form .log')).toHaveText('');
    await page.locator('#submit-btn').click();
    await expect(page.locator('#form .log')).toHaveText('submitted query');
});

test('submit validates the form first, and the keyboard activates it', async ({ page }) => {
    const form = await addForm(page, 'f-validate', `<input name=n required><tm-button type=submit>Go</tm-button>`);
    await form.locator('tm-button').click();
    await page.waitForTimeout(50);
    expect(await form.getAttribute('data-submits')).toBeNull();
    await form.locator('input').fill('x');
    await form.locator('tm-button button').focus();
    await page.keyboard.press('Enter');
    await expect(form).toHaveAttribute('data-submits', '1');
    await page.keyboard.press(' ');
    await expect(form).toHaveAttribute('data-submits', '2');
});

test('controls named reset and requestSubmit don\'t stop the buttons (DOM clobbering)', async ({ page }) => {
    const form = await addForm(page, 'f-clobber', `
        <input name=reset value=r><input id=requestSubmit value=s>
        <tm-button type=reset>Reset</tm-button><tm-button type=submit>Go</tm-button>`);
    // They really do hide the form's methods.
    expect(await form.evaluate(f => [f.reset instanceof HTMLInputElement, f.requestSubmit instanceof HTMLInputElement])).toEqual([true, true]);
    await form.evaluate(f => f.addEventListener('reset', () => f.dataset.resets = 'yes'));
    await form.locator('input[name=reset]').fill('changed');
    await form.locator('tm-button[type=reset]').click();
    await expect(form).toHaveAttribute('data-resets', 'yes');
    await expect(form.locator('input[name=reset]')).toHaveValue('r');
    await form.locator('tm-button[type=submit]').click();
    await expect(form).toHaveAttribute('data-submits', '1');
});

test('a button\'s name and value stay out of the form data, even after a reset', async ({ page }) => {
    const form = await addForm(page, 'f-valueless', `
        <input name=q value=x><tm-button name=action value=save type=reset>Reset</tm-button>`);
    const data = () => form.evaluate(f => [...new FormData(f).keys()]);
    expect(await data()).toEqual(['q']);
    await form.locator('tm-button').click();
    await page.waitForTimeout(50);
    expect(await data()).toEqual(['q']);
});

test('a button outside the form submits it through the form attribute', async ({ page }) => {
    await addForm(page, 'f-attr', `<input name=n>`, false);
    await page.evaluate(() => {
        document.body.insertAdjacentHTML('beforeend', '<tm-button id=outside type=submit form=f-attr>Outside</tm-button>');
    });
    await expect(page.locator('#outside button')).toBeVisible();
    await page.locator('#outside').click();
    await expect(page.locator('#f-attr')).toHaveAttribute('data-submits', '1');
});

test('a disabled fieldset disables the button and stops the submit', async ({ page }) => {
    await expect(page.locator('#fieldset-submit button')).toBeDisabled();
    expect(await page.locator('#fieldset-submit').evaluate(el => el.matches(':disabled'))).toBe(true);
    expect(await style(page, '#fieldset-submit', 'backgroundColor')).toBe('rgba(0, 0, 0, 0.12)');
    await page.locator('#fieldset-submit').click({ force: true });
    await page.waitForTimeout(50);
    await expect(page.locator('#form2 .log')).toHaveText('');
    await page.locator('#fieldset').evaluate(f => f.disabled = false);
    await expect(page.locator('#fieldset-submit button')).toBeEnabled();
    await page.locator('#fieldset-submit').click();
    await expect(page.locator('#form2 .log')).toHaveText('submitted');
});

/** Adds elements in a fresh container, and returns a locator for it. */
async function addHtml(page, id, html) {
    await page.evaluate(([id, html]) => {
        document.body.insertAdjacentHTML('beforeend', `<div id=${id}>${html}</div>`);
    }, [id, html]);
    const div = page.locator(`#${id}`);
    await expect(div.locator('tm-button .root').locator('visible=true').first()).toBeVisible();
    return div;
}

test('ARIA on the host reaches the button that gets focus', async ({ page }) => {
    const div = await addHtml(page, 'aria-init', `
        <tm-button aria-label="Delete item" aria-pressed=true aria-haspopup=menu aria-expanded=false aria-current=true>X</tm-button>`);
    await expect(div.getByRole('button', { name: 'Delete item', pressed: true, expanded: false })).toBeVisible();
    const inner = div.locator('button');
    await expect(inner).toHaveAttribute('aria-haspopup', 'menu');
    await expect(inner).toHaveAttribute('aria-current', 'true');
});

test('ARIA changes after load follow, from attributes and from the native properties', async ({ page }) => {
    const div = await addHtml(page, 'aria-later', `<tm-button aria-label=Menu aria-pressed=true>M</tm-button>`);
    const host = div.locator('tm-button');
    // setAttribute, as a framework would
    await host.evaluate(el => { el.setAttribute('aria-expanded', 'false'); el.setAttribute('aria-label', 'Options'); });
    await expect(div.getByRole('button', { name: 'Options', expanded: false })).toBeVisible();
    // The native ARIA properties aren't shadowed: they set the attribute, which is forwarded.
    expect(await host.evaluate(el => Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'ariaLabel'))).toBeUndefined();
    await host.evaluate(el => { el.ariaExpanded = 'true'; el.ariaLabel = 'More'; });
    await expect(host).toHaveAttribute('aria-label', 'More');
    await expect(div.getByRole('button', { name: 'More', expanded: true })).toBeVisible();
    // Removed: the name falls back to the text, and the button is no longer a toggle.
    await host.evaluate(el => { el.removeAttribute('aria-pressed'); el.ariaLabel = null; });
    await expect(div.getByRole('button', { name: 'M', exact: true })).toBeVisible();
    expect(await div.locator('button').evaluate(b => b.ariaPressed ?? '')).toBe('');
    await expect(div.getByRole('button', { pressed: true })).toHaveCount(0);
});

test('ARIA reaches the link with href, except aria-pressed', async ({ page }) => {
    const div = await addHtml(page, 'aria-link', `<tm-button href="#aria-link" aria-label="Go home" aria-current=page aria-pressed=true>Home</tm-button>`);
    await expect(div.getByRole('link', { name: 'Go home' })).toBeVisible();
    await expect(div.locator('a')).toHaveAttribute('aria-current', 'page');
    await expect(div.locator('a')).not.toHaveAttribute('aria-pressed');
});

test('href renders a link that navigates', async ({ page }) => {
    const link = page.locator('#text tm-button[href]');
    await expect(link.locator('a')).toBeVisible();
    await expect(link.locator('button')).toBeHidden();
    await expect(link.locator('a')).toHaveAttribute('href', '#text-buttons');
    expect((await box(page, '#text tm-button[href]'))[1]).toBe(36.5);
    await link.click();
    await expect(page).toHaveURL(/#text-buttons$/);
});

test('setting href switches to a link and back, keeping the content', async ({ page }) => {
    const btn = page.locator('#send');
    await btn.evaluate(el => { el.href = '#somewhere'; el.target = '_self'; });
    await expect(btn.locator('a')).toBeVisible();
    await expect(btn.locator('a')).toHaveAttribute('target', '_self');
    await expect(btn.locator('a .content')).toHaveClass(/has-end/);
    await btn.evaluate(el => { el.href = null; el.target = null; });
    await expect(btn.locator('button')).toBeVisible();
    await expect(btn.locator('button .content')).toBeAttached();
    await expect(btn).not.toHaveAttribute('href');
});

test('a disabled link is out of the tab order and marked', async ({ page }) => {
    const link = page.locator('#outlined tm-button[href]');
    await link.evaluate(el => el.disabled = true);
    await expect(link.locator('a')).toHaveAttribute('aria-disabled', 'true');
    expect(await link.locator('a').evaluate(a => a.tabIndex)).toBe(-1);
    expect(await style(page, '#outlined tm-button[href]', 'pointerEvents')).toBe('none');
    await link.evaluate(el => el.disabled = false);
    await expect(link.locator('a')).not.toHaveAttribute('aria-disabled');
    expect(await link.locator('a').evaluate(a => a.tabIndex)).toBe(0);
});

test('icons: spacing as in MUI, and an icon added later', async ({ page }) => {
    const icon = page.locator('#delete .icon.start');
    expect(await icon.evaluate(e => [getComputedStyle(e).marginLeft, getComputedStyle(e).marginRight])).toEqual(['-4px', '8px']);
    expect(await page.locator('#delete [slot=start-icon]').evaluate(e => e.getBoundingClientRect().width)).toBe(20);
    expect(await page.locator('#send .icon.end').evaluate(e => [getComputedStyle(e).marginLeft, getComputedStyle(e).marginRight])).toEqual(['8px', '-4px']);
    await expect(page.locator('#text-basic .icon.start')).toBeHidden();
    await page.locator('#text-basic').evaluate(el => el.insertAdjacentHTML('afterbegin', '<svg slot=start-icon viewBox="0 0 24 24"><circle cx=12 cy=12 r=10 /></svg>'));
    await expect(page.locator('#text-basic .icon.start')).toBeVisible();
});

test('loading disables the button and shows the spinner where loading-position says', async ({ page }) => {
    const center = page.locator('#loading-center');
    await expect(center.locator('button')).toBeDisabled();
    await expect(center.locator('.spinner')).toBeVisible();
    expect(await style(page, '#loading-center', 'color')).toBe('rgba(0, 0, 0, 0)');
    // start / end: the spinner takes the icon's place, and the label stays
    const start = page.locator('#loading-start');
    const [sb, ib] = await Promise.all([start.locator('.spinner').boundingBox(), start.locator('.icon.start').boundingBox()]);
    expect(Math.abs(sb.x - ib.x)).toBeLessThan(3);
    expect(await start.locator('[slot=start-icon]').evaluate(e => getComputedStyle(e).opacity)).toBe('0');
    expect(await style(page, '#loading-start', 'color')).toBe('rgba(0, 0, 0, 0.26)');
    // a custom indicator
    await expect(page.locator('#loading-custom [slot=loading-indicator]')).toBeVisible();
    await expect(page.locator('#loading-custom .spinner')).toBeHidden();
    // and off again
    await page.locator('#toggle-loading').click();
    await expect(center.locator('button')).toBeEnabled();
    await expect(center.locator('.spinner')).toBeHidden();
    await expect(center).not.toHaveAttribute('loading');
});

test('the ripple starts where the pointer goes down, and fades when released', async ({ page }) => {
    const b = await page.locator('#contained-basic').boundingBox();
    await page.mouse.move(b.x + 10, b.y + 8);
    await page.mouse.down();
    const ripple = page.locator('#contained-basic .ripple');
    await expect.poll(() => ripple.evaluate(r => Number(getComputedStyle(r).opacity))).toBeGreaterThan(0.1);
    const [left, top, width] = await ripple.evaluate(r => ['left', 'top', 'width'].map(p => parseFloat(getComputedStyle(r)[p])));
    expect(Math.abs(left - 10)).toBeLessThan(2);
    expect(Math.abs(top - 8)).toBeLessThan(2);
    // reaches the far corner, as MUI sizes it
    const far = Math.hypot(2 * (b.width - 10) + 2, 2 * (b.height - 8) + 2);
    expect(Math.abs(width - far)).toBeLessThan(3);
    await page.mouse.up();
    await expect.poll(() => ripple.evaluate(r => Number(getComputedStyle(r).opacity))).toBe(0);
});

test('disable-ripple: no ripple', async ({ page }) => {
    await page.locator('#contained-basic').evaluate(el => el.disableRipple = true);
    await expect(page.locator('#contained-basic')).toHaveAttribute('disable-ripple', '');
    await expect(page.locator('#contained-basic .ripple-root')).toBeHidden();
});

test('keyboard focus shows the pulsating focus ripple, and host.focus() focuses the button', async ({ page }) => {
    await page.locator('#text-basic').evaluate(el => el.focus());
    expect(await page.evaluate(() => document.activeElement.shadowRoot?.activeElement?.localName)).toBe('button');
    await page.keyboard.press('Tab');
    await expect(page.locator('#contained-basic .focus-ripple')).toBeVisible();
    await page.locator('#contained-basic').evaluate(el => el.disableFocusRipple = true);
    await expect(page.locator('#contained-basic .focus-ripple')).toBeHidden();
    // Space: the press ripple comes from the middle
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.down(' ');
    const ripple = page.locator('#text-basic .ripple');
    await expect.poll(() => ripple.evaluate(r => Number(getComputedStyle(r).opacity))).toBeGreaterThan(0.1);
    const [w] = await box(page, '#text-basic');
    expect(Math.abs(await ripple.evaluate(r => parseFloat(getComputedStyle(r).left)) - w / 2)).toBeLessThan(1);
    await page.keyboard.up(' ');
});
