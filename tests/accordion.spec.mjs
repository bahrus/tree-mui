import { test, expect } from '@playwright/test';

const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const height = loc => loc.evaluate(el => el.getBoundingClientRect().height);
/** The native <summary>, in the shadow root. */
const summary = (page, id) => page.locator(`#${id} summary`);
/**
 * The summaries as Chrome exposes them to assistive technology: name ->
 * { expanded, disabled }.  Read from Chrome's accessibility tree, because
 * Playwright's own role model gives <summary> no role.
 */
async function disclosures(page) {
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const prop = (n, name) => n.properties?.find(p => p.name === name)?.value.value;
    return Object.fromEntries(nodes.filter(n => n.role?.value === 'DisclosureTriangle')
        .map(n => [n.name?.value, { expanded: prop(n, 'expanded') ?? false, disabled: prop(n, 'disabled') ?? false }]));
}

test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.errors = errors;
    await page.goto('./demo/accordion.html');
    await expect(summary(page, 'basic-1')).toBeVisible();
    await expect(page.locator('#agree button')).toBeVisible();
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

test('heights and spacing match MUI', async ({ page }) => {
    // summary 48px, 64px when expanded; details padding 8px 16px 16px
    expect(await height(page.locator('#basic-1'))).toBe(48);
    expect(await height(summary(page, 'basic-actions'))).toBe(64);
    expect(await css(page.locator('#basic-1 h3.content'), 'margin')).toBe('12px 0px');
    expect(await css(page.locator('#basic-actions h3.content'), 'margin')).toBe('20px 0px');
    expect(await css(page.locator('#basic-1 .details'), 'padding')).toBe('8px 16px 16px');
    expect(await css(summary(page, 'basic-1'), 'padding')).toBe('0px 16px');
});

test('the summary toggles the details, by click and keyboard', async ({ page }) => {
    const el = page.locator('#basic-1');
    const details = page.locator('#basic-1 .details');
    await expect(details).toBeHidden();
    await summary(page, 'basic-1').click();
    await expect(el).toHaveAttribute('expanded');
    await expect(details).toBeVisible();
    await expect.poll(() => height(summary(page, 'basic-1'))).toBe(64);
    await summary(page, 'basic-1').press('Enter');
    await expect(el).not.toHaveAttribute('expanded');
    await expect(details).toBeHidden();
    await summary(page, 'basic-1').press(' ');
    await expect(el).toHaveAttribute('expanded');
});

test('the summary has its expanded state, with a heading inside', async ({ page }) => {
    const section = page.locator('#basic');
    await expect(section.getByRole('heading', { level: 3, name: 'Accordion 1' })).toBeVisible();
    expect((await disclosures(page))['Accordion Actions']).toEqual({ expanded: true, disabled: false });
    // (a unique name: several accordions are called 'Accordion 1')
    expect((await disclosures(page))['Expanded by default']).toEqual({ expanded: true, disabled: false });
    await summary(page, 'expanded-1').click();
    await expect(page.locator('#expanded-1')).not.toHaveAttribute('expanded');
    await expect.poll(async () => (await disclosures(page))['Expanded by default']?.expanded).toBe(false);
    // no region: nothing for landmark lists (see Chats/Accordion.md)
    await expect(section.getByRole('region')).toHaveCount(0);
});

test('the page\'s find opens a collapsed accordion, and expanded follows', async ({ page }) => {
    // What find-in-page does to a closed <details> that has a match, which a
    // test can't trigger: the browser opens it, and it fires toggle.
    await page.locator('#basic-2 details').evaluate(d => d.open = true);
    await expect(page.locator('#basic-2')).toHaveAttribute('expanded');
    await expect(page.locator('#basic-2 .details')).toBeVisible();
});

test('collapsed details are out of the tab order', async ({ page }) => {
    await summary(page, 'basic-actions').click(); // collapse it
    await expect(page.locator('#basic-actions')).not.toHaveAttribute('expanded');
    await expect(page.locator('#basic-actions details')).not.toHaveAttribute('open');
    // once the closing transition is over
    await expect(page.locator('#cancel')).toBeHidden();
    await summary(page, 'basic-actions').focus();
    await page.keyboard.press('Tab');
    // past the actions (Cancel, Agree), to the next accordion's summary
    expect(await page.evaluate(() => document.activeElement.closest('section')?.id + ' ' + document.activeElement.localName)).toBe('expand-icon tm-accordion');
});

test('the expand icon turns over when expanded', async ({ page }) => {
    expect(await css(page.locator('#basic-1 .expand-icon'), 'transform')).toBe('matrix(1, 0, 0, 1, 0, 0)');
    await expect(page.locator('#basic-actions .expand-icon')).toHaveCSS('transform', 'matrix(-1, 0, 0, -1, 0, 0)');
    expect(await css(page.locator('#basic-1 .expand-icon'), 'color')).toBe('rgba(0, 0, 0, 0.54)');
});

test('disabled: no toggle, MUI\'s grey and faded summary', async ({ page }) => {
    const el = page.locator('#disabled-item');
    // <details> has no disabled: out of the tab order, marked, and no pointer
    await expect(summary(page, 'disabled-item')).toHaveAttribute('tabindex', '-1');
    expect((await disclosures(page))['Disabled Accordion']).toEqual({ expanded: false, disabled: true });
    await summary(page, 'disabled-item').click({ force: true });
    await page.waitForTimeout(50);
    await expect(el).not.toHaveAttribute('expanded');
    // Assistive technology can still activate the summary: it closes again.
    await page.locator('#disabled-item details').evaluate(d => d.open = true);
    await expect(page.locator('#disabled-item details')).not.toHaveAttribute('open');
    await expect(el).not.toHaveAttribute('expanded');
    expect(await css(el, 'backgroundColor')).toBe('rgba(0, 0, 0, 0.12)');
    expect(await css(summary(page, 'disabled-item'), 'opacity')).toBe('0.38');
    await el.evaluate(e => e.disabled = false);
    await expect(summary(page, 'disabled-item')).toHaveAttribute('tabindex', '0');
    await expect(summary(page, 'disabled-item')).not.toHaveAttribute('aria-disabled');
    await expect(el).not.toHaveAttribute('disabled');
    await summary(page, 'disabled-item').click();
    await expect(el).toHaveAttribute('expanded');
});

test('stacked: only the ends are rounded, with a divider between', async ({ page }) => {
    const radius = id => css(page.locator(`#${id}`), 'borderRadius');
    expect(await radius('basic-1')).toBe('4px 4px 0px 0px');
    expect(await radius('basic-2')).toBe('0px');
    expect(await radius('basic-actions')).toBe('0px 0px 4px 4px');
    const divider = id => page.locator(`#${id}`).evaluate(el => {
        const s = getComputedStyle(el, '::before');
        return [s.display, s.height, s.opacity, s.backgroundColor];
    });
    expect(await divider('basic-1')).toEqual(['none', '1px', '1', 'rgba(0, 0, 0, 0.12)']);
    expect(await divider('basic-2')).toEqual(['block', '1px', '1', 'rgba(0, 0, 0, 0.12)']);
    // expanded: the divider fades
    await expect.poll(() => divider('basic-actions').then(d => d[2])).toBe('0');
    expect(await css(page.locator('#basic-1'), 'boxShadow')).toContain('rgba(0, 0, 0, 0.2) 0px 2px 1px -1px');
});

test('square and outlined', async ({ page }) => {
    expect(await css(page.locator('#square'), 'borderRadius')).toBe('0px');
    expect(await css(page.locator('#outlined'), 'borderRadius')).toBe('4px');
    expect(await css(page.locator('#outlined'), 'boxShadow')).toBe('none');
    expect(await css(page.locator('#outlined'), 'borderTop')).toBe('1px solid rgba(0, 0, 0, 0.12)');
});

test('expanded: a 16px gutter except at the ends; disable-gutters removes it', async ({ page }) => {
    const margins = id => page.locator(`#${id}`).evaluate(e => [getComputedStyle(e).marginTop, getComputedStyle(e).marginBottom]);
    // the last of its group: no bottom margin.  (poll: an accordion expanded in the
    // markup animates open on load, a known difference from MUI, see Chats/Accordion.md)
    await expect.poll(() => margins('basic-actions')).toEqual(['16px', '0px']);
    await summary(page, 'basic-2').click();
    await expect.poll(() => margins('basic-2')).toEqual(['16px', '16px']);
    // the first: no top margin
    await expect.poll(() => margins('expanded-1')).toEqual(['0px', '16px']);
    // disable-gutters: no margin, and the summary stays 48px
    expect(await margins('no-gutters')).toEqual(['0px', '0px']);
    expect(await height(summary(page, 'no-gutters'))).toBe(48);
});

test('actions: at the end, and no room taken without them', async ({ page }) => {
    const actions = page.locator('#basic-actions .actions');
    expect(await css(actions, 'padding')).toBe('8px');
    const [cancel, agree] = await Promise.all([page.locator('#cancel').boundingBox(), page.locator('#agree').boundingBox()]);
    expect(agree.x - (cancel.x + cancel.width)).toBe(8);
    // at the end: 8px from the right edge
    const bar = await actions.boundingBox();
    expect(bar.x + bar.width - (agree.x + agree.width)).toBe(8);
    // none in #basic-1: no actions bar
    await expect(page.locator('#basic-1 .actions')).toBeHidden();
    // added later
    await page.locator('#basic-1').evaluate(el => el.insertAdjacentHTML('beforeend', '<tm-button slot=actions id=late>Later</tm-button>'));
    await summary(page, 'basic-1').click();
    await expect(page.locator('#basic-1 .actions')).toBeVisible();
    await expect(page.locator('#late')).toBeVisible();
});

test('setting properties updates the attributes the CSS keys off', async ({ page }) => {
    const el = page.locator('#basic-2');
    await expect(el).toHaveAttribute('variant', 'elevation');
    await el.evaluate(e => { e.expanded = true; e.disableGutters = true; e.square = true; e.variant = 'outlined'; });
    await expect(el).toHaveAttribute('expanded');
    await expect(el).toHaveAttribute('disable-gutters');
    await expect(el).toHaveAttribute('square');
    await expect(el).toHaveAttribute('variant', 'outlined');
    await expect(page.locator('#basic-2 details')).toHaveAttribute('open');
    await el.evaluate(e => e.expanded = false);
    await expect(page.locator('#basic-2 details')).not.toHaveAttribute('open');
    await expect(page.locator('#basic-2 .details')).toBeHidden();
});

test('controlled: opening one closes the others', async ({ page }) => {
    await summary(page, 'panel1').click();
    await expect(page.locator('#panel1')).toHaveAttribute('expanded');
    await summary(page, 'panel2').click();
    await expect(page.locator('#panel2')).toHaveAttribute('expanded');
    await expect(page.locator('#panel1')).not.toHaveAttribute('expanded');
    // the summary's two columns, as in MUI's demo
    const [a, b] = await Promise.all([
        page.locator('#panel1 [slot=summary]').first().boundingBox(),
        page.locator('#panel1 [slot=summary].secondary').boundingBox(),
    ]);
    expect(b.x).toBeGreaterThanOrEqual(a.x + a.width);
});

test('MUI theme variables apply', async ({ page }) => {
    const el = page.locator('#themed-1');
    expect(await css(el, 'backgroundColor')).toBe('rgb(243, 229, 245)');
    expect(await css(el, 'borderRadius')).toBe('12px 12px 0px 0px');
});
