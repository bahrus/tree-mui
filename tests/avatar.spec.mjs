import { test, expect } from '@playwright/test';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const rect = loc => loc.evaluate(el => el.getBoundingClientRect().toJSON());
/** Which of MUI's four layers shows: img, children, letter or fallback. */
const shown = (page, id) => page.locator(`#${id}`).evaluate(el =>
    ['img', 'children', 'letter', 'fallback'].filter(c => getComputedStyle(el.shadowRoot.querySelector(`.${c}`)).display !== 'none'));

test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
        // The demo's broken images are meant to 404.
        if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('404')) errors.push(m.text());
    });
    page.errors = errors;
    await page.goto('./demo/avatar.html');
    await expect(page.locator('#image-1 .img')).toBeVisible();
    await expect(page.locator('#fallback-letter .letter')).toBeVisible();
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('the box: 40px circle, MUI grey, white 1.25rem text', async ({ page }) => {
    const a = page.locator('#letter-h');
    expect(await rect(a)).toMatchObject({ width: 40, height: 40 });
    expect(await css(a, 'borderRadius')).toBe('50%');
    expect(await css(a, 'backgroundColor')).toBe('rgb(189, 189, 189)');
    expect(await css(a, 'color')).toBe('rgb(255, 255, 255)');
    expect(await css(a, 'fontSize')).toBe('20px');
    expect(await css(a, 'overflow')).toBe('hidden');
    // the letter is centered
    const box = await rect(a);
    const text = await a.evaluate(el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().toJSON(); });
    expect(Math.abs((text.left + text.width / 2) - (box.left + box.width / 2))).toBeLessThan(1);
});

test('image avatars: the image fills the box, named by alt', async ({ page }) => {
    expect(await shown(page, 'image-1')).toEqual(['img']);
    const img = page.locator('#image-1 .img');
    expect(await rect(img)).toMatchObject({ width: 40, height: 40 });
    expect(await css(img, 'objectFit')).toBe('cover');
    await expect(page.getByRole('img', { name: 'Travis Howard' })).toBeVisible();
    expect(await img.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true);
});

test('page CSS sizes and colors the host (MUI: sx)', async ({ page }) => {
    expect(await rect(page.locator('#size-small'))).toMatchObject({ width: 24, height: 24 });
    expect(await rect(page.locator('#size-large'))).toMatchObject({ width: 56, height: 56 });
    expect(await rect(page.locator('#size-large .img'))).toMatchObject({ width: 56, height: 56 });
    expect(await css(page.locator('#letter-n'), 'backgroundColor')).toBe('rgb(255, 87, 34)');
});

test('letters and icons are the children', async ({ page }) => {
    expect(await shown(page, 'letter-op')).toEqual(['children']);
    await expect(page.locator('#letter-op')).toHaveText('OP');
    expect(await shown(page, 'icon-folder')).toEqual(['children']);
    const svg = page.locator('#icon-folder > svg');
    expect(await rect(svg)).toMatchObject({ width: 24, height: 24 });
    expect(await css(svg, 'fill')).toBe('rgb(255, 255, 255)');
});

test('variants: square and rounded', async ({ page }) => {
    expect(await css(page.locator('#square'), 'borderRadius')).toBe('0px');
    expect(await css(page.locator('#rounded'), 'borderRadius')).toBe('4px');
    const a = page.locator('#letter-h');
    expect(await a.evaluate(el => el.variant)).toBe('circular');
    await a.evaluate(el => el.variant = 'rounded');
    await expect(a).toHaveAttribute('variant', 'rounded');
    expect(await css(a, 'borderRadius')).toBe('4px');
});

test('a broken image falls back: children, then the first letter of alt, then the icon', async ({ page }) => {
    expect(await shown(page, 'fallback-children')).toEqual(['children']);
    expect(await shown(page, 'fallback-letter')).toEqual(['letter']);
    await expect(page.locator('#fallback-letter .letter')).toHaveText('R');
    expect(await shown(page, 'fallback-icon')).toEqual(['fallback']);
    // no src at all, no children: the icon
    expect(await shown(page, 'no-src')).toEqual(['fallback']);
    expect(await rect(page.locator('#no-src .fallback'))).toMatchObject({ width: 30, height: 30 });
});

test('a new src that loads brings the image back; one that fails falls back again', async ({ page }) => {
    const a = page.locator('#fallback-letter');
    await a.evaluate(el => el.src = 'media/person-3.svg');
    await expect(a).toHaveAttribute('src', 'media/person-3.svg');
    await expect.poll(() => shown(page, 'fallback-letter')).toEqual(['img']);
    await a.evaluate(el => el.setAttribute('src', 'media/also-missing.png'));
    await expect.poll(() => shown(page, 'fallback-letter')).toEqual(['letter']);
});

test('removing src shows the children or the icon', async ({ page }) => {
    await page.locator('#image-2').evaluate(el => el.removeAttribute('src'));
    await expect.poll(() => shown(page, 'image-2')).toEqual(['fallback']);
    // A removed attribute comes through as '' (truth-sourcer), so the inner img keeps src="": nothing to fetch.
    expect(await page.locator('#image-2 .img').evaluate(el => el.getAttribute('src') ?? '')).toBe('');
});

test('children added later replace the icon', async ({ page }) => {
    await page.locator('#no-src').evaluate(el => el.textContent = 'Z');
    await expect.poll(() => shown(page, 'no-src')).toEqual(['children']);
    await page.locator('#no-src').evaluate(el => el.textContent = '');
    await expect.poll(() => shown(page, 'no-src')).toEqual(['fallback']);
});

test('srcset and sizes reach the image; alt changes the letter', async ({ page }) => {
    const a = page.locator('#image-3');
    await a.evaluate(el => { el.srcSet = 'media/person-3.svg 1x'; el.sizes = '40px'; el.alt = 'Zoe'; });
    const img = page.locator('#image-3 .img');
    await expect(img).toHaveAttribute('srcset', 'media/person-3.svg 1x');
    await expect(img).toHaveAttribute('sizes', '40px');
    await expect(img).toHaveAttribute('alt', 'Zoe');
    await expect(page.locator('#image-3 .letter')).toHaveText('Z');
    // unset attributes aren't "null"
    expect(await page.locator('#image-1 .img').evaluate(el => [el.hasAttribute('srcset'), el.hasAttribute('sizes')])).toEqual([false, false]);
});

test('icons are decorative; the letter fallback is read', async ({ page }) => {
    expect(await page.locator('#fallback-icon').ariaSnapshot()).not.toContain('img');
    expect(await page.locator('#fallback-letter').ariaSnapshot()).toContain('R');
});

test('theming through the MUI CSS variables', async ({ page }) => {
    expect(await css(page.locator('#themed'), 'backgroundColor')).toBe('rgb(126, 87, 194)');
    expect(await css(page.locator('#themed'), 'borderRadius')).toBe('12px');
});
