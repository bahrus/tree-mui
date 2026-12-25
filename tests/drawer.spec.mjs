import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    await page.goto('./demo/drawer.html');
    // every drawer has upgraded, and the page's buttons are ready
    await expect.poll(() => page.locator('tm-drawer').evaluateAll(els =>
        els.every(el => el.shadowRoot?.querySelector('.paper')?.parentElement?.matches('.dialog, .dock') && 'open' in el))).toBe(true);
    await expect(page.locator('#permanent .dock > .paper')).toBeVisible();
    await expect(page.locator('#open-bottom button')).toBeVisible();
    await page.locator('tm-drawer').evaluateAll(els => {
        window.closes = [];
        for (const el of els) el.addEventListener('close', e => window.closes.push(`${el.id} ${e.bubbles}`));
    });
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

const paperBox = async (page, id) => {
    const box = await page.locator(`#${id} .paper`).boundingBox();
    return box && [box.x, box.y, box.width, box.height].map(Math.round);
};
const closes = page => page.evaluate(() => window.closes);
/** The deepest focused element, through shadow roots. */
const focused = page => page.evaluate(() => {
    let el = document.activeElement;
    let button;
    while (el?.shadowRoot?.activeElement) {
        if (el.localName === 'tm-button') button = el;
        el = el.shadowRoot.activeElement;
    }
    return button?.id ?? el?.textContent.trim();
});
const isModalOpen = (page, id) => page.locator(`#${id}`).evaluate(el => el.shadowRoot.querySelector('dialog').matches(':modal'));

test('temporary: a modal dialog, named, with the page behind inert, at MUI\'s place and size', async ({ page }) => {
    await expect(page.locator('#drawer-left .paper')).toBeHidden();
    await page.locator('#open-left').click();
    await expect(page.locator('#drawer-left')).toHaveAttribute('open', '');
    await expect.poll(() => isModalOpen(page, 'drawer-left')).toBe(true);
    await expect(page.getByRole('dialog', { name: 'Mail folders' })).toBeVisible();
    // the browser moves the focus in, and the page behind is inert
    expect(await focused(page)).toBe('Inbox');
    await expect.poll(() => paperBox(page, 'drawer-left')).toEqual([0, 0, 250, 720]);
    expect(await page.evaluate(() => document.elementFromPoint(600, 300).localName)).toBe('tm-drawer');
    // MUI: elevation 16, and the backdrop
    expect(await page.locator('#drawer-left .paper').evaluate(el => getComputedStyle(el).boxShadow))
        .toContain('rgba(0, 0, 0, 0.2) 0px 8px 10px -5px');
    await expect.poll(() => page.locator('#drawer-left dialog').evaluate(el => getComputedStyle(el, '::backdrop').backgroundColor))
        .toBe('rgba(0, 0, 0, 0.5)');
    // Tab stays inside (the browser's focus trap for modal dialogs)
    for (let i = 0; i < 8; i++) await page.keyboard.press('Tab');
    expect(['Inbox', 'Starred', 'Send email', 'Drafts', 'All mail', 'Trash', 'Spam']).toContain(await focused(page));
});

test('the anchors', async ({ page }) => {
    for (const [anchor, box] of [['right', [1030, 0, 250, 720]], ['top', [0, 0, 1280, 313]], ['bottom', [0, 407, 1280, 313]]]) {
        await page.locator(`#open-${anchor}`).click();
        await expect.poll(() => paperBox(page, `drawer-${anchor}`)).toEqual(box);
        await page.keyboard.press('Escape');
        await expect(page.locator(`#drawer-${anchor} .paper`)).toBeHidden();
    }
});

test('Escape and a click outside close it, fire close, and give the focus back', async ({ page }) => {
    await page.locator('#open-left').click();
    await expect(page.locator('#drawer-left .paper')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#drawer-left')).not.toHaveAttribute('open');
    await expect.poll(() => closes(page)).toEqual(['drawer-left false']);
    await expect(page.locator('#close-log')).toHaveText('Closed left');
    expect(await focused(page)).toBe('open-left');

    await page.locator('#open-right').click();
    await expect.poll(() => paperBox(page, 'drawer-right')).toEqual([1030, 0, 250, 720]);
    // a click inside doesn't close it
    await page.locator('#drawer-right .paper').click({ position: { x: 125, y: 600 } });
    await page.waitForTimeout(100);
    await expect(page.locator('#drawer-right')).toHaveAttribute('open', '');
    await page.mouse.click(300, 300);
    await expect(page.locator('#drawer-right')).not.toHaveAttribute('open');
    await expect.poll(() => closes(page)).toEqual(['drawer-left false', 'drawer-right false']);
});

test('the page opens and closes it with the property or the attribute; that fires no close', async ({ page }) => {
    await page.locator('#drawer-top').evaluate(el => { el.open = true; });
    await expect(page.locator('#drawer-top')).toHaveAttribute('open', '');
    await expect.poll(() => isModalOpen(page, 'drawer-top')).toBe(true);
    await page.locator('#drawer-top').evaluate(el => { el.open = false; });
    await expect.poll(() => isModalOpen(page, 'drawer-top')).toBe(false);
    await page.locator('#drawer-top').evaluate(el => el.setAttribute('open', ''));
    await expect.poll(() => isModalOpen(page, 'drawer-top')).toBe(true);
    await expect.poll(() => page.locator('#drawer-top').evaluate(el => el.open)).toBe(true);
    // MUI's demo: choosing an item closes it (page code)
    await page.locator('#drawer-top').getByRole('button', { name: 'Drafts' }).click();
    await expect.poll(() => isModalOpen(page, 'drawer-top')).toBe(false);
    await page.waitForTimeout(100);
    expect(await closes(page)).toEqual([]);
});

test('reopened before the dialog\'s close event comes, it stays open', async ({ page }) => {
    await page.locator('#open-left').click();
    await expect.poll(() => isModalOpen(page, 'drawer-left')).toBe(true);
    // The page closes it, and opens it again as soon as the dialog has closed:
    // in a microtask, so the dialog's close event (a task) comes after.
    await page.locator('#drawer-left').evaluate(el => new Promise(resolve => {
        const dialog = el.shadowRoot.querySelector('dialog');
        new MutationObserver((_, observer) => {
            if (dialog.open) return;
            observer.disconnect();
            el.open = true;
            dialog.addEventListener('close', () => setTimeout(resolve, 100), { once: true });
        }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
        el.open = false;
    }));
    await expect.poll(() => isModalOpen(page, 'drawer-left')).toBe(true);
    await page.waitForTimeout(200);
    expect(await page.locator('#drawer-left').evaluate(el => el.open)).toBe(true);
    expect(await isModalOpen(page, 'drawer-left')).toBe(true);
    expect(await closes(page)).toEqual([]);
});

test('MUI\'s slide: in over 225ms, easing out; out over 195ms, sharp; the dialog stays until it\'s out', async ({ page }) => {
    const dialog = page.locator('#drawer-left dialog');
    await page.locator('#open-left').click();
    await expect.poll(() => isModalOpen(page, 'drawer-left')).toBe(true);
    const enter = await dialog.evaluate(el => getComputedStyle(el).transition);
    expect(enter).toContain('translate 0.225s cubic-bezier(0, 0, 0.2, 1)');
    await expect.poll(() => paperBox(page, 'drawer-left')).toEqual([0, 0, 250, 720]);
    await page.keyboard.press('Escape');
    // closed, but still shown while it slides out
    const during = await dialog.evaluate(el => [el.open, getComputedStyle(el).transition, getComputedStyle(el).display,
        el.getAnimations().map(a => a.transitionProperty).sort().join()]);
    expect(during[0]).toBe(false);
    expect(during[1]).toContain('translate 0.195s cubic-bezier(0.4, 0, 0.6, 1)');
    expect(during[3]).toContain('translate');
    await expect(page.locator('#drawer-left .paper')).toBeHidden();
});

test('persistent: docked, not a dialog, slides in and out, and the page stays usable', async ({ page }) => {
    const box = () => paperBox(page, 'persistent');
    await expect(page.locator('#persistent .paper')).toBeHidden();
    await expect(page.locator('#persistent-frame')).toMatchAriaSnapshot(`
        - button "Toggle drawer"
        - paragraph
    `);
    await page.locator('#toggle-persistent').click();
    await expect(page.locator('#persistent')).toHaveAttribute('open', '');
    await expect(page.locator('#persistent .paper')).toBeVisible();
    const frame = await page.locator('#persistent-frame').boundingBox();
    await expect.poll(box).toEqual([frame.x + 1, frame.y + 1, 240, 360].map(Math.round));
    expect(await page.locator('#persistent .paper').evaluate(el => getComputedStyle(el).borderRightWidth)).toBe('1px');
    // a navigation landmark, no dialog; the page isn't inert
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('#persistent-frame').getByRole('navigation', { name: 'Mail folders, persistent' })).toBeVisible();
    // the content moved over (page CSS keyed off [open])
    await expect.poll(() => page.locator('#persistent-frame > .content').evaluate(el => getComputedStyle(el).marginLeft)).toBe('240px');
    await page.locator('#toggle-persistent').click();
    await expect(page.locator('#persistent')).not.toHaveAttribute('open');
    await expect(page.locator('#persistent .paper')).toBeHidden();
    expect(await closes(page)).toEqual([]);
});

test('permanent: always there, whatever open says', async ({ page }) => {
    const frame = await page.locator('#permanent').evaluate(el => el.parentElement.getBoundingClientRect().toJSON());
    expect(await paperBox(page, 'permanent')).toEqual([frame.x + 1, frame.y + 1, 240, 360].map(Math.round));
    await page.locator('#permanent').evaluate(el => { el.open = true; el.open = false; });
    await page.waitForTimeout(100);
    await expect(page.locator('#permanent .paper')).toBeVisible();
    expect(await page.locator('#permanent dialog').evaluate(el => el.open)).toBe(false);
    // its host keeps its room in the row
    expect((await page.locator('#permanent').boundingBox()).width).toBe(240);
});

test('changing the variant while open moves the paper, and keeps it open', async ({ page }) => {
    await page.locator('#open-left').click();
    await expect.poll(() => isModalOpen(page, 'drawer-left')).toBe(true);
    await page.locator('#drawer-left').evaluate(el => { el.variant = 'persistent'; });
    await expect(page.locator('#drawer-left')).toHaveAttribute('variant', 'persistent');
    await expect.poll(() => isModalOpen(page, 'drawer-left')).toBe(false);
    await expect(page.locator('#drawer-left .dock > .paper')).toBeVisible();
    await page.waitForTimeout(100);
    await expect(page.locator('#drawer-left')).toHaveAttribute('open', '');
    await page.locator('#drawer-left').evaluate(el => { el.variant = 'temporary'; });
    await expect.poll(() => isModalOpen(page, 'drawer-left')).toBe(true);
    await expect(page.locator('#drawer-left dialog > .paper')).toBeVisible();
    expect(await closes(page)).toEqual([]);
});

test('open in the HTML: opens when it upgrades; hide-backdrop', async ({ page }) => {
    await page.evaluate(() => document.body.insertAdjacentHTML('beforeend',
        '<tm-drawer id=late open hide-backdrop anchor=right aria-label=Late><p>Hello</p></tm-drawer>'));
    await expect.poll(() => isModalOpen(page, 'late')).toBe(true);
    await expect(page.getByRole('dialog', { name: 'Late' })).toBeVisible();
    await expect.poll(() => page.locator('#late dialog').evaluate(el => getComputedStyle(el, '::backdrop').backgroundColor))
        .toBe('rgba(0, 0, 0, 0)');
    expect(await page.locator('#late').evaluate(el => el.hideBackdrop)).toBe(true);
});

test('without script: invoker commands open, close and toggle it', async ({ page }) => {
    const opener = page.getByRole('button', { name: 'Open drawer' });
    await opener.click();
    await expect.poll(() => isModalOpen(page, 'drawer-commands')).toBe(true);
    await expect(page.locator('#drawer-commands')).toHaveAttribute('open', '');
    // the close button inside, with the keyboard
    await page.locator('#drawer-commands').getByRole('button', { name: 'Close' }).focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => isModalOpen(page, 'drawer-commands')).toBe(false);
    await expect(page.locator('#drawer-commands')).not.toHaveAttribute('open');
    // the focus goes back to the button that opened it
    await expect(opener).toBeFocused();
    // closing by command is the page's choice, like setting open: no close event
    expect(await closes(page)).toEqual([]);

    // --toggle, and an unknown command does nothing
    await page.evaluate(() => document.body.insertAdjacentHTML('afterbegin',
        '<button id=toggle commandfor=persistent command=--toggle>T</button><button id=bogus commandfor=persistent command=--nope>N</button>'));
    await page.locator('#toggle').click();
    await expect(page.locator('#persistent')).toHaveAttribute('open', '');
    await page.locator('#bogus').click();
    await page.waitForTimeout(100);
    await expect(page.locator('#persistent')).toHaveAttribute('open', '');
    await page.locator('#toggle').click();
    await expect(page.locator('#persistent')).not.toHaveAttribute('open');
});
