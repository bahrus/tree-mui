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
