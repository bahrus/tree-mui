import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * tm-dialog is a stylesheet (dialog/dialog.css), a class on a native <dialog>,
 * with its parts as classes: these check MUI's Dialog styles, and that the
 * dialog's own behavior comes through.  The buttons inside are tm-buttons,
 * closing it from a <form method=dialog>.
 */

test.beforeEach(async ({ page }) => {
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    await page.goto('./demo/dialog.html');
    // the elements inside the dialogs are defined
    await expect(page.locator('#agree button')).toBeAttached();
    await expect(page.locator('#email input')).toBeAttached();
    await expect(page.locator('#full-close button')).toBeAttached();
});

test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
});

/** The transitions running on a dialog and on its backdrop: [property, duration, pseudo]. */
const transitions = (page, id) => page.locator(`#${id}`).evaluate(e => document.getAnimations()
    .filter(a => a.effect.target === e && a.transitionProperty !== 'display' && a.transitionProperty !== 'overlay')
    .map(a => [a.transitionProperty, a.effect.getTiming().duration, a.effect.pseudoElement ?? '']));

async function open(page, button, id) {
    await page.locator(`#${button}`).click();
    await expect(page.locator(`#${id}`)).toBeVisible();
    await expect(page.locator(`#${id}`)).toHaveCSS('opacity', '1');
}

test('alert: a named, described modal dialog in MUI\'s Paper', async ({ page }) => {
    await open(page, 'alert-button', 'alert');
    const dialog = page.getByRole('dialog', { name: 'Use Google\'s location service?' });
    await expect(dialog).toHaveAccessibleDescription(/Let Google help apps determine location/);
    expect(await dialog.evaluate(e => [e.localName, e.matches(':modal')])).toEqual(['dialog', true]);
    await expect(dialog).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(dialog).toHaveCSS('border-radius', '4px');
    await expect(dialog).toHaveCSS('padding', '0px');
    await expect(dialog).toHaveCSS('box-shadow', 'rgba(0, 0, 0, 0.2) 0px 11px 15px -7px, rgba(0, 0, 0, 0.14) 0px 24px 38px 3px, rgba(0, 0, 0, 0.12) 0px 9px 46px 8px');
    await expect(dialog).toHaveCSS('display', 'flex');
    await expect(dialog).toHaveCSS('flex-direction', 'column');
    // maxWidth sm: 600px at most, in the middle
    const box = await dialog.boundingBox();
    expect(box.width).toBeLessThanOrEqual(600);
    const vp = page.viewportSize();
    expect(Math.abs(box.x + box.width / 2 - vp.width / 2)).toBeLessThan(1);
    expect(Math.abs(box.y + box.height / 2 - vp.height / 2)).toBeLessThan(1);
    // backdrop
    await expect.poll(() => dialog.evaluate(e => getComputedStyle(e, '::backdrop').backgroundColor)).toBe('rgba(0, 0, 0, 0.5)');
});

test('the parts: title, content, content text and actions', async ({ page }) => {
    await open(page, 'alert-button', 'alert');
    const title = page.locator('#alert-title');
    await expect(title).toHaveCSS('padding', '16px 24px');
    await expect(title).toHaveCSS('margin', '0px');
    await expect(title).toHaveCSS('font-size', '20px');
    await expect(title).toHaveCSS('font-weight', '500');
    await expect(title).toHaveCSS('line-height', '32px');
    // content right after the title: no top padding
    const content = page.locator('#alert .tm-dialog-content');
    await expect(content).toHaveCSS('padding', '0px 24px 20px');
    await expect(content).toHaveCSS('overflow-y', 'auto');
    const text = page.locator('#alert-text');
    await expect(text).toHaveCSS('color', 'rgba(0, 0, 0, 0.6)');
    await expect(text).toHaveCSS('font-size', '16px');
    await expect(text).toHaveCSS('margin', '0px');
    const actions = page.locator('#alert-actions');
    await expect(actions).toHaveCSS('display', 'flex');
    // (justify-content: Chrome reports flex-end as "flow-end": the positions below check it)
    await expect(actions).toHaveCSS('padding', '8px');
    await expect(page.locator('#disagree')).toHaveCSS('margin-left', '0px');
    await expect(page.locator('#agree')).toHaveCSS('margin-left', '8px');
    // the actions sit at the paper's end, in one row
    const [paper, agree, disagree] = [await page.locator('#alert').boundingBox(), await page.locator('#agree').boundingBox(), await page.locator('#disagree').boundingBox()];
    expect(Math.round(agree.x + agree.width)).toBe(Math.round(paper.x + paper.width - 8));
    expect(Math.round(agree.y)).toBe(Math.round(disagree.y));
});

test('closing: a tm-button in a form method=dialog, Escape, a click outside; focus goes back', async ({ page }) => {
    const opener = page.locator('#alert-button');
    const dialog = page.locator('#alert');
    await open(page, 'alert-button', 'alert');
    await page.locator('#agree').click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('#alert-result')).toHaveText('Closed');
    await expect(opener).toBeFocused();

    await open(page, 'alert-button', 'alert');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();

    await open(page, 'alert-button', 'alert');
    await page.locator('#alert-text').click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(dialog).toBeHidden();
});

test('focus: the browser moves it to the first focusable thing inside, and traps it there', async ({ page }) => {
    await open(page, 'alert-button', 'alert');
    expect(await page.evaluate(() => document.activeElement.id)).toBe('disagree');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement.id)).toBe('agree');
    // the page behind is inert: a click there lands on the dialog's backdrop
    expect(await page.evaluate(() => { const r = document.getElementById('form-button').getBoundingClientRect(); return document.elementFromPoint(r.x + 5, r.y + 5)?.id; })).toBe('alert');
});

test('Fade: in over 225ms and out over 195ms, with the backdrop; the page\'s scroll locked', async ({ page }) => {
    await page.locator('#alert-button').click();
    expect(await transitions(page, 'alert')).toEqual(expect.arrayContaining([
        ['opacity', 225, ''], ['background-color', 225, '::backdrop'],
    ]));
    await expect(page.locator('#alert')).toHaveCSS('opacity', '1');
    await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
    await page.keyboard.press('Escape');
    expect(await transitions(page, 'alert')).toEqual(expect.arrayContaining([
        ['opacity', 195, ''], ['background-color', 195, '::backdrop'],
    ]));
    // still there while it fades out
    expect(await page.locator('#alert').evaluate(e => getComputedStyle(e).display)).toBe('flex');
    await expect(page.locator('#alert')).toBeHidden();
    await expect(page.locator('html')).toHaveCSS('overflow', 'visible');
});

test('reduced motion: no fade', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('#alert-button').click();
    expect(await transitions(page, 'alert')).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.locator('#alert')).toBeHidden();
});

test('form dialog: the form wraps the parts and lays out as if it weren\'t there', async ({ page }) => {
    await open(page, 'form-button', 'subscribe');
    const form = page.locator('#subscribe > form');
    await expect(form).toHaveCSS('display', 'contents');
    await expect(page.locator('#subscribe-title')).toHaveCSS('padding', '16px 24px');
    const [paper, submit] = [await page.locator('#subscribe').boundingBox(), await page.locator('#subscribe-submit').boundingBox()];
    expect(Math.round(submit.x + submit.width)).toBe(Math.round(paper.x + paper.width - 8));
    // the browser focused the text field's input
    await expect(page.locator('#email input')).toBeFocused();
    await page.keyboard.type('a@b.c');
    await page.locator('#subscribe-submit').click();
    await expect(page.locator('#subscribe')).toBeHidden();
    await expect(page.locator('#form-button')).toBeFocused();
});

test('sizes: data-max-width and data-full-width', async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 800 });
    const width = async () => {
        await open(page, 'sizes-button', 'sized');
        const w = (await page.locator('#sized').boundingBox()).width;
        await page.keyboard.press('Escape');
        await expect(page.locator('#sized')).toBeHidden();
        return Math.round(w);
    };
    // fullWidth: as wide as the max width
    expect(await width()).toBe(600);
    await page.locator('#max-width-select').selectOption('xs');
    expect(await width()).toBe(444);
    await page.locator('#max-width-select').selectOption('md');
    expect(await width()).toBe(900);
    await page.locator('#max-width-select').selectOption('lg');
    expect(await width()).toBe(1200);
    await page.locator('#max-width-select').selectOption('xl');
    expect(await width()).toBe(1400 - 64);
    await page.locator('#max-width-select').selectOption('false');
    expect(await width()).toBe(1400 - 64);
    // not fullWidth: as wide as its content
    await page.locator('#max-width-select').selectOption('md');
    await page.locator('#full-width-check').uncheck();
    expect(await width()).toBeLessThan(600);
    // a narrow viewport: 32px on each side at most
    await page.locator('#full-width-check').check();
    await page.setViewportSize({ width: 500, height: 800 });
    expect(await width()).toBe(500 - 64);
});

test('full screen: the whole viewport, square; the app bar\'s close button closes it', async ({ page }) => {
    await open(page, 'full-screen-button', 'full');
    const vp = page.viewportSize();
    expect(await page.locator('#full').boundingBox()).toEqual({ x: 0, y: 0, width: vp.width, height: vp.height });
    await expect(page.locator('#full')).toHaveCSS('border-radius', '0px');
    await expect(page.getByRole('dialog', { name: 'Sound' })).toBeVisible();
    await page.locator('#full-close').click();
    await expect(page.locator('#full')).toBeHidden();
});

test('responsive full screen: data-full-screen=md, below 900px only', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await open(page, 'responsive-button', 'responsive-dialog');
    expect((await page.locator('#responsive-dialog').boundingBox()).width).toBeLessThanOrEqual(600);
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 899, height: 700 });
    await open(page, 'responsive-button', 'responsive-dialog');
    expect(await page.locator('#responsive-dialog').boundingBox()).toEqual({ x: 0, y: 0, width: 899, height: 700 });
});

test('scroll=paper: the content scrolls between dividers; title and actions stay', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await open(page, 'scroll-button', 'long');
    const [dialog, content] = [page.locator('#long'), page.locator('#long-content')];
    // 32px from the top and bottom
    const box = await dialog.boundingBox();
    expect(Math.round(box.height)).toBe(700 - 64);
    await expect(content).toHaveCSS('padding', '16px 24px');
    await expect(content).toHaveCSS('border-top', '1px solid rgba(0, 0, 0, 0.12)');
    await expect(content).toHaveCSS('border-bottom', '1px solid rgba(0, 0, 0, 0.12)');
    expect(await content.evaluate(e => e.scrollHeight > e.clientHeight)).toBe(true);
    expect(await dialog.evaluate(e => e.scrollHeight <= e.clientHeight)).toBe(true);
    const actions = await page.locator('#long .tm-dialog-actions').boundingBox();
    expect(Math.round(actions.y + actions.height)).toBe(Math.round(box.y + box.height));
});

test('the theme reaches in', async ({ page }) => {
    await page.locator('#alert').evaluate(e => {
        e.style.setProperty('--mui-palette-background-paper', 'rgb(18, 18, 18)');
        e.style.setProperty('--mui-palette-text-secondary', 'rgb(200, 200, 200)');
    });
    await open(page, 'alert-button', 'alert');
    await expect(page.locator('#alert')).toHaveCSS('background-color', 'rgb(18, 18, 18)');
    await expect(page.locator('#alert-text')).toHaveCSS('color', 'rgb(200, 200, 200)');
});

test('no accessibility violations with dialogs open', async ({ page }) => {
    for (const [button, id] of [['alert-button', 'alert'], ['form-button', 'subscribe'], ['scroll-button', 'long']]) {
        await open(page, button, id);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(v => `${id}: ${v.id}: ${v.nodes.map(n => n.target).join(' ')}`)).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(page.locator(`#${id}`)).toBeHidden();
    }
});
