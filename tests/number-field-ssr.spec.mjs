import { test, expect } from '@playwright/test';

/**
 * Holds back the matching requests until the returned function is called.
 * @param {string[]} globs
 */
async function hold(page, globs) {
    let release;
    const gate = new Promise(r => release = r);
    for (const glob of globs) {
        await page.route(glob, async route => { await gate; await route.continue(); });
    }
    return release;
}

const box = r => [r.x, r.y, r.width, r.height].map(Math.round);

const inputBoxes = page => page.evaluate(() =>
    [...document.querySelectorAll('.stand-in input')].map(i => i.getBoundingClientRect().toJSON()));

const fieldBoxes = page => page.evaluate(() =>
    [...document.querySelectorAll('tm-number-field')].map(el =>
        el.shadowRoot.querySelector('.input-base').getBoundingClientRect().toJSON()));

const formData = page => page.locator('#form').evaluate(f => Object.fromEntries(new FormData(f)));

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('stand-ins work before any JavaScript, and what was entered carries over', async ({ page }) => {
    // Hold back be-hive (so no id generation, no enhancements) and the definition.
    const release = await hold(page, ['**/be-hive/be-hive.js', '**/number-field/el-maker.json']);
    await page.goto('./demo/number-field-ssr.html', { waitUntil: 'commit' });

    // the stand-ins are plain, working number inputs from the start
    await expect(page.locator('fieldset.fields')).toBeEnabled();
    await expect(page.locator('.stand-in')).toHaveCount(3);
    await expect(page.locator('tm-number-field').first()).toBeHidden();
    expect(await formData(page)).toEqual({ guests: '', nights: '2', rooms: '1' });
    // named by their labels, with the constraints the real elements have
    const guests = page.getByRole('spinbutton', { name: 'Guests' });
    await expect(guests).toBeVisible();
    expect(await page.locator('#form').evaluate(f => f.checkValidity())).toBe(false);

    await page.evaluate(() => document.fonts.ready);
    // Chrome's spin button lies, invisible, over the drawn arrows: clicking
    // the up arrow steps (from empty, to min), and so does the down arrow.
    const g = await guests.boundingBox();
    await page.mouse.click(g.x + g.width - 14, g.y + 14);
    await page.mouse.click(g.x + g.width - 14, g.y + 14);
    await page.mouse.click(g.x + g.width - 14, g.y + 14);
    await expect(guests).toHaveValue('3');
    await page.mouse.click(g.x + g.width - 14, g.y + g.height - 14);
    await expect(guests).toHaveValue('2');
    // the arrow keys step natively, within max
    const rooms = page.getByRole('spinbutton', { name: 'Rooms' });
    await rooms.focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowUp');
    await expect(rooms).toHaveValue('5');
    await page.getByRole('spinbutton', { name: 'Nights' }).fill('7');
    await page.locator('.stand-in input').first().blur();
    expect(await formData(page)).toEqual({ guests: '2', nights: '7', rooms: '5' });
    const before = await inputBoxes(page);
    // Every frame from here on: each field's width, once it shows.  Chrome
    // sizes a number input by its max, which reaches the inner input just
    // after the element is defined, so a field could show wide for a frame.
    await page.evaluate(() => {
        window.widths = [];
        const tick = () => {
            window.widths.push([...document.querySelectorAll('tm-number-field')]
                .filter(el => getComputedStyle(el).display !== 'none')
                .map(el => Math.round(el.getBoundingClientRect().width)));
            if (window.widths.length < 120) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    });

    release();

    // the stand-ins and their wrappers are gone, the real fields are shown
    await expect(page.locator('.stand-in')).toHaveCount(0);
    await expect(page.locator('fieldset.fields > div')).toHaveCount(0);
    await expect(page.locator('tm-number-field').first()).toBeVisible();

    const fields = await page.locator('tm-number-field').evaluateAll(els =>
        els.map(el => ({ name: el.name, value: el.value, label: el.label, helperText: el.helperText })));
    expect(fields).toEqual([
        { name: 'guests', value: '2', label: 'Guests', helperText: 'Between 1 and 12' },
        { name: 'nights', value: '7', label: 'Nights', helperText: '' },
        { name: 'rooms', value: '5', label: 'Rooms', helperText: '' },
    ]);
    await expect(page.locator('#guests input')).toHaveValue('2');
    await expect(page.locator('#rooms .increment')).toBeDisabled();

    // no layout shift: each real field is where its stand-in was
    expect((await fieldBoxes(page)).map(box)).toEqual(before.map(box));
    // ...in every frame, not just at the end
    await expect.poll(() => page.evaluate(() => window.widths.length)).toBe(120);
    const widths = before.map(b => Math.round(b.width));
    for (const frame of await page.evaluate(() => window.widths.filter(w => w.length))) {
        expect(frame).toEqual(widths);
    }
});

test('the drawn steppers are where the real ones are', async ({ page }) => {
    const release = await hold(page, ['**/be-hive/be-hive.js', '**/number-field/el-maker.json']);
    await page.goto('./demo/number-field-ssr.html', { waitUntil: 'commit' });
    await expect(page.locator('.stand-in')).toHaveCount(3);
    await page.evaluate(() => document.fonts.ready);
    // The pseudo-elements that draw them: the outlined arrow column, and the
    // spinner's minus and plus.
    const drawn = await page.evaluate(() => {
        const [guests, , rooms] = document.querySelectorAll('.stand-in');
        const r = s => s.getBoundingClientRect();
        const pseudo = (label, which) => {
            const cs = getComputedStyle(label, which);
            return { width: parseFloat(cs.width), height: parseFloat(cs.height) };
        };
        return {
            column: { right: r(guests.querySelector('input')).right, ...pseudo(guests.querySelector('label'), '::after') },
            minus: { left: r(rooms).left, ...pseudo(rooms.querySelector('label'), '::before') },
            plus: { right: r(rooms).right, ...pseudo(rooms.querySelector('label'), '::after') },
        };
    });
    release();
    await expect(page.locator('.stand-in')).toHaveCount(0);
    await expect(page.locator('#rooms .increment')).toBeVisible();
    const real = await page.evaluate(() => {
        const r = (id, sel) => document.getElementById(id).shadowRoot.querySelector(sel).getBoundingClientRect();
        return { column: r('guests', '.steppers'), minus: r('rooms', '.decrement'), plus: r('rooms', '.increment') };
    });
    // The column's divider is the drawn one's background on the input, so
    // the column is 1px wider than the arrows' pseudo-element.
    expect(Math.round(real.column.width)).toBe(Math.round(drawn.column.width) + 1);
    expect(Math.round(real.column.right)).toBe(Math.round(drawn.column.right));
    expect(Math.round(real.column.height)).toBe(Math.round(drawn.column.height));
    expect(Math.round(real.minus.left)).toBe(Math.round(drawn.minus.left));
    expect(Math.round(real.minus.width)).toBe(Math.round(drawn.minus.width));
    expect(Math.round(real.minus.height)).toBe(Math.round(drawn.minus.height));
    expect(Math.round(real.plus.right)).toBe(Math.round(drawn.plus.right));
    expect(Math.round(real.plus.width)).toBe(Math.round(drawn.plus.width));
});

test('after hydration the fields submit, and reset goes back to the server-rendered values', async ({ page }) => {
    await page.goto('./demo/number-field-ssr.html');
    await expect(page.locator('.stand-in')).toHaveCount(0);
    await expect(page.locator('#rooms .increment')).toBeVisible();

    // guests is required, and the form knows it right away
    expect(await page.locator('#form').evaluate(f => f.checkValidity())).toBe(false);
    await page.locator('#guests .increment').click();
    await page.locator('#rooms .increment').click();
    await expect.poll(() => formData(page)).toEqual({ guests: '1', nights: '2', rooms: '2' });
    expect(await page.locator('#form').evaluate(f => f.checkValidity())).toBe(true);

    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.locator('#rooms input')).toHaveValue('1');
    await expect(page.locator('#nights input')).toHaveValue('2');
    await expect(page.locator('#guests input')).toHaveValue('');
});
