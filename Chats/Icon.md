# Icon

## Bruce's Ask

Please now add support for the MUI Icon component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

### Short answer

`<tm-icon>` is MUI's Icon: a font icon, named by its text.

```html
<link rel=stylesheet href="https://fonts.googleapis.com/icon?family=Material+Icons">
<tm-icon color=primary font-size=large>add_circle</tm-icon>
```

It's a component this time, not a stylesheet like Grid.  MUI's Icon sets `aria-hidden` and `notranslate` on its root, and that needs a script.  The rest is CSS.

### Files

| File | What |
|---|---|
| [icon/root.html](../icon/root.html) | A `<slot>`, and MUI's styles on `:host` |
| [icon/el-maker.mjs](../icon/el-maker.mjs) / .json | aria-hidden, translate, and property → attribute reflection.  `npm run build-icon` |
| [icon/types.d.ts](../icon/types.d.ts) | The props |
| [demo/icon.html](../demo/icon.html) | MUI's examples: colors, sizes, other font families, accessibility, in a button, set from script |
| [tests/icon.spec.mjs](../tests/icon.spec.mjs) | 7 tests, plus an axe scan in [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) |

README has a row, the demo URL and the build script.

### Attributes

| Attribute | Values | MUI default |
|---|---|---|
| `color` | inherit, action, disabled, primary, secondary, error, info, success, warning | inherit |
| `font-size` | inherit, small (20px), medium (24px), large (36px) | medium |
| `base-class-name` | material-icons, material-icons-outlined, -round, -sharp, -two-tone, material-symbols-outlined, -rounded, -sharp | material-icons |

Colors use MUI's theme variables (`--mui-palette-primary-main` etc.), with MUI's light-theme values as fallbacks.

### How it works

1. **The font.**  The page loads it, as with MUI.  `:host` sets the family and the ligature settings that Google's `.material-icons` class has.  So the class isn't needed.
2. **MUI's root styles.**  `width: 1em; height: 1em; overflow: hidden; display: inline-block; user-select: none; flex-shrink: 0`, and the sizes and colors above.
3. **base-class-name.**  MUI adds this as a class, and Google's stylesheet picks the font.  Here the CSS maps each known value to its family.  So no classes are added to your element.
4. **Other icon fonts (Font Awesome).**  MUI's demo uses `baseClassName="fas" className="fa-plus-circle"`.  Here, put the classes on the host: `<tm-icon class="fas fa-plus-circle"></tm-icon>`.  A page rule beats `:host`, so the font's own CSS wins.  I didn't demo it, to keep the demo off another CDN.
5. **Accessibility.**  As MUI does:
   - `aria-hidden="true"` on the host, so screen readers don't say "add_circle".  But if the page set `aria-hidden` itself (for example `aria-hidden=false role=img aria-label=Favorite`), it stays.
   - `translate="no"` (MUI's `notranslate` class), so page translators leave the ligature names alone.
6. **In other components.**  tm-button's icon slots size it, as MUI's do: 20px in a medium button.  The test checks this.

### Checked

1. Sizes, colors, families, aria-hidden and translate, in the browser.  The accessibility tree has no "add_circle" or "star" text, and the labelled icon is an `img` named "Favorite".
2. axe flagged two icons for contrast: `color=disabled` (MUI's faded grey, 1.87:1) and the green one (MUI's demo color, green[500], 2.77:1).  Both are aria-hidden, but axe checks the text anyway.  I listed them in `known`, with reasons.
3. Full suite: 299 passed.  Icon tests and scans, 10 times each: 90/90.

### Limits

1. **Dashed attributes don't update their properties.**  Setting `font-size` or `base-class-name` after upgrade restyles the icon (the CSS reads the attribute), but `el.fontSize` keeps its old value.  truthSourcer doesn't support dashed names, as with circular progress's `disable-shrink`.  Properties to attributes works.
2. **The `color` attribute is always present.**  `color=inherit` is reflected even when unset, as circular progress reflects `color=primary`.
3. **No `component` prop.**  MUI renders a `<span>`.  Here the host is the element.
4. **No SvgIcon.**  That's MUI's other icon component, for the `@mui/icons-material` SVGs.  The demos here use inline `<svg>`, which the button and icon-button slots already size.

### Not yet

1. **SSR.**  Before the element is defined, there's no aria-hidden, and the text shows as a word until the font loads.  A [before-defined.css](../docs/SSR.md) would give it the 1em box and font straight away.  For aria-hidden, the server can write it.
2. **SvgIcon**, if you want `<tm-svg-icon>` to match MUI's API (`viewBox`, `titleAccess`, `htmlColor`).
