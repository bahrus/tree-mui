import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    await page.goto('./demo/circular-progress.html');
    // the last ones on the page have upgraded
    await expect(page.locator('#thick')).toHaveAttribute('role', 'progressbar');
    await expect(page.locator('#det-range')).toHaveAttribute('aria-valuemax', '50');
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const css = (page, selector, prop, part = '.circle') =>
    page.locator(selector).evaluate((el, [p, part]) => getComputedStyle(el.shadowRoot.querySelector(part))[p], [prop, part]);
/** MUI's circumference for a thickness: 2π × (44 − thickness) / 2. */
const circumference = (thickness = 3.6) => 2 * Math.PI * ((44 - thickness) / 2);
const offset = async (page, selector) => parseFloat(await css(page, selector, 'strokeDashoffset'));

test('the host is the progressbar: named by its own aria-label or aria-labelledby, with values when determinate', async ({ page }) => {
    await expect(page.locator('#indeterminate')).toMatchAriaSnapshot('- progressbar "Loading"');
    await expect(page.locator('#labelled')).toHaveAccessibleName(/^\d+%$/);
    for (const name of ['aria-valuenow', 'aria-valuemin', 'aria-valuemax']) {
        await expect(page.locator('#indeterminate')).not.toHaveAttribute(name);
    }
    await expect(page.locator('#det-25')).toHaveAttribute('aria-valuenow', '25');
    await expect(page.locator('#det-25')).toHaveAttribute('aria-valuemin', '0');
    await expect(page.locator('#det-25')).toHaveAttribute('aria-valuemax', '100');
    await expect(page.locator('#det-range')).toHaveAttribute('aria-valuemin', '10');
    // switching variant at run time adds or removes them
    await page.locator('#det-25').evaluate(el => { el.variant = 'indeterminate'; });
    await expect(page.locator('#det-25')).not.toHaveAttribute('aria-valuenow');
    await expect(page.locator('#det-25')).toHaveAttribute('variant', 'indeterminate');
    await page.locator('#indeterminate').evaluate(el => { el.variant = 'determinate'; el.value = 40; });
    await expect(page.locator('#indeterminate')).toHaveAttribute('aria-valuenow', '40');
    // the shadow DOM is only drawing
    expect(await page.locator('#det-50').evaluate(el => el.shadowRoot.querySelector('svg').getAttribute('aria-hidden'))).toBe('true');
});

test('determinate: MUI\'s arc for the value, from 12 o\'clock, and it follows the value property', async ({ page }) => {
    const c = circumference();
    expect(parseFloat(await css(page, '#det-25', 'strokeDasharray'))).toBeCloseTo(c, 2);
    expect(await offset(page, '#det-25')).toBeCloseTo(c * 0.75, 2);
    expect(await offset(page, '#det-50')).toBeCloseTo(c * 0.5, 2);
    expect(await offset(page, '#det-100')).toBeCloseTo(0, 2);
    // min=10 max=50 value=20: a quarter
    expect(await offset(page, '#det-range')).toBeCloseTo(c * 0.75, 2);
    expect(await css(page, '#det-25', 'transform', '.root')).toBe('matrix(0, -1, 1, 0, 0, 0)');
    expect(await css(page, '#det-25', 'transition', '.circle')).toContain('stroke-dashoffset 0.3s');

    await page.locator('#det-50').evaluate(el => { el.value = 90; });
    await expect(page.locator('#det-50')).toHaveAttribute('value', '90');
    await expect(page.locator('#det-50')).toHaveAttribute('aria-valuenow', '90');
    await expect.poll(() => offset(page, '#det-50')).toBeCloseTo(c * 0.1, 2);
    // the attribute works too
    await page.locator('#det-50').evaluate(el => el.setAttribute('value', '30'));
    await expect.poll(() => page.locator('#det-50').evaluate(el => el.value)).toBe(30);
    await expect.poll(() => offset(page, '#det-50')).toBeCloseTo(c * 0.7, 2);
    // out of range is clamped; an empty range draws nothing, as in MUI
    await page.locator('#det-50').evaluate(el => { el.value = 150; });
    await expect.poll(() => offset(page, '#det-50')).toBeCloseTo(0, 2);
    await page.locator('#det-50').evaluate(el => { el.value = 50; el.min = 100; });
    await expect.poll(() => offset(page, '#det-50')).toBeCloseTo(c, 2);
});

test('the page\'s running demo updates the value, and the label with it', async ({ page }) => {
    const first = await page.locator('#labelled').evaluate(el => el.value);
    await expect.poll(() => page.locator('#labelled').evaluate(el => el.value)).not.toBe(first);
    const value = await page.locator('#labelled').evaluate(el => el.value);
    await expect(page.locator('#labelled')).toHaveAccessibleName(`${value}%`);
});

test('size: a number is px, any length works, 40px by default; thickness', async ({ page }) => {
    const size = async id => {
        const box = await page.locator(`#${id}`).boundingBox();
        return [box.width, box.height];
    };
    expect(await size('indeterminate')).toEqual([40, 40]);
    expect(await size('size-30')).toEqual([30, 30]);
    expect(await size('size-40')).toEqual([40, 40]);
    expect(await size('size-3rem')).toEqual([48, 48]);
    await page.locator('#size-40').evaluate(el => { el.size = 60; });
    await expect.poll(() => size('size-40')).toEqual([60, 60]);
    await page.locator('#size-40').evaluate(el => { el.size = null; });
    await expect.poll(() => size('size-40')).toEqual([40, 40]);
    await expect(page.locator('#size-40')).not.toHaveAttribute('size');

    expect(await css(page, '#indeterminate', 'r')).toBe('20.2px');
    expect(await css(page, '#indeterminate', 'strokeWidth')).toBe('3.6px');
    expect(await css(page, '#thick', 'r')).toBe('18px');
    expect(await css(page, '#thick', 'strokeWidth')).toBe('8px');
});

test('colors: MUI\'s palette, inherit, and a page theme', async ({ page }) => {
    const color = id => css(page, `#${id}`, 'stroke');
    expect(await color('indeterminate')).toBe('rgb(25, 118, 210)');
    expect(await color('secondary')).toBe('rgb(156, 39, 176)');
    expect(await color('success')).toBe('rgb(46, 125, 50)');
    expect(await color('inherit')).toBe('rgb(194, 24, 91)');
    expect(await color('themed')).toBe('rgb(0, 105, 92)');
    await page.locator('#secondary').evaluate(el => { el.color = 'error'; });
    await expect.poll(() => color('secondary')).toBe('rgb(211, 47, 47)');
});

test('indeterminate: MUI\'s rotation and shrinking arc; disable-shrink; reduced motion', async ({ page }) => {
    expect(await css(page, '#indeterminate', 'animationName', '.root')).toBe('tm-circular-rotate');
    expect(await css(page, '#indeterminate', 'animationDuration', '.root')).toBe('1.4s');
    expect(await css(page, '#indeterminate', 'animationName')).toBe('tm-circular-dash');
    // disable-shrink: it rotates, but the arc keeps MUI's 80px
    expect(await css(page, '#facebook', 'animationName', '.root')).toBe('tm-circular-rotate');
    expect(await css(page, '#facebook', 'animationName')).toBe('none');
    expect(await css(page, '#facebook', 'strokeDasharray')).toBe('80px, 200px');
    // determinate doesn't animate
    expect(await css(page, '#det-25', 'animationName', '.root')).toBe('none');
    // the property toggles the attribute
    await page.locator('#indeterminate').evaluate(el => { el.disableShrink = true; });
    await expect(page.locator('#indeterminate')).toHaveAttribute('disable-shrink');
    await expect.poll(() => css(page, '#indeterminate', 'animationName')).toBe('none');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await css(page, '#secondary', 'animationName', '.root')).toBe('none');
    expect(await css(page, '#secondary', 'animationName')).toBe('none');
});

test('the track, and customizing through the parts', async ({ page }) => {
    const display = id => css(page, `#${id}`, 'display', '.track');
    expect(await display('indeterminate')).toBe('none');
    expect(await display('track')).toBe('inline');
    expect(await css(page, '#track', 'opacity', '.track')).toBe('0.12');
    await page.locator('#indeterminate').evaluate(el => { el.enableTrackSlot = true; });
    await expect(page.locator('#indeterminate')).toHaveAttribute('enable-track-slot');
    await expect.poll(() => display('indeterminate')).toBe('inline');
    // MUI's Facebook-style demo: ::part(root) and ::part(circle)
    expect(await css(page, '#facebook', 'animationDuration', '.root')).toBe('0.55s');
    expect(await css(page, '#facebook', 'strokeLinecap')).toBe('round');
});
