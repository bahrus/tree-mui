# Button

## Bruce's Ask

Now that [text-field's](./TextField.md) issues have been worked through, let's please move on to implementing in a similar way the equivalent of mui's Button component.

Please add your implementation notes below, unless clarifications are needed first.
## Claude's Implementation Notes I

`<tm-button>` is built the same way as `tm-text-field`: HTML-first, with the catalog features (face-up, truth-sourcer, roundabout, templateMaker) and no element-specific JavaScript. All 21 new tests pass, and the whole suite passed 260 of 260 (`--repeat-each 5`). Nothing is committed.

I didn't stop for clarifications. Where a choice was needed, I followed MUI and flagged it below (see "Decisions to confirm").

### Files

| File | What it is |
|---|---|
| [button/root.html](../button/root.html) | Declarative shadow DOM: a native `<button>` (and an `<a>` for `href`), and all the MUI look and feel in CSS |
| [button/el-maker.mjs](../button/el-maker.mjs) → `el-maker.json` | Merges, compacts, attribute parsing, feature wiring (`npm run build-button`, new in package.json) |
| [button/types.d.ts](../button/types.d.ts) | `EndUserProps` (the MUI-named API), parts and slots |
| [demo/button.html](../demo/button.html) | Rebuilds the sections of MUI's Button demo page, plus forms and theming |
| [tests/button.spec.mjs](../tests/button.spec.mjs) | Playwright tests |

The README's component table and demo instructions list it too.

### What works

- **Variants, sizes, colors:**
  - `variant=text|outlined|contained` (text is the default, as in MUI);
  - `size=small|medium|large`: 30.75, 36.5 and 42.25 px high, as in MUI, with MUI's per-variant padding and font sizes, and the 64 px minimum width;
  - `color=primary|secondary|success|error|info|warning|inherit`, including MUI's grey contained style for `inherit`.
- **States:** hover (tint, darker contained, more elevation), active and keyboard-focus elevation for contained, `disable-elevation`, `disabled`, `full-width`.
- **Icons:** `start-icon` and `end-icon` slots, with MUI's margins (-4/8 px, -2 px when small) and icon sizes (18, 20, 22 px). An icon added later is picked up.
- **Loading:**
  - `loading` disables the button and shows MUI's 16 px indeterminate CircularProgress in CSS.
  - `loading-position=center` (the default) hides the label. `start` and `end` put the spinner in the icon's place and keep the label.
  - A `loading-indicator` slot replaces the spinner, as MUI's `loadingIndicator` does.
- **Links:** with `href`, it renders an `<a>` (with `target`, `rel` and `download`), as MUI does. Setting or removing `href` later switches between the two. A disabled link leaves the tab order and gets `aria-disabled`.
- **Ripple (MUI's TouchRipple):**
  - It starts where the pointer goes down, sized to reach the far corner, as MUI sizes it, and fades when released.
  - With Space, it starts from the middle.
  - Keyboard focus shows the pulsating focus ripple.
  - `disable-ripple` and `disable-focus-ripple` turn them off.
  - All of it is CSS: `:active`, `:focus-visible`, and container query units for the size. The only script is a merge that sets the pointer's position as two custom properties.
- **Forms:** the host is form-associated through face-up.
  - `type=submit` submits the form, with constraint validation first. `type=reset` resets it. The `form` attribute works for a button outside the form.
  - Calling `preventDefault()` in a click listener cancels the submit, as on a native button.
  - A disabled `<fieldset>` disables the button and stops the submit.
  - Enter and Space activate it.
- **Focus:** `host.focus()` focuses the inner button (`shadowrootdelegatesfocus`).
- **Theming:** the same MUI CSS-variable names as text-field, plus `-dark` and `-contrastText` per color, `--mui-shadows-{2,4,6,8}`, `action-hoverOpacity` and `action-disabledBackground`, and `Button-inheritContained{Bg,HoverBg}`.
- **Properties:** setting `variant`, `size`, `fullWidth`, `disableElevation`, `loading` and so on from JavaScript updates the attributes the CSS keys off.

### How the form part works

The inner `<button>` is in the shadow root, so it has no form owner and can't submit anything itself. It's always `type=button`. Two merges do the submitting:

1. A compact stores each click event (`'?.clickEvent': '?.'`). A merge with `delay: 0` keeps it as `activation` unless `defaultPrevented`. The delay is needed because roundabout's listener on the inner button runs before the author's listeners on the host, which could still call `preventDefault()`.
2. On `activation`, `'?.faceUp?.form?.requestSubmit| ?=': [['?.type', 'submit'], true]`, and the same with `reset`.

face-up is used without `integrateWithRoundabout`. A button has no value of its own to put in the form data, so I only need its form association: `faceUp.form`, and `host.formDisabled` from a disabled fieldset.

### Decisions to confirm

1. **The default `type` is `button`, as in MUI**, not `submit` as on a native `<button>`. A `tm-button` in a form only submits with `type=submit`. That matches MUI code being ported, but it surprises anyone expecting native behavior.
2. **`href` moves the content between the `<button>` and the `<a>`.** Slots can only appear once in a shadow root, so a merge appends the content wrapper to whichever is shown. That keeps a real link, so middle-click, the context menu and "open in new tab" work.

### Gaps found in the libraries and the platform

1. **assign-gingerly: a ` ?=` condition ignores the `!` and `!!` markers.** `['!?.href', x]` treats `'!?.href'` as a literal string, which is always truthy, so the guard always passes. In values (`'?.isLink': '!!?.href'`) the markers work. I worked around it with a derived `isLink` and an equality guard. It's easy to get wrong silently, so it would be worth fixing in assign-gingerly, or at least documenting in ternary-assignment.md.
2. **A form-associated custom element can't be a form's submitter.** This is a platform limit, not one of ours:
   - its `name` and `value` aren't added to the form data;
   - `SubmitEvent.submitter` is `null`;
   - there's no `formaction`, `formmethod` or `formnovalidate`;
   - pressing Enter in a text field doesn't submit through it (implicit submission needs a native submit button).

   For that reason I left `name` and `value` out of the API for now.
3. **DOM clobbering:** a form control with `id` or `name` `reset` or `requestSubmit` replaces the form's method, so the merge calls nothing. My first demo had `id=reset` on the reset button. A native button doesn't have this problem. A small face-up addition would fix it and make the merges simpler: `faceUp.requestSubmit()` and `faceUp.resetForm()`, calling `HTMLFormElement.prototype.requestSubmit.call(form)` and `HTMLFormElement.prototype.reset.call(form)`.
4. **face-up assumes a value.** On form reset, face-up sets its value from the host's `value` attribute. A `tm-button value="x"` would then start adding itself to the form data after a reset. It can't happen with the current API (no `value`), but if face-up gets item 3's methods, an option for value-less controls could go with them.

### Smaller differences from MUI, all fixable later

- **Defaults get reflected:** `variant=text color=primary size=medium` appear as attributes, as on text-field.
- **ARIA on the host isn't forwarded** to the inner button (`aria-label`, `aria-pressed`, `aria-expanded`, `aria-haspopup`, `aria-controls`). Text buttons get their name from the slotted text, but icon-only buttons (IconButton) will need forwarding. ` :=` merges would do it.
- **The ripple:** released before 550 ms, it jumps to full size and then fades. MUI keeps growing while it fades. The keyboard ripple is a bit bigger than MUI's.
- **Not done:**
  - the `component` prop (MUI's "File upload" demo uses `component="label"`);
  - `autoFocus`;
  - touch devices' `(hover: none)` styles;
  - server rendering (a stand-in native button, following docs/SSR.md).
- **Separate components, for later:** IconButton, ButtonGroup, ToggleButton, Fab.

### Suggested next steps

1. Decide on the default `type` (item 1 of "Decisions to confirm").
2. Chats for gap 1 (assign-gingerly) and gaps 3–4 (face-up), if you agree.
3. ARIA forwarding, then IconButton, which reuses this template and ripple, with `centerRipple`.


## Bruce's Response I

> 1. Decide on the default `type` (item 1 of "Decisions to confirm").

Using button, consistent with MUI, seems correct.

> 2. **`href` moves the content between the `<button>` and the `<a>`.**

Ok

> 1. **assign-gingerly: a ` ?=` condition ignores the `!` and `!!` markers.**

Can you please create a [chat](../../../beGingerly/assign-gingerly/docs/Chats/) item for this?

> 2. **A form-associated custom element can't be a form's submitter.**

Noted.  I believe the standards bodies are [looking](https://github.com/MicrosoftEdge/MSEdgeExplainers/issues/1353) [into](https://github.com/WICG/webcomponents/issues/814) [this](https://github.com/MicrosoftEdge/MSEdgeExplainers/blob/main/PlatformProvidedBehaviors/explainer.md).  I'll start monitoring more closely for progress on this front.

Can you also create a [chat item](../../../ceFeatures/el-maker/face-up/Chats/) for:

> 3. **DOM clobbering:** 

and 

> 4. **face-up assumes a value.**

if that makes sense?
## Claude's Response II

Both chats are created:

- **[assign-gingerly: MarkersAndRootRefsInTernary.md](../../../beGingerly/assign-gingerly/docs/Chats/AssignFrom/Commands/Ternary/MarkersAndRootRefsInTernary.md)**, for gap 1. While measuring it, I found that ` ?=` doesn't resolve `$0` either, as a condition or a result. The cause is that the ternary uses its own value resolver instead of the one every other RHS uses. The proposal is to share that resolver, so `!`, `!!`, `$0`, `$root`, `$parent` and protocols work in every position.
- **[face-up: ButtonLikeControls.md](../../../ceFeatures/el-maker/face-up/Chats/ButtonLikeControls.md)**, for gaps 3 and 4 together:
  - `faceUp.requestSubmit()` and `faceUp.resetForm()`, which call the `HTMLFormElement.prototype` methods, so a control named `reset` can't shadow them;
  - a `customData.valueless` option, so a button's `value` attribute never reaches the form data, even after a reset.

Each chat ends with what changes in tree-mui once it's in.


## Bruce's Response II

The packages have been updated.  Please make use of the changes.

## Claude's Implementation Notes II

All three changes are now used in [button/el-maker.mjs](../button/el-maker.mjs) (assign-gingerly 0.0.115, el-maker 0.0.36). The 23 button tests pass, and the whole suite passed 270 of 270 (`--repeat-each 5`). Nothing is committed.

### What changed

- **`!` in a ` ?=` condition (gap 1):** the `isLink` workaround is gone, from `el-maker.mjs` and from `AllProps` in [types.d.ts](../button/types.d.ts). The content now moves with `'?.linkEl?.append ?=': ['?.href', …]` and `'?.buttonEl?.append ?=': ['!?.href', …]`, as first written.
- **DOM clobbering (gap 3):** submit and reset now call `?.faceUp?.requestSubmit|` and `?.faceUp?.resetForm|` instead of the form's own methods. `withMethods` changes to match.
- **Value-less controls (gap 4):** face-up gets `customData: { valueless: true, integrateWithRoundabout: true }`.
  - The integration now supplies the reflected `disabled` attribute, so the button's own `disabled` `withAttrs` entry is gone.
  - It also brings `name` (reflected and propagated) and `validation-message`. `name` has no effect on the form data. I haven't added either to `EndUserProps`.

### New tests

- **DOM clobbering:** a form with `<input name=reset>` and `<input id=requestSubmit>`. The test first checks that they really hide `form.reset` and `form.requestSubmit`, then that a `tm-button` with `type=reset` resets the form and one with `type=submit` submits it.
- **Valueless:** `<tm-button name=action value=save type=reset>` stays out of the `FormData`, before and after the reset it triggers.

### Closed

Gaps 1, 3 and 4 in "Gaps found in the libraries and the platform". Gap 2 (a custom element can't be a form's submitter) is still open, waiting on the platform proposals you linked.

### Next

As before: ARIA forwarding, then IconButton.

## Bruce's Response III

Please add the ARIA forwarding, then IconButton

## Claude's Implementation Notes III

ARIA forwarding is in both buttons, and `<tm-icon-button>` is added. The whole suite passed 355 of 355 (`--repeat-each 5`). Nothing is committed.

### Files

| File | What it is |
|---|---|
| [button-base/config.mjs](../button-base/config.mjs), [types.d.ts](../button-base/types.d.ts) | New: what the two buttons share, as MUI's ButtonBase. That's the link, form submit and reset, disabled and loading, the ripple switches and ARIA. `buttonBase({...})` takes an element's own props, merges and attributes and returns its el-maker.json content. |
| [button/el-maker.mjs](../button/el-maker.mjs) | Now only what is Button's own. I checked that the rebuilt `el-maker.json` matches the previous one, apart from three merges split between the two files. |
| [icon-button/](../icon-button/) | `root.html`, `el-maker.mjs` (`npm run build-icon-button`), `types.d.ts` |
| [demo/icon-button.html](../demo/icon-button.html) | Rebuilds MUI's "Icon button" demo sections, plus edge, a toggle, a menu button, a link, forms and theming |
| [tests/icon-button.spec.mjs](../tests/icon-button.spec.mjs) | 14 tests. tests/button.spec.mjs has 3 new ARIA tests. |

### ARIA forwarding

- **Forwarded:** `aria-label`, `aria-pressed`, `aria-expanded`, `aria-haspopup` and `aria-current`, from the host to the inner `<button>` and `<a>`. `aria-pressed` isn't forwarded to the `<a>`, because ARIA doesn't allow it on a link.
- **Later changes are followed,** whether they come from `setAttribute` or the native `el.ariaExpanded` and so on. The tests check what reaches the accessibility tree (`getByRole` with name, pressed, expanded).
- **How:** truth-sourcer only handles attributes without a dash, because it copies the value to `host[attributeName]`. So I named the view-model props after the attributes (`'aria-expanded'`, not `ariaExpanded`). Then truth-sourcer follows them as it does `href`, and roundabout doesn't define `ariaLabel` and so on. That means the native ARIA properties aren't shadowed: they set the attribute, and the attribute is forwarded.

### Decision to confirm

Props named after the attributes (above) are the price of following changes without a library change: `el['aria-label']` exists on the element as an internal prop. The alternative is dash support in truth-sourcer, with an attribute → property map. I can write that up as a chat if you prefer.

### Gaps

1. **ID-reference attributes aren't forwarded:** `aria-controls`, `aria-describedby` and `aria-labelledby`.
   - An id on the inner button can't point out of the shadow root. Forwarding them would mean element reflection (`buttonEl.ariaControlsElements = [...]`).
   - el-maker's `idRefs` feature resolves ids to live elements, but an element can only have one instance, and these are three lists.
   - This matters most for menu buttons (`aria-controls` pointing at the menu). If you agree, I'll write a chat for el-maker, covering several id lists per element and a way to set them as element references.
2. **A removed attribute arrives as `''`.** truth-sourcer turns a removed string attribute into `''`, so the inner button keeps `aria-label=""`. ARIA reads an empty value as no value, and the tests check that the button's name and pressed state come out right. Returning `null` for a removed attribute in truth-sourcer would clean this up.
3. **The host keeps its attribute,** so Chrome lists the host as a named *generic* in its accessibility tree. It doesn't appear in the role snapshot, and screen readers don't announce generic names. But axe would report `aria-prohibited-attr`. `role=none` on the host doesn't help: ARIA ignores it when `aria-label` is present. Removing the attribute from the host would break frameworks that set it, and `el.getAttribute`. Material Web leaves it on the host too.

### tm-icon-button

- **Props:** `color` (`default`, `inherit` and the palette colors), `size`, `edge=start|end`, plus everything from button-base: `disabled`, `loading` (with the `loading-indicator` slot), `href`, `type`, `disable-ripple`, `disable-focus-ripple` and ARIA.
- **Look:** 40 px, 8 px padding, round, a 1.5rem icon, `action.active` grey by default, and the palette-colored hover tint. There's no hover tint with `disable-ripple`, as in MUI.
  - `edge` gives -12 px on that side (-3 px when small).
  - Small is 28 px and large is 52 px.
- **Ripple:** always from the middle (MUI's `centerRipple`), sized as MUI sizes a centered ripple, `sqrt((2w² + h²) / 3)`. It's all CSS: no pointer merges, as tm-button has.
- **Icons:** a slotted `<svg>` is sized by the button's font size, like `<SvgIcon fontSize="inherit">`. MUI's SvgIcon defaults to 1.5rem whatever the button size, so MUI's small icon button is 34 px unless the icon has `fontSize="inherit"`. An `<svg style="font-size: 1.5rem">` gives the same 34 px. The demo shows both.
- **CSS:** the ButtonBase, spinner and ripple CSS is copied from tm-button's root.html, apart from the centered ripple. There's no shared stylesheet between the two templates. It could become one stylesheet file if you'd like.

### Not done

- MUI's "Icon button with a badge" demo, which needs a Badge component.
- The `(hover: none)` touch styles, as on tm-button.

### Suggested next steps

1. Your call on the decision above, and on chats for gaps 1 and 2.
2. Other separate components: ButtonGroup, ToggleButton, Fab. Fab can reuse button-base, as IconButton does.
