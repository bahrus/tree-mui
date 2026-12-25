import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    await page.goto('./demo/linear-progress.html');
    // the last one on the page has upgraded
    await expect(page.locator('#border')).toHaveAttribute('aria-valuenow', '50');
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

/** A computed style of the host, or of an element in its shadow root. */
const css = (page, id, prop, sel) => page.locator('#' + id).evaluate((h, [p, s]) =>
    getComputedStyle(s ? h.shadowRoot.querySelector(s) : h)[p], [prop, sel]);
/** Where a bar starts and how wide it is, relative to the track. */
const bar = (page, id, sel) => page.locator('#' + id).evaluate((h, s) => {
    const t = h.getBoundingClientRect();
    const b = h.shadowRoot.querySelector(s).getBoundingClientRect();
    return { x: Math.round(b.left - t.left), w: Math.round(b.width), track: Math.round(t.width) };
}, sel);
/** The bar's visible share of the track, 0 to 1. */
const shown = async (page, id, sel) => {
    const { x, w, track } = await bar(page, id, sel);
    return (Math.min(x + w, track) - Math.max(x, 0)) / track;
};

test('the host is the progressbar: named by its own label, with values when determinate or buffer', async ({ page }) => {
    await expect(page.getByRole('progressbar', { name: '25 percent', exact: true })).toHaveAttribute('aria-valuenow', '25');
    const range = page.locator('#det-range');
    await expect(range).toHaveAttribute('aria-valuemin', '10');
    await expect(range).toHaveAttribute('aria-valuemax', '50');
    await expect(page.locator('#buffer')).toHaveAttribute('aria-valuenow', '40');
    for (const id of ['indeterminate', 'query']) {
        await expect(page.locator('#' + id)).toHaveAttribute('role', 'progressbar');
        await expect(page.locator('#' + id)).not.toHaveAttribute('aria-valuenow');
    }
    await expect(page.locator('#labelled')).toHaveAccessibleName(/%$/);
});

test('determinate: bar1 shows the value\'s share, and follows the value property', async ({ page }) => {
    expect(await shown(page, 'det-25', '.bar1')).toBeCloseTo(0.25, 2);
    // 20 of 10 to 50 is a quarter too
    expect(await shown(page, 'det-range', '.bar1')).toBeCloseTo(0.25, 2);
    expect(await css(page, 'det-25', 'display', '.bar2')).toBe('none');
    expect(await css(page, 'det-25', 'transitionDuration', '.bar1')).toBe('0.4s');
    const det = page.locator('#det-25');
    await det.evaluate(el => { el.value = 80; });
    await expect(det).toHaveAttribute('value', '80');
    await expect(det).toHaveAttribute('aria-valuenow', '80');
    await expect.poll(() => shown(page, 'det-25', '.bar1')).toBeCloseTo(0.8, 2);
    // attributes are sources of truth
    await det.evaluate(el => el.setAttribute('value', '60'));
    await expect(det).toHaveJSProperty('value', 60);
});

test('right to left: the bar fills from the right', async ({ page }) => {
    const { x, w, track } = await bar(page, 'det-rtl', '.bar1');
    expect(x).toBe(Math.round(track * 0.75));
    expect(Math.min(x + w, track)).toBe(track);
});

test('buffer: the value bar, the buffer bar in the track color, and moving dashes', async ({ page }) => {
    expect(await shown(page, 'buffer', '.bar1')).toBeCloseTo(0.4, 2);
    expect(await shown(page, 'buffer', '.bar2')).toBeCloseTo(0.6, 2);
    expect(await css(page, 'buffer', 'backgroundColor')).toBe('rgba(0, 0, 0, 0)');
    expect(await css(page, 'buffer', 'backgroundColor', '.bar2')).toBe(await css(page, 'indeterminate', 'backgroundColor'));
    expect(await css(page, 'buffer', 'zIndex', '.bar1')).toBe('1');
    expect(await css(page, 'buffer', 'display', '.dashed')).toBe('block');
    expect(await css(page, 'buffer', 'animationName', '.dashed')).toBe('tm-linear-buffer');
    expect(await css(page, 'buffer', 'backgroundImage', '.dashed')).toMatch(/radial-gradient/);
    expect(await css(page, 'indeterminate', 'display', '.dashed')).toBe('none');
    // the property sets the attribute the CSS reads
    const buffer = page.locator('#buffer');
    await buffer.evaluate(el => { el.valueBuffer = 90; });
    await expect(buffer).toHaveAttribute('value-buffer', '90');
    await expect.poll(() => shown(page, 'buffer', '.bar2')).toBeCloseTo(0.9, 2);
});

test('the running demos move', async ({ page }) => {
    const det = page.locator('#det-running');
    await expect.poll(() => det.evaluate(el => Number(el.value))).toBeGreaterThan(0);
    await expect.poll(() => shown(page, 'det-running', '.bar1')).toBeGreaterThan(0);
    await expect.poll(() => page.locator('#buffer-running').evaluate(el => Number(el.getAttribute('value-buffer')))).toBeGreaterThan(10);
});

test('colors: MUI\'s palette, its track (lighten 0.62), inherit, and a page theme', async ({ page }) => {
    expect(await css(page, 'indeterminate', 'backgroundColor', '.bar1')).toBe('rgb(25, 118, 210)');
    expect(await css(page, 'secondary', 'backgroundColor', '.bar1')).toBe('rgb(156, 39, 176)');
    expect(await css(page, 'success', 'backgroundColor', '.bar2')).toBe('rgb(46, 125, 50)');
    expect(await css(page, 'themed', 'backgroundColor', '.bar1')).toBe('rgb(0, 105, 92)');
    // MUI's lighten(#1976d2, 0.62): each channel 62% of the way to white
    const track = await css(page, 'indeterminate', 'backgroundColor');
    const [r, g, b] = track.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v <= 1 ? v * 255 : v);
    expect(r).toBeCloseTo(25 + (255 - 25) * 0.62, 0);
    expect(g).toBeCloseTo(118 + (255 - 118) * 0.62, 0);
    expect(b).toBeCloseTo(210 + (255 - 210) * 0.62, 0);
    // inherit: the text color; the track a 30% overlay of it
    expect(await css(page, 'inherit', 'backgroundColor', '.bar1')).toBe('rgb(194, 24, 91)');
    expect(await css(page, 'inherit', 'opacity', '.bar2')).toBe('0.3');
    expect(await css(page, 'inherit', 'backgroundColor')).toBe('rgba(0, 0, 0, 0)');
    expect(await page.locator('#inherit').evaluate(h => getComputedStyle(h, '::before').opacity)).toBe('0.3');
    // buffer, inherit: no track overlay; the dashes at 30%
    expect(await page.locator('#buffer-inherit').evaluate(h => getComputedStyle(h, '::before').content)).toBe('none');
    expect(await css(page, 'buffer-inherit', 'opacity', '.dashed')).not.toBe('1');
    // the property sets the attribute
    await page.locator('#secondary').evaluate(el => { el.color = 'error'; });
    await expect.poll(() => css(page, 'secondary', 'backgroundColor', '.bar1')).toBe('rgb(211, 47, 47)');
});

test('indeterminate and query: MUI\'s two bars; query from the other end; reduced motion', async ({ page }) => {
    expect(await css(page, 'indeterminate', 'animationName', '.bar1')).toBe('tm-linear-indeterminate1');
    expect(await css(page, 'indeterminate', 'animationDuration', '.bar1')).toBe('2.1s');
    expect(await css(page, 'indeterminate', 'animationName', '.bar2')).toBe('tm-linear-indeterminate2');
    expect(await css(page, 'indeterminate', 'animationDelay', '.bar2')).toBe('1.15s');
    expect(await css(page, 'indeterminate', 'height')).toBe('4px');
    expect(await css(page, 'query', 'animationName', '.bar1')).toBe('tm-linear-indeterminate1');
    expect(await css(page, 'query', 'transform')).toBe('matrix(-1, 0, 0, -1, 0, 0)');
    expect(await css(page, 'det-25', 'animationName', '.bar1')).toBe('none');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await css(page, 'indeterminate', 'animationName', '.bar1')).toBe('none');
    expect(await css(page, 'indeterminate', 'display', '.bar2')).toBe('none');
    const still = await bar(page, 'indeterminate', '.bar1');
    expect(still.x).toBe(Math.round(still.track * 0.3));
    expect(still.w).toBe(Math.round(still.track * 0.4));
    expect(await css(page, 'buffer', 'animationName', '.dashed')).toBe('none');
});

test('customizing through the host and the parts, as MUI\'s BorderLinearProgress', async ({ page }) => {
    expect(await css(page, 'border', 'height')).toBe('10px');
    expect(await css(page, 'border', 'borderRadius')).toBe('5px');
    expect(await css(page, 'border', 'backgroundColor')).toBe('rgb(238, 238, 238)');
    expect(await css(page, 'border', 'backgroundColor', '.bar1')).toBe('rgb(26, 144, 255)');
    expect(await css(page, 'border', 'borderRadius', '.bar1')).toBe('5px');
});
