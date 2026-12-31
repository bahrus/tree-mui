import { test, expect } from '@playwright/test';

/**
 * tm-tabs is a stylesheet (tabs/tabs.css) over the browser's own tab list
 * (focusgroup="tablist"), with the be-selective enhancement choosing the tabs.
 * These check MUI's look, against the values in MUI's source, the keyboard,
 * which the browser does, and what screen readers get.
 */

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') page.errors.push(m.text()); });
    await page.goto('./demo/tabs.html');
    await expect(page.locator('#basic [role=tab]').first()).toHaveCSS('min-height', '48px');
    // Roboto changes the tabs' widths, and the indicator slides to follow: let it settle
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(350);
    // be-selective has hydrated every tab list: its one change at start is the shown panels' tab stop
    await page.waitForFunction(() => [...document.querySelectorAll('[role=tabpanel]:not([hidden])')].every(p => p.getAttribute('tabindex') === '0'));
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const css = (loc, prop, pseudo) => loc.evaluate((el, [p, ps]) => getComputedStyle(el, ps).getPropertyValue(p), [prop, pseudo ?? null]);
const box = loc => loc.evaluate(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
/** The indicator's box, from the tab bar's ::after, in the page's coordinates. */
const indicator = loc => loc.evaluate(el => {
    const s = getComputedStyle(el, '::after'), r = el.getBoundingClientRect();
    return { x: r.x + parseFloat(s.left) - el.scrollLeft, y: r.y + parseFloat(s.top) - el.scrollTop, w: parseFloat(s.width), h: parseFloat(s.height) };
});
const tab = (page, id, name) => page.locator(`#${id}`).getByRole('tab', { name, exact: true });

test('Tab: MUI\'s size and type: 48px high, at least 90px wide, 12px 16px, button text in text.secondary', async ({ page }) => {
    const t = tab(page, 'basic', 'Item Two');
    await expect(t).toHaveCSS('padding', '12px 16px');
    await expect(t).toHaveCSS('font-weight', '500');
    await expect(t).toHaveCSS('font-size', '14px');
    await expect(t).toHaveCSS('text-transform', 'uppercase');
    await expect(t).toHaveCSS('letter-spacing', /^0\.(4|3999\d*)px$/); // 0.02857em
    await expect(t).toHaveCSS('line-height', '17.5px');
    await expect(t).toHaveCSS('color', 'rgba(0, 0, 0, 0.6)');
    await expect(t).toHaveCSS('max-width', '360px');
    expect((await box(t)).h).toBe(48);
    expect((await box(t)).w).toBeGreaterThanOrEqual(90);
    await expect(tab(page, 'basic', 'Item One')).toHaveCSS('color', 'rgb(25, 118, 210)');
});

test('the indicator: 2px of primary under the selected tab', async ({ page }) => {
    const bar = page.locator('#basic');
    const [ind, t] = await Promise.all([indicator(bar), box(tab(page, 'basic', 'Item One'))]);
    expect(ind.h).toBe(2);
    expect(ind.x).toBeCloseTo(t.x, 0);
    expect(ind.w).toBeCloseTo(t.w, 0);
    expect(ind.y + ind.h).toBeCloseTo(t.y + t.h, 0);
    expect(await css(bar, 'background-color', '::after')).toBe('rgb(25, 118, 210)');
});

test('what screen readers get, from Chrome\'s own accessibility tree: a named tablist of tabs, one selected', async ({ page }) => {
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const live = nodes.filter(n => !n.ignored);
    const list = live.find(n => n.role?.value === 'tablist' && n.name?.value === 'basic tabs example');
    expect(list).toBeTruthy();
    const tabs = live.filter(n => list.childIds.includes(n.nodeId));
    expect(tabs.map(n => n.role.value)).toEqual(['tab', 'tab', 'tab']);
    // Chrome names them as shown, in capitals (text-transform), as MUI's are
    expect(tabs.map(n => n.name.value)).toEqual(['ITEM ONE', 'ITEM TWO', 'ITEM THREE']);
    const selected = n => n.properties?.find(p => p.name === 'selected')?.value.value ?? false;
    expect(tabs.map(selected)).toEqual([true, false, false]);
    // a disabled tab is still a tab (without role=tab, Chrome makes it a button)
    const disabled = live.find(n => n.name?.value === 'DISABLED');
    expect(disabled.role.value).toBe('tab');
    // the panel is named by its tab
    expect(live.some(n => n.role?.value === 'tabpanel' && n.name?.value === 'ITEM ONE')).toBe(true);
    // the scroll buttons aren't tabs, and they have names
    expect(live.filter(n => n.name?.value === 'Scroll tabs right').map(n => n.role.value)).toContain('button');
});

test('a click chooses the tab: aria-selected, its panel shown, the others hidden until found', async ({ page }) => {
    const two = tab(page, 'basic', 'Item Two');
    await two.click();
    await expect(two).toHaveAttribute('aria-selected', 'true');
    await expect(tab(page, 'basic', 'Item One')).toHaveAttribute('aria-selected', 'false');
    await expect(two).toHaveAttribute('focusgroupstart', '');
    await expect(tab(page, 'basic', 'Item One')).not.toHaveAttribute('focusgroupstart');
    await expect(page.getByRole('tabpanel', { name: 'Item Two' }).first()).toBeVisible();
    const one = page.locator('[role=tabpanel][aria-labelledby=basic-tab-0]');
    await expect(one).toHaveAttribute('hidden', 'until-found');
    await expect(one).toBeHidden();
    // a hidden panel takes no room: no padding, no height
    await expect(one).toHaveCSS('padding', '0px');
    expect((await box(one)).h).toBe(0);
    // the shown one: MUI's TabPanel padding, and a tab stop, since nothing in it takes focus
    const shown = page.locator('[role=tabpanel][aria-labelledby=basic-tab-1]');
    await expect(shown).toHaveCSS('padding', '24px');
    await expect(shown).toHaveAttribute('tabindex', '0');
    await expect(one).not.toHaveAttribute('tabindex');
    // the page hears about it, as MUI's onChange
    const changed = await page.evaluate(() => new Promise(r => {
        document.getElementById('basic').addEventListener('change', e => r(e.item.id), { once: true });
        document.getElementById('basic-tab-2').click();
    }));
    expect(changed).toBe('basic-tab-2');
});

test('the indicator slides to the chosen tab over 300ms', async ({ page }) => {
    const bar = page.locator('#basic');
    await expect.poll(() => css(bar, 'transition-duration', '::after')).toBe('0.3s');
    const target = await box(tab(page, 'basic', 'Item Three'));
    const start = await indicator(bar);
    await tab(page, 'basic', 'Item Three').click();
    await page.waitForTimeout(100);
    const mid = await indicator(bar);
    expect(mid.x).toBeGreaterThan(start.x + 1);
    expect(mid.x).toBeLessThan(target.x - 1);
    await expect.poll(async () => (await indicator(bar)).x).toBeCloseTo(target.x, 0);
    expect((await indicator(bar)).w).toBeCloseTo(target.w, 0);
});

test('keyboard (the browser\'s focusgroup): one tab stop, arrows move the focus, Enter chooses, and Tab goes on to the panel', async ({ page }) => {
    const one = tab(page, 'basic', 'Item One'), two = tab(page, 'basic', 'Item Two'), three = tab(page, 'basic', 'Item Three');
    await page.locator('#basic').locator('xpath=preceding::p[1]').click();
    await page.keyboard.press('Tab');
    await expect(one).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(two).toBeFocused();
    // MUI's default: the focus moves, the choice doesn't
    await expect(one).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('End');
    await expect(three).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(one).toBeFocused(); // round to the first
    await page.keyboard.press('ArrowLeft');
    await expect(three).toBeFocused();
    await page.keyboard.press('Home');
    await expect(one).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(two).toHaveAttribute('aria-selected', 'true');
    // Tab leaves the list, for the panel
    await page.keyboard.press('Tab');
    await expect(page.locator('[role=tabpanel][aria-labelledby=basic-tab-1]')).toBeFocused();
    // and coming back lands on the chosen tab
    await page.keyboard.press('Shift+Tab');
    await expect(two).toBeFocused();
});

test('coming back to the list lands on the chosen tab, not the last one focused (nomemory)', async ({ page }) => {
    const two = tab(page, 'basic', 'Item Two'), three = tab(page, 'basic', 'Item Three');
    await two.click();
    await page.keyboard.press('ArrowRight');
    await expect(three).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(two).toBeFocused();
});

test('selection follows focus: the arrow keys choose as they move', async ({ page }) => {
    await tab(page, 'follows', 'Item One').focus();
    await page.keyboard.press('ArrowRight');
    await expect(tab(page, 'follows', 'Item Two')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[role=tabpanel][aria-labelledby=follows-tab-1]')).toBeVisible();
    await expect(page.locator('[role=tabpanel][aria-labelledby=follows-tab-0]')).toBeHidden();
});

test('disabled: text.disabled, not clickable, and the arrow keys skip it', async ({ page }) => {
    const disabled = tab(page, 'disabled', 'Disabled');
    await expect(disabled).toBeDisabled();
    await expect(disabled).toHaveCSS('color', 'rgba(0, 0, 0, 0.38)');
    await disabled.click({ force: true });
    await expect(disabled).toHaveAttribute('aria-selected', 'false');
    await page.locator('#disabled [role=tab]').first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#disabled [role=tab]').nth(2)).toBeFocused();
});

test('colored: secondary text and indicator', async ({ page }) => {
    await expect(tab(page, 'colored', 'Item One')).toHaveCSS('color', 'rgb(156, 39, 176)');
    await expect(tab(page, 'colored', 'Item Two')).toHaveCSS('color', 'rgba(0, 0, 0, 0.6)');
    expect(await css(page.locator('#colored'), 'background-color', '::after')).toBe('rgb(156, 39, 176)');
});

test('full width: the tabs share the width; textColor inherit at 60%, full when selected', async ({ page }) => {
    const bar = await box(page.locator('#full-width'));
    const widths = await page.locator('#full-width [role=tab]').evaluateAll(ts => ts.map(t => t.getBoundingClientRect().width));
    for (const w of widths) expect(w).toBeCloseTo(bar.w / 3, 0);
    await expect(tab(page, 'full-width', 'Item Two')).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(tab(page, 'full-width', 'Item Two')).toHaveCSS('opacity', '0.6');
    await expect(tab(page, 'full-width', 'Item One')).toHaveCSS('opacity', '1');
    await expect(tab(page, 'full-width', 'Item Two')).toHaveCSS('max-width', 'none');
});

test('centered: the tabs in the middle', async ({ page }) => {
    const bar = await box(page.locator('#centered'));
    const [first, last] = await Promise.all([box(tab(page, 'centered', 'Item One')), box(tab(page, 'centered', 'Item Three'))]);
    expect(first.x - bar.x).toBeCloseTo(bar.x + bar.w - (last.x + last.w), 0);
});

test('wrapped: a long label in 12px, on two lines', async ({ page }) => {
    const t = page.locator('#wrapped [role=tab]').first();
    await expect(t).toHaveCSS('font-size', '12px');
    expect((await box(t)).h).toBeGreaterThan(48);
    expect((await box(t)).w).toBeLessThanOrEqual(360);
});

test('scroll buttons (auto): the browser\'s own, beside the tabs; the right one scrolls them', async ({ page }) => {
    const bar = page.locator('#scroll-auto');
    await bar.scrollIntoViewIfNeeded();
    expect(await css(bar, 'display', '::scroll-button(right)')).not.toBe('none');
    expect(await css(bar, 'width', '::scroll-button(right)')).toBe('40px');
    // MUI's room for the buttons: the tabs start 40px in, after the (disabled, invisible) left one
    const [outer, inner] = await Promise.all([box(bar.locator('xpath=..')), box(bar)]);
    expect(inner.x - outer.x).toBeCloseTo(40, 0);
    expect(outer.x + outer.w - (inner.x + inner.w)).toBeCloseTo(40, 0);
    // a click on the right button scrolls the tabs
    await page.mouse.click(inner.x + inner.w + 20, inner.y + inner.h / 2);
    await expect.poll(() => bar.evaluate(e => e.scrollLeft)).toBeGreaterThan(0);
    // the up and down ones are for vertical tabs only
    expect(await css(bar, 'display', '::scroll-button(down)')).toBe('none');
});

test('scroll buttons (auto): none when the tabs fit, and none on a small screen', async ({ page }) => {
    await page.addStyleTag({ content: '#scroll-auto { flex: none; width: max-content; }' });
    await expect.poll(() => css(page.locator('#scroll-auto'), 'display', '::scroll-button(right)')).toBe('none');
    await page.setViewportSize({ width: 500, height: 800 });
    // forced ones stay, with allow-scroll-buttons-mobile; auto ones go
    expect(await css(page.locator('#scroll-forced'), 'display', '::scroll-button(right)')).not.toBe('none');
    await page.addStyleTag({ content: '#scroll-auto { flex: 1 1 auto; width: auto; }' });
    expect(await css(page.locator('#scroll-auto'), 'display', '::scroll-button(right)')).toBe('none');
});

test('scroll buttons (false): none; the tabs scroll, the scrollbar hidden, and the arrow keys bring tabs into view', async ({ page }) => {
    const bar = page.locator('#scroll-prevent');
    expect(await css(bar, 'display', '::scroll-button(right)')).toBe('none');
    await expect(bar).toHaveCSS('overflow-x', 'auto');
    await expect(bar).toHaveCSS('scrollbar-width', 'none');
    await tab(page, 'scroll-prevent', 'Item One').focus();
    await page.keyboard.press('End');
    await expect(tab(page, 'scroll-prevent', 'Item Seven')).toBeFocused();
    await expect.poll(() => bar.evaluate(e => e.scrollLeft)).toBeGreaterThan(0);
    // choosing a tab scrolls it into view too (MUI's scrollSelectedIntoView)
    await bar.evaluate(e => { e.scrollLeft = 0; });
    await tab(page, 'scroll-prevent', 'Item Seven').evaluate(t => t.click());
    await expect.poll(() => bar.evaluate(e => e.scrollLeft)).toBeGreaterThan(0);
});

test('vertical: up and down move between tabs; the indicator is 2px down the right side', async ({ page }) => {
    const list = page.getByRole('tablist', { name: 'Vertical tabs example' });
    await expect(list).toHaveAttribute('aria-orientation', 'vertical');
    await tab(page, 'vertical', 'Item One').focus();
    await page.keyboard.press('ArrowDown');
    await expect(tab(page, 'vertical', 'Item Two')).toBeFocused();
    await page.keyboard.press('Enter');
    const bar = page.locator('#vertical');
    const [ind, t, b] = await Promise.all([indicator(bar), box(tab(page, 'vertical', 'Item Two')), box(bar)]);
    expect(ind.w).toBe(2);
    expect(ind.x + ind.w).toBeCloseTo(b.x + b.w, 0);
    await expect.poll(async () => (await indicator(bar)).y).toBeCloseTo(t.y, 0);
    expect((await indicator(bar)).h).toBeCloseTo(t.h, 0);
    // its scroll buttons are up and down
    expect(await css(bar, 'display', '::scroll-button(down)')).not.toBe('none');
    expect(await css(bar, 'display', '::scroll-button(right)')).toBe('none');
});

test('icons: 24px; with a label the tab is 72px high, an icon alone 48px; icon positions', async ({ page }) => {
    const iconOnly = page.getByRole('tab', { name: 'phone', exact: true });
    expect((await box(iconOnly)).h).toBe(48);
    expect(await box(iconOnly.locator('svg'))).toMatchObject({ w: 24, h: 24 });
    const labelled = page.getByRole('tab', { name: 'Recents' });
    expect((await box(labelled)).h).toBe(72);
    await expect(labelled).toHaveCSS('padding-top', '9px');
    // top: the icon 6px over the label
    const start = page.getByRole('tab', { name: 'start' });
    await expect(start).toHaveCSS('flex-direction', 'row');
    await expect(start).toHaveCSS('gap', '8px');
    const end = page.getByRole('tab', { name: 'end' });
    await expect(end).toHaveCSS('flex-direction', 'row-reverse');
    await expect(page.getByRole('tab', { name: 'bottom' })).toHaveCSS('flex-direction', 'column-reverse');
    await expect(page.getByRole('tab', { name: 'top' })).toHaveCSS('gap', '6px');
});

test('find in page: a hidden panel\'s beforematch chooses its tab', async ({ page }) => {
    const panel = page.locator('[role=tabpanel][aria-labelledby=basic-tab-2]');
    await panel.evaluate(p => { p.removeAttribute('hidden'); p.dispatchEvent(new Event('beforematch')); });
    await expect(tab(page, 'basic', 'Item Three')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[role=tabpanel][aria-labelledby=basic-tab-0]')).toHaveAttribute('hidden', 'until-found');
});

test('keyboard focus: MUI\'s focus ripple, a pulsing tint of the text color', async ({ page }) => {
    const one = tab(page, 'basic', 'Item One');
    await one.focus();
    await page.keyboard.press('ArrowRight');
    const two = tab(page, 'basic', 'Item Two');
    await expect(two).toBeFocused();
    expect((await css(two, 'background-image')).match(/radial-gradient/g)).toHaveLength(2);
    expect(await css(two, 'animation-name')).toBe('tm-tab-focus-enter, tm-tab-pulsate');
});

test('customization: the page\'s styles win over the stylesheet\'s', async ({ page }) => {
    const t = tab(page, 'ant', 'Tab 1');
    await expect(t).toHaveCSS('text-transform', 'none');
    await expect(t).toHaveCSS('color', 'rgb(24, 144, 255)');
    expect(await css(page.locator('#ant'), 'background-color', '::after')).toBe('rgb(24, 144, 255)');
    await expect(tab(page, 'ant', 'Tab 2')).toHaveCSS('min-width', '0px');
});

test('forced colors: the indicator in Highlight; a focused tab outlined', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await css(page.locator('#basic'), 'forced-color-adjust', '::after')).toBe('none');
    await tab(page, 'basic', 'Item One').focus();
    await page.keyboard.press('ArrowRight');
    await expect(tab(page, 'basic', 'Item Two')).toHaveCSS('outline-style', 'solid');
});

test('reduced motion: the indicator jumps, and no ripples', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await css(page.locator('#basic'), 'transition-duration', '::after')).toBe('0s');
    await tab(page, 'basic', 'Item One').focus();
    await page.keyboard.press('ArrowRight');
    expect(await css(tab(page, 'basic', 'Item Two'), 'animation-name')).toBe('none');
});
