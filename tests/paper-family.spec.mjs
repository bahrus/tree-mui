import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, statSync } from 'fs';
import { join, relative } from 'path';
import { fileURLToPath } from 'url';
import { shadow } from '../paper/build.mjs';

/**
 * Components that are a Paper in MUI, or use MUI's shadows, keep their own
 * copy of each shadow as the fallback of var(--mui-shadows-N, ...), so each
 * one works without a MUI theme.  These check that the copies match MUI's
 * value (paper/build.mjs), and that the Paper ones lighten in a dark theme
 * (--mui-overlays-N) as MUI's do.
 */

const root = fileURLToPath(new URL('..', import.meta.url));
// the generator is the source, not a copy
const generator = join(root, 'paper', 'build.mjs');
const skip = new Set(['node_modules', 'demo', 'tests', 'test-results', 'Chats', 'docs', '.git']);

function* sources(dir) {
    for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) {
            if (!skip.has(name)) yield* sources(path);
        } else if (/\.(html|css|mjs)$/.test(name) && path !== generator) yield path;
    }
}

/** Every var(--mui-shadows-N, fallback) in the text, with nested parentheses. */
function* fallbacks(text) {
    const start = /var\(--mui-shadows-(\d+)\s*,\s*/g;
    let m;
    while ((m = start.exec(text))) {
        let depth = 1, i = start.lastIndex;
        for (; i < text.length && depth; i++) {
            if (text[i] === '(') depth++;
            else if (text[i] === ')') depth--;
        }
        yield { n: Number(m[1]), value: text.slice(start.lastIndex, i - 1) };
    }
}

const normal = s => s.replace(/\s*,\s*/g, ',').replace(/\s+/g, ' ').trim();

test('every component\'s fallback for --mui-shadows-N is MUI\'s shadow N', () => {
    const found = [];
    const wrong = [];
    for (const path of sources(root)) {
        const text = readFileSync(path, 'utf8');
        for (const { n, value } of fallbacks(text)) {
            const where = relative(root, path).replaceAll('\\', '/');
            found.push(where);
            if (normal(value) !== normal(shadow(n))) wrong.push(`${where}: --mui-shadows-${n}`);
        }
    }
    // the scan sees the components (not a vacuous pass)
    for (const c of ['card/root.html', 'accordion/root.html', 'app-bar/root.html', 'drawer/root.html',
        'dialog/dialog.css', 'menu/menu.css', 'button/root.html', 'fab/root.html', 'chip/root.html',
        'paper/paper.css']) {
        expect(found, c).toContain(c);
    }
    expect(wrong).toEqual([]);
});

/**
 * A stand-in dark theme: --mui-overlays-N is a gradient whose color names N,
 * so a computed background-image tells which elevation's overlay it is.
 */
const darken = page => page.evaluate(() => {
    for (let n = 1; n <= 24; n++) {
        document.documentElement.style.setProperty(`--mui-overlays-${n}`, `linear-gradient(rgb(${n}, ${n}, ${n}), rgb(${n}, ${n}, ${n}))`);
    }
});
const overlay = n => `linear-gradient(rgb(${n}, ${n}, ${n}), rgb(${n}, ${n}, ${n}))`;

/** The computed background-image of `part` in the shadow root of #id (or of the host). */
const bgImage = (page, id, part) => page.evaluate(({ id, part }) => {
    const host = document.getElementById(id);
    const el = part ? host.shadowRoot.querySelector(part) : host;
    return getComputedStyle(el).backgroundImage;
}, { id, part });

const ready = (page, selector) => expect.poll(() => page.locator(selector).evaluateAll(els =>
    els.every(e => e.matches(':defined') && e.shadowRoot))).toBe(true);

test.describe('in a dark theme, Paper surfaces lighten as MUI\'s do', () => {
    test.beforeEach(async ({ page }) => {
        page.errors = [];
        page.on('pageerror', e => page.errors.push(e.message));
    });
    test.afterEach(async ({ page }) => {
        expect(page.errors).toEqual([]);
    });

    test('card: elevation 1, raised 8, outlined none; no overlay in a light theme', async ({ page }) => {
        await page.goto('./demo/card.html');
        await ready(page, 'tm-card');
        expect(await bgImage(page, 'basic', '.root')).toBe('none');
        await darken(page);
        expect(await bgImage(page, 'basic', '.root')).toBe(overlay(1));
        expect(await bgImage(page, 'outlined', '.root')).toBe('none');
        await page.locator('#basic').evaluate(e => e.setAttribute('raised', ''));
        expect(await bgImage(page, 'basic', '.root')).toBe(overlay(8));
    });

    test('accordion: elevation 1, outlined none', async ({ page }) => {
        await page.goto('./demo/accordion.html');
        await ready(page, 'tm-accordion');
        expect(await bgImage(page, 'basic-1')).toBe('none');
        await darken(page);
        expect(await bgImage(page, 'basic-1')).toBe(overlay(1));
        await page.locator('#basic-1').evaluate(e => e.setAttribute('variant', 'outlined'));
        expect(await bgImage(page, 'basic-1')).toBe('none');
    });

    test('app bar: elevation 4; none when transparent or elevation 0', async ({ page }) => {
        await page.goto('./demo/app-bar.html');
        await ready(page, 'tm-app-bar');
        expect(await bgImage(page, 'basic', '.root')).toBe('none');
        await darken(page);
        expect(await bgImage(page, 'basic', '.root')).toBe(overlay(4));
        expect(await bgImage(page, 'secondary', '.root')).toBe(overlay(4));
        expect(await bgImage(page, 'transparent', '.root')).toBe('none');
        await page.locator('#basic').evaluate(e => e.setAttribute('elevation', '0'));
        expect(await bgImage(page, 'basic', '.root')).toBe('none');
    });

    test('drawer: temporary elevation 16; docked (elevation 0) none', async ({ page }) => {
        await page.goto('./demo/drawer.html');
        await ready(page, 'tm-drawer');
        await darken(page);
        expect(await bgImage(page, 'drawer-left', '.dialog > .paper')).toBe(overlay(16));
        await page.locator('#persistent').evaluate(e => e.setAttribute('open', ''));
        expect(await bgImage(page, 'persistent', '.paper')).toBe('none');
    });
});
