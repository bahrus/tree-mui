# Backdrop

## Bruce's Ask

Please now add support for the MUI Backdrop component equivalent, and provide implementation notes below.
## Claude's Implementation Notes I

### What I added

| File | What |
|---|---|
| [backdrop/root.html](../backdrop/root.html) | The template: styles and one slot.  No `<?start>`/`<?end>` markers. |
| [backdrop/el-maker.mjs](../backdrop/el-maker.mjs) → [el-maker.json](../backdrop/el-maker.json) | `open` and `invisible`, as properties and attributes.  No merges. |
| [backdrop/types.d.ts](../backdrop/types.d.ts) | The public API. |
| [demo/backdrop.html](../demo/backdrop.html) | MUI's demo, plus transition duration, invisible and theming. |
| [tests/backdrop.spec.mjs](../tests/backdrop.spec.mjs) | 10 tests. |
| [tests/a11y.spec.mjs](../tests/a11y.spec.mjs) | An axe scan of the demo, with the backdrop open. |
| package.json, README.md | `build-backdrop`, the components table row, the demo URL. |

### MUI to tm-backdrop

| MUI | tm-backdrop |
|---|---|
| `open` | `open` attribute or property. |
| `invisible` | `invisible` attribute or property.  Transparent, but it still takes clicks. |
| `children` | The default slot, centered. |
| `onClick={handleClose}` | A click handler, e.g. `onclick="this.open = false"`.  As in MUI, a click doesn't close it by itself. |
| `transitionDuration={{ enter, exit }}` | `--tm-backdrop-enter-duration` (225ms) and `--tm-backdrop-exit-duration` (195ms). |
| `sx={{ color: '#fff', zIndex: … }}` | Page CSS on the host.  The host is the box, as with tm-avatar. |
| Theme | `--mui-palette-Backdrop-bg` (`rgba(0, 0, 0, 0.5)`). |

### How it works

1. It's all CSS on the host's attributes.  The el-maker config only gives the two properties and keeps them in step with the attributes.  It has no merges and no element refs.
2. The host is `position: fixed; inset: 0`, a flex box that centers its children.
3. The fade is MUI's Fade:
   - opacity 0 to 1, with MUI's easing, `cubic-bezier(0.4, 0, 0.2, 1)`;
   - `visibility: hidden` when closed.
4. One transition does both directions.  Visibility turns visible at the start of a transition and hidden at its end.  So it shows at once when opening, and stays until the fade-out ends when closing.
5. The duration comes from a variable that `:host([open])` switches.  The new state's duration applies, so opening takes 225ms and closing 195ms.
6. `@starting-style` fades in a backdrop that's open from the start (MUI's Fade `appear`).
7. Hidden means:
   - it takes no clicks;
   - its content is out of the accessibility tree.

### Accessibility

1. **No `aria-hidden`.**  MUI puts `aria-hidden` on the backdrop's root.  That also hides its children, such as the progress indicator in MUI's own demo.  Following "first do no harm", I left it out.  When closed, `visibility: hidden` already hides everything.  When open, the content is announced.
2. **No role.**  The host is a plain container, as in MUI.
3. The demo's spinner has `role=progressbar` and `aria-label=Loading`, as MUI's CircularProgress does.  A test checks that it's in the accessibility tree only while open.
4. axe, scanned with the backdrop open: no violations, no new known entries.

### Checks

| Check | Result |
|---|---|
| backdrop.spec.mjs | 10/10 |
| `--repeat-each 5` | 50/50 |
| Full suite | 168/168 |
| axe | No violations. |
| Template | 2,249 bytes |
| el-maker.json, minified | 426 bytes, no merges |

The tests cover:

- closed by default: hidden, out of the accessibility tree, and clicks pass through;
- open: covering the viewport, half black, content centered, the demo's white text and z-index 1201;
- a click closes it, and it opens again;
- the fade: durations, easing, transitions running each way, still visible while fading out;
- custom durations, sampled halfway;
- fading in when open from the start;
- invisible: transparent, but it catches the click away;
- properties and attributes in step, both ways;
- theming;
- `hidden`.

I also checked screenshots of the open backdrop and the click-away menu.

### Demo notes

1. **The spinner is a stand-in.**  tree-mui has no CircularProgress yet.  The demo copies its SVG and animation as page CSS.  It stops under `prefers-reduced-motion`.
2. **The invisible demo** is a menu that closes on a click anywhere else, the way MUI's Menu uses an invisible backdrop.  The menu is only a list.  It has no menu roles or keyboard handling.
3. The demo hides `tm-backdrop:not(:defined)`.  Before the element is defined, its children would show in the page flow.

### Differences from MUI

1. **No Escape key, focus trap or scroll lock.**  MUI's Backdrop doesn't have these either.  Modal and Dialog add them.  Content behind an open backdrop can still be reached with Tab.
2. **Durations are CSS variables**, not a `transition-duration` attribute.  A number attribute would need a merge to set the variables.  It's possible if you want it.
3. **No transition callbacks** (`onEnter`, `onExited` and so on).  The host's own `transitionstart`/`transitionend` events (property `opacity`) do the same job.
4. **No `components`/`slots` props.**  `::part` isn't needed: the host is the only box.
5. **Stays in the DOM when closed**, as MUI's does (Fade keeps it mounted, hidden).

### Next steps (your call)

1. Is leaving out `aria-hidden` right?  I think so, but it's a change from MUI.
2. A `transition-duration` attribute, as well as the variables?
3. CircularProgress, so the demo can use the real thing.
4. Modal or Dialog next, which builds on Backdrop.  The native `<dialog>` and its `::backdrop` may do much of it.

## Bruce's Response I

I think one unit test is failing:

  1) [chromium] › tests\backdrop.spec.mjs:115:1 › invisible: transparent, but still takes the click (a click-away layer) 

    Error: expect(locator).toBeHidden() failed

    Locator:  locator('#menu')
    Expected: hidden
    Received: visible
    Timeout:  5000ms

    Call log:
      - Expect "toBeHidden" locator('#menu') with timeout 5000ms
      - waiting for locator('#menu')
        14 × locator resolved to <ul id="menu" class="menu">…</ul>
           - unexpected value "visible"


      124 |     // The click away lands on the backdrop, not on the button under it.
      125 |     await page.mouse.click(600, 400);
    > 126 |     await expect(menu).toBeHidden();
          |                        ^
      127 |     await expect(b).not.toHaveAttribute('open');
      128 | });
      129 |
        at C:\git\custom-elements\tree-mui\tests\backdrop.spec.mjs:126:24

    Error Context: test-results\tests-backdrop-invisible-t-5b3df-e-click-a-click-away-layer--chromium\error-context.md

  1 failed
    [chromium] › tests\backdrop.spec.mjs:115:1 › invisible: transparent, but still takes the click (a click-away layer) 
  167 passed (19.5s)

## Claude's Response I

Thanks.  You were right: that test failed, and it was a real bug, not just a test problem.

### What went wrong

1. Opening the backdrop transitioned `visibility` from hidden to visible.
2. A transition from hidden is still hidden at its first frame.  It only turns visible once a frame is drawn.
3. So a click right after opening went through to the page under the backdrop.
4. On a fast run the frame came in time.  Under load, as in your 19.5s run with parallel workers, it didn't.
5. I reproduced it with `--repeat-each 40 --workers 8`.  It failed most of the time.  A probe showed that, right after opening, `elementFromPoint` found the page, not the backdrop.

A person would rarely click that fast.  But a test does, and so might a script that opens the backdrop and clicks it.

### The fix

| State | opacity | visibility |
|---|---|---|
| Opening | 225ms fade | Switches at once (`0s`) |
| Closing | 195ms fade | 195ms transition, so it stays visible until the fade ends |

This is in [backdrop/root.html](../backdrop/root.html).  It no longer shares one duration variable between the states.  Each state has its own `transition`.

### Test changes

In [tests/backdrop.spec.mjs](../tests/backdrop.spec.mjs):

1. **invisible:** right after opening, with no wait, `elementFromPoint` must find the backdrop.  This is the regression check.
2. **fades:** the open state's durations are now `0.225s, 0s`.  Visibility is `visible` right after opening.  Only the opacity transition runs.
3. **transitionDuration:** it used to sample opacity after 400ms.  That timing could also fail under load.  It now reads the running transition's duration (1000ms) instead.

### Checks

| Check | Result |
|---|---|
| backdrop.spec.mjs, `--repeat-each 20 --workers 8` | 200/200 |
| Full suite | 168/168 |
| Full suite, `--repeat-each 3` | 504/504 |
| Template | 2,389 bytes |
