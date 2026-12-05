# TextField

## Bruce's Ask

This entire folder is intended to house a suite of web components that share the same behavior, look and feel and api interface as the mui react controls.

It's not clear to me if some or all the components should follow a [js-first vs an html-first approach](../types/NewCustomElement.md).  Note that the parent folder contains numerous web components built with the assign-gingerly / roundabout approach.  It's very possible as we explore providing equivalent mui react components, we will discover gaps that need addressing.

Let's start with the [TextField component](https://mui.com/material-ui/react-text-field/).  Please provide an outline for how you envision implementing this below.

## Claude's Outline

### 1. HTML-first or JS-first?

**Recommendation: HTML-first** for TextField, and probably for most of the suite.

TextField is almost all markup and CSS: a label, a native `<input>` (or `<textarea>`), an outline with a "notch", helper text, and optional adornments. Most of what MUI does with React state can be done with CSS on a modern engine (Chrome 146 is already the baseline):

| MUI behavior | HTML/CSS mechanism |
|---|---|
| Floating ("shrunk") label on focus / when filled | `:focus-within`, `:has(input:not(:placeholder-shown))` (with `placeholder=" "` as the default) |
| Outlined notch around the label | `<fieldset><legend>` (the same trick MUI uses) |
| `variant`, `size`, `margin`, `fullWidth`, `color`, `error` | `:host([variant=filled])`, `:host([error])`, etc. |
| `multiline` + `minRows` / `maxRows` auto-grow | `field-sizing: content` + `min-height`/`max-height` in `lh` units |
| `rows` / `min-rows` / `max-rows` numbers into CSS | typed `attr()`: `calc(attr(max-rows type(<number>), 0) * 1lh)` |
| Focus the input when the host is focused | `<template shadowrootmode=open shadowrootdelegatesfocus>` |

Only a few things need reactive wiring (roundabout merges), and none of them need a JS class. JS-first would only make sense if the [gaps](#7-likely-gaps-in-the-libraries) below turn out to be hard to cover with features.

### 2. Package layout inside tree-mui

One package, one folder per component, shared theming at the root:

```
tree-mui/
├── theme/
│   ├── tokens.css           (CSS custom properties: palette, typography, spacing, shape)
│   └── types.d.ts           (shared prop types: Color, Size, Margin, Variant)
├── text-field/
│   ├── root.html            (declarative shadow DOM + demo outside the markers)
│   ├── el-maker.mjs         (→ el-maker.json)
│   ├── types.d.ts
│   └── tests/
├── imports.html
└── package.json
```

**Tag name:** I'd pick a short suite prefix (for example `tm-text-field`) rather than `mui-*`, so these can sit on the same page as anything MUI publishes later. This is your call.

### 3. API mapping (MUI props → attributes / properties)

React props are camelCase. Attributes are the kebab-case versions, parsed by `withAttrs`; properties keep MUI's camelCase names.

| MUI prop | Attribute | Property | Notes |
|---|---|---|---|
| `variant` | `variant` | `variant` | `outlined` (default), `filled`, `standard` |
| `label` | `label` | `label` | Also a `label` slot for rich content |
| `helperText` | `helper-text` | `helperText` | Also a `helper-text` slot |
| `error` | `error` | `error` | Visual only, as in MUI; separate from native validity |
| `required` | `required` | `required` | Adds the asterisk; forwarded to the input and to faceUp |
| `disabled` | `disabled` | `disabled` | Also handled by `formDisabledCallback` |
| `fullWidth` | `full-width` | `fullWidth` | |
| `size` | `size` | `size` | `small`, `medium` |
| `margin` | `margin` | `margin` | `none`, `dense`, `normal` |
| `color` | `color` | `color` | `primary`, `secondary`, `error`, `info`, `success`, `warning` |
| `type` | `type` | `type` | Forwarded to `<input>` |
| `placeholder`, `name`, `autoComplete`, `autoFocus`, `id` | same, kebab-case | same | Forwarded to the input (`id` stays on the host) |
| `defaultValue` / `value` | `value` (default value) | `value` (current value) | Same split as native `<input>`; form reset goes back to the attribute |
| `multiline`, `rows`, `minRows`, `maxRows` | `multiline`, `rows`, `min-rows`, `max-rows` | same | See section 5 |
| `InputProps.startAdornment` / `endAdornment` (`slotProps.input`) | — | — | Become `start-adornment` / `end-adornment` slots |
| `onChange`, `onFocus`, `onBlur` | — | — | Native `input`, `change`, `focus`, `blur` events (see gaps) |
| `classes`, `sx`, `slotProps` styling | — | — | Use `::part()` (`root`, `label`, `input`, `notch`, `helper-text`) and CSS custom properties |
| `select` + `SelectProps` | — | — | Deferred: it belongs to a Select component (section 6) |

### 4. Shadow DOM structure (`root.html`)

```html
<tm-text-field>
  <template shadowrootmode=open shadowrootdelegatesfocus><?start><?start>
    <style adopt>/* variants, sizes, floating label, notch, colors */</style>
    <div part=root class=form-control>
      <label part=label for=input><slot name=label></slot><span class=asterisk aria-hidden=true> *</span></label>
      <div part=input-base class=input-base>
        <slot name=start-adornment></slot>
        <input 🪢 part=input id=input name=value placeholder=" " aria-describedby=helper>
        <textarea part=input id=textarea name=value hidden disabled></textarea>
        <slot name=end-adornment></slot>
        <fieldset part=notch aria-hidden=true><legend><span></span></legend></fieldset>
      </div>
      <p part=helper-text id=helper><slot name=helper-text></slot></p>
      <link itemprop=value>
    </div>
    <be-hive>…be-bound…</be-hive>
  <?end><?end></template>
</tm-text-field>
```

- The host `value` and the inner control stay in sync with `be-bound` (🪢), as in scratch-box.
- `faceUp` (with `integrateWithRoundabout`) makes the host a form control.
- Label and helper text live in the same shadow root as the input, so `for` and `aria-describedby` work without cross-root ARIA.

### 5. Reactive wiring (`el-maker.mjs`)

Roundabout merges handle what CSS can't:

1. **Text props into the DOM:** `label` and `helperText` into the label text, the legend span (which sizes the notch) and the helper `<p>`.
2. **Forwarding to the active control:** `type`, `placeholder`, `required`, `disabled`, `autocomplete`, `rows` and `readOnly` onto the inner `<input>` or `<textarea>`.
3. **multiline swap:** when `multiline` is set, toggle `hidden`/`disabled` between `<input>` and `<textarea>` and move the 🪢 binding to the textarea. If moving the binding is awkward, the alternative is two templates, chosen with `templateMaker`.
4. **Validity mirroring:** copy the inner control's `validity` and `validationMessage` to `internals.setValidity(flags, msg, anchor)` on `input` and `invalid` events. `error` stays visual-only, as in MUI. I'd optionally add `:host(:state(user-invalid))` styling.
5. **Empty adornment slots:** count `slotchange` events into a custom state (`:state(has-start-adornment)`) so the label shrinks and the padding changes when there's an adornment.

### 6. Delivery phases

1. **Core, outlined variant:** label, floating label, notch, helper text, `error`, `required`, `disabled`, `value`, form association, reset and restore.
2. **The other variants and sizing:** `filled`, `standard`, `size`, `margin`, `fullWidth`, `color`.
3. **multiline:** `rows`, `min-rows`, `max-rows` with `field-sizing`.
4. **Adornments:** start and end slots (password-visibility toggle and `InputAdornment` demos).
5. **Theming:** `theme/tokens.css` uses the **same names as MUI's CSS-variables mode** (`--mui-palette-primary-main`, `--mui-shape-borderRadius`, and so on). A page already themed with MUI's `CssVarsProvider` would then theme these elements for free. Roboto loads through `fontMgr`.
6. **select:** deferred until a `tm-select` exists. TextField `select` then becomes composition, not duplication.

**Tests:** Playwright pages that rebuild the sections of the MUI TextField demo page (Basic, Form props, Validation, Multiline, Select, Icons, Input adornments, Sizes, Full width, Color). For each section, check the behavior and compare a screenshot against MUI side by side.

### 7. Likely gaps in the libraries

I expect to hit these, so I'm flagging them now:

- **`change` is not `composed`.** The inner `change` event won't cross the shadow boundary, so the host needs to re-dispatch it. This would be a small, generic feature or a roundabout "re-dispatch" rule, and every form-like component in the suite will need it.
- **face-up validity.** `FaceUpProps` exposes `validationMessage` and `required`, but nothing for mirroring a full `ValidityState` with an anchor element from an inner control. This probably belongs in face-up itself, as something like `validityAnchor` plus `mirrorValidityFrom`.
- **Moving the be-bound target** when `multiline` swaps controls. It isn't clear be-bound supports rebinding to another element, which would decide between one template and two.
- **Typed `attr()` vs roundabout.** If typed `attr()` (for example `attr(rows type(<number>))`) works inside `:host()` rules, `rows`, `min-rows` and `max-rows` need no JS at all. Worth a quick spike first.
- **Shared tokens across components.** el-maker has `fontMgr` but no "shared stylesheet" feature. Each `root.html` would have to `@import` `tokens.css`, or a feature could adopt one constructed sheet into every shadow root in the suite (better for memory).

### 8. Questions for you

1. Tag prefix: `tm-`, something else, or `mui-`?
2. Should the property API match MUI exactly (camelCase `helperText`, `fullWidth`), with attributes kebab-case? That's what the table above assumes.
3. Should MUI's CSS-variable names be a goal, so existing MUI themes apply as-is?

