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

## Bruce's Response I

> 1. Tag prefix: `tm-`

Yes, tm-

> 2. Should the property API match MUI exactly (camelCase `helperText`, `fullWidth`), with attributes kebab-case? That's what the table above assumes.

Yes, perfect.

> 3. Should MUI's CSS-variable names be a goal, so existing MUI themes apply as-is?

Sounds good.

Please proceed implementing and add your implementation notes below.

## Claude's Implementation Notes I

`<tm-text-field>` is built HTML-first, as planned. It covers phases 1–4 and the theming part of phase 5. `select` is still deferred. All 17 Playwright tests pass in Chromium 159 (three runs in a row).

### Files

| File | What it is |
|---|---|
| [text-field/root.html](../text-field/root.html) | Declarative shadow DOM: markup and all the MUI look and feel in CSS |
| [text-field/el-maker.mjs](../text-field/el-maker.mjs) → `el-maker.json` | Roundabout merges, attribute parsing, feature wiring (`npm run build-text-field`) |
| [text-field/types.d.ts](../text-field/types.d.ts) | `EndUserProps` (the MUI-named API), parts and slots |
| [shared/NativeControlFaceUp.js](../shared/NativeControlFaceUp.js) | FaceUp subclass, penciled in (see gaps 3–6) |
| [shared/TypedTruthSourcer.js](../shared/TypedTruthSourcer.js) | TruthSourcer subclass, penciled in (see gap 1) |
| [demo/text-field.html](../demo/text-field.html) | Rebuilds the sections of MUI's TextField demo page |
| [tests/text-field.spec.mjs](../tests/text-field.spec.mjs) | Playwright tests |

The `shared/` folder is for the suite. Every form control that wraps a native control (Select, Checkbox, ...) will want `NativeControlFaceUp`.

### What works

- **Variants and sizes:** `outlined`, `filled` and `standard`, each in `small` and `medium`. The heights match MUI: 56/40, 56/48 and 48/45 px.
- **Label:** floats on focus, when the field has a value, with a start adornment, or when `shrink` is set. The outlined notch opens with it.
- **Placeholder:** hidden while the label sits on the input, as in MUI.
- **States:** `error` (visual only, as in MUI, and it wins over focus color), `required` (asterisk and `valueMissing`), `disabled` (also from a disabled `<fieldset>`), and `readonly`.
- **Layout and color:** `helper-text`, `full-width`, `margin=none|dense|normal`, and `color=primary|secondary|error|info|success|warning`.
- **Native input props:** `type`, `placeholder`, `autocomplete`, `autofocus`, `name`.
- **multiline:** grows with the content between `min-rows` and `max-rows`, using `field-sizing: content` and `lh` units. `rows` gives a fixed height (`rows=4` is 125px, the same as MUI).
- **Adornments:** `start-adornment` and `end-adornment` slots. They can be added after the element has rendered.
- **Forms:** form-associated. The value is submitted, `checkValidity()` respects `required`, form reset puts back the `value` attribute, and back/forward restore works.
- **Events:** `input` reaches the host with `el.value` already updated, so it's the MUI `onChange` equivalent. `change` reaches the host too.
- **Properties:** setting `variant`, `error`, `fullWidth`, etc. from JavaScript updates the attributes the CSS keys off. `label` and `helperText` update the text.
- **Theming:** uses MUI CSS-variable names, with MUI's light-theme values as fallbacks:
  - `--mui-palette-{primary,secondary,error,info,success,warning}-main`
  - `--mui-palette-text-{primary,secondary,disabled}`
  - `--mui-palette-common-onBackgroundChannel`
  - `--mui-palette-FilledInput-{bg,hoverBg,disabledBg}`
  - `--mui-palette-Input-bottomLine`
  - `--mui-palette-action-{active,disabled}`
  - `--mui-shape-borderRadius`

### Where I deviated from the outline

- **No `theme/tokens.css`.** Custom properties inherit into shadow roots, so the CSS reads `var(--mui-…, fallback)` directly. A page themes the element by setting the MUI variables anywhere above it, as the demo's "Theming" section does. That also removed outline gap 5 (no shared-stylesheet feature is needed for tokens).
- **No be-bound.** The value goes to the native controls through a roundabout merge, and back to the host through `NativeControlFaceUp` (gap 4). That made switching the `multiline` control easy (outline gap 3). Both `<input>` and `<textarea>` are always in sync, and CSS shows one of them.
- **No typed `attr()`.** It works in this Chromium, but `attr()` only reads the element's own attributes, and in the shadow DOM that isn't the host's. So `rows`, `min-rows` and `max-rows` go through merges (`style.minHeight =& [minRows, 'lh']`).
- **Adornment detection needs JS.** Chromium 159 has no `:has-slotted`, and `:host(:has(> [slot=…]))` doesn't match. A merge reads `slot.assignedElements()` at connect, and a `slotchange` compact handles later changes. They toggle `adorned-start` and `adorned-end` classes.
- **`label` and `helperText` are text only, with no slots.** The label is rendered twice (`<label>` and the notch's `<legend>`), and helper text hides when it's empty. Neither works with slotted content without more JS.
- **No `delegatesFocus`** (gap 9). The native control fills the input box and the label is `for` it, so mouse and keyboard focus work. Only `host.focus()` from code does nothing. `autofocus` is handled by a merge.

### Gaps found in the libraries

These are the most valuable findings. Several affect the existing components too.

1. **truth-sourcer turns boolean attributes into `""` on upgrade.** `attributeChangedCallback` fires before the property has a value. `#coerce` then infers "string" and sets `""`, which is falsy, and the withAttrs parse skips the property as already set. **This also hits face-up's own `required` and `disabled`.** I believe a `required` attribute on scratch-box, side-burger, etc. currently never makes the control invalid, and an inner control that gets `disabled` through a merge stays enabled. Workaround: [TypedTruthSourcer.js](../shared/TypedTruthSourcer.js) is given the boolean names in `customData.booleanAttributes`. Fix: truth-sourcer could take the types from withAttrs `instanceOf`.
2. **A `defaultPropVals` entry for a source-of-truth property overwrites the author's attribute.** `variant=filled` came out as `outlined`. Use `valIfNull` instead. The new-element guides should say so.
3. **assignFeatures only calls `onAssigned` if the spawn class defines it itself** (`Object.hasOwn` in `assignFeatures.js`). A penciled-in FaceUp subclass silently loses `formAssociated = true`, and every form API then throws. The subclass has to redeclare `static async onAssigned(...) { await super.onAssigned(...) }`. Worth a line in the "penciling in" docs, or `onAssigned` could be looked up through the prototype chain.
4. **Roundabout's event compacts run after an `await import(...)`.** This has two effects:
   - In `_assignFromEvent`, `?.target` is already `null` for events from inside a shadow root, because the browser clears it once dispatch ends.
   - View-model updates land after the host's own listeners have run, so `el.value` was one keystroke behind in an `input` handler.

   Workaround: the slot compacts use `_assign` with refs from the view model, and `NativeControlFaceUp` sets `value` from a capture-phase `input` listener on the host. Fix: load `assignFrom` in `makeRoundaboutReady` and call it synchronously.
5. **face-up's form callbacks don't touch the host.** `formResetCallback` clears face-up's copy of the value but leaves the host `value` and the visible text, so the form then submits nothing. `formDisabledCallback` isn't exposed, so the inner control stays editable in a disabled `<fieldset>`. `formStateRestoreCallback` doesn't update the host. `NativeControlFaceUp` handles all three; it exposes the disabled state as `host.formDisabled`, which a merge ORs with `disabled`.
6. **`change` isn't composed.** `NativeControlFaceUp` re-dispatches it from the host. I looked at be-dispatching first, but `of bubbling, composed event change on change` would recurse forever: the listener catches its own event. It would need a guard (a WeakSet of events it dispatched) or an option to dispatch from the host.
7. **face-up can't mirror the inner control's validity.** It only knows `required` and `validationMessage`, so `type=email` with a bad address, `pattern`, and `minlength` aren't reported to the form. (MUI doesn't validate either, but native-like behavior would be nice.) This is still open. It would need a face-up option such as `validityFrom: <element ref>`.
8. **face-up's `value` is a source of truth, so typing rewrites the `value` attribute.** For native inputs, the attribute is the default value. `NativeControlFaceUp` captures the default before any typing.
9. **imp-h and templ-maker call `attachShadow({mode: 'open'})`.** They could pass on the template's `shadowrootdelegatesfocus` (and `shadowrootclonable`).
10. **A method in the middle of a path takes the next segment as its argument.** `?.slot?.assignedElements?.length` calls `assignedElements('length')`, which throws. I stored the array and read `?.adornedStart?.length` in a later rule instead.
11. **The el-maker JSON can't add a feature key that isn't in `ElementMaker.supportedFeatures`** ("is not declared in NewClass.supportedFeatures"). NewCustomElement.md says a string `spawn` can "add a feature that isn't in the catalog", but it can only replace one. That's why the fixes above are subclasses of catalog features, not a separate feature.

### Smaller differences from MUI, all fixable later

- **Defaults get reflected.** `variant`, `size`, `margin` and `color` are written onto the host as attributes even when they have their default values.
- **An empty field with no `value` attribute is left out of `FormData`.** A native input would submit `""`. Reset keeps this consistent with the state at load.
- **Not done yet:**
  - `hiddenLabel`
  - `id` forwarded to the input (it stays on the host)
  - `slotProps` beyond read-only
  - dark-mode palette defaults (setting the MUI dark-theme variables works, but there are no built-in dark fallbacks)
  - `select`

### Suggested next steps

1. Fix gaps 1, 3 and 4 in the libraries. Then `shared/TypedTruthSourcer.js` can be deleted and `NativeControlFaceUp` gets smaller.
2. Decide on validity mirroring (gap 7) before building Select, which needs it too.
3. Next component: `tm-select`, then TextField's `select` prop as composition.

## Bruce's Response

Can you start a Chat Folder in [truth-sourcer](../../../ceFeatures/truth-sourcer/) for gap 1?

I'm thinking customData.booleanAttributes is the way I want to go. 


## Claude's Response II

The chat is [truth-sourcer/Chats/BooleanAttributes.md](../../../ceFeatures/truth-sourcer/Chats/BooleanAttributes.md), proposing `customData.booleanAttributes` as you suggested.

I confirmed what I'd only believed before: in scratch-box's own Demo1, the disabled "Write article" box has `disabled === ""` (a string), and its checkbox is still enabled. So gap 1 affects scratch-box today, not only tree-mui.

The proposal reads listed attributes by presence, as HTML does. It also asks whether to add the listed names to `observedAttributes` automatically, and whether to seed `false` when the attribute is absent. Once it's in, `shared/TypedTruthSourcer.js` can be deleted.

## Bruce's Response II

el-maker has been updated with the discussed changes.  Please apply as you suggest.

## Claude's Implementation Notes II

Applied with el-maker 0.0.30, in tree-mui and in scratch-box. Nothing is committed.

### tree-mui

- **`shared/TypedTruthSourcer.js` is deleted.** `truthSourcer` in [text-field/el-maker.mjs](../text-field/el-maker.mjs) now uses the catalog TruthSourcer (no `spawn`), with the same `booleanAttributes` list. `el-maker.json` is regenerated.
- tree-mui was already on el-maker 0.0.30.
- **Tests:** all 19 pass, including "required, disabled and readonly reach the native control" and the multiline ones, which depend on the boolean attributes being read correctly.

### scratch-box (the bug confirmed in Demo1)

- **`booleanAttributes: ['disabled']`** added to `truthSourcer` in both [features.mjs](../../scratch-box/features.mjs) (used by Demo1) and [el-maker.mjs](../../scratch-box/el-maker.mjs) (DemoCompact), and both JSON files regenerated. In `el-maker.mjs`, `truthSourcer` was `{}`, so `disabled` wasn't even an observed attribute there. truth-sourcer now adds it by itself.
- **Dependencies:** el-maker 0.0.28 → 0.0.30, and assign-gingerly 0.0.109 → 0.0.113, which el-maker 0.0.30 depends on. The browser uses the top-level copy, so the two have to match.
- **Checked in Chromium, both demos:** the "Write article" box now has `disabled === true` and its checkbox is disabled (before: `""`, and enabled). Setting the attribute on another box disables it, setting the property to `false` removes the attribute and enables it, an enabled box still checks, and there are no errors. scratch-box has no automated tests, so this was a throwaway script.

### One thing to know

scratch-box's page still loads **roundabout-lib 0.0.30** from the top of `node_modules`: be-gone pins it, and the import map has one `roundabout-lib/` entry. el-maker 0.0.30 asks for 0.0.39, and npm put that under `node_modules/el-maker/`, which the browser doesn't use. That was already the case before this change, and both demos work. But it means scratch-box doesn't get roundabout's newer fixes (such as loading data pipes) until be-gone is updated.

## Bruce's Response III

> 2. **A `defaultPropVals` entry for a source-of-truth property overwrites the author's attribute.** `variant=filled` came out as `outlined`. Use `valIfNull` instead. The new-element guides should say so.

I assume you are referring to [New Custom Element](../types/NewCustomElement.md)?  If so, please update the document.
## Claude's Implementation Notes III

Yes, the new-element guides. The details went into [NewHTMLFirstCustomElement.md](../types/NewHTMLFirstCustomElement.md#how-should-i-give-a-property-that-comes-from-an-attribute-a-default-value), which is where the `defaultPropVals` and `withAttrs` examples are. [NewCustomElement.md](../types/NewCustomElement.md) gets a short paragraph that links to it, since it doesn't cover roundabout's config itself.

### What the new section says

"How should I give a property that comes from an attribute a default value?": use `valIfNull` in `withAttrs`, keep `defaultPropVals` for properties without an attribute, never give both, and list boolean attributes in `booleanAttributes`.

### Measured first

To get the rule right, I tested every combination with el-maker 0.0.30 and the stock features (not tree-mui's `SyncRoundabout`), with and without `variant=filled`:

| Configuration | With `variant=filled` | Without |
|---|---|---|
| `sourceOfTruth` + `defaultPropVals` | **`outlined`**, and the attribute is rewritten | `outlined` |
| `sourceOfTruth` + `valIfNull` | `filled` | `outlined` |
| Not a source of truth + `defaultPropVals` | `filled` | `outlined` |
| `valIfNull` and `defaultPropVals` both | `filled` | the `valIfNull` value |

Two things this showed:
- **The bug only affects sources of truth.** Without `sourceOfTruth`, `defaultPropVals` doesn't overwrite the attribute.
- **When both are given, `defaultPropVals` is silently ignored.** That's why the guide now says to give only one.

### To commit

These edits are in tree-mui's `types` submodule (`types/NewCustomElement.md` and `types/NewHTMLFirstCustomElement.md`), so they need a commit in the types repo. Other packages get them when they update their submodule.

## Bruce's Response -- face-up

>  5. **face-up's form callbacks don't touch the host.** `formResetCallback` clears face-up's copy of the value but leaves the host `value` and the visible text, so the form then submits nothing. `formDisabledCallback` isn't exposed, so the inner control stays editable in a disabled `<fieldset>`. `formStateRestoreCallback` doesn't update the host. `NativeControlFaceUp` handles all three; it exposes the disabled state as `host.formDisabled`, which a merge ORs with `disabled`.

I think this sounds like some hooks are missing in [face-up](../../../ceFeatures/el-maker/face-up/)?  If so, can you add a chat for this change?

While we are add it, can you also add a chat for:

> 7. **face-up can't mirror the inner control's validity.** It only knows `required` and `validationMessage`, so `type=email` with a bad address, `pattern`, and `minlength` aren't reported to the form. (MUI doesn't validate either, but native-like behavior would be nice.) This is still open. It would need a face-up option such as `validityFrom: <element ref>`.

> 8. **face-up's `value` is a source of truth, so typing rewrites the `value` attribute.** For native inputs, the attribute is the default value. `NativeControlFaceUp` captures the default before any typing.

Is this something that could be addressed more elegantly in face-up?  Similar to 5 I guess

Given 5 and 8, should we formally add a NativeControlFaceUp to el-maker?  Or can it be worked into face-up?



## Claude's Response III

Two chats are in face-up's new `Chats` folder (`ceFeatures/el-maker/face-up/Chats/`):

- **[FormCallbacksAndDefaultValue.md](../../../ceFeatures/el-maker/face-up/Chats/FormCallbacksAndDefaultValue.md)**, for gaps 5 and 8, and the NativeControlFaceUp question.
- **[ValidityMirroring.md](../../../ceFeatures/el-maker/face-up/Chats/ValidityMirroring.md)**, for gap 7.

**Gap 5 is in scratch-box too, measured:** after `form.reset()`, a checked box stays checked, and the form data is **empty**, so every scratch-box drops out of the form.

**Gap 7, measured:** `<tm-text-field type=email>` with a bad address is `:valid`, and `form.checkValidity()` is `true`, though the inner input reports the error.

**On your questions:**
- **5 and 8** are one fix in face-up: the form callbacks set the *host's* properties (and let the merges flow back), and `value` stops being a source of truth, so the attribute stays the default value, as on native inputs.
- **NativeControlFaceUp:** I'd work it into face-up, not add a second form feature to el-maker. What's generic goes in face-up for everyone. The native-control parts (synchronous `value` on `input`, re-dispatching `change`, validity mirroring) become one opt-in option, `control: "<selector>"`. Then `shared/NativeControlFaceUp.js` can be deleted.

## Bruce's Response -- face-up changes completed

The above changes have been implemented and the package updated.  Can you reduce the custom logic in this package in favor of the more generic functionality just imported?

Please add your notes below and a summary of the remaining items that would still be usesful to fix before moving on to the next component.



## Claude's Implementation Notes IV

`tm-text-field` now uses the catalog face-up (el-maker 0.0.32), and **`shared/NativeControlFaceUp.js` is deleted.** Nothing is committed.

### What changed

| File | Change |
|---|---|
| [text-field/el-maker.mjs](../text-field/el-maker.mjs) → `el-maker.json` | `faceUp` has no `spawn`. Its `customData` adds `control: '.control[data-active]'`. Two new merges: one moves `data-active` between the `<input>` and the `<textarea>` when `multiline` changes, and one, placed last, calls `faceUp.revalidate()` when `type`, `required`, `disabled`, `formDisabled`, `readOnly` or `multiline` change. `revalidate` is added to `withMethods`. |
| [text-field/root.html](../text-field/root.html) | The `<input>` starts with `data-active`, since it's the default, non-multiline case (see "Races" below) |
| `shared/NativeControlFaceUp.js` | Deleted. face-up now does all five of its jobs |
| [tests/text-field.spec.mjs](../tests/text-field.spec.mjs) | Three new tests (below) |
| [tests/text-field-ssr.spec.mjs](../tests/text-field-ssr.spec.mjs) | The first validity check after hydration now waits for it to settle (see "Races") |

The merge that ORs `disabled` with `formDisabled` stays; face-up now sets `host.formDisabled`.

**What tree-mui still has of its own:** `shared/SyncRoundabout.js` (gap 4 is still open in roundabout), and the stand-in CSS on the SSR page. The `shared/` folder now holds only `SyncRoundabout.js`.

### New tests

1. **`type=email` validity reaches the form:** with `not-an-email`, the host is `:invalid` and `typeMismatch` is set, with the browser's message; a valid address clears it. This failed before (gap 7).
2. **Typing leaves the `value` attribute alone,** `defaultValue` returns it, and a reset goes back to it.
3. **`multiline` switches the control face-up reads:** `data-active` moves to the `<textarea>`, typing in it reaches `value`, and its validity (`required`) is what counts.

**Results:** 22 tests, **264 of 264 passing** across three runs with `--repeat-each 4` (Chromium).

### Races found, and fixed

Running each test several times in parallel showed failures that a single run didn't:

1. **Early typing was missed.** At first, `data-active` was only set by its merge. Under load that merge lands a little after the element is defined. Until then, face-up's `control` selector matched nothing, so typing didn't update `host.value` and `change` wasn't re-dispatched. That's why the reset test failed: the fill never reached `host.value`, so the reset set the same value again, nothing changed, and the input kept the typed text. **Fixed** by putting `data-active` on the `<input>` in `root.html`.
2. **A required field is briefly valid after it's defined.** With `control`, face-up takes `valueMissing` from the inner control. The inner control only gets `required` from a merge, a moment after the element is defined, so for that moment the field counts as valid. The SSR test caught it, checking validity right after hydration. **Worked around** in the test with `expect.poll`. The real fix belongs in face-up (first item below).

## Remaining items worth fixing before the next component

In priority order, for `tm-select` and beyond:

1. **face-up: keep its own `required` check when `control` is set** (race 2 above). If `host.required` and the value is empty, report `valueMissing` without waiting for the control. That closes the window right after definition, and after `required` changes at run time.
2. **roundabout: apply `defaultPropVals` and attribute values synchronously** (gap 4, and the reason for `SyncRoundabout`). `assignGingerly` is already loaded at that point, so the `import().then()` isn't needed. Then `shared/SyncRoundabout.js` can go, and every component gets SSR handoffs that don't lose values.
3. **assign-gingerly: find `onAssigned` through the prototype chain** (gap 3). Only `SyncRoundabout` needs the redeclaration now. With item 2 it disappears anyway, but every future penciled-in subclass would hit it.
4. **imp-h / templ-maker: pass on `shadowrootdelegatesfocus`** (gap 9). `host.focus()` does nothing today. It matters more for Select, and would also let focus survive the SSR handoff.
5. **tm-text-field: forward `pattern`, `minLength`, `maxLength`, `min`, `max`, `step`** (MUI's `slotProps.htmlInput`). Validity mirroring now reports them, but nothing passes them to the inner control. Each needs a forwarding merge and a place in the `revalidate` merge.
6. **The SSR handoff on 3G:** the typed letters disappear for a few seconds before coming back (your earlier observation). Not investigated yet. Worth understanding before more components copy the pattern.

Lower priority, from before:
- **assign-gingerly paths:** a method in the middle of a path takes the next segment as its argument (gap 10).
- **el-maker:** can't add a feature that isn't in the catalog (gap 11).
- **soak-up:** doesn't bring focus over at the handoff.
- **scratch-box:**
  - its README's `data-for` claim is wrong;
  - after a reset it submits nothing, because its boolean value has no `value` attribute;
  - be-gone pins roundabout-lib 0.0.30, so scratch-box doesn't get roundabout's newer fixes.
- **The TextField differences from MUI** listed in Implementation Notes I: defaults are reflected as attributes, `hiddenLabel`, `id` forwarding, `slotProps`, and dark-mode defaults.

## Bruce's response -- chat items

> 1. **face-up: keep its own `required` check when `control` is set** (race 2 above)

Please create a chat item for this in [face-up](../../../ceFeatures/el-maker/face-up/Chats/)

> 2. **roundabout: apply `defaultPropVals` and attribute values synchronously**

Please create a chat item in [roundabout](../../../roundabout/Chats/).

> 3. **assign-gingerly: find `onAssigned` through the prototype chain** (gap 3).

Please create a chat item in [assign-gingerly](../../../beGingerly/assign-gingerly/docs/Chats/)

## Claude's Response IV

The three chats are created. Each is a proposal only, and no code is changed:

1. [face-up/Chats/RequiredBeforeControlSyncs.md](../../../ceFeatures/el-maker/face-up/Chats/RequiredBeforeControlSyncs.md): while face-up's `required` and the control's disagree, face-up decides `valueMissing`. All other flags still come from the control. It also seeds `required` from the host in the constructor.
2. [roundabout/Chats/SyncInitialValues.md](../../../roundabout/Chats/SyncInitialValues.md): `RoundaboutFeature` applies `{ ...defaultPropVals, ...attribute values }` in one synchronous `assignGingerly` call. `roundaboutFeature.js` already imports `assignGingerly` statically, so the `import()` isn't needed. It's what `SyncRoundabout` does today.
3. [assign-gingerly/docs/Chats/Features/CustomElementFeatures/InheritedOnAssigned.md](../../../beGingerly/assign-gingerly/docs/Chats/Features/CustomElementFeatures/InheritedOnAssigned.md): drop the `Object.hasOwn` check, so a subclass inherits its base's `onAssigned`. It asks whether there was a reason for the check.

Once 1 and 2 land, tree-mui can drop the `expect.poll` workaround and `shared/SyncRoundabout.js`.

## Bruce's Response - first three

I went to all three packages and had Claude update them accordingly, and I just ran npm run update.

Can you please confirm the changes are in and reduce redundancy as applicable?

## Claude's Implementation Notes V

**Status:** done and tested. Nothing is committed.

### The changes are in

| Package | Installed | Checked in `node_modules` |
|---|---|---|
| el-maker (face-up) | 0.0.33 | `FaceUp.js` seeds `required` from the host, and decides `valueMissing` while it and the control disagree |
| assign-gingerly | 0.0.114 | `assignFeatures.js` no longer has the `Object.hasOwn` check on `onAssigned` |
| roundabout-lib | 0.0.40 | `roundaboutFeature.js` applies starting values in `applyStartingValues`, synchronously |

be-gone and soak-up still pull in their own older copies of roundabout-lib (0.0.30) and assign-gingerly. These don't affect `tm-text-field`, which uses the top-level copies through el-maker.

### What I removed

- **`shared/SyncRoundabout.js`**, and with it the `shared/` folder. The roundabout feature in [el-maker.mjs](../text-field/el-maker.mjs) no longer has a `spawn`, and `el-maker.json` was regenerated. tree-mui now has no custom feature code: every feature is the catalog's.
- **The `expect.poll` in [text-field-ssr.spec.mjs](../tests/text-field-ssr.spec.mjs).** The validity check right after hydration is a plain check again.
- **[docs/SSR.md](../docs/SSR.md):** `SyncRoundabout` is gone from "The pieces", step 5 and the checklist. Step 5 now says roundabout-lib 0.0.40 or later is needed, and nothing else.

### Tests

- **The full suite passed three times with `--repeat-each 4`:** 22 tests, 264 of 264.
- **The SSR test passed alone with `--repeat-each 20`:** 40 of 40.

Both of these failed without the fixes:

- **The SSR handoff:** values set right after the element is defined are kept.
- **A required field right after hydration:** the form is invalid immediately.

### Still open, before the next component

Items 1 to 3 are done. From the earlier list:

4. **imp-h / templ-maker:** pass on `shadowrootdelegatesfocus`, so `host.focus()` works.
5. **tm-text-field:** forward `pattern`, `minLength`, `maxLength`, `min`, `max` and `step`, each with a place in the `revalidate` merge.
6. **The SSR handoff on 3G:** the typed letters disappear for a few seconds.

The lower-priority items are unchanged. One of them can now be tested: with defaults applied synchronously, a `defaultPropVals` entry for a reflected attribute (gap 2) might no longer overwrite the author's attribute. I haven't tried it. `valIfNull` works, so there's no need to change it.

## Bruce's Response -- imp-h and templ-maker

Can you please add chats to [imp-h](../../../ssring/imp-h/Chats)  and [templ-maker](../../../ceFeatures/el-maker/templ-maker/Chats) (folders not yet created) to layout the changes proposed to pass on `shadowrootdelegatesfocus`, so `host.focus()` works.

## Claude's Response V

Both chats are created. Each is a proposal only, and no code is changed:

- **[imp-h/Chats/ShadowRootOptions.md](../../../importing/imp-h/Chats/ShadowRootOptions.md):** read `shadowrootdelegatesfocus`, `shadowrootclonable` and `shadowrootserializable` from the `<template>` tag around `<?start>` in the imported file, and pass them to `attachShadow`. Also copy them onto the template imp-h stores in `<head>`.
- **[templ-maker/Chats/ShadowRootOptions.md](../../../ceFeatures/el-maker/templ-maker/Chats/ShadowRootOptions.md):** in `onAssigned`, read the options from the seed's actual `ShadowRoot` (`delegatesFocus`, `clonable`, `serializable`), and pass them to `attachShadow` for every other instance.

**The imp-h chat is in `importing/imp-h`, not `ssring/imp-h`.** tree-mui installs imp-h 0.0.6, which is `importing/imp-h` (the one with `precede`). `ssring/imp-h` is 0.0.5. That chat asks whether `ssring/imp-h` should be retired.

The two changes are independent:

- **templ-maker's alone** fixes pages whose first element is server-rendered declarative shadow DOM. Today only that first element gets `delegatesFocus`.
- **imp-h's** is needed for the imp-h path the demos use.

After both, tree-mui only has to add `shadowrootdelegatesfocus` to the `<template>` in `text-field/root.html`.

## Bruce's Response -- forward `pattern`, `minLength`, `maxLength`, `min`, `max` and `step`

I've updated this package with the changes made to imp-h and templ-maker.  I think at least one supporting change was already made in this package, but if any other supporting changes are needed please do so.

In addition, let's please move on to:

>  5. **tm-text-field:** forward `pattern`, `minLength`, `maxLength`, `min`, `max` and `step`, each with a place in the `revalidate` merge.

How do you propose doing that?  Does that require changes to any supporting packages?

## Claude's Response VI

### Part 1: `delegatesFocus`, applied and tested

**The packages:** imp-h 0.1.1 and el-maker 0.0.34 (templ-maker) are installed and do what the chats proposed. The supporting change you mentioned is in: `text-field/root.html` has `<template shadowrootmode="open" shadowrootdelegatesfocus>`.

Measured in Chromium, on both demo pages:

- **All 36 instances on text-field.html** have `shadowRoot.delegatesFocus === true`, not only the first. So do the 3 on text-field-ssr.html.
- **`host.focus()` focuses the shown control:** the `<input>`, or the `<textarea>` when `multiline`.
- **A button slotted into the start adornment doesn't take focus,** although it comes first on screen. Slotted content isn't in the shadow tree.

**Other changes I made here:**

- **The two `autoFocus` merges are now one,** which calls `?.focus` on the host. The browser picks the shown control, so the `multiline` / not-`multiline` split isn't needed any more.
- **Three tests added to `tests/text-field.spec.mjs`:**
  - autofocus on a `multiline` field focuses the `<textarea>`. This wasn't tested before, and checks the merged rule.
  - `host.focus()` focuses the shown control, and not a slotted adornment button.
  - every instance delegates focus.
- **`el-maker.json` regenerated.**

The CSS keys off `.control:focus`, not `:host(:focus)`, so no styling changed.

**Results:** 25 tests, 300 of 300 over three runs of `--repeat-each 4`.

**One thing to know:** `npm run update` brought in a newer Playwright, whose browser wasn't installed, so the first run failed at launch. I ran `npx playwright install chromium`. Other repos on that Playwright will need the same.

**Now possible, not done:** soak-up could hand focus over at the SSR handoff, by calling `focus()` on the element that absorbed the focused stand-in. That's a soak-up change, on the lower-priority list.

### Part 2: forwarding `pattern`, `minLength`, `maxLength`, `min`, `max` and `step`

**No supporting package needs to change.** It's config in `text-field/el-maker.mjs` and `types.d.ts`, using assign-gingerly's ` :=` attribute operator.

#### Why ` :=` and not property assignment

These constraints are off by default, and must be removable again. Assigning a missing value to the native property doesn't remove anything. Measured:

| Assignment | Result |
|---|---|
| `input.maxLength = null` | `maxlength="0"`: **every** non-empty value is too long |
| `input.pattern = null` | `pattern="null"`: only the text "null" matches |

So `toBothControls` (which assigns properties) can't be used for them. The ` :=` operator sets the attribute, and **removes** it for `null`, `undefined` or `false`. I checked this through `assignFrom`, the way merges call it, with the installed assign-gingerly 0.0.114:

- `maxLength: 3` and `pattern: '[0-9]+'` give `maxlength="3" pattern="[0-9]+"`.
- Setting both back to `null` / `undefined` removes both attributes.

#### The proposal

**1. Props and attributes,** named as on a native `<input>`. Like `type` and `placeholder`, they're plain attributes, not sources of truth, and have no defaults (none means no constraint):

| Property | Attribute | Type | Forwarded to |
|---|---|---|---|
| `pattern` | `pattern` | string | `<input>` only |
| `minLength` | `minlength` | Number | `<input>` and `<textarea>` |
| `maxLength` | `maxlength` | Number | `<input>` and `<textarea>` |
| `min` | `min` | string | `<input>` only |
| `max` | `max` | string | `<input>` only |
| `step` | `step` | string | `<input>` only |

- **`min`, `max` and `step` stay strings,** as on a native input. They work for `type=date` and `time` as well as `number`, and `step` can be `any`.
- **A `<textarea>` only supports `minlength` and `maxlength`.** It has no `pattern`, `min`, `max` or `step`, so those go to the `<input>` only.

**2. One forwarding merge:**

```js
{
    // Constraints are attributes: ` :=` removes them when null, where
    // assigning the property would set maxlength=0 or pattern="null".
    ifKeyIn: [props.pattern, props.minLength, props.maxLength, props.min, props.max, props.step],
    ifAllOf: [props.inputEl],
    assign: {
        '?.inputEl?.pattern :=': '?.pattern',
        '?.inputEl?.minlength :=': '?.minLength',
        '?.inputEl?.maxlength :=': '?.maxLength',
        '?.inputEl?.min :=': '?.min',
        '?.inputEl?.max :=': '?.max',
        '?.inputEl?.step :=': '?.step',
        '?.textareaEl?.minlength :=': '?.minLength',
        '?.textareaEl?.maxlength :=': '?.maxLength',
    }
},
```

**3. Add the six to the `revalidate` merge's `ifKeyIn`.** It already comes last, after all the forwarding merges.

**4. `types.d.ts`:** the six props, each with a "MUI: `slotProps.htmlInput.…`" note, like `readOnly`'s.

#### Things to know

- **`tooShort` / `tooLong` only appear after a user edit,** as on a native input. A value set by script that's too short is still valid. `maxlength` also stops the user typing more, so `tooLong` is rare.
- **SSR:** the server writes the same constraints on the stand-in inputs (already in SSR.md's checklist) and on the real element. soak-up doesn't need to copy them, since they're attributes, not typed state.
- **MUI** puts these in `slotProps.htmlInput` (formerly `inputProps`). Flat attributes match how this element already handles `type`, `placeholder`, `readonly` and `autocomplete`.

#### Suggested tests

- `pattern="[0-9]+"` with "abc" typed: `patternMismatch`, the form is invalid, and the message is the browser's.
- `type=number min=1 max=10` with 11: `rangeOverflow`. With 0: `rangeUnderflow`. With `step=2` and 3: `stepMismatch`.
- `minlength=3` with "ab" typed with the keyboard: `tooShort`.
- `maxlength=3` on a `multiline` field: the `<textarea>` stops at 3 characters.
- Setting `pattern` at run time, with no value change, makes the field invalid. Setting it back to `null` removes the attribute and makes the field valid.

#### Optional, while there

- **`autoComplete` could use ` :=` too.** Its default `''` currently writes `autocomplete=""` on both controls. That's harmless, since empty means the default, but it's noise in the DOM.
- **Other `htmlInput` attributes** could follow the same pattern if wanted: `inputMode`, `enterKeyHint`, `spellcheck`. They have no validity effect, so they wouldn't go in the `revalidate` merge.

Shall I implement it as proposed?

## Bruce's Response -- Please Implement

Please implement and add implementation notes below.



## Claude's Implementation Notes VI

**Status:** implemented and tested. Nothing is committed. No supporting package was changed.

### What changed

| File | Change |
|---|---|
| [text-field/el-maker.mjs](../text-field/el-maker.mjs) | The six props, their attributes, one forwarding merge, the `revalidate` merge, and a guarded `value` merge (see "One more fix") |
| `text-field/el-maker.json` | Regenerated |
| [text-field/types.d.ts](../text-field/types.d.ts) | The six props, each with its `slotProps.htmlInput` name. A stale "ResettingFaceUp" comment now says face-up |
| [tests/text-field.spec.mjs](../tests/text-field.spec.mjs) | Six new tests |
| [docs/SSR.md](../docs/SSR.md) | The stand-in constraints list includes the new ones, and says to write them on the real element too |

**As proposed:**

- **`pattern`, `minLength`, `maxLength`, `min`, `max`, `step`** are plain attributes (`pattern`, `minlength`, `maxlength`, `min`, `max`, `step`), with no defaults and not reflected. `minLength` and `maxLength` are Numbers. The others stay strings.
- **One merge forwards them with ` :=`.** The `<textarea>` gets only `minlength` and `maxlength`.
- **All six are in the `revalidate` merge** and in `propagate`.

**The optional `autoComplete` cleanup is done too.** It's in the same ` :=` merge, and its `''` default is gone, so an unset `autoComplete` writes no `autocomplete` attribute. `el.autoComplete` is now `undefined` rather than `''` when unset, as in MUI. I didn't add `inputMode`, `enterKeyHint` or `spellcheck`.

### One more fix: typing no longer loses `tooShort`

The `minlength` test failed 3 runs out of 5. **The browser's own `<input>` didn't report `tooShort`,** so face-up was mirroring it correctly. The cause:

1. Typing updates `host.value` through face-up.
2. The `value` merge (`toBothControls`) writes `host.value` back into the `<input>`, the same text it already holds.
3. **Setting a control's `value` from script, even to the same text, makes the browser treat the value as not edited by the user.** `tooShort` and `tooLong` only apply to user edits, so they vanish. I checked this on a plain `<input minlength=3>`: after typing "ab", `tooShort` is `true`, and after `input.value = input.value`, it's `false`.

It was flaky because it depends on whether the write-back lands after the last keystroke.

**Fix:** the `value` merge now only writes when the text differs, with assign-gingerly's comparison guard:

```js
'?.inputEl?.value ?=': [['?.inputEl?.value', '!==', '?.value'], '?.value'],
'?.textareaEl?.value ?=': [['?.textareaEl?.value', '!==', '?.value'], '?.value'],
```

A value set from script still reaches both controls (the "setting value updates the native control" and reset tests cover that). This bug was already there before this change. `minlength` just made it visible, since nothing used `tooShort` until now.

**Worth knowing for the next component:** any element that copies its `value` back into a native control should use the same guard. It could become a note in el-maker's NewCustomElement.md. Or face-up could do the write-back itself when `control` is set, skipping it when nothing changed. I'd wait until Select shows whether it needs the same thing.

### Tests

The new tests create their fields inside the test, each in its own `<form>`:

- **`pattern`:** "abc" gives `patternMismatch` only, the form is invalid, and the message is the browser's. "123" is valid.
- **`type=number min=1 max=10 step=2`:** 11 gives `rangeOverflow`, -1 `rangeUnderflow`, 4 `stepMismatch` (steps count from `min`), and 5 is valid.
- **`minlength=3`,** typed with the keyboard: "ab" gives `tooShort` and an invalid form, and "abc" is valid. The same on a `multiline` field's `<textarea>`.
- **`maxlength=3` on a `multiline` field:** typing "abcdef" stops at "abc".
- **At run time:** setting `pattern` on a filled field makes it invalid with no value change. Setting `pattern` to `null` removes the attribute and makes it valid. `maxLength` set and then set back to `null` adds and removes the attribute on both controls.
- **No constraint or `autocomplete` attributes** on either control when none are set.

**Results:**

- **The full suite passed three times with `--repeat-each 4`:** 31 tests, 372 of 372.
- **The SSR test alone with `--repeat-each 20`:** 40 of 40.
- **The `minlength` test alone with `--repeat-each 10`:** 10 of 10, against 2 of 5 before the fix.

### Still open

From the earlier list, only item 6 is left: on 3G, the typed letters disappear for a few seconds at the SSR handoff. The lower-priority items are unchanged. With `delegatesFocus` in, soak-up's focus handoff could now be done.

## Bruce's Response -- Observations at 3g

I've confirmed, with the ?highlight enabled, that if I type while the background color is off-white, there are a few seconds when I see a text box with no material design label, white background.  If I type in that white text box, the original letters I typed in native mode get lost.

Vaguely, I think maybe the few seconds is due to rendering the HTML from the include, before the hydration has finished.  Is there anyway to verify this?  Can you think of a way of solving this?  I'm okay with disabling the input element during the hydration.
## Claude's Response VII

**Short version:** your hypothesis was close. The cause isn't the imported HTML rendering early. It's the component being defined about 2 seconds before it can run its merges. I measured it, found what it waits for, and closed the gap in the demo with a one-line interim fix. The real fix is a small roundabout change. Disabling the input isn't needed.

### How I verified it

I used a Playwright script with DevTools' 3G profile (300 ms latency, about 700 kb/s down):

- **Typing:** it types "Gra" into the first stand-in as soon as it appears.
- **Sampling:** every 50 ms it records what's on screen: the stand-ins, whether `tm-text-field` is defined, and for each real field its visibility, shadow DOM, styles, label text, inner input value and `host.value`.
- **Network:** it also records each module's load times from the browser's resource timings.

The script is kept at C:\Users\ander\AppData\Local\Temp\claude\1c93311011f53eaa\9e2d0e63-5df7-4236-899e-3e475c823cf6\scratchpad\probe3g.spec.mjs. It isn't in `tests/`, since it takes about 15 seconds.

### What it showed

| Time | State |
|---|---|
| 0.5 s | Stand-ins shown (tinted with `?highlight`). "Gra" typed. |
| 6.0 s | `root.html` has arrived. The first `tm-text-field` has its shadow DOM, but **is still hidden** by the `fieldset:has(.stand-in)` rule. |
| 10.5 s | `tm-text-field` is defined. soak-up absorbs the stand-ins, so they're removed and the real fields are shown. `host.value` is "Gra" and `host.label` is "First name". **But the inner `<input>` is empty and the label text is blank.** |
| 10.5–12.4 s | **The gap.** This is your white box with no label: the styles are there, but nothing has been copied into the shadow DOM yet. Typing in it sets `host.value` to the new letters, replacing "Gra". |
| 12.4 s | The merges run. Label, helper text and input value appear. |

So the imported HTML isn't the problem: it's hidden until the handoff, as intended. The gap is after the definition.

### Why the merges are late

The element is defined only after roundabout's `makeRoundaboutReady` has finished. I checked that roundabout was ready at that moment, so that part works. `makeRoundaboutReady` preloads roundabout's own processors (`merges.js`, `compacts.js`, …). But the **first merge** then does:

```js
const { assignFrom } = await import('assign-gingerly/assignFrom.js');
```

`assignFrom.js` isn't loaded yet, and it has two more levels of imports of its own (`resolveIdRef`, `inferredAssignments`, `snippets`, `syncOps/registry`, then `microJoin`, then `inferencer` and `treeSpec`). On 3G, that chain is three round trips after the definition: `assignFrom.js` loaded from 10.83 to 11.55 s, and its imports until 12.70 s.

### The interim fix, done

[demo/text-field-ssr.html](../demo/text-field-ssr.html) now also imports `assign-gingerly/assignFrom.js` next to `el-maker/def.js`, with a comment. It loads in parallel, long before the element is defined. The same script, run three times:

- **The gap is gone.** The page goes straight from the stand-ins to filled real fields: label "First name", and "Gra" in the input, within 20 ms of the definition.
- **Typing never lands in an empty field.**

The full suite still passes. [docs/SSR.md](../docs/SSR.md)'s "Known limitations" now explains the cause and shows this import.

**It's a race, though, not a guarantee.** It works because `assignFrom` has about 10 seconds to load while the rest arrives. A page that defines the element sooner could still see the gap.

### The real fix: roundabout preloads `assignFrom`

In `makeRoundaboutReady`, add `assign-gingerly/assignFrom.js` to the imports it awaits when the config has `merges` or `compacts` (both call `assignFrom`). That's one line next to the existing processor imports.

- **What it gives:** the element is then only defined once everything its first merge needs is loaded, on any page and any network. Pages need no extra import, and the demo's import can go.
- **It helps outside SSR too:** any el-maker component on a slow network currently renders its shadow DOM without its text for that time after it's defined.
- **A test for it,** in roundabout or tree-mui: hold back `assignFrom.js` with `page.route` for 2 seconds, and check that when `whenDefined` resolves, the first merge's result is already there. The page-level import fails this test, which shows why roundabout should do it.

### Other options I considered

- **Disabling the input during hydration:** not needed with the fix. It would also still show an empty field with no label for those 2 seconds.
- **soak-up waiting for a "ready" signal** before it removes the stand-ins: a good safety net if other late loads turn up, but it needs a convention for "ready". With the roundabout fix, defined means ready.

### Separate, and bigger: the 10 seconds

On 3G, the element takes about 10.5 s to be defined. That's a chain of about 90 small modules, many loaded one after another because each one's imports are only found once it arrives. The stand-ins make this usable, but `<link rel=modulepreload>` hints for the deepest chains, or a bundle for production, would cut it a lot. That's a topic of its own. I'd raise it once more components exist.

### Next

Shall I create a chat in roundabout for preloading `assignFrom`?

## Bruce's Response -- preloading assignFrom

I confirmed the fix.  Please create the chat in [roundabout](../../../roundabout/Chats/).
## Claude's Response VIII

I created [roundabout/Chats/PreloadAssignFrom.md](../../../roundabout/Chats/PreloadAssignFrom.md). It proposes:

- `makeRoundaboutReady` preloads `assign-gingerly/assignFrom.js` when the config has merges or assign compacts. It also preloads `assignGingerly.js` when the config has compacts, actions, handlers or infractions, because those processors load it lazily too.
- A test that holds back `assignFrom.js` with `page.route` and checks that the merge's result is already there when `whenDefined` resolves.

Once that's released, I'll remove the interim import from `demo/text-field-ssr.html`, update `docs/SSR.md`, and rerun the 3G probe.

## Bruce's Response -- updated

Packages updated.  Please remove the interim import, update docs/SSR.md and rerun the 36 probe.
## Claude's Implementation Notes VIII

**Installed:** roundabout-lib 0.0.41 and el-maker 0.0.35. `makeRoundaboutReady` now preloads `assignFrom.js` and `assignGingerly.js`. be-gone and soak-up still nest roundabout-lib 0.0.30, which doesn't matter here.

**Changes:**

- `demo/text-field-ssr.html`: removed the interim `import 'assign-gingerly/assignFrom.js'` and its comment.
- `docs/SSR.md`:
  - Removed the "slow network" bullet from Known limitations.
  - Step 5 now also says the component must be able to render as soon as it's defined, because soak-up removes the stand-ins at that moment. It says roundabout-lib 0.0.41+ does this.

**3G probe, three runs, without the page-level import:**

| | Before (0.0.40, no import) | Now (0.0.41) |
|---|---|---|
| Defined | ~10.5 s | ~12.2–12.4 s |
| Label and "Gra" in the real field | ~12.4 s | within 40 ms of definition |
| Empty, unlabelled real field shown | ~1.9 s | never: stand-ins, then filled fields |

Definition now waits for assign-gingerly instead of the first render, so the time until the user sees finished fields is about the same. The difference is that nothing empty is shown in between, and typing never lands in an unfilled field.

**Tests:** 62/62 (`--repeat-each 2`).

The roughly 12 seconds is still the chain of about 90 modules loading largely one after another, the separate topic from Response VII.
