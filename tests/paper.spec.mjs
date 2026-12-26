import { test, expect } from '@playwright/test';
import { shadow } from '../paper/build.mjs';

/**
 * tm-paper is a stylesheet (paper/paper.css), a class on a plain element:
 * these check MUI's look for each prop, against MUI's own shadows.
 */

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    await page.goto('./demo/paper.html');
    await expect(page.locator('#basic')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);

/**
 * The computed box-shadow of a new element with the given attributes, and
 * of one styled with `expected` directly, so both serialize the same way.
 */
const shadows = (page, attrs, expected, parent = 'main') => page.evaluate(({ attrs, expected, parent }) => {
    const make = () => document.querySelector(parent).appendChild(document.createElement('div'));
    const el = make();
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    const ref = make();
    ref.style.boxShadow = expected;
    const out = [getComputedStyle(el).boxShadow, getComputedStyle(ref).boxShadow];
    el.remove(); ref.remove();
    return out;
}, { attrs, expected, parent });

test('a class on a plain element: MUI\'s paper background, text color, corners and elevation 1', async ({ page }) => {
    const basic = page.locator('#basic');
    expect(await basic.evaluate(e => [e.localName, e.className])).toEqual(['div', 'tm-paper']);
    await expect(basic).toHaveCSS('color', 'rgba(0, 0, 0, 0.87)');
    await expect(basic).toHaveCSS('border-radius', '4px');
    await expect(basic).toHaveCSS('background-image', 'none');
    await expect(basic).toHaveCSS('transition', 'box-shadow 0.3s cubic-bezier(0.4, 0, 0.2, 1)');
    const [actual, expected] = await shadows(page, { class: 'tm-paper' }, shadow(1));
    expect(actual).toBe(expected);
    await expect(page.locator('#basic-0')).toHaveCSS('box-shadow', 'none');
});

test('data-elevation 0 to 24: MUI\'s 25 shadows', async ({ page }) => {
    for (let n = 0; n <= 24; n++) {
        const [actual, expected] = await shadows(page, { class: 'tm-paper', 'data-elevation': String(n) }, shadow(n));
        expect(actual, `elevation ${n}`).toBe(expected);
    }
    // MUI's shadows, spot-checked against its documented values
    expect(shadow(0)).toBe('none');
    expect(shadow(1)).toBe('0px 2px 1px -1px rgba(0,0,0,0.2),0px 1px 1px 0px rgba(0,0,0,0.14),0px 1px 3px 0px rgba(0,0,0,0.12)');
    expect(shadow(24)).toBe('0px 11px 15px -7px rgba(0,0,0,0.2),0px 24px 38px 3px rgba(0,0,0,0.14),0px 9px 46px 8px rgba(0,0,0,0.12)');
});

test('outlined: a divider border, no shadow, whatever the elevation', async ({ page }) => {
    const outlined = page.locator('#variant-outlined');
    await expect(outlined).toHaveCSS('border', '1px solid rgba(0, 0, 0, 0.12)');
    await expect(outlined).toHaveCSS('box-shadow', 'none');
    const [actual] = await shadows(page, { class: 'tm-paper', 'data-variant': 'outlined', 'data-elevation': '8' }, 'none');
    expect(actual).toBe('none');
    // the elevation variant has no border
    await expect(page.locator('#variant-elevation')).toHaveCSS('border-top-width', '0px');
});

test('square: no rounded corners', async ({ page }) => {
    await expect(page.locator('#rounded')).toHaveCSS('border-radius', '4px');
    await expect(page.locator('#square')).toHaveCSS('border-radius', '0px');
});

test('a dark MUI theme: the paper color, and a lighter surface the higher it is', async ({ page }) => {
    const dark = page.locator('#dark > .tm-paper');
    const images = await dark.evaluateAll(els => els.map(e => [e.dataset.elevation ?? e.dataset.variant, getComputedStyle(e).backgroundImage]));
    const alpha = Object.fromEntries(images.map(([k, img]) => [k, img === 'none' ? 0 : Number(img.match(/rgba\(255, 255, 255, ([\d.]+)\)/)[1])]));
    // MUI's getOverlayAlpha: none at 0, and none for outlined.  Chrome keeps
    // a color's alpha in 8 bits (0.135 reads back as 0.133), hence toBeCloseTo.
    const expected = { 0: 0, 1: 0.051, 2: 0.069, 3: 0.082, 4: 0.092, 6: 0.108, 8: 0.119, 12: 0.135, 16: 0.147, 24: 0.165, outlined: 0 };
    expect(Object.keys(alpha).sort()).toEqual(Object.keys(expected).sort());
    for (const [k, a] of Object.entries(expected)) expect(alpha[k], `elevation ${k}`).toBeCloseTo(a, 2);
    await expect(dark.first()).toHaveCSS('background-color', 'rgb(18, 18, 18)');
    await expect(dark.first()).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(page.locator('#dark > [data-variant=outlined]')).toHaveCSS('border-top-color', 'rgba(255, 255, 255, 0.12)');
    // and none in the light theme, which defines no overlays
    expect(await page.locator('#light > .tm-paper').evaluateAll(els => els.every(e => getComputedStyle(e).backgroundImage === 'none'))).toBe(true);
});

test('the theme\'s shadows and shape win over the fallbacks', async ({ page }) => {
    await page.locator('main').evaluate(m => {
        m.style.setProperty('--mui-shadows-3', '0px 0px 0px 3px rgb(255, 0, 0)');
        m.style.setProperty('--mui-shape-borderRadius', '12px');
    });
    await expect(page.locator('#basic-3')).toHaveCSS('box-shadow', 'rgb(255, 0, 0) 0px 0px 0px 3px');
    await expect(page.locator('#basic-3')).toHaveCSS('border-radius', '12px');
});

test('in the tm layer: a page\'s own styles win', async ({ page }) => {
    const custom = page.locator('#custom');
    await expect(custom).toHaveCSS('background-color', 'rgb(227, 242, 253)');
    await expect(custom).toHaveCSS('border-radius', '16px');
    // what the page doesn't set still comes from the class
    const [actual, expected] = await shadows(page, { class: 'tm-paper', 'data-elevation': '8' }, shadow(8));
    expect(await css(custom, 'boxShadow')).toBe(actual);
    expect(actual).toBe(expected);
});

test('any element: MUI\'s component prop', async ({ page }) => {
    const section = page.locator('#section');
    expect(await section.evaluate(e => e.localName)).toBe('section');
    await expect(section).toHaveCSS('border-radius', '4px');
    expect(await css(section, 'boxShadow')).not.toBe('none');
    await expect(page.getByRole('region', { name: 'A section as paper' })).toBeVisible();
});

test('a change of elevation animates the shadow, as in MUI', async ({ page }) => {
    await page.locator('#basic').evaluate(e => e.dataset.elevation = '12');
    const running = await page.locator('#basic').evaluate(e => e.getAnimations().map(a => [a.transitionProperty, a.effect.getTiming().duration]));
    expect(running).toEqual([['box-shadow', 300]]);
});
