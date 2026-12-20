import { test, expect } from '@playwright/test';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const rect = loc => loc.evaluate(el => el.getBoundingClientRect().toJSON());
/** A group's buttons' inner <button>s (or <a>s), in order. */
const inner = (page, id) => page.locator(`#${id} > tm-button .root:visible`);
/** sRGB 0-255 and alpha of a computed color, whatever its notation. */
const rgba = loc => (prop) => loc.evaluate((el, p) => {
    const c = document.createElement('canvas').getContext('2d');
    c.fillStyle = getComputedStyle(el)[p];
    const v = c.fillStyle; // #rrggbb, or rgba(…) when translucent
    if (v.startsWith('color(srgb')) {
        const [r, g, b, al = 1] = v.slice(11).match(/[\d.]+/g).map(Number);
        return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255), Math.round(al * 100) / 100];
    }
    if (v.startsWith('#')) return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), 1];
    return v.match(/[\d.]+/g).map(Number).map((n, i) => i < 3 ? n : Math.round(n * 100) / 100);
}, prop);
const radii = loc => loc.evaluate(el => { const s = getComputedStyle(el); return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].join(' '); });

test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
        if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text());
    });
    page.errors = errors;
    await page.goto('./demo/button-group.html');
    await expect(page.locator('#themed > tm-button').first()).toHaveAttribute('variant', 'contained');
    await expect(page.locator('#outlined > tm-button').first()).toHaveAttribute('variant', 'outlined');
    await expect(inner(page, 'outlined')).toHaveCount(3);
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('a named group of buttons', async ({ page }) => {
    // The buttons are slotted into the group: ariaSnapshot follows the flat tree.
    expect(await page.locator('#outlined').ariaSnapshot()).toBe([
        '- group "Basic button group":',
        '  - button "One"',
        '  - button "Two"',
        '  - button "Three"',
    ].join('\n'));
});

test('outlined (the default): square inner corners, borders overlap by 1px', async ({ page }) => {
    const [one, two, three] = await inner(page, 'outlined').all();
    expect(await radii(one)).toBe('4px 0px 0px 4px');
    expect(await radii(two)).toBe('0px 0px 0px 0px');
    expect(await radii(three)).toBe('0px 4px 4px 0px');
    // the divider is the next button's left border: this one's right border is transparent
    // (polled: tm-button's 250ms color transitions run as the group sets the variant)
    await expect.poll(() => rgba(one)('borderRightColor')).toEqual([0, 0, 0, 0]);
    expect(await rgba(two)('borderLeftColor')).toEqual([25, 118, 210, 0.5]);
    expect(await rgba(three)('borderRightColor')).toEqual([25, 118, 210, 0.5]);
    // overlap: two starts 1px inside one's box
    const a = await rect(one), b = await rect(two);
    expect(b.x).toBeCloseTo(a.x + a.width - 1, 0);
    // hover shows the right border in the button's color
    await one.hover();
    await expect.poll(() => rgba(one)('borderRightColor')).toEqual([25, 118, 210, 1]);
});

test('contained: the group has the shadow, the buttons none; dark dividers', async ({ page }) => {
    expect(await css(page.locator('#contained').locator('div.root'), 'boxShadow')).not.toBe('none');
    const [one, two, three] = await inner(page, 'contained').all();
    for (const b of [one, two, three]) expect(await css(b, 'boxShadow')).toBe('none');
    await two.hover();
    expect(await css(two, 'boxShadow')).toBe('none');
    expect(await css(one, 'borderRightWidth')).toBe('1px');
    await expect.poll(() => rgba(one)('borderRightColor')).toEqual([21, 101, 192, 1]); // primary.dark
    expect(await css(three, 'borderRightWidth')).toBe('0px');
    // disable-elevation: no shadow on the group either
    expect(await css(page.locator('#no-elevation').locator('div.root'), 'boxShadow')).toBe('none');
});

test('text: dividers in the color at half opacity', async ({ page }) => {
    const [one, two, three] = await inner(page, 'text').all();
    for (const b of [one, two]) {
        expect(await css(b, 'borderRightWidth')).toBe('1px');
        await expect.poll(() => rgba(b)('borderRightColor')).toEqual([25, 118, 210, 0.5]);
    }
    expect(await css(three, 'borderRightWidth')).toBe('0px');
});

test('the group passes variant, color and size to its buttons', async ({ page }) => {
    for (const b of await page.locator('#small > tm-button').all()) {
        await expect(b).toHaveAttribute('size', 'small');
        await expect(b).toHaveAttribute('variant', 'outlined');
    }
    for (const b of await page.locator('#secondary > tm-button').all()) await expect(b).toHaveAttribute('color', 'secondary');
    await expect.poll(() => css(inner(page, 'secondary').first(), 'color')).toBe('rgb(156, 39, 176)');
    // a button's own size stays when the group sets none (the split button's arrow)
    await expect(page.locator('#split-arrow')).toHaveAttribute('size', 'small');
    // changes at run time
    const group = page.locator('#outlined');
    await group.evaluate(el => { el.variant = 'contained'; el.color = 'error'; });
    await expect(group).toHaveAttribute('variant', 'contained');
    for (const b of await group.locator('> tm-button').all()) {
        await expect(b).toHaveAttribute('variant', 'contained');
        await expect(b).toHaveAttribute('color', 'error');
    }
    // grouped buttons don't use min-width 64
    expect(await css(inner(page, 'outlined').first(), 'minWidth')).toBe('40px');
});

test('vertical: stacked, square top and bottom corners', async ({ page }) => {
    const [one, two, three] = await inner(page, 'vertical').all();
    const a = await rect(one), b = await rect(two);
    expect(b.y).toBeCloseTo(a.y + a.height - 1, 0); // outlined overlap
    expect(Math.abs(a.x - b.x)).toBeLessThan(1);
    expect(a.width).toBeCloseTo(b.width, 0);
    expect(await radii(one)).toBe('4px 4px 0px 0px');
    expect(await radii(two)).toBe('0px 0px 0px 0px');
    expect(await radii(three)).toBe('0px 0px 4px 4px');
    await expect.poll(() => rgba(one)('borderBottomColor')).toEqual([0, 0, 0, 0]);
    const [c1] = await inner(page, 'vertical-contained').all();
    expect(await css(c1, 'borderBottomWidth')).toBe('1px');
    await expect.poll(() => rgba(c1)('borderBottomColor')).toEqual([21, 101, 192, 1]);
    const [t1] = await inner(page, 'vertical-text').all();
    expect(await css(t1, 'borderBottomWidth')).toBe('1px');
    await expect.poll(() => rgba(t1)('borderBottomColor')).toEqual([25, 118, 210, 0.5]);
    // orientation as a property
    await page.locator('#vertical').evaluate(el => el.orientation = 'horizontal');
    await expect.poll(() => radii(one)).toBe('4px 0px 0px 4px');
});

test('disabled: the group disables its buttons, and enables them again; a button\'s own disabled stays', async ({ page }) => {
    const buttons = page.locator('#disabled').getByRole('button');
    for (const b of await buttons.all()) await expect(b).toBeDisabled();
    await page.locator('#disabled').evaluate(el => el.disabled = false);
    for (const b of await buttons.all()) await expect(b).toBeEnabled();
    // a group with no disabled leaves a button's own
    await expect(page.locator('#one-disabled').getByRole('button', { name: 'Two' })).toBeDisabled();
    await expect(page.locator('#one-disabled').getByRole('button', { name: 'One' })).toBeEnabled();
    // disabled contained divider
    const [, two] = await inner(page, 'one-disabled').all();
    await expect.poll(() => rgba(two)('borderRightColor')).toEqual([0, 0, 0, 0.26]);
});

test('full width: the group fills its container, the buttons share it', async ({ page }) => {
    const group = await rect(page.locator('#full-width'));
    expect(group.width).toBe(400);
    const [one, two] = await inner(page, 'full-width').all();
    expect((await rect(one)).width).toBeCloseTo(200, 0);
    expect((await rect(two)).width).toBeCloseTo(200, 0);
});

test('buttons added later get the group\'s settings and places', async ({ page }) => {
    const group = page.locator('#small');
    await group.evaluate(el => {
        const b = document.createElement('tm-button');
        b.id = 'added'; b.textContent = 'Four';
        el.append(b);
    });
    await expect(page.locator('#added')).toHaveAttribute('size', 'small');
    await expect(page.locator('#added')).toHaveAttribute('variant', 'outlined');
    await expect.poll(() => radii(page.locator('#added .root:visible'))).toBe('0px 4px 4px 0px');
    // the old last is now a middle
    expect(await radii(inner(page, 'small').nth(2))).toBe('0px 0px 0px 0px');
});

test('a button outside a group is unchanged', async ({ page }) => {
    await page.locator('#outlined-one').evaluate(el => document.body.append(el));
    await expect.poll(() => radii(page.locator('#outlined-one .root:visible'))).toBe('4px 4px 4px 4px');
    expect(await css(page.locator('#outlined-one .root:visible'), 'minWidth')).toBe('64px');
});

test('theming: shape and palette variables', async ({ page }) => {
    const [one] = await inner(page, 'themed').all();
    expect(await radii(one)).toBe('12px 0px 0px 12px');
    await expect.poll(() => css(one, 'backgroundColor')).toBe('rgb(0, 105, 92)');
    await expect.poll(() => rgba(one)('borderRightColor')).toEqual([0, 77, 64, 1]);
});
