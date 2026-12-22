# SSR For Card

## Bruce's Ask

How do you envision SSR for a read only component like card would work?  Are we just doubling the payload by supporting something like this?  Can we reuse anything?


## Claude's Response I

### Short answers

1. **Card is already server-rendered.**  Everything it shows is light DOM: the title, the text, the image, the buttons, in slots.  The server sends it once, and it's readable, crawlable and accessible before any JavaScript.
2. **What's missing before JavaScript is only the look.**  There's no shadow root yet, so there's no Paper, no padding, no header layout.
3. **So no stand-ins, and no doubling.**  text-field and checkbox need stand-ins because they hold state (a typed value, a checked box) that must carry over.  Card holds none.  There is nothing to soak up.
4. **What I'd add is one small CSS file per component**, included once per page, that styles the light DOM until the element is defined.  It reuses last round's include setup.

### What it looks like today, before JavaScript

I held back imp-h and el-maker on demo/card.html and took a screenshot.  The text is all there, in order, but:

- no card boxes, shadows or padding;
- the header's avatar, title and action aren't side by side;
- **the icon buttons' SVGs fill the width** (a heart 300px tall).  That one comes from tm-icon-button, not tm-card.

Then everything jumps when the elements are defined.  That's the problem to solve: the flash of unstyled content and the layout shift, not missing content.

### The options

| | What the server sends | Extra payload | Before JavaScript | Catches |
|---|---|---|---|---|
| **A. Nothing** | The light DOM, as now | None | Unstyled, then a jump | Fine below the fold |
| **B. Pre-upgrade CSS** (my pick) | The light DOM, plus `card/before-defined.css` included once | ~1 to 2 KB per page, none per card | Close to the real card | Not pixel-perfect everywhere.  See "The details" below. |
| **C. Declarative shadow DOM in every card** | Each `<tm-card>` with its own `<template shadowrootmode>` | The template (6.5 KB, mostly CSS) per card | Exactly the real card | See below |

About C, since it's the "real" SSR:

1. **The doubling is real in bytes, but mostly not on the wire.**  Ten identical templates compress very well (gzip and brotli turn repeats into back-references).  What remains is parsing a style block per card.  I believe Chrome shares the parsed result of identical inline styles, but I haven't measured it.
2. **The empty sections need script.**  Card hides a section with nothing slotted (no media, no actions) by marking it `empty` from el-maker.  `:has-slotted` would do it in CSS, but Chrome doesn't support it yet.  So the declarative version would show empty paddings, then shift when the script marks them.  Unless the server marks them itself, which means server-side templating.
3. **templateMaker already has a branch for an instance with its own declarative shadow root.**  I haven't tested it with card.  It would need a test that the content isn't added twice.
4. **The server would need to know each component's template** and inline it.  That's a build or SSR step this repo doesn't have.

C is worth it for a card at the top of the page that must not shift at all.  For the general case, B gets most of the benefit for almost no cost.

### What B would look like

```css
/* card/before-defined.css: until tm-card is defined */
tm-card:not(:defined):not(:has(> script[type=cede])) {
    display: grid;
    grid-template-columns: auto 1fr auto;
    grid-template-areas:
        "avatar  title   action"
        "avatar  sub     action"
        "media   media   media"
        "content content content"
        "actions actions actions";
    overflow: hidden;
    background: var(--mui-palette-background-paper, #fff);
    border-radius: var(--mui-shape-borderRadius, 4px);
    box-shadow: var(--mui-shadows-1, …);
}
tm-card:not(:defined) > [slot=avatar] { grid-area: avatar; margin: 16px 16px 16px 16px; }
tm-card:not(:defined) > [slot=title] { grid-area: title; … }
/* subheader, header-action, media, the default slot, actions */
```

1. **The slot attributes are the hooks.**  The light DOM already says where each child goes (`slot=title`, `slot=media`, …).  A grid on the host with named areas puts each child in its place, whatever its order in the markup.
2. **The first instance needs an exception.**  imp-h gives it its shadow root before it's defined.  From then on, the light DOM rules would fight the shadow DOM, since page CSS beats `::slotted`.  imp-h changes the precede script's type to `cede` when it attaches the shadow root, so `:not(:has(> script[type=cede]))` turns the rules off for it.
3. **Reuse:**
   - **The include setup** from last round: the page includes `card/before-defined.css` in its `<style>`, as it does `stand-in.css`.
   - **The colors and measurements come from the same MUI variables** as root.html, as in the stand-in files.
   - **The test pattern** from text-field-ssr and checkbox-ssr: hold back the scripts, measure the boxes, release, and compare.
   - **Nested components need their own file.**  A card page would also include button, icon-button and avatar's `before-defined.css`.  The icon button's is the most needed: just sizing its SVG to 24px fixes the worst of the screenshot.
4. **It also helps pages that don't think of themselves as SSR.**  Any page with tm-card in its HTML gets a better first paint, not only SSR demos.

### The details

1. **The default slot (CardContent) is a set of loose children**, not one element.  The grid can place them in one area only if the author wraps them, or with `grid-column: 1 / -1` on every child that has no slot.  I'd go with the second.
2. **Empty areas take no room in a grid** (an `auto` row with nothing in it is zero), so the empty-section problem from option C goes away here.
3. **`disable-spacing`, `raised`, `square`, `variant=outlined`** are attributes, so the CSS can follow them.
4. **Not pixel-perfect everywhere:** MUI's header typography lives in the slotted elements' own classes on the demo, and the actions' 8px gaps need care.  The test would tell us how close it gets.

### Proposal

1. `card/before-defined.css`, `icon-button/before-defined.css` (the SVG size, the round box), and maybe `button` and `avatar`.
2. A demo/card-ssr.html that includes them, with demo/card.html left as is.
3. A test: hold back the scripts, compare each card's box before and after, and allow a small tolerance where the typography differs.
4. The naming: `before-defined.css` for components with no state, `stand-in.css` for those with stand-ins.  Or one name for both?  Your call.

Shall I go ahead with B?

## Bruce's Response I

Yes, please proceed with B.

## Claude's Implementation Notes I

Done.  Before any element is defined, every card, and every part of every card, is at the same pixel as after.  The test checks that.

### What I added or changed

| File | What |
|---|---|
| [card/before-defined.css](../card/before-defined.css) | **New.**  Lays out tm-card's light DOM like the real card. |
| [button/before-defined.css](../button/before-defined.css) | **New.**  tm-button: text, outlined, contained, three sizes, colors. |
| [icon-button/before-defined.css](../icon-button/before-defined.css) | **New.**  tm-icon-button: the SVG at 24px in its round box, sizes, colors, edge. |
| [demo/card-ssr.html](../demo/card-ssr.html) | **New.**  The card demo, plus the three includes.  demo/card.html is unchanged, for comparison. |
| [tests/card-ssr.spec.mjs](../tests/card-ssr.spec.mjs) | **New.**  2 tests. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | An axe scan of the new demo. |
| [docs/SSR.md](../docs/SSR.md) | A new section, "Components with no state", and a known limitation. |
| README.md | The card row's server rendering column, and the demo URL. |

### How the card CSS works

1. **The selector:** `tm-card:not(:defined):not(:has(> script[type=cede]))`.  It turns itself off when the element is defined.  It's also off for the first card once imp-h has given it its shadow root, since imp-h then changes its precede script's type to `cede`.
2. **A grid, with `order`.**  Each part goes by its slot attribute, whatever the markup's order: title, subheader, media, content, actions.
3. **Every part spans the whole width, in its own row.  The columns are only for the actions**, side by side.
4. **My first try was a wrapping flex row.**  The layout matched, but a card with no width set came out too wide: 291px instead of 275, 345 instead of 316.  Chrome sizes a wrapping flex row by adding up all its items' widths.  The grid gives the widest part, as the real card does.
5. **The header's avatar and action are positioned** beside the title and subheader.  Those keep room for them in their margins (72px, 48px).
6. **The content's padding is the host's `::before` and `::after`**, as grid items.  So the children's own margins are left alone.  Grid items' margins don't collapse, as inside the real card's padded sections.
7. **Empty sections take no room by themselves.**  That's the part the real card needs script for.
8. **Colors and measurements come from root.html**, with the same MUI variables.  The themed card matches too.

### The payload

| File | As written | Without comments |
|---|---|---|
| card | 5.3 KB | 2.6 KB |
| button | 2.3 KB | 1.6 KB |
| icon-button | 1.7 KB | 1.1 KB |

Once per page, and nothing per card.  That's more than the 1 to 2 KB I estimated for card.  The comments are sent too, since the include copies the file as is.  A build step could strip them.  Gzipped, the three are about 2 KB.

### Checks

| Check | Result |
|---|---|
| card-ssr.spec.mjs | 2/2 |
| `--repeat-each 25 --workers 8` | 50/50 |
| card, button, icon-button specs (the elements are unchanged) | 50/50 |
| a11y, card-ssr | No violations |
| Full suite | 232/232 |

The tests cover:

1. **Before any script:**
   - nothing is defined, and nothing has a shadow root;
   - the cards have their paper, radius and border;
   - the icon is 24px;
   - the button text is uppercase;
   - the image is visible and named.
2. **After definition:** every card's box, and each of its children's, compared exactly with before.
3. **The in-between state** (imp-h has run, tm-card isn't defined yet): the first card has its shadow root and the rules have let go of it, while the others still use them.

**One test detail:** the test waits for the Roboto stylesheet's font faces before `document.fonts.load()`.  Until they exist, it resolves at once, and the button text measured 7px wide.

### Known limitations

1. **The first card can still move once.**  imp-h gives it its shadow root before el-maker's config arrives, and until then its empty sections aren't hidden.  On the demo, the first card is 32px taller for the time of one request.  That happens today on every page using imp-h, with or without these files.  It's in docs/SSR.md.  A fix would mean the first instance waits for el-maker before attaching, or a card placed below the fold.
2. **It assumes MUI's sizes for what CSS can't measure:**
   - a 40px avatar;
   - a 40px icon button as the header action;
   - with an avatar, title and subheader on one line each.

   The real card centers the avatar against the text.  Here it's placed at the top.  That's the same when the text is two lines, as in MUI's demos.
3. **Up to six actions in a row.**  A seventh starts a new row.
4. **The button file doesn't cover** start and end icons, loading, or full width.
5. **The naming question:** I kept `before-defined.css` for components with no state and `stand-in.css` for those with stand-ins.  They do different jobs.


## Bruce's Response II

Can you find a way to delete the styles as they become no longer needed, as the web component upgrades?

## Claude's Implementation Notes II

Yes.  be-gone already does it: `be-gone-when-defined` waits for `customElements.whenDefined()` on each listed tag, then removes the element it's on.  It works on a `<style>` in `<head>`, too.

### What I changed

1. **[demo/card-ssr.html](../demo/card-ssr.html):** one `<style>` per component, each removed when its own element is defined:
   ```html
   <style be-gone-when-defined=tm-card>
       <!-- #include virtual="/card/before-defined.css" -->
   </style>
   <style be-gone-when-defined=tm-button>
       <!-- #include virtual="/button/before-defined.css" -->
   </style>
   <style be-gone-when-defined=tm-icon-button>
       <!-- #include virtual="/icon-button/before-defined.css" -->
   </style>
   ```
   And be-hive registers be-gone: `<script type=emc src="be-gone/emc.json">`.
2. **[tests/card-ssr.spec.mjs](../tests/card-ssr.spec.mjs):**
   - after the handoff, no `style[be-gone-when-defined]` is left, and still no layout shift;
   - in the in-between state (tm-button defined, tm-card not yet), tm-button's style is gone, tm-card's is still there, and goes once tm-card is defined.
3. **[docs/SSR.md](../docs/SSR.md):** the "Components with no state" section shows the pattern.

### Why it's safe

The rules already stop matching once the element is defined (`:not(:defined)`).  So removing them changes nothing on screen.  It only leaves the page less CSS to match.  If be-hive doesn't load, or loads late, the styles stay and do no harm.

### Checks

| Check | Result |
|---|---|
| card-ssr.spec.mjs | 2/2 |
| `--repeat-each 25 --workers 8` | 50/50 |
| Full suite | 232/232 |

### The stand-in pages (your call)

I left text-field-ssr and checkbox-ssr as they are.  Their CSS can't go when the element is defined: soak-up absorbs the stand-ins a moment later.  Removing the styles then would show the unstyled stand-ins next to the real elements.  Their styles are needed until the stand-ins are gone.

`be-gone-when-missing` can't watch for that from a `<style>`: it looks inside the element it's on.  But there's a simple way: **put the `<style>` inside the stand-ins' wrapper**, `<div be-gone-when-missing=div style="display:contents">`.  be-gone already removes the wrapper when the last stand-in is gone, so the style would go with it, at exactly the right moment.  A `<style>` isn't a `div`, so it doesn't keep the wrapper alive.

The cost: the shared `ssr/stand-ins.css` would be included once per scope, not once per page.  Shall I do it?
