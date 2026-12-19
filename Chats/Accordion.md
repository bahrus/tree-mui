# Accordion

## Bruce's Ask

Please now follow the pattern of [TextField](./TextField.md) and [Button](./Button.md) for the Accordion component.  With one major exception:

Let's please do one pass without aria forwarding.  I would like to see the results of the Axe Tests and then Phase II will be fixing only those issues Axe picks up.  Then we can discuss additional forwarding you recommend.

Please add your implementation notes below.

## Claude's Implementation Notes I

`<tm-accordion>` is built the same way as tm-text-field and tm-button: HTML-first, with truthSourcer, roundabout and templateMaker, and no element-specific JavaScript. As you asked, it has **no ARIA forwarding**: nothing on the host is copied into the shadow root. 13 new tests pass, and the whole suite passed 273 of 273 (`--repeat-each 3`). Nothing is committed.

### Files

| File | What it is |
|---|---|
| [accordion/root.html](../accordion/root.html) | Declarative shadow DOM, and MUI's look and feel in CSS |
| [accordion/el-maker.mjs](../accordion/el-maker.mjs) → `el-maker.json` | `npm run build-accordion`, new in package.json |
| [accordion/types.d.ts](../accordion/types.d.ts) | `EndUserProps` (MUI's names), parts and slots |
| [demo/accordion.html](../demo/accordion.html) | Rebuilds the sections of MUI's Accordion demo page, plus disable-gutters, square, outlined and theming |
| [tests/accordion.spec.mjs](../tests/accordion.spec.mjs) | 13 tests |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | Two new scans: the accordion page as it loads, and with every accordion expanded |

### One element, with slots

MUI's Accordion is four components. Here it's one element, with the other three as slots:

```html
<tm-accordion expanded>
    <span slot=summary>Accordion 1</span>                  <!-- AccordionSummary -->
    <svg slot=expand-icon>…</svg>                           <!-- expandIcon -->
    Lorem ipsum…                                            <!-- AccordionDetails -->
    <tm-button slot=actions>Cancel</tm-button>              <!-- AccordionActions -->
</tm-accordion>
```

Several elements can go in `summary`. They line up as the flex items MUI's summary content has, which the "Controlled accordion" demo uses for its two columns.

### Inside the shadow root: the same structure as MUI

```html
<h3>
  <button aria-expanded=false aria-controls=region id=summary>…</button>
</h3>
<div role=region id=region aria-labelledby=summary>…</div>
```

That's MUI's own markup: a heading around a button, and a region labelled by the summary. Its ARIA all stays inside the shadow root and describes the component's own parts, so it isn't forwarding. I chose a native `<button>` over `<details>`/`<summary>` for three reasons:
- it's MUI's structure;
- a heading inside a `<summary>` isn't reliably exposed;
- `<details name>` groups don't work across shadow roots anyway.

### What works

- **Toggle:** the summary toggles `expanded`, by click, Enter and Space. `expanded` is reflected, and in the markup it's also MUI's `defaultExpanded`. `aria-expanded` follows it.
- **Collapse:** the height animates to and from `auto` (`interpolate-size`). Collapsed details are `visibility: hidden`, as in MUI, so they're out of the tab order and the accessibility tree. A test tabs past a collapsed accordion's actions.
- **Look:**
  - summary 48 px, or 64 px when expanded, with MUI's content margins (12 px, 20 px when expanded);
  - details padding 8 px 16 px 16 px;
  - the expand icon turns over;
  - elevation 1;
  - in a stack, only the ends are rounded, with a 1 px divider between accordions that fades when one is expanded;
  - a 16 px gap around an expanded accordion, except at the ends.
- **Props:** `disabled` (MUI's grey background, a faded summary, no toggle), `disable-gutters`, `square` and `variant=outlined`.
- **Actions:** end-aligned with 8 px between them. An empty actions bar takes no room, and actions added later show up.
- **Controlled accordion** (one open at a time): MUI does this with React state. The demo does it with one `onclick` on the section, since a summary click is composed and reaches the page.
- **Theming:** MUI's CSS variables for paper, text, divider, focus, disabled and radius, as on the other elements.

### Axe results, without forwarding

1. **As loaded: no violations.** axe left 6 color-contrast checks "incomplete": it couldn't work out the background behind the summary text, because of the divider (a `::before` on the host). The text is MUI's 87 % black on white, so there's nothing to fix.
2. **With every accordion expanded: one rule, `landmark-unique` (moderate),** on 3 regions. Collapsed details are hidden, so this only shows up in the second scan.
   - Each open panel is a `role=region` named by its summary, as in MUI, and the demo repeats summary texts ("Accordion 1", "Accordion 2", "Themed"), as MUI's demo page does. Two regions with the same name can't be told apart in a screen reader's landmark list.
   - MUI has the same issue on its own demo page.
   - It's in the spec's `known` list as Phase II, so the suite passes. Each entry fails as "fixed" once it stops happening.

**That's the only thing for Phase II.** The options, as I see them:

- **(a) Fix the demo:** give every summary a distinct text. That's honest, since repeated names are the page's doing, not the component's. But every page that uses tm-accordion has the same exposure.
- **(b) Drop `role=region`.** The ARIA Authoring Practices Guide's accordion pattern treats the region role as optional, and advises against it when many panels can be open at once, because the landmark list fills up. The panel would still be tied to its button by `aria-controls`.
- **(c) Make it opt-in or opt-out,** like MUI's `slotProps.region`. MUI keeps the region by default.

I'd lean to (a) plus (c), with the region kept by default, so we stay with MUI unless you'd rather follow the APG.

### Differences from MUI, all fixable later

- **An accordion expanded in the markup animates open on load,** except the first instance. Its styles arrive when its shadow root is attached, just after it first renders, so the margin, summary height and details height transition from their collapsed values. MUI doesn't animate `defaultExpanded`. The fix is to switch transitions on only after the first render. That needs a ready marker on the host (an attribute or a custom state), so it's your call.
- **The collapse takes a fixed 250 ms** (`--tm-accordion-collapse-duration`). MUI times it from the content's height. CSS can't measure that.
- **The divider after an expanded accordion stays.** MUI hides the next accordion's divider (`& + &`), but `:host()` can't look at a previous sibling. It sits in the 16 px gap, so it's faint, but it's there.
- **No `change` event** (MUI's `onChange`). roundabout's `when_X_changes_dispatch` dispatches on the propagator, not the host. For now, listen for `click` on the host, or watch the `expanded` attribute.
- **The heading is always an `<h3>`.** MUI lets you change it (`slotProps.heading.component`). A `heading-level` attribute would do it, as `role=heading aria-level`.
- **Not done:** `TransitionProps` / `unmountOnExit`, and MUI's "Customization" demo.

### Suggested next steps

1. Your choice for Phase II: (a), (b) or (c).
2. Whether to fix the load animation, and how (an attribute or a custom state on the host).
3. Then the additional forwarding we discussed. For the accordion that would be little or nothing: the host has no focusable role of its own, and a page puts its ARIA on what it slots in.

## Bruce's Response I

I opened http://localhost:8000/demo/accordion.html

Two thoughts / questions:

1.  Would the footprint go down if we take advantage of the details/summary tags?  Or would it get in our way?

2.  Is there any benefit of adding the `<?start>` and `<?end>` markers?  I think we should start removing them, but not urgently.  Why add them to new components?


## Claude's Response I

### 1. `<details>` / `<summary>`

**Footprint: about the same.** What goes and what comes:

| Goes | Comes |
|---|---|
| The click compact that toggles `expanded` | A `toggle` compact that copies `details.open` to `expanded`, and a merge for the other direction |
| The `aria-expanded` merge, and `aria-controls`, `role=region` and `aria-labelledby` in the template | Nothing: the browser supplies the expanded state |
| The button reset CSS (about 20 lines) | Hiding the disclosure marker (2 lines). `::details-content` replaces the `.collapse` wrapper. |
| — | **Disabled:** `<details>` has no `disabled`. The summary needs `tabindex=-1`, `aria-disabled` and `pointer-events: none` from a merge. A guard also has to re-close it if assistive technology opens it anyway, since that can activate a summary without focus or the pointer. |

So the config doesn't shrink. Disabled makes up for what the native toggle saves. The reasons to switch are elsewhere:

- **It works without JavaScript.** A server-rendered `tm-accordion` (each instance with its declarative shadow root, as in docs/SSR.md) opens and closes before el-maker loads, or if it never does. The current one doesn't, because the toggle is a compact. This is the strongest reason, and it fits the HTML-first approach.
- **Find-in-page.** Chrome opens a closed `<details>` when the page's find matches text inside it. Our collapsed details are `visibility: hidden` today, so find can't reach them at all. I haven't tested this inside a shadow root.
- **Less ARIA of our own.** The expanded state comes from the browser, not from a merge. It also settles Phase II without a decision: with no `role=region`, `landmark-unique` can't happen. That's option (b) by default.

And where it could get in the way:

- **A heading inside `<summary>`:** I checked Chrome's accessibility tree. The summary is the expandable control (`expanded=false`/`true`), and the `<h3>` inside it is still exposed as a level-3 heading. Other browsers and screen readers have had trouble with headings inside a summary in the past. I can't test those here, so that would be worth a check in Safari with VoiceOver before we rely on it.
- **The open/close animation:** `::details-content` with `interpolate-size` works inside a shadow root (I measured a height mid-transition). It needs a current Chromium or Safari, which this repo already assumes (Chrome 146+).
- **Disabled** is the awkward part (table above). It's doable, but it's our own construction, where a native `<button disabled>` is the platform's.
- **`<details name>` groups** don't work across shadow roots, so "one open at a time" stays as it is.
- **The structure is no longer MUI's:** the `summary` and `region` parts change, and there's no region.

**My view:** worth it for the no-JavaScript behavior and find-in-page, not for the footprint. If you agree, I'd rebuild it on `<details>` and keep the same tests, which describe behavior and don't depend on the markup. Then I'd compare the axe results and the size of both versions before you decide.

### 2. The `<?start>` / `<?end>` markers

**There's no benefit. I added them because the guide's examples have them** (types/NewHTMLFirstCustomElement.md, step 6). I checked what they actually do:

- **imp-h ignores them** whenever the file has a `<template shadowrootmode>`, which all four components have. Its code says so ("Any `<?start>`/`<?end>` markers inside the template are ignored"). It only uses them for files without a declarative shadow root, to pick out light-DOM content.
- **They leave nothing behind:** a tm-accordion's shadow root has no comment nodes in it.
- **assign-gingerly's tree markers are a different thing:** *named* comments (`<!--?start name="tree"-->`), which the bare `<?start>` doesn't match.
- **Ours are also doubled** (`<?start><?start>`), copied as the guide shows them.

So removing them from the four `root.html` files changes nothing at run time. I'll leave them out of new components from now on. Removing them from the existing four is a small change I can make whenever you like. The guide in the types submodule is yours to update.

## Bruce's Response II

1.  Please try switching to details/summary and see what happens.

2.  Please update the guide, indicating to use the start and end and no template only if no Shadow DOM is desired, and remove from this component.


## Claude's Implementation Notes II

Both are done. The whole suite passed 276 of 276 (`--repeat-each 3`). Nothing is committed (the accordion from Notes I isn't either).

### 1. On `<details>` / `<summary>`

**Inside the shadow root now:**

```html
<details part=root>
  <summary part=summary>
    <h3 part="heading content"><slot name=summary></slot></h3>
    <span part=expand-icon><slot name=expand-icon></slot></span>
  </summary>
  <div part=details><slot></slot></div>
  <div part=actions><slot name=actions></slot></div>
</details>
```

- **The `<details>` opens and closes itself.** A `toggle` compact stores the event, and a merge copies `details.open` to `expanded`. Another merge does the other direction, for the attribute and the property.
- **The animation** is on `::details-content` (height to and from `auto`). Closed content is hidden by the browser (`content-visibility`), which keeps it out of the tab order and the accessibility tree.
- **Disabled is our own construction**, since `<details>` has none:
  - the summary gets `tabindex=-1` and `aria-disabled=true`, and CSS stops the pointer;
  - if assistive technology opens it anyway, it closes again and `expanded` stays false. A test opens the `<details>` directly, as assistive technology would, and checks that.
- **Gone:** `aria-expanded`, `aria-controls`, `role=region` and `aria-labelledby`. The browser supplies the expanded state.
- The props, slots, demo and look are unchanged. The tests changed only where they looked at the old markup.

### Before and after

| | `<button>` + region (Notes I) | `<details>` |
|---|---|---|
| Template (bytes) | 9,120 | 9,156 |
| el-maker.json (minified bytes) | 1,929 | 2,173 |
| Merges | 6 | 7 |
| axe, as loaded | no violations | no violations |
| axe, all expanded | `landmark-unique` on 3 regions | **no violations** |
| Opens with JavaScript off | no | **yes** |
| Find-in-page can reach collapsed text | no (`visibility: hidden`) | **yes**, the browser opens it |

**So the footprint didn't go down.** The template is the same size, and the config is about 13 % larger: the two-way sync and the disabled handling cost more than the click handling they replace. The gains are behavior:

- **JavaScript off:** on the standalone `accordion/root.html`, a click on the summary opens it. That's any page whose markup includes the shadow root, as server rendering produces. Instances whose shadow root comes from JavaScript still need it, as before.
- **Find-in-page:** a test sets `details.open`, as the browser does when the page's find matches inside it, and checks that `expanded` follows. A real find can't be driven from a test, so I haven't seen the browser do it inside a shadow root.
- **Phase II is settled:** with no region, `landmark-unique` can't happen. Its three entries are out of the a11y spec's `known` list.

### Something to know: tools disagree about `<summary>`

- **Chrome's accessibility tree** exposes each summary as an expandable control (`DisclosureTriangle`), with `expanded` and, for the disabled one, `disabled=true`. The `<h3>` inside is still a level-3 heading.
- **Playwright's role model** gives `<summary>` no role at all: it shows a group with a heading in it. So the tests read the expanded state from Chrome's tree (a CDP helper in the spec), not from `getByRole('button', { expanded })`.

This is the same caution as in my Response I: browsers and screen readers have differed on headings inside `<summary>`. Chrome is fine. **A check in Safari with VoiceOver** is the one thing I'd still want before relying on it.

### Unchanged from Notes I

- An accordion expanded in the markup still animates open on load (except the first instance).
- While the closing transition runs (250 ms), the actions can still take focus. The old version did the same with `visibility`.

### My view

Keep the `<details>` version: its gains are behavior, and the cost is about 250 bytes of config. If the VoiceOver check goes badly, the Notes I version is easy to restore.

### 2. The markers

- **The guide** ([types/NewHTMLFirstCustomElement.md](../types/NewHTMLFirstCustomElement.md), step 6):
  - the shadow DOM content goes in a `<template shadowrootmode>`, and the page can have other things outside it;
  - a new folded section says the `<?start>` / `<?end>` markers are only for an element **without** a shadow root (imp-h then appends what's between them to the light DOM), with a small example, and that they're ignored, so not to be used, when there's a template;
  - both examples lose their markers (they were doubled), and the two later sentences that mentioned them now say "the template (or the markers)".
- **The guide is in the types submodule,** so it needs its own commit there. I haven't made it.
- **tm-accordion's `root.html`** no longer has the markers. The other three components still do, as you said, not urgently.

## Bruce's Response -- Fully commit to details/summary

I forgot about the browsers support for until-found.  Please fully commit to the details/summary approach if you haven't already. If no axe violations are found, do we need any aria forwarding?


## Claude's Response II

### Fully committed

It already is. The button-and-region version is gone, not kept alongside. I checked the template, config, types, tests and demo, and nothing describes the old structure any more. It's all in commit `27b1991`, and there's nothing to change.

### Do we need any ARIA forwarding?

**No, not now.** I'd add none.

What axe can and can't tell us: it checks the demo page, so "no violations" means the accordion is fine as the demo uses it. The question is whether a real page would put ARIA on `<tm-accordion>` that has to reach the summary. Going through what authors might write:

- **`aria-label`:** the summary's name comes from what's slotted into `summary`, and an accordion always has summary text. An `aria-label` on the host would name nothing, but there's no gap it needs to fill. The one exception is a summary with **no text**, such as an icon only, which MUI's demos never do. MUI would take the name through `AccordionSummary`'s props, and that would be the first real case for forwarding `aria-label`. axe would catch it (`summary-name`, or a nameless disclosure), as it did for IconButton.
- **`aria-expanded`, `aria-controls`, `aria-disabled`:** the component's own state, which `<details>` and the disabled merge supply. An author shouldn't set these, and forwarding them would let an author contradict the real state, which is the "harm" you were wary of.
- **`aria-describedby`, `aria-labelledby` from the page:** these are references, which Reference Target would handle (`shadowrootreferencetarget` pointing at the summary) without any forwarding.
- **`role`:** a host role would only confuse things. The accordion's semantics are inside it.

That's in line with your "first do no harm": the accordion is the first component where the native elements give us everything, so there's nothing to relay. **I'd add `aria-label` forwarding only when a page actually needs an icon-only summary.** That's the same rule as Phase II: fix what a scan or a real use turns up.

One related point, which isn't forwarding: **the heading level.** It's always `<h3>`, as MUI's default. A page whose accordion sits under an `<h3>` would want `<h4>`. MUI has `slotProps.heading.component` for that. A `heading-level` attribute would cover it, either by choosing between `<h2>`–`<h6>` or with `role=heading aria-level` on the element inside the summary. It's a small addition whenever you want it.
