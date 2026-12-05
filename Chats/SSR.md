# SSR

## Bruce's Ask

I'm thinking this might not require any changes to text-field, but maybe it does.  Can you create a separate demo page of the tm-text-field that does the same SSR song and dance as [scratch-box](../../scratch-box/)?

Please add implementation notes below unless some clarifications are needed first.

## Claude's Implementation Notes

The new page is [demo/text-field-ssr.html](../demo/text-field-ssr.html). It's a three-field form (first name, last name, email) that does scratch-box's dance:
1. Plain, working inputs render before any JavaScript.
2. The page stays disabled until id generation runs.
3. soak-up absorbs the stand-ins when `tm-text-field` is defined.
4. be-gone removes the leftovers.

[tests/text-field-ssr.spec.mjs](../tests/text-field-ssr.spec.mjs) holds back `el-maker.json` so the stand-ins stay in charge, types into them, lets the definition through, and checks the result. All 19 tests pass (three runs in a row).

**You guessed right that text-field would need a change, though not to the component itself:** roundabout overwrote what soak-up brought over. Details below.

### What carries over, and how

Each field has one `enh-soak-up` with one statement per stand-in element. Statements end with a period, so one attribute is enough:

```html
<tm-text-field id=first-name required defer-enh-soak-up enh-soak-up="
    name, value from #{{firstName}}.
    textContent as label from #{{firstNameLabel}}.
    textContent as helperText from #{{firstNameHelper}}.">
```

- **The input's** current `name` and `value` move over, so anything typed before the handoff is kept.
- **The label text and helper text** are sent once by the server, in the stand-ins, and soak-up moves them into the `label` and `helperText` properties.
- **`-id` sits on the last `tm-text-field`** instead of a `<remove -id>` element, as recommended in scratch-box's chat, so nothing is left over.
- **No layout shift.** The stand-ins are styled to take up exactly the box of an outlined `tm-text-field`: same font, padding and default input width, with the outline drawn as an inset box-shadow so it adds no width. The test checks each real input box lands on its stand-in's box (same x, y, width and height).
- **The stand-ins and the real fields never show at the same time.** The page's style has `fieldset:has(.stand-in) tm-text-field { display: none; }`. It stays in the page and stops matching once the last stand-in is gone. That's tighter than scratch-box's `be-gone-when-defined` style, which reveals the element before soak-up has run.

  It's also needed for another reason: the first `tm-text-field` gets its shadow DOM from imp-h before it is defined, so it would otherwise show early as an empty field.
- **After hydration** the fields submit, `required` blocks submission, and reset works (also tested).

### The change that was needed: roundabout overwrote what soak-up brought over

On the first run, `name` came over but `value`, `label` and `helperText` didn't. Logging the setters showed why:

```
value="Ada"         @711.8  soak-up hydrate
label="First name"  @712.4  soak-up hydrate
label=""            @713.1  roundaboutSync.js:71      (defaultPropVals)
value=null          @713.6  roundaboutFeature.js:83   (attribute values; face-up's valIfNull: null)
```

RoundaboutFeature applies `defaultPropVals` and the values parsed from attributes fire-and-forget, after an `import()`. So they land a moment after `customElements.whenDefined()` resolves, and overwrite anything set in that moment.

This isn't specific to soak-up. A framework that creates the element and then sets `value` or `label` would hit it too.

I penciled in [shared/SyncRoundabout.js](../shared/SyncRoundabout.js), a RoundaboutFeature subclass (`roundabout.spawn` in [el-maker.mjs](../text-field/el-maker.mjs)). It removes both sets of values from the config it hands the base class, and applies them itself, synchronously, while the element upgrades. The fix belongs in roundabout itself: `assignGingerly` is already loaded by then, so the `import().then()` isn't needed. Once roundabout has it, the subclass can go. As with the FaceUp subclass, it has to redeclare `static onAssigned` (gap 3 in [TextField.md](TextField.md)).

### Something I found in scratch-box's markup: the stand-in labels aren't linked

scratch-box's stand-ins use `<label data-for={{createDemo}}>`. id-generation only rewrites `#{{name}}` references, so `data-for` stays `{{createDemo}}`, and no `for` attribute is ever set. I saw this happen on this page with the same markup, and confirmed the reason in `genIds.js`. I haven't run scratch-box's own demo. The label isn't associated with its checkbox, so clicking it does nothing and screen readers don't announce it. scratch-box's README (the "before/after" table, which I wrote from reading the source) says it becomes `for=gid-0`. That's wrong, and I'm sorry for it.

Writing `for="#{{x}}"` doesn't help either: the replacement always includes the `#`, so you'd get `for="#gid-0"`. The id-generation README's `defer-for="for: #{{email}}"` example isn't implemented that way either.

For this page, I avoided ids for that: **the label wraps its input** (`<label data-id="{{| firstNameLabel}}"><span>First name</span><input …></label>`). Implicit association needs no id. soak-up's first statement removes the input from inside the label, and the second copies the label's text and removes the label. The test checks the stand-in is named "First name" and that clicking its label focuses it.

Possible follow-ups (I haven't changed them):
- scratch-box's Demo1 and README could use the same wrapping.
- id-generation could support a bare-id form for `for`, `list` and `form`, such as `for={{x}}`, without the `#`.

### Smaller notes

- **Focus is lost at the handoff.** If the user is typing in a stand-in at the moment the element is defined, focus drops to `<body>`, because soak-up removes the focused input. Bringing focus over would need soak-up to notice `document.activeElement === source` and call `focus()` on the new element.
- **`value="Smith"` is repeated on the last-name `tm-text-field`.** soak-up brings over the current value, but the default value that a form reset goes back to is read from the element's own `value` attribute. Without the repeat, reset would empty the field.
- **Empty fields now submit `""`.** Fields hydrated from a stand-in get `""` from the empty input (native behavior). The non-SSR demo leaves an untouched field without a `value` attribute out of the form data entirely (noted in TextField.md).
- **New dev dependencies:** soak-up, be-gone and nested-regex-groups, with matching entries in [imports.html](../imports.html). id-generation comes with mount-observer.

## Bruce's Response I

Maybe I should go back and confirm it still works the way I want it to with scratch-box first.

But what I'm seeing is that if I throttle network to 3g and reload the page for http://localhost:8000/demo/text-field-ssr.html, I see three text fields pretty early, but I can't seem to set focus and start typing in them right away.  I have't yet determined which text fields I'm seeing.  It's fine to make the text fields that should vanish have a slight background color or something temporarily to make it easier to know what is happening.  Any explanation for what I'm seeing?
## Claude's Response I

### What you were seeing

The three early fields are the **stand-ins**. They are plain HTML, so they render before any JavaScript. They couldn't take focus because the `<fieldset>` was `disabled`, and only id-generation removes that. id-generation can only run once be-hive and mount-observer have downloaded, and they are unbundled ES modules, so on 3G every one of the ~40 requests pays the full latency.

I measured it with the DevTools "3G" profile (300 ms latency, cache off):

| | Stand-ins visible | Stand-ins typeable | `tm-text-field` takes over |
|---|---|---|---|
| Before | 0.4 s (5 requests) | **4.2 s** (41 requests) | 8.2 s (77 requests) |
| After the change below | 0.8 s | **0.8 s** | 8.3 s |

So for about 4 seconds, the fields looked ready but were disabled.

### The fix: the stand-ins no longer wait for any JavaScript

The `disabled` came from scratch-box, where the stand-in labels need generated ids to be linked to their inputs, and it made sense to wait for them. On this page each label already wraps its input, so the stand-ins don't need ids to work. Their only other dependency on id-generation was the `name` attribute (`{{@ firstName}}`), so the server now writes it directly:

```html
<fieldset class=fields itemscope name=person>   <!-- no longer disabled -->
    ...
    <label data-id="{{| firstNameLabel}}"><span>First name</span><input name=firstName data-id="{{firstName}}" required placeholder=" "></label>
```

The ids are still generated, but only soak-up needs them, and it only runs once the element is defined. The stand-ins are now fully working HTML from the first paint: they take focus, keep what is typed, and even submit with the form before any script runs.

[The SSR test](../tests/text-field-ssr.spec.mjs) now holds back `be-hive.js` as well as the definition, and checks that the stand-ins can be typed into and are in the form data with their names. All 19 tests pass (four runs in a row).

### Seeing which fields are which

Open the page with **`?highlight`**, http://localhost:8000/demo/text-field-ssr.html?highlight, and the stand-ins get a pale yellow background. When the yellow disappears, `tm-text-field` has taken over. A three-line inline script in `<head>` sets a class from the query string, so the tint is there from the first paint, even on 3G.

### Two things you'll probably notice next on 3G

1. **Focus is lost at the handoff.** Now that people can type from the first second, someone is likely to be typing at the moment of the handoff (about 8 s on 3G). The text carries over, but the focus doesn't, because soak-up removes the focused input. I'd fix it in soak-up: before removing a source that is `document.activeElement`, remember it, and afterwards call `focus()` on the element that absorbed it. `tm-text-field` would then pass focus to its inner input. That last step needs `delegatesFocus` (gap 9 in TextField.md) or a small `focus()` forward. I haven't made either change; tell me if you'd like me to.
2. **A shift when the Roboto font arrives.** The test caught this. Measured before the font loaded, the fields were 223 px wide at y=116; once Roboto loads, they're 203 px at y=118. This happens to the whole page and has nothing to do with the handoff (the test now measures after `document.fonts.ready`). If it bothers you on 3G, a fallback font with matching metrics (`@font-face` with `size-adjust` and `ascent-override`) or `<link rel=preload>` for the font file would mostly remove it.

### About scratch-box

The same diagnosis probably applies there: the fieldset stays disabled until be-hive loads. But there, the stand-ins do need the ids for their labels (and the `data-for` linking doesn't work anyway, as noted above). Wrapping each checkbox in its label would let scratch-box drop `disabled` the same way. That's worth deciding when you go back to check it.

## Bruce's Response II

That worked pretty well.  There's a several second transition where the letters I typed go away (but can't edit during that time, I think) and then they appear.  Maybe we can fine tune it a bit later, but as I said I think it is quite good.

Can you create a common *.md document explaining how to configure SSR, and link to it from the text field documentation?  I think we will want to frequently reference that document as we add additional components.


## Claude's Implementation Notes II

The guide is [docs/SSR.md](../docs/SSR.md). I put it in a new `docs/` folder so it isn't confused with this chat, which has the same name.

It's written for whoever adds the next component, with `tm-text-field` as the worked example:
- what the user gets, phase by phase;
- the pieces and what each one does;
- seven steps: dependencies, the scope, the stand-ins, the real elements, `SyncRoundabout`, the CSS, and testing;
- a checklist, and the known limitations.

It includes the lessons from this chat: the label wraps its input, the server writes `name`, the scope isn't `disabled`, `-id` goes on the last element, default values are repeated as attributes, and the CSS hiding rule. It also records the transition you saw (typed letters vanishing for a few seconds) as a known limitation, not yet investigated.

**Linked from** the README: a "Server rendering" column in the components table, and a short "Server rendering" section. There's no text-field README yet. If you'd like one, the link can move there.

Nothing else changed. I checked the guide's markup, attribute names and paths against `demo/text-field-ssr.html`, `text-field/el-maker.mjs` and the test.
