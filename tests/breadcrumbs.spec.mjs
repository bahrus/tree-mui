import { test, expect } from '@playwright/test';

const css = (loc, prop, pseudo) => loc.evaluate((el, [p, ps]) => getComputedStyle(el, ps)[p], [prop, pseudo ?? null]);
const rect = loc => loc.evaluate(el => el.getBoundingClientRect().toJSON());
/** The visible children's text, in visual order. */
const visible = (page, id) => page.locator(`#${id}`).evaluate(el =>
    [...el.children].filter(c => c.localName !== 'script' && c.checkVisibility())
        .sort((a, b) => a.getBoundingClientRect().x - b.getBoundingClientRect().x)
        .map(c => c.textContent.trim()));
const more = (page, id) => page.locator(`#${id} .collapsed`);

test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
        if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text());
    });
    page.errors = errors;
    await page.goto('./demo/breadcrumbs.html');
    await expect(page.getByRole('navigation', { name: /^breadcrumb/ })).toHaveCount(9);
    await expect(more(page, 'collapsed')).toBeVisible();
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('a named nav landmark; links, then the current page', async ({ page }) => {
    expect(await page.locator('#basic').ariaSnapshot()).toBe([
        '- navigation "breadcrumb":',
        '  - link "MUI":',
        '    - /url: "#basic"',
        '  - link "Core":',
        '    - /url: "#basic"',
        '  - text: Breadcrumbs',
    ].join('\n'));
    // aria-label follows later changes
    await page.locator('#basic').evaluate(el => el.setAttribute('aria-label', 'You are here'));
    await expect(page.locator('#basic').getByRole('navigation', { name: 'You are here' })).toHaveCount(1);
});

test('MUI body1 type; links in text.secondary, underlined on hover; the current page in text.primary', async ({ page }) => {
    const host = page.locator('#basic');
    expect(await css(host, 'fontSize')).toBe('16px');
    expect(await css(host, 'lineHeight')).toBe('24px');
    const link = page.locator('#basic > a').first();
    expect(await css(link, 'color')).toBe('rgba(0, 0, 0, 0.6)');
    expect(await css(link, 'textDecorationLine')).toBe('none');
    await link.hover();
    expect(await css(link, 'textDecorationLine')).toBe('underline');
    expect(await css(page.locator('#basic > [aria-current=page]'), 'color')).toBe('rgba(0, 0, 0, 0.87)');
    // a link can be the current page too
    expect(await css(page.locator('#active > a[aria-current=page]'), 'color')).toBe('rgba(0, 0, 0, 0.87)');
});

test('separators: "/" between children, 8px either side, not read, not clickable, not underlined', async ({ page }) => {
    const [mui, core, current] = await page.locator('#basic > :not(script)').all();
    expect(await css(mui, 'content', '::before')).toBe('none');
    expect(await css(core, 'content', '::before')).toBe('"/" / ""');
    expect(await css(current, 'content', '::before')).toBe('"/" / ""');
    // laid out in a row: MUI, gap, Core
    const a = await rect(mui), b = await rect(core);
    expect(Math.abs(a.y - b.y)).toBeLessThan(1);
    expect(b.x - (a.x + a.width)).toBeCloseTo(8 + 8 + 8, 0); // 8px, the 0.5em separator box, 8px
    // a click on the separator doesn't hit the link
    const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id, { x: b.x - 12, y: b.y + b.height / 2 });
    expect(hit).toBe('basic');
    await core.hover();
    expect(await css(core, 'textDecorationLine', '::before')).toBe('none');
    // the names don't include it
    await expect(page.locator('#basic').getByRole('link', { name: 'Core', exact: true })).toHaveCount(1);
});

test('custom separators: CSS variable, text or an image', async ({ page }) => {
    expect(await css(page.locator('#separator-chevron > a').nth(1), 'content', '::before')).toBe('"›" / ""');
    expect(await css(page.locator('#separator-dash > a').nth(1), 'content', '::before')).toBe('"-" / ""');
    expect(await css(page.locator('#separator-icon > a').nth(1), 'content', '::before')).toMatch(/^url\(/);
});

test('collapsed: max-items=2 shows first, "…", last (MUI demo)', async ({ page }) => {
    expect(await visible(page, 'collapsed')).toEqual(['Home', 'Belts']);
    const btn = more(page, 'collapsed');
    await expect(btn).toHaveAccessibleName('Show path');
    // between them
    const home = await rect(page.locator('#collapsed > a').first());
    const b = await rect(btn);
    const belts = await rect(page.locator('#collapsed > [aria-current]'));
    expect(home.x).toBeLessThan(b.x);
    expect(b.x).toBeLessThan(belts.x);
    // MUI's BreadcrumbCollapsed: grey 100 on grey 700, 24×16 icon, 2px radius
    expect(await css(btn, 'backgroundColor')).toBe('rgb(245, 245, 245)');
    expect(await css(btn, 'color')).toBe('rgb(97, 97, 97)');
    expect(await css(btn, 'borderRadius')).toBe('2px');
    expect(await rect(btn.locator('svg'))).toMatchObject({ width: 24, height: 16 });
    // a separator either side
    expect(await css(btn, 'content', '::before')).toBe('"/" / ""');
    expect(await css(page.locator('#collapsed > [aria-current]'), 'content', '::before')).toBe('"/" / ""');
});

test('Tab order follows the visual order: Home, "…"', async ({ page }) => {
    await page.locator('#icons > a').last().focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#collapsed > a').first()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(more(page, 'collapsed')).toBeFocused();
    expect(await css(more(page, 'collapsed'), 'backgroundColor')).toBe('rgb(238, 238, 238)');
});

test('the "…" button expands the path for good and moves the focus to the first breadcrumb', async ({ page }) => {
    await more(page, 'collapsed').click();
    await expect(more(page, 'collapsed')).toBeHidden();
    await expect.poll(() => visible(page, 'collapsed')).toEqual(['Home', 'Catalog', 'Accessories', 'New Collection', 'Belts']);
    await expect(page.locator('#collapsed > a').first()).toBeFocused();
    // with the keyboard too
    await more(page, 'collapsed-2-2').focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => visible(page, 'collapsed-2-2')).toHaveLength(6);
});

test('items before and after collapse, and expand text', async ({ page }) => {
    expect(await visible(page, 'collapsed-2-2')).toEqual(['Home', 'Catalog', 'Leather', 'Brown']);
    await expect(more(page, 'collapsed-2-2')).toHaveAccessibleName('Show all');
    const host = page.locator('#collapsed-2-2');
    expect(await host.evaluate(el => [el.maxItems, el.itemsBeforeCollapse, el.itemsAfterCollapse])).toEqual([4, 2, 2]);
    // as properties: 0 before, 1 after: "…", Brown
    await host.evaluate(el => { el.itemsBeforeCollapse = 0; el.itemsAfterCollapse = 1; });
    await expect(host).toHaveAttribute('items-before-collapse', '0');
    await expect.poll(() => visible(page, 'collapsed-2-2')).toEqual(['Brown']);
    expect(await css(more(page, 'collapsed-2-2'), 'display', '::before')).toBe('none');
});

test('max-items and the child count follow changes', async ({ page }) => {
    const host = page.locator('#basic');
    await expect(more(page, 'basic')).toBeHidden();
    // 3 breadcrumbs (and the precede script) against max 2: collapses
    await host.evaluate(el => el.maxItems = 2);
    await expect(more(page, 'basic')).toBeVisible();
    expect(await visible(page, 'basic')).toEqual(['MUI', 'Breadcrumbs']);
    await host.evaluate(el => el.maxItems = 8);
    await expect(more(page, 'basic')).toBeHidden();
    // children added later
    const themed = page.locator('#themed');
    await themed.evaluate(el => { el.maxItems = 4; });
    await expect(more(page, 'themed')).toBeHidden();
    await themed.evaluate(el => {
        for (const t of ['Extra 1', 'Extra 2']) {
            const a = document.createElement('a'); a.href = '#themed'; a.textContent = t;
            el.insertBefore(a, el.lastElementChild);
        }
    });
    await expect(more(page, 'themed')).toBeVisible();
    expect(await visible(page, 'themed')).toEqual(['MUI', 'Breadcrumbs']);
});

test('theming: palette variables', async ({ page }) => {
    expect(await css(page.locator('#themed > a').first(), 'color')).toBe('rgb(93, 64, 55)');
    expect(await css(page.locator('#themed > [aria-current]'), 'color')).toBe('rgb(62, 39, 35)');
});
