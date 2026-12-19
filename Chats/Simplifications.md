# Simplifications

## Bruce's Ask

Having worked on TextField and Button, can you think of any common functionality, maybe an additional feature, that would make development easier going forward?  Please outline what you suggest below.

## Claude's Suggestions

Most of the work in TextField, Button and IconButton went into the same bookkeeping, repeated in each `el-maker.mjs`, and into rediscovering the same pitfalls. The suggestions are ordered by how much they would save. The first three are build-time helpers in tree-mui: they only change how `el-maker.mjs` is written, and the generated `el-maker.json` stays as it is. Item 4 is the one new runtime feature.

### 1. One table of props, from which everything else is generated

**What repeats today.** One property such as `fullWidth` appears in up to six places:

- the `props` constant;
- `propagate`;
- a pair of `withAttrs` entries (the name, and `_fullWidth: {...}`);
- `defaultPropVals` or `valIfNull`;
- truth-sourcer's `booleanAttributes`;
- for a dashed attribute, a `toggleAttribute` or ` :=` merge to reflect it.

text-field has about 30 such props. Each place has a rule we learned the hard way:

- a source-of-truth default goes in `valIfNull`, never `defaultPropVals`;
- a boolean attribute must be in `booleanAttributes`;
- a dashed attribute isn't reflected unless a merge does it.

**Proposal.** A helper, say `shared/defineProps.mjs`, that takes one entry per prop and returns all of those pieces:

```js
const { props, propagate, withAttrs, booleanAttributes, defaultPropVals, merges: reflect } = defineProps({
    variant:          { attr: 'variant', reflect: true, default: 'text' },
    fullWidth:        { attr: 'full-width', type: Boolean, reflect: true },
    loadingPosition:  { attr: 'loading-position', reflect: true },
    type:             { attr: 'type', default: 'button' },
    'aria-expanded':  { attr: 'aria-expanded', reflect: true },
    startIcons:       {},   // internal: no attribute
});
```

It would apply the rules above itself:

- `reflect` with a single-word name → `sourceOfTruth`, with the default as `valIfNull`;
- a dashed name → a reflecting merge instead;
- `type: Boolean` → `booleanAttributes` and `instanceOf`.

**Saving:** roughly half of each `el-maker.mjs`, and the pitfalls go from documentation into code. It could later move into el-maker's DX folder, next to assign-gingerly's `paths`.

### 2. Helpers for the three wiring patterns every component repeats

- **Shadow DOM parts:** a merge that runs `querySelector` for each part, plus the same names listed again in `weakRef.properties` and in `props`. Proposal: `parts({ inputEl: 'input', startSlot: '[name=start-adornment]', ... })` returns the merge and the `weakRef` list.
- **"Is this slot filled":** text-field's adornments and Button's icons each need 4 pieces:
  - the slot ref;
  - an initial `assignedElements` merge;
  - a `slotchange` compact;
  - a class-toggle merge.

  Proposal: `slotPresence({ slot: 'startSlot', class: 'has-start', on: 'contentEl' })` returns all four. That's 8 pieces today across two components, and Select, Chip and Alert will need it too. (CSS `:has-slotted` would remove it entirely once all browsers ship it. I haven't checked current support.)
- **Forwarding to inner elements:** text-field's `toBothControls`, its constraint ` :=` list, and button-base's link and ARIA lists are all "these props → these attributes on these elements". Proposal: `forward(['pattern', 'minLength', ...], { to: ['inputEl', 'textareaEl'], as: 'attribute' })`.

### 3. Shared CSS, assembled at build time

**What repeats today:**

- tm-icon-button's ButtonBase, spinner and ripple CSS is a copy of tm-button's;
- the MUI palette fallbacks (`--mui-palette-primary-main, #1976d2` and so on) are written out in all three templates;
- Fab and ToggleButton would copy them again.

**Proposal.** CSS fragments in a `css/` folder (`palette.css`, `button-base.css`, `ripple.css`, `spinner.css`), and an include marker in each `root.html` that a build step expands, so the delivered `root.html` stays self-contained, as now. Before choosing, I'd check whether `<link rel=stylesheet>` inside the shadow template, or `@import` in the adopted style, would avoid a build step without a flash of unstyled content.

### 4. A new el-maker feature: ARIA delegation

**Why.** Every control here puts the focusable element inside the shadow root, so every control needs what tm-button now does: host `aria-*` → the inner element. TextField doesn't have it yet (an `aria-describedby` on `tm-text-field` goes nowhere), and Select, Checkbox, Switch and Slider will all need it. Doing it per component with merges (as button-base does) has two limits:

- the ID-reference attributes (`aria-controls`, `aria-describedby`, `aria-labelledby`) can't be done with merges at all;
- the props had to be named after the attributes so truth-sourcer would follow them.

**Proposal.** A feature, configured with which inner element gets the ARIA:

```json
"ariaDelegate": { "customData": { "to": ".root:not([hidden])", "attributes": ["aria-label", "aria-pressed", "aria-expanded", "aria-haspopup", "aria-current", "aria-describedby", "aria-controls", "aria-labelledby"] } }
```

- It observes those attributes on the host and copies them to the target.
- For ID-reference attributes, it resolves the ids against the host's root node and sets element reflection (`ariaControlsElements` and so on), reusing `IdRefs` for ids that appear later.
- It would replace button-base's ARIA merges and props, and close gap 1 from Button.md.

### 5. Small hygiene items

- **`npm run build`** for every `el-maker.json` (there are three scripts now, and a button-base edit needs two of them).
- **A test that each `el-maker.json` matches its `el-maker.mjs`,** so a stale JSON fails the run instead of surprising us later.
- **`tests/helpers.mjs`** for what every spec copies: `shown`, `style`, `rgba`, the page-error collection in `beforeEach`/`afterEach`, and `addForm`/`addHtml`.

### Recommendation

1. Start with item 5 (an hour) and item 1, the props table, trying it on tm-icon-button first since it's the smallest. If the generated JSON comes out the same, convert button-base, Button and TextField.
2. Then item 4, before Select or Checkbox, since they'll need it from the start.
3. Items 2 and 3 can be done when the next component (Fab or Chip) would otherwise copy code.

### Questions

1. Should the helpers (1 and 2) live in tree-mui (`shared/`), or go straight into el-maker's DX folder for other packages to use?
2. For ARIA delegation (4): a new feature in el-maker, or an extension of the existing `idRefs`?

## Bruce's Query

Before getting into the weeds, I want to express a certain doubt I have about all the aria-delegating that we've been doing in general for these components.  

I'm not at all an expert on a11y, and an instinct I used to apply to this was "first do no harm" -- making up how aria attributes should work without a full understanding was worse than doing nothing at all.

I guess I'm surprised how much aria-delegating is needed for a custom element with Shadow DOM.  Are you sure we are doing the right thing?  Can you point me to an article that "dumbs this down" for me to inspect and gain more comfort about it?

The other thing I know is in the works is reference target id's for shadow DOM, and I wonder if they will throw a wrench in what we are doing?


## Claude's Response

### Are we doing the right thing?

I think so, for what we've done so far. "First do no harm" is the right instinct, and the line I'd draw with it is between **relaying** and **inventing**:

- **Inventing** is where the harm comes from: adding roles, states or labels the author didn't ask for, or putting them where they don't belong. We haven't done that. The inner element is a native `<button>` or `<a>`, so its role and keyboard behavior come from the browser, not from us.
- **Relaying** is what the forwarding does: it copies what the author wrote on `<tm-icon-button aria-label="delete">` to the element that actually takes focus.

Without it, the harm is concrete. I checked it in Chrome's accessibility tree while building it: the host isn't the button, so an `aria-label` on the host names nothing a screen reader announces, and an icon-only button has **no name at all**. That's one of the most common accessibility failures there is. So `aria-label` forwarding isn't optional for IconButton. `aria-pressed`, `aria-expanded`, `aria-haspopup` and `aria-current` are the same kind of thing: states the author sets, which would otherwise be lost.

Why so much is needed: Shadow DOM hides the inner `<button>` from the page, but assistive technology talks to the inner `<button>`. Anything the page says *about* the button has to cross that boundary, and the platform doesn't carry attributes across. Every design-system library with Shadow DOM faces this. Material Web, for example, copies ARIA from the host to the inner element, as we do.

Where your doubt is warranted, these are the places where we could do harm, and they're the ones I listed as gaps in Button.md:

1. **The host keeps its attribute.** Chrome lists the host as an unnamed-role element carrying the same label. Screen readers don't announce it, but axe would flag it.
2. **A removed attribute leaves `aria-label=""`** on the inner button. ARIA reads an empty value as absent.
3. **ID references (`aria-controls`, `aria-describedby`) aren't forwarded at all.** That doesn't harm anything, but a menu button loses the link to its menu.

**The alternative design,** which needs no delegation, is to make the host itself the button (`role=button` through ElementInternals, `tabindex` on the host). Then every `aria-*` on the host just works, ID references included. It costs reimplementing what the native `<button>` gives us for free (Enter and Space, disabled focus behavior). It also can't do the `href` case: a host can't be a real link, with middle-click and "open in new tab". And it isn't possible at all for TextField, because the host can't be an `<input>`. So delegation is the usual choice, and I'd keep it.

**A safeguard I'd suggest:** add axe-core to the Playwright tests (`@axe-core/playwright`). It's an independent check that our forwarding isn't making anything worse, so we don't have to rely on my reading of the accessibility tree. It would probably report item 1 above, which would force a decision on it.

### Something to read

- **[Web components accessibility FAQ: "Can I create an ARIA reference to an element in shadow DOM?"](https://matuzo.at/blog/2023/web-components-accessibility-faq/aria-references)**, by Manuel Matuzović. A short question-and-answer page, and probably the gentlest start. The rest of his FAQ series covers related questions.
- **[Shadow DOM and accessibility: the trouble with ARIA](https://nolanlawson.com/2022/11/28/shadow-dom-and-accessibility-the-trouble-with-aria/)**, by Nolan Lawson. It explains why ARIA and Shadow DOM collide, in plain terms, from someone who built a Shadow DOM component library (Salesforce's).
- **[How Shadow DOM and accessibility are in conflict](https://alice.pages.igalia.com/blog/how-shadow-dom-and-accessibility-are-in-conflict/)**, by Alice Boxhall, one of the people working on the platform fix. It's deeper, and the best for the "why".
- **[Accessible Web Components](https://developer.chrome.com/docs/modern-web-guidance/guides/html/accessible-web-components)**, a Chrome guide.

I read Eric Meyer's article and the Reference Target explainer for the next section. For the four above, I've only seen summaries in this session, so skim before relying on any one of them.

### Will Reference Target throw a wrench in it?

No. It solves a different half of the problem, and it would help us.

- **What it does:** it redirects references made *to* the host from outside, to an element inside it. Examples are `<label for="my-field">`, another element's `aria-describedby="my-button"`, `popovertarget` and `commandfor`. The [explainer](https://github.com/WICG/webcomponents/blob/gh-pages/proposals/reference-target-explainer.md) covers every attribute that refers to an element by id. The declarative form is an attribute on the template: `<template shadowrootmode="open" shadowrootreferencetarget="inner-id">`.
- **What it doesn't do:** forward attributes set *on* the host. The explainer lists that as a non-goal, giving `role` or `aria-label` on the host as the example. References going *out* of a shadow root (our `aria-controls` case) are also a non-goal. Element reflection (`ariaControlsElements`) is still the route for those.
- **Status:**
  - it ships in [Edge 152](https://learn.microsoft.com/en-us/microsoft-edge/web-platform/release-notes/152), and there's a Chrome [Intent to Ship](http://www.mail-archive.com/blink-dev@chromium.org/msg16884.html) from June 2026;
  - Safari has it behind a flag;
  - Firefox had an implementation under review in December 2025 (per [Eric Meyer's article](https://meyerweb.com/eric/thoughts/2025/12/19/targeting-by-reference-in-the-shadow-dom/), which walks through the checkbox example).

So the two work together: our forwarding covers what the author writes on the host, and Reference Target covers what other elements say about it. **It gives us a cheap win:**

- `shadowrootreferencetarget` on each template would make `<label for="...">` and `aria-describedby="..."` from the page reach the inner `<input>` or `<button>`.
- `tm-text-field` would benefit most, because an outside `<label for>` doesn't work today.
- We'd need to check that imp-h and templ-maker pass the attribute on. They don't pass on `shadowrootdelegatesfocus` either.

### What this means for the suggestions

- I'd **hold item 4 (the ARIA delegation feature)** until you're comfortable with the approach.
- In the meantime, I'd add the axe check and try `shadowrootreferencetarget` on tm-text-field. Both are small, and both reduce risk rather than add it.

## Bruce's Response - AXE support

> **A safeguard I'd suggest:** add axe-core to the Playwright tests (`@axe-core/playwright`). It's an independent check that our forwarding isn't making anything worse, so we don't have to rely on my reading of the accessibility tree. It would probably report item 1 above, which would force a decision on it.

Please add this now.


## Claude's Implementation Notes - AXE support

**Status:** added. The whole suite passed 225 of 225 (`--repeat-each 3`). Nothing is committed.

### What's in

- **`@axe-core/playwright` 4.14.1** as a dev dependency.
- **[tests/a11y.spec.mjs](../tests/a11y.spec.mjs):** an axe scan of each demo page (button, icon-button, text-field, text-field-ssr), once its elements have settled. axe looks inside open shadow roots, so it checks what the components render, not just the demo markup.
  - Any violation fails the test, unless it's in the spec's `known` list, which gives the reason for each entry.
  - A known violation that no longer happens also fails, so the list can't go stale.
- **Demo pages:** the content is now inside `<main>`. Every page failed axe's two landmark rules (`landmark-one-main` and `region`) without it. That was the demo pages, not the components.
- **Check that it catches things:** I took the `aria-label` off one icon button. The test failed with `button-name (critical)` on that button's inner `<button>`, then passed again once I restored it.

### What it found

1. **The buttons are clean.** My guess in the response above was wrong: axe does *not* flag the `aria-label` left on the host (Button.md gap 3). The forwarding passes this check as it stands.
2. **text-field, the "Weight" field** (`#adornment-weight`): it has no label at all (`label`, critical, and `label-title-only`). MUI's demo labels it with `aria-label` on the inner input, and tm-text-field has no way to forward one. This is the first concrete case for ARIA forwarding in tm-text-field. It's in `known` for now.
3. **text-field, the red error label on the filled variant:** 4.36:1 contrast, under 4.5:1. Those are MUI's own colors (`#d32f2f` on `#f0f0f0`), so MUI's filled error field has the same shortfall. It's in `known`, since we match MUI. A theme can change it through `--mui-palette-error-main`.

### Not covered

- **States that the demo pages don't show at rest:** focus, hover, open menus, the server-rendered stand-ins before hydration. Scans of those can be added to the component specs where they matter.
- **Real screen readers:** axe checks rules, not what a screen reader actually announces. It catches most mechanical mistakes, but not all.

### Suggested next step

Item 2 above is the first real accessibility bug the scan has turned up, and it's the same thing as Button's ARIA forwarding. When you're comfortable with the approach, tm-text-field's `aria-label` (and `aria-describedby`, which Reference Target would also cover) is where I'd start.

## Bruce's Response - Fix Item 2

Please fix Item 2 above.


## Claude's Implementation Notes - Item 2

**Status:** fixed. The whole suite passed 228 of 228 (`--repeat-each 3`). Nothing is committed.

- **[text-field/el-maker.mjs](../text-field/el-maker.mjs):** `aria-label` on `tm-text-field` is forwarded to the inner `<input>` and `<textarea>`. It uses the same approach as button-base: a prop named after the attribute and a ` :=` merge, so later changes are followed and the native `el.ariaLabel` works too. It's in `EndUserProps` (MUI: `slotProps.htmlInput['aria-label']`).
- **[demo/text-field.html](../demo/text-field.html):** the "Weight" field has `aria-label=weight`, as in MUI's demo.
- **[tests/a11y.spec.mjs](../tests/a11y.spec.mjs):** the two "Weight" entries are out of `known`, and the scan passes without them. The contrast entry (MUI's own colors) stays.
- **A new test in [tests/text-field.spec.mjs](../tests/text-field.spec.mjs)** checks:
  - the field is a textbox named "weight";
  - setting `el.ariaLabel` renames it;
  - on a multiline field, the label reaches the `<textarea>`;
  - on a labelled field, an `aria-label` overrides the label's text, and removing it gives the name back to the label.

**Only `aria-label`, for now.** `aria-describedby` and `aria-labelledby` from the page would point at ids outside the shadow root, so forwarding them doesn't work. `shadowrootreferencetarget` (see the Reference Target section above) is the better route for references from the page to the field.
