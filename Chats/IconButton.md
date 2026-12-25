# IconButton

## Bruce's Ask

Please now add support for the MUI IconButton component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### Short answer

`<tm-icon-button>` already exists.  It came out of [Button.md](./Button.md) ("Please add the ARIA forwarding, then IconButton"), in commit 6b83125.  So this round I checked it against MUI's IconButton, and added the one thing that was missing: font icons, now that tm-icon exists.

### What it already covers

| MUI | tm-icon-button |
|---|---|
| `color`: default, inherit, primary, secondary, error, info, success, warning | Yes.  Default is action.active, a grey |
| `size`: small, medium, large | Yes: padding 5, 8, 12px; font-size 18, 24, 28px |
| `edge`: start, end | Yes: -12px, or -3px when small |
| `disabled` | Yes |
| `loading`, `loadingIndicator` | Yes.  A `loading-indicator` slot replaces the spinner |
| `disableRipple`, `disableFocusRipple` | Yes.  The ripple is centered (`centerRipple`) |
| `href` | Yes: an `<a>` instead of the `<button>` |
| `type` (in forms) | Yes: submit and reset |
| ARIA on the host | Forwarded: `aria-label`, `aria-pressed`, `aria-expanded`, `aria-haspopup`, `aria-controls` |
| Badge on an icon button | Yes, in the [badge demo](../demo/badge.html) |

[demo/icon-button.html](../demo/icon-button.html) has MUI's sections: basic, sizes, colors, loading.  It also has edge, toggle and menu button, link, forms and theming.  [tests/icon-button.spec.mjs](../tests/icon-button.spec.mjs) had 14 tests.

### What I added

A "Font icons (tm-icon)" section in the demo, and a test, for MUI's `<IconButton><Icon>delete</Icon></IconButton>`.

1. tm-icon keeps its own 1.5rem in any size of button, as MUI's Icon does.
2. With `font-size=inherit` it takes the button's size: 18px small, 28px large.  So a small button is 28px across, as MUI's is.
3. It takes the button's color.
4. The button's `aria-label` names it, and the icon is aria-hidden, so "delete" isn't read twice.

No component code changed.

### Checked

1. Full suite: 300 passed.
2. Icon button tests, 10 times each: 150/150.

### Differences from MUI, unchanged

1. A slotted `<svg>` is sized by the button (1em), as MUI's SvgIcon is with `fontSize="inherit"`.  MUI's SvgIcon default is 1.5rem in any size of button.  The demo shows how to get that (`style="font-size: 1.5rem"`).  This was decided in Button.md, because the demos use inline SVG rather than SvgIcon.
2. No `component` prop.

### Not yet

1. **SSR.**  README still says "Not yet" for tm-icon-button (and tm-button).  A before-defined.css, as for tm-fab, would give the round button its size and color before it's defined.  tm-fab already shares the button base, so it's mostly a copy.
2. Its root.html still has the old `<?start><?start>` markers.  They're harmless, but they're doubled, and new files leave them out.  I didn't touch them here.
