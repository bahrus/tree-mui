# Link

## Bruce's Ask

Assuming the Link component provides value-add over the hyperlink, please now add support for the MUI Link component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### Does it add value?

Some, and all of it is CSS.  MUI's Link is an `<a>` with Typography styles.  Over a plain hyperlink it gives:

1. The theme's color (primary, by default), rather than the browser's link blue.
2. An underline at 40% of that color, which goes full color on hover.
3. Three underline modes: always, hover and none.
4. Typography variants, or the surrounding font (MUI's default, `variant="inherit"`).
5. `component="button"`: a button reset to read as a link.

None of that needs script, and a link has a lot to lose from being wrapped in a component: its role, middle-click, "copy link", `download`, `rel`, `target`, visited state, and assistive technology's links list.  So, as with Grid, it's a stylesheet: [link/link.css](../link/link.css).

### The shape

`<tm-link>` is an undefined element that wraps the native link, and carries MUI's props as attributes:

```html
<tm-link underline=hover color=secondary variant=body2>
    <a href="/docs">Docs</a>
</tm-link>
```

I chose a wrapper because the other options are worse:

| Option | Problem |
|---|---|
| `<tm-link href>`, with an `<a>` in its shadow root | Loses the native link's behavior and semantics, or needs forwarding for each.  "First do no harm" |
| `<a is="tm-link">` | Customized built-ins don't work in Safari, and it would need script |
| `<a underline=hover>` | Not valid HTML: `<a>` has no such attributes |
| `<a class="tm-link tm-link-underline-hover">` | Valid, but doesn't read like MUI's props |

The wrapper is valid HTML (an unknown element), reads like MUI, and leaves the `<a>` alone.  It also works around a `<button>`, for MUI's `component="button"`.

### Files

| File | What |
|---|---|
| [link/link.css](../link/link.css) | The stylesheet.  Hand-written: it's short |
| [demo/link.html](../demo/link.html) | MUI's sections: links, underline, colors, button link, security.  Plus typography variants, running text and a page theme |
| [tests/link.spec.mjs](../tests/link.spec.mjs) | 6 tests, plus an axe scan in [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) |

README has a row and the demo URL.  There's no build script: nothing is generated.

### Attributes

| Attribute | Values | MUI default |
|---|---|---|
| `color` | primary, secondary, error, info, success, warning, textPrimary, textSecondary, textDisabled, inherit | primary |
| `underline` | always, hover, none | always |
| `variant` | inherit, h1 to h6, subtitle1, subtitle2, body1, body2, button, caption, overline | inherit |

### How it works

1. **Colors** use MUI's theme variables (`--mui-palette-primary-main`, `--mui-palette-text-primary` etc.), with MUI's light-theme values as fallbacks.
2. **The underline** is MUI's `alpha(main, 0.4)`, as `rgb(from var(--_tm-link-color) r g b / 0.4)`.  For textDisabled it's the color itself, as in MUI.  On hover it's `inherit`, as MUI's, which comes out as the link's full color.
3. **Variants** are MUI's default theme typography: size, weight, line height, letter spacing, and uppercase for button and overline.
4. **The button reset** is MUI's, with `outline: auto` on keyboard focus.

### Checked

1. Colors, underline colors (40%, and full on hover), underline modes, variants and the button reset, in the browser.
2. The `<a>` is still a link: role, name, `href`, and Enter follows it.  The button is still a button: click and Space both press it.
3. axe flagged two colors: info (3.85:1) and warning (3.11:1) on white.  These are MUI's own colors, and text needs 4.5:1.  I listed them in `known`, as for the alert's filled colors.  textDisabled would fail too, by design; the demo doesn't use it as a link.
4. Full suite: 327 passed.  Link tests and scan, 10 times each: 70/70.

### Limits

1. **An extra element.**  `<tm-link><a>…</a></tm-link>` rather than MUI's single `<Link>`.  That's the price of leaving the `<a>` alone.
2. **Only a direct `<a>` or `<button>` child** is styled.
3. **No `focusVisible` class.**  MUI adds `Mui-focusVisible` with script.  Here `:focus-visible` does the same, natively.
4. **No `TypographyClasses`, `sx` or `component` other than a button.**  Use a page rule on `tm-link > a` instead.

### Your call

1. Wrapper, or classes on the `<a>`?  The stylesheet could take both, if you'd like `<a class=tm-link>` for links that need no props.
2. A shared Typography stylesheet?  The variants here would be its first use.  Card, Alert and others set their own type sizes today.
