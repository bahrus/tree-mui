# Server rendering a tree-mui component

How to serve a page where a component's fields work **before any JavaScript loads**, and then hand over to the real web component without losing what the user typed, and without the layout moving.

The worked example is [demo/text-field-ssr.html](../demo/text-field-ssr.html) (`tm-text-field`), tested by [tests/text-field-ssr.spec.mjs](../tests/text-field-ssr.spec.mjs). The design discussion behind it is in [Chats/SSR.md](../Chats/SSR.md).

A second example is [demo/checkbox-ssr.html](../demo/checkbox-ssr.html) (`tm-checkbox`), tested by [tests/checkbox-ssr.spec.mjs](../tests/checkbox-ssr.spec.mjs). It follows the same steps, with two differences: soak-up brings `checked` over instead of `value`, and the `checked` attribute is repeated on the real element as the default that a form reset goes back to.

A third is [demo/number-field-ssr.html](../demo/number-field-ssr.html) (`tm-number-field`), tested by [tests/number-field-ssr.spec.mjs](../tests/number-field-ssr.spec.mjs). Its stand-ins are native `type=number` inputs, so the arrow keys step them before any script loads. [number-field/stand-in.css](../number-field/stand-in.css) draws the steppers, and lays Chrome's own spin button, invisible, over the drawn arrows, so they click too. The test checks the width in every frame of the handoff, not just before and after: see [Known limitations](#known-limitations) for why.

Components with no state, such as `tm-card`, need none of the stand-in machinery: see [Components with no state](#components-with-no-state) below.

## What the user gets

| Phase | What's on screen | Can the user interact? |
|---|---|---|
| 1. HTML arrives | **Stand-ins**: plain `<label>`, `<input>` and helper text, styled to look like the component | Yes: type, tab, and even submit the form |
| 2. JavaScript loads (seconds, on a slow network) | The same stand-ins | Yes |
| 3. The component is defined | The stand-ins are **absorbed** into the real elements, then removed | Yes |
| 4. Afterwards | The real components, with everything typed in phase 1–2 | Yes |

On the DevTools "3G" profile, the stand-ins were usable after 0.8 s, and `tm-text-field` took over at about 8 s.

## The pieces

| Piece | Job |
|---|---|
| **Stand-ins** | Working, plain HTML: the server sends the label text, helper text, names and default values once, here |
| [soak-up](https://www.npmjs.com/package/soak-up) (`enh-soak-up`) | When the component is defined, copies properties from the stand-ins into it (`value`, `label`, …), then removes them |
| [be-gone](https://www.npmjs.com/package/be-gone) (`be-gone-when-missing`) | Removes the stand-ins' wrapper elements once they're empty |
| [id-generation](https://www.npmjs.com/package/id-generation) (`-id`, via be-hive) | Gives each stand-in an id, so soak-up can find it (`#{{firstName}}`) |
| [ssr/stand-ins.css](../ssr/stand-ins.css) | Keeps the real elements hidden until every stand-in is gone; the components' font; the `?highlight` aid |
| `<component>/stand-in.css` | Each component's stand-in styles, e.g. [text-field/stand-in.css](../text-field/stand-in.css) |

## Step by step

### 1. Dependencies and import map

In `package.json` (dev dependencies, since only SSR pages need them): `soak-up`, `be-gone` and `nested-regex-groups`. id-generation comes with `mount-observer`.

In [imports.html](../imports.html): `be-gone/`, `soak-up/` and `nested-regex-groups/` (already there).

In the page, register the two enhancements with be-hive (soak-up needs the pattern-statement parser first):

```html
<be-hive>
    <script type=emc src="be-gone/emc.json"></script>
    <script type=emc-parser
        src="be-hive/parsers/parse-pattern-statements.js"
        parser-name=parse-pattern-statements></script>
    <script type=emc
        src="soak-up/emc.json"
        wait-for-parsers=parse-pattern-statements></script>
</be-hive>
```

### 2. The scope

Wrap the fields in a `fieldset` (or any element with `itemscope`). It's the scope for id generation: `{{name}}` placeholders are resolved within it.

```html
<form>
    <fieldset class=fields itemscope name=person>
        <!-- stand-ins (step 3), then the real elements (step 4) -->
    </fieldset>
</form>
```

**Don't add `disabled` to it.** scratch-box does, because its stand-ins need generated ids to work, but that keeps the stand-ins unusable until be-hive has loaded (about 4 s on 3G). Our stand-ins don't need ids to work (step 3), so they're usable from the first paint.

### 3. The stand-ins

One `div.stand-in` per field, inside a wrapper. Each must work as plain HTML:

```html
<div be-gone-when-missing=div style="display:contents">
    <div class=stand-in be-gone-when-missing="*">
        <label data-id="{{| firstNameLabel}}"><span>First name</span><input name=firstName data-id="{{firstName}}" required placeholder=" "></label>
        <p data-id="{{| firstNameHelper}}">As it appears on your passport</p>
    </div>
    <div class=stand-in be-gone-when-missing="*">
        <label data-id="{{| lastNameLabel}}"><span>Last name</span><input name=lastName data-id="{{lastName}}" value="Smith" placeholder=" "></label>
    </div>
</div>
```

Rules:

- **The label wraps its input.** That links them without ids: the input is named by the label, and clicking the label focuses it. (Don't use `<label data-for={{x}}>`: id-generation doesn't rewrite it, so the label would stay unlinked. See Chats/SSR.md.)
- **The server writes `name` and any default `value` directly** on the input. Don't use `{{@ firstName}}` for the name, as it would only be set once be-hive loads. With names in place, the stand-ins even submit with the form before any script runs.
- **`data-id="{{x}}"`** on each element soak-up will read from: `{{firstName}}` for the input, `{{| firstNameLabel}}` for the label and helper (`|` also sets `itemprop`). These are only used once the component is defined.
- **Copy the constraints** the real element will have (`required`, `type=email`, `pattern`, `minlength`, `maxlength`, `min`, `max`, `step`, `placeholder=" "` for the floating label), so the stand-in behaves the same. Write them on the real element too: they're attributes, so soak-up doesn't need to bring them over.
- **`be-gone-when-missing="*"`** on each stand-in removes it once soak-up has taken its last child. **`be-gone-when-missing=div`** on the wrapper removes the wrapper once all stand-ins are gone.

### 4. The real elements

After the stand-ins, in the same scope:

```html
<tm-text-field id=first-name required
    imp-h="tree-mui/text-field/root.html"
    defer-enh-soak-up enh-soak-up="
        name, value from #{{firstName}}.
        textContent as label from #{{firstNameLabel}}.
        textContent as helperText from #{{firstNameHelper}}.
    ">
    <script type=precede data-extends=el-maker src="tree-mui/text-field/el-maker.json"></script>
</tm-text-field>

<tm-text-field id=last-name value="Smith"
    defer-enh-soak-up enh-soak-up="
        name, value from #{{lastName}}.
        textContent as label from #{{lastNameLabel}}.
    ">
</tm-text-field>

<tm-text-field id=email type=email -id
    defer-enh-soak-up enh-soak-up="…">
</tm-text-field>
```

- **One `enh-soak-up` per element**, with **one statement per stand-in element**, each ending with a period: `<properties> from #{{id}}.` Each statement copies the listed properties (`textContent as label` renames), then removes that source element.
- **`enh-`** because the element is a custom element, which owns its unprefixed attributes. **`defer-enh-soak-up`** holds the enhancement back until id generation has turned `#{{firstName}}` into a real id.
- **Bring `value` over, and repeat any default value as an attribute** on the real element (`value="Smith"` above). soak-up brings over what the user typed. The attribute is what a form reset goes back to.
- **`-id` goes on the last element of the scope.** It triggers id generation for the whole scope, and it must come after everything it refers to. Don't use a separate `<remove -id>` element: it stays in the DOM.
- **Only the first element** needs `imp-h` and the `precede` script. The others upgrade once it's defined.

### 5. The component must not overwrite what soak-up brings over

soak-up sets `value` and `label` the moment the component is defined. The component's `defaultPropVals` and attribute values must already be applied by then, or they'd overwrite what the user typed (`label` back to `""`, `value` to `null`).

roundabout-lib 0.0.40 and later apply them synchronously, while the element upgrades, so the component needs nothing special. With an older roundabout-lib, a component would seem to work, but come out of the handoff with defaults instead of what the user typed.

The component must also be able to render as soon as it is defined. soak-up removes the stand-ins at that moment, so anything the first render still has to load shows up as an empty field, with no label, and typing there replaces what was typed in the stand-in. roundabout-lib 0.0.41 and later load assign-gingerly (which merges need) before the element is defined. Before that, on 3G, the real fields showed empty for about 2 seconds after the handoff.

### 6. CSS

The stand-in CSS lives in files, and the page includes them inline, inside its `<style>`, with server side includes.  Inline, so the stand-ins are styled with the first bytes, with no extra request:

```html
<style>
    /* the page's own layout */
    <!-- #include virtual="/ssr/stand-ins.css" -->
    <!-- #include virtual="/text-field/stand-in.css" -->
</style>
```

The files are plain CSS, so a page without server side includes can link them instead, at the cost of a request.  In an app that installs tree-mui from npm, the paths start with `/node_modules/tree-mui/`.

**[ssr/stand-ins.css](../ssr/stand-ins.css)** is shared by every component:

- **The hiding rule:** `fieldset[itemscope]:has(.stand-in) [enh-soak-up] { display: none; }`.  Every real element in a scope has `enh-soak-up`, so one rule fits every component.  It stops matching once the last stand-in is gone, so the stand-ins and the real elements never show at the same time.  It also hides the first element early on, which would otherwise render as soon as imp-h gives it its shadow DOM.
- **The components' font and text color**, from the same variables (`--tm-font-family`, `--mui-palette-text-primary`).  So a page with another font, or a theme, still has no shift at the handoff.
- **A debugging aid:** a page that adds the class `highlight-stand-ins` gets the stand-ins outlined.  The demos add it when opened with `?highlight`, through a small inline script in `<head>`.

**Each component's `stand-in.css`** makes its stand-in occupy exactly the real element's box: the same font size, `line-height`, padding, margins and default width.  Draw borders as an inset `box-shadow`, so they add no width.  Copy the measurements, and the MUI color variables, from the component's own `root.html`.  Each stand-in has a second class, the element's name (`class="stand-in tm-text-field"`), which scopes these rules.  So stand-ins of several components can share a page.

The page keeps only its own layout, such as how the fields flow in the fieldset.

Two things to know about spa-ssi's includes:

- **Never write an include directive in a comment in an included file.**  The server expands it too.  A file that names itself that way includes itself forever, and the request hangs.
- **Included files aren't processed for includes of their own** (not reliably).  So the page includes the shared file and the component file side by side.

### 7. Test it

[tests/text-field-ssr.spec.mjs](../tests/text-field-ssr.spec.mjs) shows the pattern: hold back requests with `page.route`, so each phase can be checked on its own.

1. **Hold back** `be-hive.js` and the component's `el-maker.json`, then load the page.
2. **Before any JavaScript:** the scope is enabled, the stand-ins are visible and named by their labels, the real elements are hidden, and the form data has the stand-ins' names and values.
3. **Type** into the stand-ins, and record their boxes, after `document.fonts.ready` so a late web font doesn't count as a shift.
4. **Release** the requests.
5. **After the handoff:** no stand-ins or wrappers are left, the real elements have the typed values and the label and helper texts, and each real input's box matches its stand-in's.
6. **Then** the usual: submitting, `required`, and reset.

Also try it by hand with DevTools' network throttling set to 3G.

## Checklist for a new component

- [ ] Stand-ins: the label wraps the input; `name`, default `value` and constraints written by the server; `data-id` on each element to absorb.
- [ ] Wrappers with `be-gone-when-missing`.
- [ ] Real elements with `defer-enh-soak-up` / `enh-soak-up`, one statement per stand-in element.
- [ ] Default values repeated as attributes on the real elements.
- [ ] `-id` on the last element of the scope; no `disabled` on the scope.
- [ ] `imp-h` and the `precede` script on the first element only.
- [ ] A `<component>/stand-in.css` whose styles match the component's box, scoped by `.stand-in.tm-<component>`.
- [ ] The page includes `/ssr/stand-ins.css` and the component's `stand-in.css` in its `<style>`.
- [ ] A test with requests held back.

## Components with no state

A read-only component such as `tm-card` is already server-rendered: everything it shows is light DOM, in slots, sent once.  Before it is defined, only its look is missing.  So there are no stand-ins, no soak-up and no be-gone, and nothing is sent twice.

Instead, a small CSS file per component, `<component>/before-defined.css`, lays out the light DOM like the real thing until the element is defined.  The page includes it once, as it does the stand-in files, at no cost per element.  Each goes in its own `<style>`, which [be-gone](https://www.npmjs.com/package/be-gone) removes once its element is defined:

```html
<style be-gone-when-defined=tm-card>
    <!-- #include virtual="/card/before-defined.css" -->
</style>
<style be-gone-when-defined=tm-button>
    <!-- #include virtual="/button/before-defined.css" -->
</style>
…
<be-hive>
    <script type=emc src="be-gone/emc.json"></script>
</be-hive>
```

The rules stop matching by themselves once the element is defined (`:not(:defined)`), so removing them changes nothing on screen: it just leaves the page with less CSS to match.  Without be-hive, or if it loads late, they stay, and do no harm.

The worked example is [demo/card-ssr.html](../demo/card-ssr.html), tested by [tests/card-ssr.spec.mjs](../tests/card-ssr.spec.mjs): every card, and every part of every card, is at the same pixel before and after the elements are defined.  The design discussion is in [Chats/SSRForCard.md](../Chats/SSRForCard.md).

A second example is [demo/chip-ssr.html](../demo/chip-ssr.html), tested by [tests/chip-ssr.spec.mjs](../tests/chip-ssr.spec.mjs).  It also includes [avatar/before-defined.css](../avatar/before-defined.css), for the avatars in the chips.

A third is [demo/drawer-ssr.html](../demo/drawer-ssr.html), tested by [tests/drawer-ssr.spec.mjs](../tests/drawer-ssr.spec.mjs).  Its file also *hides* what the real element hides: a closed drawer's content would otherwise show in the page.

[demo/fab-ssr.html](../demo/fab-ssr.html), tested by [tests/fab-ssr.spec.mjs](../tests/fab-ssr.spec.mjs), is the simplest: one element, one file.  The file leaves `position` alone, since the page positions a Fab, and these rules would win over it.

How to write one:

1. **Select the element until it is defined, except the first one:** `tm-card:not(:defined):not(:has(> script[type=cede]))`.  imp-h gives the first element its shadow root before it is defined, and then changes its precede script's type to `cede`.  From then on the shadow DOM lays it out; light DOM rules would fight it (page CSS beats `::slotted`).
2. **Use the slot attributes as hooks.**  The light DOM already says where each child goes.
3. **Order the parts with `order`**, so the markup's order doesn't matter, as with slots.
4. **For several items side by side** (card actions), use a grid with columns for them only, and give everything else `grid-column: 1 / -1` in its own row.  A wrapping flex row would also work, but its width when none is set is the sum of all its items' widths, not the widest.
5. **Padding around a group of loose children** (card content) can come from the host's `::before` and `::after`, as grid items, so the children's own margins are left alone.  Grid items' margins don't collapse, as inside a padded section.
6. **Copy the measurements and the MUI variables** from the component's `root.html`.
7. **Parts that live in the shadow DOM** can often be drawn anyway.  tm-chip shows a `label` attribute with `::before { content: attr(label) }`, and draws its default delete icon as `::after`, with the SVG path as a mask.  A bare text node has no box to pad: put the padding on the host, and let the other parts take it back with their margins.
8. **Hide what the real element hides.**  A closed drawer's content is light DOM too: without a rule, it shows in the page until the element is defined.
9. **Sizes the page sets with `::part()` don't apply yet**: there is no shadow root.  Give the component a CSS variable that both the real part and the file read (tm-drawer: `--tm-drawer-width`).
10. **Nested components need their own file.**  A card page also includes the button and icon button files; without them, an icon button's SVG fills the page width.
11. **Test it** as for stand-ins: hold back `imp-h.js` and `el-maker/def.js`, wait for the web fonts, record every box, release, and compare.  Wait for the font stylesheet's faces to exist before `document.fonts.load()`, or it resolves at once with nothing loaded.

## Known limitations

- **Focus is lost at the handoff.** If the user is typing in a stand-in when the component is defined, focus drops to `<body>`, because soak-up removes the focused input. The text carries over. A fix would belong in soak-up (refocus the element that absorbed the focused source), plus a way for the component to pass focus to its inner input.
- **Empty fields submit `""`** after the handoff, as a native input would. The non-SSR page leaves an untouched field without a `value` attribute out of the form data.
- **The first element of each kind can still move once.**  imp-h gives it its shadow root before el-maker's config has loaded, and until then the shadow DOM's script-driven parts are missing.  For tm-card: its sections with nothing in them aren't hidden yet, so the first card is 32px taller until it is defined (one request, the card's `el-maker.json`).  This happens on every page that uses imp-h, with or without these files.
- **Avatar images appear when tm-avatar is defined.**  The image is in its shadow DOM, and CSS can't show an attribute as an image.  Until then the avatar is an empty circle of the same size.
- **Before it is defined, a chip only looks like a chip.**  It isn't a button or a link yet, and its delete icon isn't a button.  The same goes for the card's buttons.
- **Anything sized from an attribute the element forwards to its inner control** can show at another size for a frame after it is defined.  Forwarding happens just after the element upgrades, and a frame can be painted in between.  Chrome sizes a number input by its `max`, so tm-number-field showed wide for one frame, then narrow.  Its fix: the input's default width no longer depends on min and max (`contain: inline-size` with `contain-intrinsic-inline-size`).  A before-and-after comparison misses this; compare every frame.
- **A web font arriving late** moves the whole page, stand-ins included. It has nothing to do with the handoff. Preloading the font, or a fallback font with matching metrics, would mostly remove it.
