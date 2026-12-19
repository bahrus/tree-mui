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

/** What each page needs before it has settled. */
const pages = {
    'button': async page => {
        await expect(page.locator('#text-basic button')).toBeVisible();
        await expect(page.locator('#text tm-button[href] a .content')).toBeAttached();
    },
    'icon-button': async page => {
        await expect(page.locator('#delete button')).toBeVisible();
        await expect(page.locator('#to-top a .content')).toBeAttached();
    },
    'text-field': async page => {
        await expect(page.locator('#outlined-basic input')).toBeVisible();
        await expect(page.locator('#adornment-kg .adornment.start')).toBeVisible();
    },
    'text-field-ssr': async page => {
        // after the handoff from the server-rendered stand-ins
        await expect(page.locator('.stand-in')).toHaveCount(0);
        await expect(page.locator('#first-name input')).toBeVisible();
    },
};

/**
 * Violations we know about and have decided not to fix yet, by page, rule and
 * the element axe reports (matched against the start of its selector path).
 */
const known = [
    {
        page: 'text-field',
        rule: 'label',
        target: '#adornment-weight',
        why: 'MUI\'s demo labels this field with aria-label on the inner input (inputProps). tm-text-field doesn\'t forward ARIA to its input yet (see Chats/Simplifications.md, item 4).',
    },
    {
        page: 'text-field',
        rule: 'label-title-only',
        target: '#adornment-weight',
        why: 'The same field: its only text is the helper text.',
    },
    {
        page: 'text-field',
        rule: 'color-contrast',
        target: 'tm-text-field[helper-text="Incorrect entry."]',
        why: 'MUI\'s own colors: the error red (#d32f2f) on the filled variant\'s background (#f0f0f0) is 4.36:1, under 4.5:1.',
    },
];

const matches = (k, name, rule, node) =>
    k.page === name && k.rule === rule && JSON.stringify(node.target).includes(JSON.stringify(k.target).slice(1, -1));

for (const [name, settle] of Object.entries(pages)) {
    test(`${name}: no accessibility violations beyond the known ones`, async ({ page }) => {
        await page.goto(`./demo/${name}.html`);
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
