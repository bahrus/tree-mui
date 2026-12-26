# Paper

## Bruce's Ask

Please now add support for the MUI Paper component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### What I added

Paper has no behavior, only a look, so it follows the rule from the Modal chat: a `tm-paper` class on a native element, with MUI's props as `data-` attributes, in `@layer tm`.

```html
<div class=tm-paper data-elevation=3>…</div>
<div class=tm-paper data-variant=outlined data-square>…</div>
```

| MUI prop | Here | Default |
|---|---|---|
| `elevation` (0 to 24) | `data-elevation` | 1 |
| `variant` (elevation, outlined) | `data-variant` | elevation |
| `square` | `data-square` | rounded |
| `component` | Put the class on any element (`<section class=tm-paper>`) | `<div>` |

| File | What it does |
|---|---|
| [paper/build.mjs](../paper/build.mjs) | Generates paper.css, as grid/build.mjs does grid.css.  Holds MUI's 25 shadows, from MUI's source. |
| [paper/paper.css](../paper/paper.css) | The stylesheet (generated). |
| [demo/paper.html](../demo/paper.html) | MUI's demos: basic, variants, elevation in a light and a dark theme, corners, plus any element and a page style. |
| [tests/paper.spec.mjs](../tests/paper.spec.mjs) | 9 tests. |
| tests/a11y.spec.mjs | An axe scan of the demo. |
| package.json, README | `npm run build-paper`, a table row, the demo link, the rebuild note. |

### How it matches MUI

1. **Background, text color, corners:** `--mui-palette-background-paper`, `--mui-palette-text-primary` and `--mui-shape-borderRadius`, with MUI's light defaults as fallbacks.
2. **Shadows:** `--mui-shadows-N`, falling back to MUI's own value for N.  Why a generator: each of the 25 rules needs its own fallback, and 25 hand-copied shadows are easy to get wrong.  The 8 elevations that other components already use (1, 2, 4, 6, 8, 12, 16, 24) match what's in their files.  A test checks all 25 in the browser against the generator.
3. **Dark mode:** in a dark MUI theme, a higher surface is also lighter.  MUI does it with a white gradient over the paper (`--mui-overlays-N`), defined only in dark color schemes.  paper.css reads it, so it shows in a dark theme and not in a light one.  The demo has a dark theme section with MUI's overlay values.
4. **Outlined:** a 1px divider border, no shadow and no overlay, whatever the elevation (as in MUI).
5. **MUI's own variable names:** like MUI's Paper, the element carries `--Paper-shadow` and `--Paper-overlay`.  Code written against MUI's variables keeps working.
6. **The shadow animates** when the elevation changes (300ms, MUI's transition).

### Accessibility

Nothing to add, and nothing added.  MUI's Paper is a plain `<div>` with no role.  A page that wants a landmark puts the class on a `<section>` or `<aside>` with a name; the demo has one.  The axe scan finds no violations.

### Results

- paper tests, 5 runs each: 45 / 45 passed.
- Full suite: 411 passed, 16 skipped (the menu tests in the bundled Chromium).

### Your call

1. **Using it inside other components.**  Card, AppBar, Dialog, Menu, Alert and Accordion are all Paper in MUI, and each has its own copy of the shadows it uses.  They could read the same `--Paper-shadow` variables instead.  That's a refactor across components; worth doing, or leave each self-contained?
2. **A dark theme stylesheet.**  The demo writes the dark theme's variables by hand.  tree-mui could ship one (palette, overlays) for pages that want MUI's dark mode without MUI's JavaScript.  Separate ask?

## Bruce's Response I

What do you see as the advantages and disadvantages of using Paper inside other components, like MUI?  Do you think sharing variables would be more effective?  What do you recommend?



## Claude's Thoughts I

### What the components do today

I checked before answering.  The sharing is already half done.

| Component | Reads `--mui-shadows-N` with MUI's fallback | Reads `--mui-overlays-N` (dark mode) |
|---|---|---|
| Dialog, Menu | Yes | Yes |
| Card, Accordion, AppBar, Drawer | Yes | No |
| Button, ButtonGroup, Chip, Fab | Yes | Not needed (not Paper in MUI) |

So every component already takes its shadow from the same theme variable.  What each one copies is only the fallback text, for pages with no MUI theme.

### Two ways to share

**A. Use Paper inside the components, as MUI does.**  Put `class="tm-paper"` on the card's surface, and so on.

| Advantages | Disadvantages |
|---|---|
| One place for shadow, overlay, radius and the transition. | Most of these components draw their surface inside a shadow root.  A light-DOM class doesn't reach in, so each root.html would need a `<link>` to paper.css (one more request, and a flash until it loads) or a copy of it. |
| Close to MUI's structure. | Every component then depends on paper.css.  Today each one works alone, which is how the repo is built and how the README presents them. |
| | The Paper rules and each component's own rules fight over the same properties (radius, background).  We have already paid for that with text-field and number-field (`!important`, specificity tricks). |
| | It buys little: the values it would share are already shared through `--mui-shadows-N`. |

**B. Share variables (what we mostly do now).**

| Advantages | Disadvantages |
|---|---|
| Works across shadow roots, because custom properties inherit. | The fallback text is repeated in each file and can drift. |
| No dependency between components; each one stays self-contained. | A rule added to Paper later (like the dark overlay) has to be added to each component by hand.  That has already happened: four components miss the overlay. |
| A MUI theme, or a page, changes all of them at once. | |

### What I recommend

Stay with B, and close its two gaps.  Small, no refactor:

1. **Add the dark overlay** to Card, Accordion, AppBar and Drawer, the same way Dialog and Menu do it (`background-image: var(--mui-overlays-N, none)`).  Today a dark MUI theme gives them a flat surface, where MUI's are lighter.  It's a bug fix, not a style choice.
2. **Guard the fallbacks with a test.**  paper/build.mjs already exports `shadow(n)`.  One test scans each component file for `var(--mui-shadows-N, …)` and checks the fallback equals `shadow(N)`.  The copies stay, but they can't drift.

I would not use Paper inside the components (A).  It trades a real cost (a stylesheet in every shadow root, specificity fights) for a benefit the variables already give.

One thing I'd leave out: making the components read `--Paper-shadow` too, so that a page could set it on `<tm-card>` as on MUI's Card.  Custom properties inherit, so a card placed inside a `.tm-paper` would pick up the outer paper's shadow.  MUI doesn't have that problem because it sets the variable on each element.  It could be fixed with `@property --Paper-shadow { inherits: false }`, but that's a lot of machinery for a rare need.

### Your call

1. Go ahead with items 1 and 2 above?
2. Leave `--Paper-shadow` out of the other components, as suggested?
3. The dark theme stylesheet from my earlier note: still a separate ask?

## Bruce's Response I

Please go with your recommendations.

## Claude's Implementation Notes II

Done as recommended: the components keep their own copies, the dark overlay is added where it was missing, and a test keeps the shadow copies honest.  `--Paper-shadow` stays out of the other components.  The dark theme stylesheet is left for a separate ask.

### 1. The dark overlay

I checked MUI's source first.  MUI applies the overlay to every Paper with a shadow (`variant="elevation"`), at that Paper's elevation.  AppBar removes it only for `color="transparent"`.  Elevation 0 has no overlay (MUI's `overlays[0]` is `none`).

| Component | Overlay | Except |
|---|---|---|
| Card | `--mui-overlays-1`; `raised`: `--mui-overlays-8` | `variant=outlined`: none |
| Accordion | `--mui-overlays-1` | `variant=outlined`: none |
| AppBar | `--mui-overlays-4`, for every color | `color=transparent` or `elevation=0`: none |
| Drawer | temporary: `--mui-overlays-16` | permanent and persistent are elevation 0 in MUI: none |

Card's `before-defined.css` got the same rules, so the surface doesn't change when the element upgrades.  In a light theme nothing changes: `--mui-overlays-N` isn't defined there, so each one falls back to `none`.

### 2. The test: [tests/paper-family.spec.mjs](../tests/paper-family.spec.mjs)

| Test | What it checks |
|---|---|
| Fallbacks | Reads every `.html`, `.css` and `.mjs` file in the component folders, finds each `var(--mui-shadows-N, …)` and compares the fallback with `shadow(N)` from paper/build.mjs.  It runs in Node, without a browser.  It also checks that the scan found the ten files that use shadows, so it can't pass by finding nothing.  The generator itself is skipped, since it is the source. |
| Card, Accordion, AppBar, Drawer | On each demo page, sets a stand-in dark theme (each `--mui-overlays-N` is a gradient whose color encodes N) and reads the surface's computed `background-image`.  Covers each row of the table above, and checks that a light theme gets `none`. |

To check that the fallback test catches drift, I changed one alpha in chip/root.html: the test failed and named `chip/root.html: --mui-shadows-1`.  Then I restored the file.

All the existing copies already matched.  No fallback had to change.

### Not covered

The card test checks the upgraded card, not `before-defined.css`, because the demo's cards are already defined when the test runs.  Those two rules are the same as in root.html, and the fallback scan covers their shadow text.

### Results

- paper-family tests, 5 runs each: 25 / 25 passed.
- Full suite: 416 passed, 16 skipped (the menu tests in the bundled Chromium).

### Your call

Nothing new.  The dark theme stylesheet is waiting for its own ask whenever you want it.
