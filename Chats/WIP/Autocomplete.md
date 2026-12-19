# Autocomplete

## Bruce's Ask

Please now add support for the MUI Autocomplete component equivalent, and provide implementation notes below.

## Claude's Implementation Notes I

Autocomplete is much bigger than the earlier components.  This first pass covers MUI's main use: a text field with a list of suggestions (the "Combo box" and "Free solo" demos).  It is built on two things we already have: tm-text-field, and the browser's `<input list>` + `<datalist>`.

### The main decision: the browser's suggestions popup

A combobox needs filtering, a popup listbox, keyboard navigation (arrows, Enter, Escape) and ARIA (`aria-expanded`, `aria-activedescendant`, `aria-controls`).  MUI writes all of that in script.

1. Without element-specific JS, the declarative tools can't do it yet:
   - assign-gingerly's data pipes say "no filtering", by design;
   - keyboard navigation over the *visible* options needs filtering first.
2. The platform already has a combobox: `<input list>` + `<datalist>`.  Chrome gives:
   - the popup, with filtering as you type;
   - keyboard navigation;
   - the accessibility.  Chrome's tree reports the input as a combobox with `autocomplete: list` and `hasPopup: listbox`.  A test checks it.
3. The cost: the popup is the browser's, not MUI's Paper and list.  It can't be styled.
4. Same spirit as `<details>` for the accordion: the platform's semantics first.

### Files

| File | What |
|---|---|
| [autocomplete/template.mjs](../../autocomplete/template.mjs) | Writes `autocomplete/root.html` from `text-field/root.html`.  Adds `list=options`, the `<datalist>`, the two indicators and their CSS.  Strips text-field's `<?start>`/`<?end>`. |
| [autocomplete/root.html](../../autocomplete/root.html) | Generated.  Don't edit by hand. |
| [autocomplete/el-maker.mjs](../../autocomplete/el-maker.mjs) | text-field's config (a copy), plus autocomplete's props, 3 merges and 2 compacts.  Also runs template.mjs. |
| [autocomplete/types.d.ts](../../autocomplete/types.d.ts) | Extends text-field's types. |
| [text-field/el-maker.mjs](../../text-field/el-maker.mjs) | Now exports `props`, `merges`, `raConfig`, `withAttrs` and `features`.  It writes its JSON only when run, not when imported.  The JSON is byte-for-byte the same. |
| [demo/autocomplete.html](../../demo/autocomplete.html) | Combo box (MUI's movies), string options with a value, variants and sizes, disabled, read only, helper text, in a form. |
| [tests/autocomplete.spec.mjs](../../tests/autocomplete.spec.mjs) | 13 tests. |
| [tests/a11y.spec.mjs](../../tests/a11y.spec.mjs) | An `autocomplete` scan. |

`npm run build-autocomplete` builds both files.  README says to run it after any change to text-field, like the two button configs after button-base.

### What it supports

| MUI | tm-autocomplete |
|---|---|
| `options` | `options`: a JSON attribute or a property.  Strings, or objects with a `label` (MUI's default `getOptionLabel`). |
| `renderInput={… <TextField label=…/>}` | Built in.  Everything tm-text-field has: label, variant, size, helper text, error, required, disabled, readonly, name, value, form association. |
| Clear indicator | Shown with a value, while hovered or focused, as in MUI.  It empties the value and keeps focus in the input. |
| Popup indicator | MUI's arrow.  It focuses the input and calls `showPicker()`, which opens the browser's suggestions.  Chrome's own arrow is hidden. |
| `clearText`, `openText` | `clear-text`, `open-text` attributes, and properties.  The indicators' names and tooltips. |
| Indicators' `tabIndex={-1}` | The same: out of the tab order, but named. |
| Input padding | 39px for the indicators, 65px with a value, as in MUI. |
| `autoComplete` | `off` by default, so the browser's autofill doesn't mix into the suggestions. |

### How it works

1. **Options.** A merge renders `options` into the shadow `<datalist>` with `builtIns.manageTemplateList`, one `<option>` per item.  `'?.value ?=': ['?.label', '?.label', '?.']` takes an object's label, or the string itself.  New options replace the old ones (`forget: true`).
2. **Why not `<option>` children?**  A `<datalist>` must be in the same tree as its `<input>`, so light-DOM options can't be used directly.  Copying them in would be possible, but `options` as data matches MUI's API.
3. **Clear.** `on_click_of_clearBtn_assign`: `value` becomes `''`, then `inputEl.focus|`.
4. **Open.** `on_click_of_popupBtn_assign`: `inputEl.focus|`, then `inputEl.showPicker|`.  The click is the user activation it needs.
5. **CSS only:** the clear indicator's visibility (`:placeholder-shown`, `:hover`, `:focus`), hiding the indicators when disabled or read only, the padding, Chrome's arrow hidden.

### Checks

| Check | Result |
|---|---|
| autocomplete.spec.mjs | 13/13 |
| autocomplete + text-field, `--repeat-each 3` | 129/129 |
| Full suite | 144/144 |
| text-field/el-maker.json | Byte-for-byte unchanged after the export change. |
| axe | No violations. |
| Template | 22,676 bytes (text-field's: 19,468) |
| el-maker.json, minified | 7,931 bytes, 22 merges (text-field's: 6,672, 19) |

The tests cover:

- options as objects and strings, and replaced at run time;
- the combobox role and name, and `autocomplete=off`;
- Chrome's `autocomplete: list` / `hasPopup: listbox`;
- typed values reaching the host, with `input` and `change`;
- the outlined look, height, padding and indicator position;
- the clear indicator (shown only when it should be, empties, keeps focus);
- the popup indicator calling `showPicker`;
- `clear-text`/`open-text`;
- the filled, standard and small variants;
- disabled and read only;
- required and submission in a form;
- helper text as the description.

**One gap:** Chrome doesn't draw its suggestions popup in headless mode, in either headless build.  So picking a suggestion can't be automated.  I checked what Chrome tells assistive technology instead.  Please try it by hand in the demo: type "god", then use the arrows and Enter.

### Differences from MUI

1. **The popup is the browser's.**  No MUI Paper, no option styling, no "No options" text, no `renderOption`, no grouping (`groupBy`), no `ListboxComponent`.
2. **The popup indicator doesn't turn** when open: nothing tells the page the browser's popup is open.
3. **Filtering is the browser's.**  How it matches is up to the browser; I haven't compared it with MUI's default (which matches anywhere, ignoring case).  No `filterOptions`.
4. **`value` is the text, not the option object.**  MUI's `value` is the selected option and `inputValue` the text.  Here they're the same.
5. **Free solo by default.**  MUI's default only accepts one of the options; any text is accepted here.  A strict mode could set the input's `pattern` from the options.  It would need regex escaping, which the data pipes can't do.
6. **No `multiple` (chips), `limitTags`, `disableClearable`, `loading`, `disabled` options, or `getOptionLabel` beyond `label`.**
7. **Clearing doesn't fire `input`/`change`.**  MUI's clear calls `onChange`.  Typing does fire them (face-up re-dispatches).
8. **Chrome only.**  Firefox and Safari support `<datalist>` too, but their popups and `showPicker()` support differ.  The tests are Chromium only, like the rest of the repo.

### Next steps (your call)

1. **Is the browser's popup acceptable for Phase I?**  If MUI's look for the list matters, the alternative is our own popover (`popover` + CSS anchor positioning), with filtering and keyboard navigation.  That needs either:
   - new declarative features: filtering, and moving through the visible items by index (roundabout's `yields` covers part of the second);
   - or element-specific JS, which we've avoided so far.
2. **Customizable `<select>`** (`appearance: base-select`) gives a fully stylable, accessible popup with no script.  But it has no text entry or filtering.  It could back MUI's `disableClearable` + not-searchable use, a separate "select-like" mode.
3. Fire `input`/`change` from the clear indicator?
4. Strict mode (only listed options): via `pattern`, if assign-gingerly gets a regex-escape pipe.
5. `multiple` with chips: needs a Chip element first.
