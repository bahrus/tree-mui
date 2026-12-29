# Skeleton

## Bruce's Ask

Please now add support for the MUI Skeleton component equivalent, and provide implementation notes below. 

## Claude's Implementation Notes I

### A stylesheet, as Link and Paper are

MUI's Skeleton is a `<span>` with a background, a shape and an animation, and no behavior.  So it follows the README's rule for CSS-only components: a `tm-skeleton` class, MUI's props as `data-` attributes, the rules in `@layer tm`, no script.

```html
<span class=tm-skeleton></span>
<span class=tm-skeleton data-variant=circular style="width: 40px; height: 40px"></span>
<span class=tm-skeleton data-variant=rectangular data-animation=wave style="width: 210px; height: 118px"></span>
```

MUI's `width` and `height` props are inline styles in MUI too, so here they're plain `style`.

### What I added

| File | What |
|---|---|
| [skeleton/skeleton.css](../skeleton/skeleton.css) | The stylesheet. |
| [demo/skeleton.html](../demo/skeleton.html) | MUI's demos, in MUI's order: usage, variants, animations, the pulsate (video list) and wave (card) examples, inferring dimensions, color.  No script, and nothing from the network: the "pictures" are CSS gradients. |
| [tests/skeleton.spec.mjs](../tests/skeleton.spec.mjs) | 13 tests. |
| tests/a11y.spec.mjs | An axe scan of the demo. |
| README | The table row and the demo link. |

### How it matches MUI

I read MUI's current Skeleton.js and copied its values:

| MUI | Here |
|---|---|
| `variant`: text (default), circular, rectangular, rounded | `data-variant` |
| text: a line of the font size, `scale(1, 0.6)` from `0 55%`, radius `4px/6.7px`, a non-breaking space when empty | the same |
| background `Skeleton.bg`, 1.2em high | `--mui-palette-Skeleton-bg`, falling back to MUI's light value (0.11 black) |
| `animation`: pulse (default; opacity 1 to 0.4 to 1, 2s ease-in-out, 0.5s delay), wave (an `action.hover` sheen crossing in 2s, linear), false | `data-animation` |
| children: hidden, and the skeleton takes their size, unless a width or height is given | the same; "unless given" means a `width` or `height` in the element's `style` |
| reduced motion: no pulse, no wave | the same (MUI added this recently) |
| color via `bgcolor` | a page's `background-color` wins, because the rules are in the tm layer |

One small improvement on MUI.  MUI gives a text skeleton its line height with `:empty::before`.  A span with only whitespace inside isn't `:empty` in Chrome, so it would collapse to nothing.  Here the rule is "no element children", so `<span class=tm-skeleton> </span>` still gets its line.

### Accessibility

Skeletons set no ARIA, as MUI's don't.  An empty span is already silent, and wrapped children are `visibility: hidden`, so screen readers skip them too (the test checks this).  MUI's source recommends `aria-busy="true"` on the region that is loading; the demo's loading regions have it.

One thing MUI doesn't handle: in forced colors (Windows high contrast) the faint background would be painted over, and the skeletons would disappear.  Here they're drawn in `GrayText`, so the layout still shows.  The axe scan finds no violations.

### Results

- skeleton tests, 5 runs each: 65 / 65 passed.
- Full suite: 458 passed, 16 skipped, with 2 workers and with the default 5 (both clean this time).

### Your call

1. **The "width or height in the style" check.**  It reads the `style` attribute (`[style*="width"]`), so a width set by a class doesn't count, and the skeleton still shrinks to its children.  MUI has the same limit (only its width prop counts).  A `data-width` style switch would be cleaner but adds an attribute MUI doesn't have.  Keep as is?
2. **SSR:** nothing to do.  It's a stylesheet, and skeletons are, if anything, the server-rendered placeholder themselves.
