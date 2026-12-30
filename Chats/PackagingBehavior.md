# Packaging Behavior

## Observations

It seems that many of the components we've been generating are almost 100% css.  The problem is it isn't 100%.  I'm talking about Tabs, Table, etc.

When I look at the demo pages, each of them require a certain amount of boilerplate JavaScript.

While these JavaScripts may seem "lower cost" than before with the advent of AI, I still think there are benefits to finding a way to package that functionality together.  I am thinking in my mind that it might reduce token use, as well as bandwidth and lower memory usage if we can share common usage of difficult to parse, and high memory usage of loading JavaScript.

I also have a thought that I would like to see if it's possibly to make things "provable" like using Lean or something, and turning such functionality declarative seems like it would lower the cost to do that.

We could provide new [enhancements](../types/NewEnhancementInstructions.md) or a new [feature](../types/NewCustomElementFeature.md) or a new assign-gingerly handler.

## Bruce's Ask

How do you think we can make those code snippets packageable?  Please add your thoughts below.

## Claude's Thoughts I

### 1. What the snippets actually are

I went through the inline scripts in the demo pages. They fall into two groups. Only the first is worth packaging.

| Group | Examples | Package it? |
|---|---|---|
| Widget behavior: the same few patterns, repeated | Tab selection, list selection, disclosure toggles, the tri-state parent checkbox, table select-all, sort, pagination | Yes |
| Page or app logic, as in MUI's own demos | Progress timers, the radio quiz, form output, the dialog's size controls | No. It belongs to the page, just as it does in a React app |

The widget behavior reduces to five patterns:

| # | Pattern | Where it shows up now | Where it will show up next |
|---|---|---|---|
| 1 | Single selection in a group: one item gets aria-selected, aria-current or aria-pressed, the rest lose it, and an optional panel is shown | Tabs (`select()`), List's selected demo | ToggleButtonGroup (exclusive), BottomNavigation, Stepper |
| 2 | Disclosure: a button flips aria-expanded, and the element named by aria-controls is hidden or shown | List's nested Inbox, Table's collapsible rows | Tree view, Accordion (where `<details>` doesn't fit) |
| 3 | Aggregate checkbox: a parent is checked if all children are, indeterminate if some are, and setting it sets them all | Checkbox's parent demo, Table's select-all and toolbar count | Transfer list, Tree view with checkboxes |
| 4 | Sort: clicking a header cycles aria-sort and reorders the rows | Table | Data grid |
| 5 | Pagination: page, rows per page and count give "from–to of count" and the disabled buttons | Table, custom actions | Pagination |

Patterns 1 to 3 are small, generic and nearly free of arithmetic. Patterns 4 and 5 are bigger and need computed values, which is the gap el-maker can't fill today.

### 2. Which vehicle fits which pattern

The three vehicles you named suit different targets. The README rule already splits components into classes on native elements and `<tm-x>` elements, and that split decides most of this.

| Vehicle | Attaches to | Good fit | Weak spot |
|---|---|---|---|
| be-* enhancement | Any element, through an attribute; mount-observer loads it only when the attribute appears | Patterns 1 to 3, which live on native elements styled by a `tm-` class (tablist, button, checkbox) | A separate repo per enhancement, with be-hive and roundabout in the page |
| Custom element feature | `<tm-x>` prototypes, before define() | Pattern 5, if pagination becomes `<tm-table-pagination>`. Also a natural home for Number-typed attributes | el-maker defines the elements from JSON, so it would need a way to name features in el-maker.json. I haven't checked whether it has one |
| assign-gingerly handler (`do` with `resolve`) | A JSON config; the handler class does the work | The pure "state in, attributes out" part of patterns 4 and 5, such as the pagination numbers | Doesn't listen for events by itself; it still needs something to run it |

My leaning:

1. Patterns 1 to 3 as enhancements, because the components they serve are native elements, and an attribute is the cheapest thing for a page author (or an AI) to write.
2. Pagination as a feature on a `<tm-table-pagination>` element, with the arithmetic in a handler or in the feature itself.
3. Sort last. It is the one most tied to the data, and most apps sort on the server anyway.

Before building any of them, it's worth checking the existing enhancements in chip-away/types. be-switched, be-bound, be-calculating and do-toggle sound close to patterns 2 and 3, and be-calculating may already cover the pagination arithmetic. I've only seen their names and two type files, not how they behave, so I can't say yet whether any of them already does the job.

### 3. What the markup might look like

These are sketches only. The names are placeholders.

```html
<!-- 1. Selection.  The role says which attribute to move: tab gives aria-selected,
     and aria-controls names the panel to show. -->
<div class=tm-tabs><div role=tablist focusgroup="tablist nomemory" be-selecting>…</div></div>

<!-- The same enhancement on a nav list: aria-current=page instead -->
<nav be-selecting="aria-current">…</nav>

<!-- 2. Disclosure.  Everything it needs is already in the ARIA. -->
<button aria-expanded=false aria-controls=inbox-children be-disclosing>Inbox</button>

<!-- 3. Aggregate.  The parent names its children. -->
<input type=checkbox class=tm-checkbox be-aggregating="#parent-group .children input">
```

Three rules would keep these honest:

1. **Read the ARIA, don't add it.** The enhancement moves states the author already declared (aria-selected on a role=tab). It never adds a role. That keeps the "first do no harm" line we've held so far.
2. **The page is correct before the script loads.** The first tab is already aria-selected in the markup, and the panels are already hidden. The enhancement only handles change, so a slow or failed load leaves a working static page.
3. **One event out.** Each enhancement fires a change event (Tabs already does), so page code that needs to react stays short.

### 4. Tokens, bandwidth and memory

| Claim | My view |
|---|---|
| Fewer tokens | The strongest benefit. A page author, human or AI, writes one attribute instead of 30 to 60 lines, and can't get the focus-before-disable detail wrong |
| Less bandwidth | Real across pages: one cached module instead of a copy in every page. On a single page it's a wash, because be-hive and roundabout come along too |
| Less parsing and memory | Probably small. The scripts are tiny. A shared external module does get the browser's code cache, which inline scripts mostly don't, but I haven't measured it here |
| Consistency | Easy to overlook, but large. Each demo's copy of `select()` drifts. One implementation, tested once, doesn't |

So I'd make the case on tokens, consistency and testing, and not lean on memory.

### 5. Making it provable

Declarative helps here, because each pattern becomes a small state machine with invariants you can write down:

| Pattern | State | Invariants |
|---|---|---|
| Selection | The index of the selected item | Exactly one item is selected. Its panel is shown and the others are hidden. Only it has focusgroupstart |
| Disclosure | open: true or false | aria-expanded equals open. The controlled element is hidden exactly when open is false |
| Aggregate | The set of checked children | The parent is checked when all are checked, and indeterminate when some but not all are |
| Pagination | page, rowsPerPage, count | 0 ≤ page ≤ lastPage. First and previous are disabled exactly when page is 0. Next and last are disabled exactly when page is lastPage. "from–to" never passes count |

A path to proof, in steps that each pay off on their own:

1. **Write each pattern as data:** a pure `(state, event) → state` step, plus `state → attributes`. The JSON config is then the spec.
2. **Test the invariants on random inputs.** A property-based test (fast-check, for example) runs thousands of random event sequences against the real enhancement in Chrome and checks the table above after each one. That is most of the value for a fraction of the cost.
3. **Prove the model in Lean.** The pure step functions are small enough to state and prove in Lean, especially the pagination arithmetic, where the off-by-one bugs live.

One honest limit: Lean would prove the model, not the browser. The trusted gap is the interpreter that turns state into DOM attributes, plus the browser itself. That gap is small and is shared by every pattern, so it's the one place the tests have to be thorough. Pagination is the best first candidate for Lean, because it's pure arithmetic with real edge cases (count 0, rowsPerPage = All, the last partial page).

### 6. A suggested order

1. **Selection (pattern 1).** It removes the most code now (Tabs, List), and three more MUI components are waiting on it.
2. **Disclosure (pattern 2).** It is tiny, and it proves the "read the ARIA" approach.
3. **Aggregate (pattern 3).** It covers Checkbox and Table select-all.
4. **Pagination (pattern 5),** with property tests, and Lean if you want to try it.
5. **Sort (pattern 4),** if at all.

After each one, the demo page drops its script for that pattern, and the existing Playwright tests stay as they are. They then test the package instead of the page code, which is a good check that nothing changed.

### Your call

1. **Vehicle.** Enhancements for patterns 1 to 3, and a feature on a pagination element for pattern 5. Or would you rather put everything in one vehicle?
2. **Where they live.** Separate be-* repos, as the instructions describe, or a behaviors folder inside tree-mui until they settle?
3. **Generic or MUI-shaped.** One `be-selecting` that infers from the role, or names tied to the components (be-tabbed, and so on)? Generic is less code. Component names are easier to find.
4. **Existing enhancements.** Shall I read be-switched, be-bound, be-calculating and do-toggle first, to see whether any of them already covers a pattern?
5. **Proof.** Property-based tests first, with Lean as an experiment on pagination? Or go straight to Lean?
6. **Start.** If you agree with the order, I'd begin with selection, applied to Tabs and List.

## Bruce's Response

I already have a dormant repo called `be-selective` I was thinking of repurposing for this.  What are your thoughts between be-selective vs be-selecting?  Which seems more accurate?

## Claude's Thoughts II

### be-selective vs be-selecting

I'd go with **be-selective**. Reusing your dormant repo is a bonus, but I'd pick it on accuracy alone.

| | be-selective | be-selecting |
|---|---|---|
| Part of speech | Adjective: a standing trait | Participle: something going on now |
| Reads as | "This list is selective": it allows one choice (or a set of choices) among its children | "This list is selecting": it is in the middle of choosing something |
| Fits the enhancement? | Yes. The attribute gives the container a lasting capacity. Most of the time it sits idle, waiting for a click or focus | Less well. It suggests an action happening right now, or one the element performs on its own |
| Fits the family? | Like be-clonable, be-delible, be-persistent, be-reflective, be-dismissive: traits the element gains | Like be-calculating, be-dispatching, be-observing: these really do work all the time (they recompute, re-dispatch, keep watching) |

The test I used: does the element *do* this continually, or *become able* to do it? A calculating element keeps recalculating. A tablist doesn't keep selecting. It becomes a group in which one item can be chosen. That makes it a trait, so an adjective fits.

There's also a small bonus in the everyday meaning. "Selective" means choosing carefully, often just one from many. That matches single selection, the main case (Tabs, List, BottomNavigation). It still stretches to multiple selection (ToggleButtonGroup without exclusive), which be-selecting would cover no better.

### Two small cautions

1. **The old meaning.** I can't see be-selective here; it isn't under c:\git. If it was ever published to npm with different behavior, a major version bump and a short README note would spare anyone still using the old meaning.
2. **Confusion with `<select>`.** Someone might guess it's about the select element. A one-line README opening ("one child of a group is chosen, as in tabs or a nav list") settles that. The name itself doesn't need to change.

### Your call

1. **Name.** be-selective, as above?
2. **Old content.** Repurpose the repo in place (a new major version), or archive what's there first?
3. **The other open items** from Thoughts I still stand. Especially: should I check be-switched, be-bound, be-calculating and do-toggle before starting, and should be-selective's first targets be Tabs and List?
