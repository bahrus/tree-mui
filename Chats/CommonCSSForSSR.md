# Common CSS Server Side Include For SSR CSS 

[text-field-ssr.html](../demo/text-field-ssr.html) and [checkbox-ssr.html](../demo/checkbox-ssr.html) both contain inline css for better performance:

```html
<!-- text-field-ssr.html -->

<style>
    body { font-family: Roboto, Helvetica, Arial, sans-serif; margin: 24px; color: rgba(0,0,0,.87); }
    .highlight-stand-ins .stand-in input { background-color: #fff3cd; }
    .highlight-stand-ins .stand-in label > span { background-color: #fff3cd; }
    fieldset.fields {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        align-items: flex-start;
        border: 0;
        padding: 0;
        margin: 0 0 16px;
    }

    /*
        * Until every stand-in has been absorbed, keep the real elements hidden.
        * This rule stays in the page: it stops matching by itself once the
        * stand-ins are gone, so the stand-ins and the real fields never show
        * at the same time.  (The first <tm-text-field> gets its shadow DOM from
        * imp-h before it is defined, so it would otherwise render early.)
        */
    fieldset:has(.stand-in) tm-text-field { display: none; }

    /*
        * The stand-ins: native label + input + helper text, styled to occupy the
        * same box as an outlined <tm-text-field> (same font, padding and
        * default input width), so the handoff causes no layout shift.
        * The outline is an inset box-shadow, so it adds no width.
        */
    .stand-in {
        position: relative;
        display: inline-flex;
        flex-direction: column;
        vertical-align: top;
        font-size: 1rem;
        line-height: 1.4375em;
        letter-spacing: 0.00938em;
    }
    .stand-in input {
        font: inherit;
        letter-spacing: inherit;
        color: currentColor;
        height: 1.4375em;
        padding: 16.5px 14px;
        margin: 0;
        border: 0;
        border-radius: 4px;
        box-sizing: content-box;
        background: none;
        outline: 0;
        box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.23);
    }
    .stand-in input:hover { box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.87); }
    .stand-in input:focus { box-shadow: inset 0 0 0 2px #1976d2; }
    .stand-in input:disabled { color: rgba(0, 0, 0, 0.38); }
    .stand-in label { display: contents; }
    .stand-in label > span {
        position: absolute;
        left: 0;
        top: 0;
        z-index: 1;
        padding: 0 4px;
        transform-origin: top left;
        transform: translate(10px, 16px);
        color: rgba(0, 0, 0, 0.6);
        pointer-events: none;
        white-space: nowrap;
        transition: transform 200ms cubic-bezier(0, 0, 0.2, 1), color 200ms;
    }
    .stand-in:has(input:focus, input:not(:placeholder-shown)) label > span {
        transform: translate(10px, -9px) scale(0.75);
        background: white;
    }
    .stand-in:has(input:focus) label > span { color: #1976d2; }
    .stand-in:has(input[required]) label > span::after { content: "\2009*"; }
    .stand-in p {
        margin: 3px 14px 0;
        font-size: 0.75rem;
        line-height: 1.66;
        letter-spacing: 0.03333em;
        color: rgba(0, 0, 0, 0.6);
    }
</style>


<!-- checkbox-ssr.html -->
<style>
    body { font-family: Roboto, Helvetica, Arial, sans-serif; margin: 24px; color: rgba(0,0,0,.87); }
    .highlight-stand-ins .stand-in label { background-color: #fff3cd; }
    fieldset.fields {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        border: 0;
        padding: 0 0 0 11px;
        margin: 0 0 16px;
    }

    /*
        * Until every stand-in has been absorbed, keep the real elements hidden.
        * This rule stays in the page: it stops matching by itself once the
        * stand-ins are gone, so the stand-ins and the real checkboxes never
        * show at the same time.  (The first <tm-checkbox> gets its shadow DOM
        * from imp-h before it is defined, so it would otherwise render early.)
        */
    fieldset:has(.stand-in) tm-checkbox { display: none; }

    /*
        * The stand-ins: a native checkbox in its label, styled to occupy the
        * same box as a labelled <tm-checkbox>: the same margins as MUI's
        * FormControlLabel, and an 18px box with 12px around it, as the 24px
        * icon (with its 3px inset) in its 9px padding.  So the handoff causes
        * no layout shift.
        */
    .stand-in label {
        display: inline-flex;
        align-items: center;
        vertical-align: middle;
        margin-left: -11px;
        margin-right: 16px;
        font-size: 1rem;
        line-height: 1.5;
        letter-spacing: 0.00938em;
        cursor: pointer;
    }
    .stand-in input {
        width: 18px;
        height: 18px;
        margin: 12px;
        accent-color: #1976d2;
        cursor: inherit;
    }
    .stand-in input[required] + span::after { content: "\2009*" / ""; }
</style>
```

I can't tell if there's much duplication between the two, but I'm thinking it would make sense to starting having common css file(s) that get embedded via server side includes and/or builds:

```html
<!-- #include virtual="/text-field.css" -->
```

If there are common rules tht apply to multiple components, we could have a shared css file also.

What do you think?  Does this need more clarification?  If not, please add your implementation notes below.




## Claude's Implementation Notes I

No more clarification needed.  I agree, and I did it.

### How much was shared

Not much, honestly.  Most of each block is the component's own box.  What the two had in common:

1. **The hiding rule**, the same shape with a different tag name.
2. **The `?highlight` tint**, with different selectors.
3. **The font**, which both took from the page's `body`.

The bigger win is a different one.  A component's stand-in CSS can now be reused on any page, not copied into each one.

### What I added or changed

| File | What |
|---|---|
| [ssr/stand-ins.css](../ssr/stand-ins.css) | **New.**  Shared by every component.  The hiding rule, the components' font and text color, and the `?highlight` outline. |
| [text-field/stand-in.css](../text-field/stand-in.css) | **New.**  Moved from text-field-ssr.html. |
| [checkbox/stand-in.css](../checkbox/stand-in.css) | **New.**  Moved from checkbox-ssr.html. |
| [demo/text-field-ssr.html](../demo/text-field-ssr.html), [demo/checkbox-ssr.html](../demo/checkbox-ssr.html) | The two includes, inside `<style>`.  The page keeps only its own layout (`body`, `fieldset.fields`).  Each stand-in gets a second class. |
| [docs/SSR.md](../docs/SSR.md) | Step 6 rewritten for the files.  The pieces table and the checklist updated. |

A page now looks like this:

```html
<style>
    body { … }
    fieldset.fields { … }
    <!-- #include virtual="/ssr/stand-ins.css" -->
    <!-- #include virtual="/checkbox/stand-in.css" -->
</style>
```

### Decisions

1. **Inline, through server side includes.**  The stand-ins are styled with the first bytes, with no extra request, as before.  The files are plain CSS (no `<style>` in them), so a page without includes can `<link>` them instead.
2. **One file per component, next to its `root.html`**, named `stand-in.css`.  The shared one is in a new `ssr/` folder.
3. **One hiding rule for every component:**
   ```css
   fieldset[itemscope]:has(.stand-in) [enh-soak-up] { display: none; }
   ```
   Every real element in an SSR scope has `enh-soak-up`, so the tag name isn't needed.
4. **Each stand-in has a second class, the element's name**: `class="stand-in tm-checkbox"`.  It scopes the component's rules.  Without it, `.stand-in input` from text-field would also style a checkbox stand-in on the same page.  The shared rules, and be-gone, still use `.stand-in`.
5. **No build step.**  SSI already does what's needed.  A build could inline the same files for static hosting later.

### Small fixes on the way

1. **Stand-in colors now use the components' MUI variables** (`--mui-palette-primary-main`, `-text-secondary`, …), with the same fallbacks.  Before, they were hard-coded, so a themed page changed color at the handoff.
2. **The stand-ins' font comes from `--tm-font-family`**, as the components' does.  Before, they took the page's font.  On a page with another font, that would have been a layout shift.
3. **text-field's stand-in asterisk is hidden from the accessible name** (`/ ""`), as on the real element and on checkbox's stand-in.
4. **`?highlight` now outlines the stand-ins** instead of tinting them.  One rule fits every component, and an outline takes no room.

### Something I tripped on

My first version of `ssr/stand-ins.css` showed the include line in its header comment, as an example.  spa-ssi expands includes with a regex over the whole text, included text too.  So the file included itself forever, and the page request hung.  The comment now says not to do that, and so does docs/SSR.md.  Two related facts, also in the doc:

- Only `.html` files are processed, so includes written in Markdown are safe.
- Included files can't reliably include others.  So the page includes the shared file and the component file side by side.

You may want spa-ssi to guard against the loop: a depth limit, or skipping text it already inserted.

### Checks

| Check | Result |
|---|---|
| text-field-ssr, checkbox-ssr, a11y | 22/22 |
| Full suite | 229/229 |

The SSR tests' no-layout-shift checks compare every stand-in's box to the real element's, to the pixel.  They would fail if the includes weren't expanded.
