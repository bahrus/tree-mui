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

## Bruce's Response II

Can you please create a Chats folder in the [be-selective](../../../helping/be-selective/) folder describing the enhancements requirements?  I'll switch over to that folder to actually ask Claude to implement it.

## Claude's Implementation Notes I

I added [be-selective/Chats/Requirements.md](../../../helping/be-selective/Chats/Requirements.md). It covers:

1. **Background and how to build it:** links to this chat, NewEnhancementInstructions.md and the addendum.
2. **The Tabs code it replaces,** quoted in full, with tests/tabs.spec.mjs as the acceptance test once tree-mui adopts it.
3. **Fifteen requirements (R1 to R15):**
   - roles drive the inferred state;
   - panels are found through aria-controls or aria-labelledby;
   - find-in-page chooses the tab;
   - focusgroupstart moves with the selection;
   - selection can follow focus;
   - one change event per real change;
   - a programmatic choice;
   - one group can span two lists.
4. **Don'ts:** no added roles, no changes at start, no arrow-key handling, no styling.
5. **Test cases, plus six invariants for property-based tests** (and a later Lean model).
6. **The List case,** which needs an item selector and a `selected` property.
7. **Out of scope:** Bottom Navigation's native radios, multiple selection, and adopting it in tree-mui.
8. **Five open questions** for you to settle there.

Two facts I checked:

- The repo holds only a README title, a LICENSE and a placeholder package.json describing the old gatekeeper idea.
- npm has just 0.0.0 and 0.0.0-stage, so repurposing it needs no migration.

## Bruce's Response III

I've had Claude implement be-selective, and imported the package.  If there are gaps, we can definitely make it an iterative process, maybe temporarily adjusting the imports.html file to make it easier (no package publishing).

Would I would like to see is if we can use any of the assign gingerly / roundabout capabilities to apply the behavior programmatically without requiring a mutation observer, which is what be-hive uses to discover the matching elements based on the hardcoded-ish attribute name.  If using the standard attribute name seems like the best way to search for the element(s) to apply the behavior to, that's fine, but if a more semantic natural way of applying the behavior seems better, feel feel to consider that approach.  If you see a gap in what assign-gingerly and/or roundabout offers that could make this easier, feel free to suggest doing that first.

How do you propose we proceed?



## Claude's Thoughts III

### 1. Where things stand

| Piece | What it already does | Gap for us |
|---|---|---|
| be-selective `def.js` | Registers the config, so `el.enh.set.beSelective…` or `el.enh.get(emc)` attaches with no attribute, and without loading be-hive or mount-observer | Something still has to *find* the groups |
| assign-gingerly `enhanceAll(target, [{emc, matching}])` | Finds elements with any CSS selector, registers the enhancement, and spawns it on each one. No observer | 1. One pass only: content added later is missed. 2. `parse: true` (reading the withAttrs options from markup) is listed as "Phase II", so options like follows-focus would have to come from code |
| assign-gingerly `@eachTime` | Applies something to each element as it mounts | Needs an EventTarget that fires `mount` events, which in practice is mount-observer. That's the observer we're trying to avoid |
| be-selective's own listeners | Attached in `hydrate`, after an async `init` | If the enhancement is spawned *by* a click, that first click is over before the listener exists |
| tree-mui imports.html | Has assign-gingerly, be-hive and mount-observer | No `be-selective/` entry yet, though package.json has 0.0.2 |

### 2. How to find the groups

| Approach | How it finds groups | Dynamic content | Startup cost | Semantic? |
|---|---|---|---|---|
| A. The attribute, via be-hive | MutationObserver | Yes | The observer, from page load on | No: a library-specific name |
| B. `enhanceAll` with a role selector | One `querySelectorAll` | No | One query | Yes: `[role=tablist]` |
| C. Spawn on first interaction | One listener per event type on the document (or a shadow root), which spawns on the nearest match | Yes | Almost none: nothing runs until someone clicks or focuses | Yes |
| D. A `<tm-tabs>` element | The browser's custom element upgrade | Yes | An element definition | Partly: the tag name |

**Semantic matching works for two roles, not all of them.**
- `[role=tablist]` and `[role=listbox]:not([aria-multiselectable=true])` always need exactly this behavior. The role alone is a good trigger.
- Nav lists with aria-current, and button rows with aria-pressed, can't be told apart from groups that shouldn't behave this way. Those still need an explicit opt-in: the attribute, or a class.
- An opt-out is needed too, for a tablist whose page already runs its own script. For example, the selector could end in `:not([be-selective=off])`. Otherwise two scripts would fight over the same tablist.

**I'd go with C, the first-interaction spawn.**
- Everything be-selective does starts with an event: click, focusin, keydown on an option, beforematch. So waiting for the first event loses nothing.
- That first event is the discovery. No observer is needed, and content added later is covered for free.
- It has one requirement: the first event must not be lost (see step 3).
- beforematch already reaches the root: be-selective listens for it on `getRootNode()`, and the tests pass. So find-in-page can also be a trigger.

**D (`<tm-tabs>`) is consistent with the README rule** ("components needing script are `<tm-x>` elements"), but it's the heaviest:
- Tabs would stop being a class.
- The first instance needs imp-h.
- The panels sit outside the tablist, so the element still has to reach outside itself.

I'd keep D in reserve. It's also worth deciding whether the README rule should now say: "needs script → a `<tm-x>` element, *or* a class plus an enhancement".

### 3. Proposed order

1. **Adopt it in tree-mui as it stands, with the attribute (A).** This is the quickest test of be-selective against the real acceptance tests: tabs.spec.mjs and list.spec.mjs.
   - Add `"be-selective/": "/node_modules/be-selective/"` to imports.html, or temporarily point it at `../../helping/be-selective/`, which needs the dev server to serve it. A symlink or `npm link` may be simpler than a path outside the root.
   - Put `be-selective` on the tablists, and on the List demo's parent.
   - Delete the demo scripts, and fix whatever the tests find.
   - Doing this first separates "does the behavior work?" from "how is it found?".
2. **In assign-gingerly: add spawn-on-event**, the gap behind C. Roughly:
   ```js
   enhanceOn(root, [{ emc: 'be-selective/emc.json',
                      matching: '[role=tablist], [role=listbox]:not([aria-multiselectable=true]), [be-selective]',
                      on: ['click', 'focusin', 'keydown', 'beforematch'] }]);
   ```
   - One capture-phase listener per event type on `root`.
   - On an event, take the nearest match from `composedPath()`. If it isn't enhanced yet, spawn it and hand the event over (step 3).
   - It's generic: any enhancement whose work starts with an event can use it.
   - It sits beside `enhanceAll`, and would follow the same rules for loading the EMC and registering it.
   - It would also be the right place to finish Phase II `parse: true`, so that markup options (`be-selective-follows-focus`) are still read when the enhancement is spawned without be-hive.
3. **In be-selective: accept the first event.** Two options:
   - make the spawn path synchronous once the module is loaded (`def.js` already imports the class up front);
   - or keep a short queue: `enhanceOn` hands over the triggering event, and `hydrate` replays it.

   The second is less invasive. One subtlety: replaying a click is safe, but replaying keydown is only safe if nothing called `preventDefault()` meanwhile. I'd queue only click, focusin and beforematch.
4. **Switch tree-mui from A to C.** Tabs then needs no attribute at all. The List demo keeps an explicit opt-in, because aria-current navs aren't semantic enough to match. The same tests stay as they are.
5. **Update the README rule** for "class plus enhancement" components, whatever you settle on.

The order puts the risk in the right place:
- Step 1 tests the behavior with nothing new.
- Steps 2 and 3 add one generic capability, each step tested on its own.
- Step 4 is a small change in markup, checked by tests that already exist.

### Your call

1. **Order.** Adopt with the attribute first (step 1), then build spawn-on-event? Or go straight to step 2?
2. **Spawn-on-event in assign-gingerly.** Do you agree it belongs there (beside `enhanceAll`), rather than in be-hive or in be-selective itself?
3. **Semantic matching.** Tablist and single-select listbox by role, with an explicit opt-in for everything else. And is `be-selective=off` the right opt-out?
4. **Handing over the first event.** Queue and replay (click, focusin and beforematch only), or a synchronous spawn?
5. **The README rule.** Allow "a class plus an enhancement" as a third kind of component, beside CSS-only and `<tm-x>`?
6. **Local iteration.** Map imports.html to `/node_modules/be-selective/` and use `npm link` against your local repo, so neither a publish nor a path outside the server root is needed?

## Bruce's Response IV

Let's go with C, it sounds intriguing and more performant (lazy load).

Can you please add a chat document to [assign-gingerly](../../../beGingerly/assign-gingerly/docs/Chats/) and I will shift over there to implement it. Please show clear examples of how this would look with JSON serializable configuration.

But please also follow your order and test it out with solution 1, with the attribute.



## Claude's Implementation Notes II

### 1. Step 1 done: be-selective adopted with the attribute

| File | Change |
|---|---|
| imports.html | `"be-selective/": "/node_modules/be-selective/"`. The published 0.0.2 matches your local repo, apart from dev files |
| demo/tabs.html | `be-selective` on all 15 tablists, and `be-selective-follows-focus` on the follows-focus one (`data-selection-follows-focus` is gone from its wrapper). Added the import map include and `<be-hive>` with be-selective's emc. **The 40-line page script is deleted.** The intro note now names the attribute |
| demo/list.html | `be-selective be-selective-items=tm-list-item-button be-selective-state=aria-current be-selective-item-prop=selected` on the box around both navs, plus the emc in `<be-hive>`. **The selected-item script is deleted.** The nested-list and interactive scripts stay: they're disclosure and page logic |
| tests/tabs.spec.mjs | Two changes. The change event's detail: `e.detail.tab.id` → `e.item.id`, be-selective's `ItemChangeEvent`. And `beforeEach` waits until every shown panel has its tab stop, which is be-selective's one change at start, so no test runs before it hydrates |
| README.md | The Tabs row says that be-selective chooses the tabs |

tests/list.spec.mjs is unchanged.

**Results**

| Check | Result |
|---|---|
| Tabs and List tests | 34 of 34 passed, on the first run |
| The same, ×5 | 170 of 170 passed |
| axe (tabs, list) | Passed |
| Full suite (2 workers) | 524 passed, 16 skipped: the same totals as before |

One environment note: your package update moved Playwright to a version whose Chromium wasn't downloaded. I ran `npx playwright install chromium`, which installed Chrome Headless Shell 161.

### 2. The assign-gingerly chat

I added [docs/Chats/Enhancements/EnhanceOnEvent.md](../../../beGingerly/assign-gingerly/docs/Chats/Enhancements/EnhanceOnEvent.md). It covers:

1. **Two gaps in `enhanceAll`, found by testing.** On a throwaway page, `enhanceAll(document.body, [{emc: 'be-selective/emc.json', matching: '[role=tablist]'}])` resolved, but be-selective never hydrated, and clicks did nothing. After `defBeSelective()` registered the config first, the same call worked. The cause is that `resolveAndRegister` drops the EMC's `customData`. The second gap is that `parse: true` is still Phase II.
2. **`enhanceOn`, with JSON examples:** a standalone call; EMC defaults (`matching`, plus a new `spawnOn` with `events`, `handOff` and `preload`); page overrides; an `enhanceOn` option for assignGingerly and assignFrom; and an optional `<script type=enhance-on>` form.
3. **Behavior:**
   - Capture-phase listeners.
   - `closest` on the retargeted target, which keeps the match in the root's scope.
   - A `byIdrefs` strategy for beforematch, since the panel is outside the group.
   - Records captured at once (after dispatch, `composedPath()` is empty), queued per element until the instance resolves, and then handed over, never re-dispatched.
   - keydown isn't used as a trigger.
4. **Twelve test cases, be-selective's side of the change, and five open questions.**

One thing for step 4 here: with a lazy spawn, be-selective won't set the shown panel's tab stop until the first interaction. tabs.html should then render `tabindex=0` on those panels itself, and the test's `beforeEach` wait would change to match.

### Your call

1. **Commit.** The tree-mui changes are ready (imports.html, tabs.html, list.html, tabs.spec.mjs, README.md and this chat). Nothing is committed in tree-mui or in assign-gingerly.
2. **Gaps first.** Fix `enhanceAll`'s customData and parse gaps as their own change, before `enhanceOn`? That's what I'd suggest in assign-gingerly.
3. **The open questions** at the end of EnhanceOnEvent.md: names, where `spawnOn` lives, `locate` strategies, and the declarative script form.
