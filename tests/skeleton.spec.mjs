import { test, expect } from '@playwright/test';

/**
 * tm-skeleton is a stylesheet (skeleton/skeleton.css), a class on a <span>:
 * these check MUI's look for each prop, against the values in MUI's source.
 */

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') page.errors.push(m.text()); });
    await page.goto('./demo/skeleton.html');
    // the stylesheet has loaded
    await expect(page.locator('#usage')).toHaveCSS('display', 'block');
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const css = (loc, prop, pseudo) => loc.evaluate((el, [p, ps]) => getComputedStyle(el, ps).getPropertyValue(p), [prop, pseudo ?? null]);
const box = loc => loc.evaluate(e => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height }; });
const bg = 'rgba(0, 0, 0, 0.11)';

test('rectangular: MUI\'s Skeleton.bg, its size from the style, square corners', async ({ page }) => {
    const r = page.locator('#rectangular');
    await expect(r).toHaveCSS('background-color', bg);
    expect(await box(r)).toEqual({ w: 210, h: 60 });
    await expect(r).toHaveCSS('border-radius', '0px');
});

test('text (the default): a line of the font size, drawn at 60% height, with stretched corners', async ({ page }) => {
    const t = page.locator('#text');
    await expect(t).toHaveCSS('transform', 'matrix(1, 0, 0, 0.6, 0, 0)');
    await expect(t).toHaveCSS('transform-origin', /^0px /);
    await expect(t).toHaveCSS('border-radius', '4px / 6.7px');
    // MUI's empty::before: a non-breaking space gives it a line's height
    expect(await css(t, 'content', '::before')).toBe('"\u00a0"');
    const layout = await t.evaluate(e => [e.offsetHeight, parseFloat(getComputedStyle(e).lineHeight) || null]);
    expect(layout[0]).toBeGreaterThan(14);
    // the height follows the font size: h1 > h3 > body1 > caption
    const heights = await page.locator('[id^=infer-]').evaluateAll(els =>
        els.filter(e => ['infer-h1', 'infer-h3', 'infer-body1', 'infer-caption'].includes(e.id)).map(e => e.offsetHeight));
    expect([...heights].sort((a, b) => b - a)).toEqual(heights);
    // and matches the text's own line
    const h1Text = await page.locator('.columns .h1').nth(1).evaluate(e => e.offsetHeight);
    expect(heights[0]).toBe(h1Text);
});

test('circular and rounded', async ({ page }) => {
    await expect(page.locator('#circular')).toHaveCSS('border-radius', '50%');
    expect(await box(page.locator('#circular'))).toEqual({ w: 40, h: 40 });
    await expect(page.locator('#rounded')).toHaveCSS('border-radius', '4px');
});

test('pulse (the default): opacity 1, 0.4, 1 over 2s, after 0.5s', async ({ page }) => {
    const p = page.locator('#pulse');
    await expect(p).toHaveCSS('animation-name', 'tm-skeleton-pulse');
    await expect(p).toHaveCSS('animation-duration', '2s');
    await expect(p).toHaveCSS('animation-delay', '0.5s');
    await expect(p).toHaveCSS('animation-timing-function', 'ease-in-out');
    await expect(p).toHaveCSS('animation-iteration-count', 'infinite');
    const frames = await page.evaluate(() => {
        for (const sheet of document.styleSheets) {
            const find = rules => {
                for (const r of rules) {
                    if (r instanceof CSSKeyframesRule && r.name === 'tm-skeleton-pulse') return [...r.cssRules].map(k => [k.keyText, k.style.opacity]);
                    if (r.cssRules) { const f = find(r.cssRules); if (f) return f; }
                }
            };
            try { const f = find(sheet.cssRules); if (f) return f; } catch {}
        }
    });
    expect(frames).toEqual([['0%', '1'], ['50%', '0.4'], ['100%', '1']]);
});

test('wave: a sheen of action.hover crossing in 2s, clipped to the shape; no pulse', async ({ page }) => {
    const w = page.locator('#wave');
    await expect(w).toHaveCSS('animation-name', 'none');
    await expect(w).toHaveCSS('overflow', 'hidden');
    expect(await css(w, 'animation-name', '::after')).toBe('tm-skeleton-wave');
    expect(await css(w, 'animation-duration', '::after')).toBe('2s');
    expect(await css(w, 'animation-timing-function', '::after')).toBe('linear');
    expect(await css(w, 'background-image', '::after')).toBe('linear-gradient(90deg, rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.04), rgba(0, 0, 0, 0))');
    expect(await css(w, 'position', '::after')).toBe('absolute');
});

test('data-animation=false: still', async ({ page }) => {
    await expect(page.locator('#still')).toHaveCSS('animation-name', 'none');
    expect(await css(page.locator('#still'), 'content', '::after')).toBe('none');
});

test('reduced motion: no pulse and no wave, as MUI', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('#pulse')).toHaveCSS('animation-name', 'none');
    expect(await css(page.locator('#wave'), 'display', '::after')).toBe('none');
});

test('with children: their size, and they\'re hidden (from screen readers too)', async ({ page }) => {
    const avatar = page.locator('#infer-avatar');
    expect(await box(avatar)).toEqual({ w: 40, h: 40 });
    await expect(avatar.locator('.avatar')).toHaveCSS('visibility', 'hidden');
    await expect(avatar.locator('.avatar')).toBeHidden();
    // no text-line ::before when it has children
    expect(await css(avatar, 'content', '::before')).toBe('none');
    // a width in the style wins over the children's (MUI: hasChildren && !width)
    const line = page.locator('#infer-line');
    await expect(line).toHaveCSS('max-width', 'none');
    expect((await box(line)).w).toBeGreaterThan(100);
    await expect(avatar).toHaveCSS('max-width', 'fit-content');
    // the media keeps its child's 57% aspect ratio
    const media = await box(page.locator('#infer-media'));
    expect(media.h / media.w).toBeCloseTo(0.57, 2);
});

test('a style\'s height wins over a text skeleton\'s auto height', async ({ page }) => {
    const lines = page.locator('#card-loading .header .text .tm-skeleton');
    await expect(lines.first()).toHaveCSS('height', '10px');
    await expect(lines.first()).toHaveCSS('margin-bottom', '6px');
    await expect(page.locator('#card-media')).toHaveCSS('height', '190px');
});

test('color: a page\'s background-color wins over the tm layer', async ({ page }) => {
    await expect(page.locator('#dark')).toHaveCSS('background-color', 'rgb(33, 33, 33)');
});

test('the theme variable wins: --mui-palette-Skeleton-bg', async ({ page }) => {
    await page.locator('#rectangular').evaluate(e => e.style.setProperty('--mui-palette-Skeleton-bg', 'rgba(255, 255, 255, 0.13)'));
    await expect(page.locator('#rectangular')).toHaveCSS('background-color', 'rgba(255, 255, 255, 0.13)');
});

test('forced colors: the shapes stay visible, in GrayText', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const r = page.locator('#rectangular');
    await expect(r).toHaveCSS('forced-color-adjust', 'none');
    expect(await css(r, 'background-color')).not.toBe(bg);
});

test('skeletons are silent: no role or name; the loading region is aria-busy', async ({ page }) => {
    const roles = await page.locator('.tm-skeleton').evaluateAll(els => els.map(e => e.getAttribute('role')).filter(Boolean));
    expect(roles).toEqual([]);
    await expect(page.locator('#videos-loading')).toHaveAttribute('aria-busy', 'true');
    await expect(page.locator('#card-loading')).toHaveAttribute('aria-busy', 'true');
});
