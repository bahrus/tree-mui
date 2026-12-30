# Tabs

## Bruce's Ask

Please now add support for the MUI Tabs component equivalent, and provide implementation notes below.


## Claude's Implementation Notes I

### A stylesheet, over the browser's own tab list

Tabs is the first of these components where the browser now does most of the work that needed script.  Chrome 150 (June 2026) shipped the `focusgroup` attribute.  `focusgroup="tablist"` on the list gives:
- the arrow keys, Home and End, going round from the last tab to the first;
- one Tab stop for the whole list;
- skipping disabled tabs.

That is the roving tabindex MUI writes in script.  Chrome's own guidance for tabs ("Tabbed interfaces", in its modern web guidance) builds on it, with `hidden="until-found"` for the panels.

So Tabs follows the rule for CSS-only components: classes, `data-` attributes, `@layer tm`, no shadow root.  It's [tabs/tabs.css](../tabs/tabs.css).

```html
<div class=tm-tabs>
  <div role=tablist focusgroup="tablist nomemory" aria-label="basic tabs example">
    <button type=button role=tab id=tab-1 aria-selected=true focusgroupstart>Item One</button>
    <button type=button role=tab id=tab-2 aria-selected=false>Item Two</button>
  </div>
</div>
<div class=tm-tab-panel role=tabpanel aria-labelledby=tab-1>Item One</div>
<div class=tm-tab-panel role=tabpanel aria-labelledby=tab-2 hidden=until-found>Item Two</div>
```

| MUI | Here |
|---|---|
| Tabs | `class=tm-tabs` around the tab list.  It is the scroller, and draws the indicator. |
| `variant`, `centered` | `data-variant=scrollable\|fullWidth`, `data-centered` |
| `textColor`, `indicatorColor` | `data-text-color=secondary\|inherit`, `data-indicator-color=secondary` |
| `scrollButtons`, `allowScrollButtonsMobile` | `data-scroll-buttons=auto\|true\|false` (auto by default, as in MUI), `data-allow-scroll-buttons-mobile` |
| `orientation="vertical"` | `aria-orientation=vertical` on the tab list, and `focusgroup="tablist block"` |
| Tab | `<button role=tab>`, with `aria-selected`, `disabled`, `data-wrapped`, `data-icon-position`, `data-disable-ripple`.  An icon is an `<svg>` inside. |
| TabPanel (MUI Lab) | `class=tm-tab-panel` on a `role=tabpanel` |
| `value`, `onChange` | the page's: see below |

### What still needs script, and why it's the page's

Choosing a tab: on a click (or Enter or Space, which click a button), the page must:
- set `aria-selected` on the tab, and on the others false;
- move `focusgroupstart` to it;
- show its panel and set `hidden=until-found` on the others.

In MUI that is the app's job too.  Tabs is controlled: the app keeps `value` and sets it in `onChange`, and TabPanel shows the panel for `value`.  So, as with Table's pagination, it's a dozen lines at the end of [demo/tabs.html](../demo/tabs.html).  They also:
- fire a `change` event, MUI's `onChange`;
- choose the tab whose panel find-in-page opens (`beforematch`);
- with `data-selection-follows-focus`, choose a tab as the arrow keys reach it (MUI's `selectionFollowsFocus`);
- scroll the chosen tab into view in its tab bar, as MUI does.

Everything else follows `aria-selected` by itself, the indicator included.

### What I added

| File | What |
|---|---|
| [tabs/tabs.css](../tabs/tabs.css) | The stylesheet. |
| [demo/tabs.html](../demo/tabs.html) | MUI's demos, in MUI's order: basic, wrapped labels, colored, disabled, full width, centered, the three scroll-button demos, vertical, icon tabs, icon position, customization (MUI's "Ant Design" tabs), and selection following focus. |
| [tests/tabs.spec.mjs](../tests/tabs.spec.mjs) | 23 tests. |
| tests/a11y.spec.mjs | An axe scan of the demo. |
| README | The table row and the demo link. |

I left out "Nav tabs" and "Third-party routing".  Both use tabs as links for page navigation, which Chrome's guidance says not to do: a nav of links with `aria-current=page` is the right pattern.

### How it matches MUI

The values come from MUI's current Tab.js, Tabs.js and TabScrollButton.js:
- **Tab size and type:** 48px high (72px with an icon and a label), 90 to 360px wide, `12px 16px` padding, uppercase button type.
- **Tab colors:** `text.secondary`, `primary.main` when selected, `text.disabled`.  textColor inherit is 60% opacity, full when selected.
- **Indicator:** 2px, sliding over 300ms.
- **Scroll buttons:** 40px at 0.8 opacity, invisible when there's no further to go, hidden under 600px unless allowed.
- **Panel:** 24px padding.

Some details worth knowing:

1. **The indicator** is the tab bar's `::after`, anchor-positioned to the selected tab (CSS anchor positioning).  When `aria-selected` moves, it slides to the new tab, as MUI's does, and it follows when the tab's width changes (the font loading, a resize).  The anchor name is scoped to each tab bar (`anchor-scope`), so several on a page don't mix.
2. **The scroll buttons** are the browser's own (`::scroll-button`, Chrome 135), with names ("Scroll tabs left").  A scroll-state container query shows them only when the tabs overflow, as MUI's "auto" does.  The browser draws them beside the scroller, in its parent, so a scrollable `.tm-tabs` needs a parent of its own, which the stylesheet makes a flex row.  One difference from MUI: they're real buttons, so they're Tab stops.  MUI's are plain divs, which only a mouse can use.
3. **Icons with labels:** MUI makes those tabs 72px high.  CSS can't see a text label, so a tab with an `<svg>` and no `aria-label` counts as "icon and label", and a tab with an `aria-label` as "icon only".  The 6px (8px for start and end) between icon and label is a flex `gap`, so an icon alone gets none.
4. **Ripples** are drawn as tm-radio's are: centered on a click, and MUI's pulsing focus tint for the keyboard.

### Accessibility

What the tests found, in Chrome's own accessibility tree (Playwright's role model doesn't know focusgroup, so the test reads Chrome's tree directly):

1. **`role=tab` and `role=tablist` must be written out.**  Chrome's guidance says focusgroup assigns them.  It does for enabled tabs, but without `role=tab`, Chrome exposed neither `aria-selected` nor a disabled tab as a tab (a disabled one became a "button").  With the roles written out, both are right.  Browsers without focusgroup get the roles too, though not the arrow keys.
2. **The scroll buttons can't belong to the tab list.**  When the list was the scroller, Chrome exposed its right scroll button as a "tab".  So `.tm-tabs` is the scroller and the tab list sits inside it, as in MUI.
3. **`nomemory`**: after a click on a tab, Tab and Shift+Tab come back to the chosen tab, not the last one the arrows reached.  The test checks this.
4. A panel with nothing focusable in it is a Tab stop (`tabindex=0`), as the ARIA pattern asks; hidden panels aren't.

I didn't put `aria-controls` on the tabs, which Chrome's guidance says to leave out.  MUI's Tab doesn't set it either, though MUI's demos add it.

`hidden=until-found` keeps hidden panels reachable by find-in-page, which then chooses their tab.  Chrome exposes a hidden panel as an empty, named "tabpanel", with no content, as it means to.

Beyond MUI: in forced colors (Windows high contrast) the indicator is drawn in `Highlight` and a focused tab gets an outline.  With reduced motion, the indicator jumps and there are no ripples.

The axe scan finds no violations.

### Results

- tabs tests: 23 / 23.  Over 5 runs each: 114 / 115 the first time.  The one failure, in "wrapped", didn't happen again in 135 more runs (20 of it alone, then 115 under heavier load).  Its error was overwritten before I could read it, so I can't say what it was.
- Full suite with 2 workers: 505 passed, 16 skipped.

### Your call

1. **Native focusgroup vs a `<tm-tabs>` element.**  This needs Chrome 150 for the keyboard; the README says 146+.  In older Chrome and in other browsers, the tabs still work by mouse and by Tab key, but the arrow keys don't.  Microsoft's focusgroup polyfill could fill that in, loaded only where `focusGroup` is missing, as Chrome's guidance suggests.  Raise the README's minimum, add the polyfill, or leave it?
2. **The dozen lines that choose a tab** live in the demo, for each page to copy, as MUI leaves `value` to the app.  They could be a small shared module instead, but that is element-specific JS.  Keep them in the page?
3. **Scroll buttons as Tab stops.**  The browser's scroll buttons are focusable buttons, which MUI's aren't.  That's more stops, but keyboard users can use them.  Keep?
