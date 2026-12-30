import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * axe-core accessibility scans of each demo page, once its elements have
 * settled.  axe looks inside open shadow roots, so this checks what the
 * components render, not just the demo markup.
 *
 * Any violation fails the test, except those listed in `known` below.  A
 * known violation that no longer happens fails too, so the list stays honest:
 * take it out when it's fixed.
 */

/**
 * The scans, by name: which demo page (the name, unless `page` says
 * otherwise), and what it needs before it has settled.
 */
const scans = {
    'button': { settle: async page => {
        await expect(page.locator('#text-basic button')).toBeVisible();
        await expect(page.locator('#text tm-button[href] a .content')).toBeAttached();
    } },
    'icon-button': { settle: async page => {
        await expect(page.locator('#delete button')).toBeVisible();
        await expect(page.locator('#to-top a .content')).toBeAttached();
    } },
    'text-field': { settle: async page => {
        await expect(page.locator('#outlined-basic input')).toBeVisible();
        await expect(page.locator('#adornment-kg .adornment.start')).toBeVisible();
    } },
    'text-field-ssr': { settle: async page => {
        // after the handoff from the server-rendered stand-ins
        await expect(page.locator('.stand-in')).toHaveCount(0);
        await expect(page.locator('#first-name input')).toBeVisible();
    } },
    'accordion': { settle: settleAccordion },
    // Collapsed details are hidden (content-visibility), so axe skips them: scan them open too.
    'accordion-expanded': { page: 'accordion', settle: async page => {
        await settleAccordion(page);
        await page.locator('tm-accordion:not([disabled])').evaluateAll(els => els.forEach(e => e.expanded = true));
        await expect(page.locator('#basic-1 details')).toHaveAttribute('open');
        await page.waitForTimeout(400); // the collapse transition
    } },
    'alert': { settle: async page => {
        await expect(page.locator('#closable .close')).toBeVisible();
        await expect(page.locator('#undo button')).toBeVisible();
    } },
    'card-ssr': { settle: async page => {
        await expect(page.locator('#themed')).toHaveJSProperty('variant', 'outlined');
        await expect(page.locator('#learn-more button')).toBeVisible();
    } },
    'card': { settle: async page => {
        await expect(page.locator('#learn-more button')).toBeVisible();
        await expect(page.locator('#settings button')).toBeVisible();
        await expect(page.locator('#basic .avatar slot')).toHaveClass(/empty/);
    } },
    // Menus closed.  With them open, in a browser that has the menu elements: tests/menu.spec.mjs.
    'menu': { settle: async page => {
        await expect(page.locator('#support')).not.toBeEmpty();
    } },
    // Modals closed.  With them open: tests/modal.spec.mjs.
    'modal': { settle: async page => {
        await expect(page.locator('#basic-button')).toBeVisible();
    } },
    // Dialogs closed.  With them open: tests/dialog.spec.mjs.
    'dialog': { settle: async page => {
        await expect(page.locator('#agree button')).toBeAttached();
        await expect(page.locator('#email input')).toBeAttached();
    } },
    'app-bar': { settle: async page => {
        await expect(page.locator('#menu button')).toBeVisible();
        await expect(page.locator('#login button')).toBeVisible();
        await expect(page.locator('#basic')).toHaveAttribute('color', 'primary');
    } },
    'autocomplete': { settle: async page => {
        await expect(page.locator('#movie input')).toBeVisible();
        await expect(page.locator('#submit button')).toBeVisible();
        await expect.poll(() => page.locator('#movie').evaluate(el => el.shadowRoot.querySelectorAll('datalist option').length)).toBe(10);
    } },
    'number-field': { settle: async page => {
        await expect(page.locator('#amount input')).toBeVisible();
        await expect(page.locator('#submit button')).toBeVisible();
        await expect(page.locator('#error .increment')).toBeDisabled();
        await expect(page.locator('#weight .adornment.end')).toBeVisible();
    } },
    'number-field-ssr': { settle: async page => {
        await expect(page.locator('.stand-in')).toHaveCount(0);
        await expect(page.locator('#rooms .increment')).toBeVisible();
        await expect(page.locator('#guests input')).toBeVisible();
    } },
    'avatar': { settle: async page => {
        await expect(page.locator('#image-1 .img')).toBeVisible();
        await expect(page.locator('#fallback-letter .letter')).toBeVisible();
        await expect(page.locator('#fallback-icon .fallback')).toBeVisible();
    } },
    'backdrop': { settle: async page => {
        // Scanned open, so the backdrop and its content are in the page.
        await expect(page.locator('#show button')).toBeVisible();
        // Wait for tm-backdrop too: open set before it's defined is lost.
        await expect.poll(() => page.locator('#basic').evaluate(el => !!el.shadowRoot && 'open' in el)).toBe(true);
        await page.locator('#show').click();
        await expect.poll(() => page.locator('#basic').evaluate(el => getComputedStyle(el).opacity)).toBe('1');
    } },
    'badge': { settle: async page => {
        await expect.poll(() => page.locator('#max-100 .badge').evaluate(el => el.innerText)).toBe('99+');
        await expect(page.locator('#notifications button')).toBeVisible();
    } },
    'bottom-navigation': { settle: async page => {
        await expect(page.locator('#simple').getByRole('radio', { name: 'Recents' })).toBeChecked();
        await expect(page.locator('#themed').getByRole('radio', { name: 'Favorites' })).toBeChecked();
        await page.waitForTimeout(400); // the label transitions
    } },
    'breadcrumbs': { settle: async page => {
        await expect(page.locator('#collapsed .collapsed')).toBeVisible();
        await expect(page.getByRole('navigation', { name: /^breadcrumb/ })).toHaveCount(9);
    } },
    'button-group': { settle: async page => {
        await expect(page.locator('#themed > tm-button').first()).toHaveAttribute('variant', 'contained');
        await expect(page.locator('#one-disabled').getByRole('button', { name: 'Two' })).toBeDisabled();
        await page.waitForTimeout(400); // the buttons' color transitions
    } },
    'list': { settle: async page => {
        await expect(page.locator('#themed-selected button')).toBeVisible();
        await expect(page.locator('#gutterless-3')).toHaveAttribute('role', 'listitem');
        await expect(page.locator('#gutterless-3 tm-icon-button button')).toBeVisible();
    } },
    'link': { settle: async page => {
        // a stylesheet: settled once it has loaded
        await expect(page.locator('#plain')).toHaveCSS('color', 'rgb(25, 118, 210)');
    } },
    'progress': { settle: async page => {
        await expect(page.locator('#elevator')).toHaveAttribute('aria-valuenow', /\d/);
        await expect(page.locator('#accept button.root')).toBeVisible();
        await page.waitForTimeout(400); // the buttons' color transitions
    } },
    'radio': { settle: async page => {
        // stylesheets, and the quiz's button
        await expect(page.locator('#basic input').first()).toHaveCSS('width', '42px');
        await expect(page.getByRole('button', { name: 'Check Answer' })).toBeVisible();
    } },
    'skeleton': { settle: async page => {
        // a stylesheet: settled once it has loaded
        await expect(page.locator('#usage')).toHaveCSS('display', 'block');
    } },
    'switch': { settle: async page => {
        // a stylesheet: settled once it has loaded
        await expect(page.locator('#basic input').first()).toHaveCSS('width', '58px');
    } },
    'tabs': { settle: async page => {
        // a stylesheet: settled once it has loaded, and the indicator has followed the font
        await expect(page.locator('#basic [role=tab]').first()).toHaveCSS('min-height', '48px');
        await page.evaluate(() => document.fonts.ready);
    } },
    'table': { settle: async page => {
        // the stylesheet, and the checkboxes and icon buttons in the tables
        await expect(page.locator('#basic thead th').first()).toHaveCSS('font-weight', '500');
        await expect(page.getByRole('checkbox', { name: 'select all desserts' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Eclair history' })).toBeVisible();
    } },
    'paper': { settle: async page => {
        // a stylesheet: settled once it has loaded
        await expect(page.locator('#basic')).toHaveCSS('border-radius', '4px');
    } },
    'linear-progress': { settle: async page => {
        await expect(page.locator('#border')).toHaveAttribute('aria-valuenow', '50');
        await expect(page.locator('#query')).toHaveAttribute('role', 'progressbar');
    } },
    'image-list': { settle: async page => {
        await expect(page.locator('#custom-list tm-icon-button').last().locator('button')).toBeVisible();
        await expect(page.locator('#custom-list tm-image-list-item').last()).toHaveAttribute('role', 'listitem');
    } },
    'icon': { settle: async page => {
        await expect(page.locator('#dynamic-icon')).toHaveAttribute('aria-hidden', 'true');
        await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
        await page.waitForTimeout(400); // the button's color transition
    } },
    'grid': { settle: async page => {
        // a stylesheet: settled once it has loaded and laid the grid out
        await expect(page.locator('#basic')).toHaveCSS('display', 'flex');
    } },
    'fab-ssr': { settle: async page => {
        await expect(page.locator('#floating button.root')).toHaveAttribute('aria-label', 'add item');
        await expect(page.locator('style[be-gone-when-defined]')).toHaveCount(0);
    } },
    'fab': { settle: async page => {
        await expect(page.locator('#link-disabled a.root')).toHaveAttribute('aria-disabled', 'true');
        await expect(page.locator('#floating button.root')).toHaveAttribute('aria-label', 'add item');
    } },
    'drawer-ssr': { settle: async page => {
        await expect(page.locator('#persistent .dock > .paper')).toBeVisible();
        await expect(page.locator('style[be-gone-when-defined]')).toHaveCount(0);
    } },
    'drawer': { settle: async page => {
        await expect(page.locator('#permanent .dock > .paper')).toBeVisible();
        await expect(page.locator('#open-bottom button')).toBeVisible();
    } },
    'circular-progress': { settle: async page => {
        await expect(page.locator('#thick')).toHaveAttribute('role', 'progressbar');
        await expect(page.locator('#det-range')).toHaveAttribute('aria-valuemax', '50');
    } },
    'chip-ssr': { settle: async page => {
        await expect(page.locator('#disabled-link a.main')).toHaveAttribute('aria-disabled', 'true');
        await expect(page.locator('style[be-gone-when-defined]')).toHaveCount(0);
    } },
    'chip': { settle: async page => {
        await expect(page.locator('#disabled-link a.main')).toHaveAttribute('aria-disabled', 'true');
        await expect(page.locator('#chip-array tm-chip').last().locator('.label-text')).toHaveText('Vue.js');
    } },
    'checkbox': { settle: async page => {
        await expect(page.locator('#terms')).toHaveJSProperty('childText', 'I accept the terms');
        await expect(page.locator('#parent .control')).toHaveJSProperty('indeterminate', true);
        await expect(page.locator('#label-required .label-text')).toHaveText('Required');
    } },
    'checkbox-ssr': { settle: async page => {
        // after the handoff from the server-rendered stand-ins
        await expect(page.locator('.stand-in')).toHaveCount(0);
        await expect(page.locator('#terms .label-text')).toHaveText('I accept the terms');
    } },
};

async function settleAccordion(page) {
    await expect(page.locator('#basic-1 .summary')).toBeVisible();
    await expect(page.locator('#agree button')).toBeVisible();
}

/**
 * Violations we know about and have decided not to fix yet, by page, rule and
 * the element axe reports (matched against the start of its selector path).
 */
const known = [
    {
        page: 'text-field',
        rule: 'color-contrast',
        target: 'tm-text-field[helper-text="Incorrect entry."]',
        why: 'MUI\'s own colors: the error red (#d32f2f) on the filled variant\'s background (#f0f0f0) is 4.36:1, under 4.5:1.',
    },
    {
        page: 'alert',
        rule: 'color-contrast',
        target: 'tm-alert[variant="filled"][severity="info"]',
        why: 'MUI\'s own colors: white on the filled info background (#0288d1) is 3.85:1.  A theme can set --mui-palette-Alert-infoFilledBg.',
    },
    {
        page: 'alert',
        rule: 'color-contrast',
        target: 'tm-alert[severity="warning"][variant="filled"]',
        why: 'MUI\'s own colors: white on the filled warning background (#ed6c02) is 3.11:1.  A theme can set --mui-palette-Alert-warningFilledBg.',
    },
    {
        page: 'link',
        rule: 'color-contrast',
        target: '#c-info',
        why: 'MUI\'s own color: info.main (#0288d1) on white is 3.85:1, under 4.5:1 for text.  A theme can set --mui-palette-info-main.',
    },
    {
        page: 'link',
        rule: 'color-contrast',
        target: '#c-warning',
        why: 'MUI\'s own color: warning.main (#ed6c02) on white is 3.11:1, under 4.5:1 for text.  A theme can set --mui-palette-warning-main.',
    },
    {
        page: 'icon',
        rule: 'color-contrast',
        target: '#c-disabled',
        why: 'MUI\'s own color: action.disabled is meant to look faded (1.87:1).  The icon is aria-hidden, but axe checks the ligature text anyway.',
    },
    {
        page: 'icon',
        rule: 'color-contrast',
        target: '#green',
        why: 'MUI\'s own demo color, green[500] (2.77:1).  The icon is aria-hidden, but axe checks the ligature text anyway.',
    },
];

const matches = (k, name, rule, node) =>
    k.page === name && k.rule === rule && JSON.stringify(node.target).includes(JSON.stringify(k.target).slice(1, -1));

for (const [name, { page: pageName = name, settle }] of Object.entries(scans)) {
    test(`${name}: no accessibility violations beyond the known ones`, async ({ page }) => {
        await page.goto(`./demo/${pageName}.html`);
        await settle(page);
        const { violations } = await new AxeBuilder({ page }).analyze();

        const unexpected = [];
        const seen = new Set();
        for (const v of violations) {
            for (const node of v.nodes) {
                const k = known.find(k => matches(k, name, v.id, node));
                if (k) seen.add(k);
                else unexpected.push(`${v.id} (${v.impact}): ${v.help}\n    at ${JSON.stringify(node.target)}\n    ${node.failureSummary?.replace(/\n/g, '\n    ')}`);
            }
        }
        expect(unexpected, 'new accessibility violations').toEqual([]);
        const fixed = known.filter(k => k.page === name && !seen.has(k)).map(k => `${k.rule} at ${k.target}`);
        expect(fixed, 'known violations that no longer happen: remove them from `known`').toEqual([]);
    });
}
