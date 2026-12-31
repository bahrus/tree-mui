# tree-mui


## Components

| Element | MUI equivalent | Folder | Server rendering |
|---|---|---|---|
| `<tm-text-field>` | [TextField](https://mui.com/material-ui/react-text-field/) | [text-field/](text-field/) | Yes: [demo](demo/text-field-ssr.html), following [docs/SSR.md](docs/SSR.md) |
| `<tm-button>` | [Button](https://mui.com/material-ui/react-button/) | [button/](button/) | Not yet |
| `<tm-icon-button>` | [IconButton](https://mui.com/material-ui/react-button/#icon-button) | [icon-button/](icon-button/) | Not yet |
| `<tm-button-group>` | [ButtonGroup](https://mui.com/material-ui/react-button-group/) | [button-group/](button-group/) | Not yet |
| `<tm-checkbox>` | [Checkbox](https://mui.com/material-ui/react-checkbox/), with FormControlLabel built in | [checkbox/](checkbox/) | Yes: [demo](demo/checkbox-ssr.html), following [docs/SSR.md](docs/SSR.md) |
| `<tm-chip>` | [Chip](https://mui.com/material-ui/react-chip/) | [chip/](chip/) | Yes: [demo](demo/chip-ssr.html).  No stand-ins needed: [before-defined.css](chip/before-defined.css), as for the card |
| `<tm-circular-progress>` | [CircularProgress](https://mui.com/material-ui/react-progress/#circular) | [circular-progress/](circular-progress/) | Not needed: it has no content, and shows as soon as it is defined |
| `<tm-linear-progress>` | [LinearProgress](https://mui.com/material-ui/react-progress/#linear) | [linear-progress/](linear-progress/) | Not needed: it has no content, and shows as soon as it is defined |
| `<tm-drawer>` | [Drawer](https://mui.com/material-ui/react-drawer/): temporary (a modal `<dialog>`), persistent and permanent | [drawer/](drawer/) | Yes: [demo](demo/drawer-ssr.html), with [before-defined.css](drawer/before-defined.css), as for the card |
| `<tm-fab>` | [Fab](https://mui.com/material-ui/react-floating-action-button/) | [fab/](fab/) | Yes: [demo](demo/fab-ssr.html), with [before-defined.css](fab/before-defined.css), as for the card |
| `class=tm-grid`, on a `<div>` | [Grid](https://mui.com/material-ui/react-grid/) | [grid/](grid/) | Not needed: a stylesheet, [grid.css](grid/grid.css), with no script |
| `<tm-icon>` | [Icon](https://mui.com/material-ui/icons/#icon-font-icons): font icons | [icon/](icon/) | Not yet |
| `<tm-image-list>`, `<tm-image-list-item>`, `<tm-image-list-item-bar>` | [ImageList](https://mui.com/material-ui/react-image-list/), ImageListItem and ImageListItemBar | [image-list/](image-list/), [image-list-item/](image-list-item/), [image-list-item-bar/](image-list-item-bar/) | Not yet |
| `class=tm-link`, on an `<a>` or `<button>` | [Link](https://mui.com/material-ui/react-link/) | [link/](link/) | Not needed: a stylesheet, [link.css](link/link.css) |
| `<tm-list>`, `<tm-list-item>`, `<tm-list-item-button>`, `<tm-list-item-text>`, `<tm-list-subheader>` | [List](https://mui.com/material-ui/react-list/), ListItem, ListItemButton, ListItemText and ListSubheader.  ListItemIcon and ListItemAvatar are `<div>`s with the `tm-list-item-icon` and `tm-list-item-avatar` classes, styled by the item | [list/](list/), [list-item/](list-item/), [list-item-button/](list-item-button/), [list-item-text/](list-item-text/), [list-subheader/](list-subheader/) | Not yet |
| `class=tm-menu`, on a `<menulist>` | [Menu](https://mui.com/material-ui/react-menu/), over the browser's own menu elements ([explainer](https://open-ui.org/components/menu.explainer/)), which need Chrome 162 or later | [menu/](menu/) | Not needed: a stylesheet, [menu.css](menu/menu.css) |
| `class=tm-dialog`, on a `<dialog>`, with `tm-dialog-title`, `tm-dialog-content`, `tm-dialog-content-text` and `tm-dialog-actions` | [Dialog](https://mui.com/material-ui/react-dialog/), DialogTitle, DialogContent, DialogContentText and DialogActions | [dialog/](dialog/) | Not needed: a stylesheet, [dialog.css](dialog/dialog.css) |
| `class=tm-modal`, on a `<dialog>` | [Modal](https://mui.com/material-ui/react-modal/) | [modal/](modal/) | Not needed: a stylesheet, [modal.css](modal/modal.css) |
| `class=tm-paper`, on any element | [Paper](https://mui.com/material-ui/react-paper/) | [paper/](paper/) | Not needed: a stylesheet, [paper.css](paper/paper.css) |
| `class=tm-radio`, on an `<input type=radio>`; `class=tm-radio-group` around them | [Radio, RadioGroup](https://mui.com/material-ui/react-radio-button/) | [radio/](radio/) | Not needed: a stylesheet, [radio.css](radio/radio.css) |
| `class=tm-switch`, on an `<input type=checkbox role=switch>` | [Switch](https://mui.com/material-ui/react-switch/) | [switch/](switch/) | Not needed: a stylesheet, [switch.css](switch/switch.css) |
| `class=tm-skeleton`, on a `<span>` | [Skeleton](https://mui.com/material-ui/react-skeleton/) | [skeleton/](skeleton/) | Not needed: a stylesheet, [skeleton.css](skeleton/skeleton.css) |
| `class=tm-table`, on a `<table>`, with `tm-table-container`, `tm-table-sort-label` (a `<button>`) and `tm-table-pagination`; the head, body, footer, rows and cells are the native elements, unclassed | [Table](https://mui.com/material-ui/react-table/), TableContainer, TableHead, TableBody, TableFooter, TableRow, TableCell, TableSortLabel and TablePagination | [table/](table/) | Not needed: a stylesheet, [table.css](table/table.css) |
| `class=tm-tabs`, around a `role=tablist` with `focusgroup="tablist"` (the browser's own keyboard handling, Chrome 150 or later) of `<button role=tab>`s; `tm-tab-panel` on each `role=tabpanel`; the [be-selective](https://github.com/bahrus/be-selective) enhancement on the tab list chooses the tabs | [Tabs](https://mui.com/material-ui/react-tabs/), Tab and TabPanel | [tabs/](tabs/) | Not needed: a stylesheet, [tabs.css](tabs/tabs.css) |
| `class=tm-form-control` (a `<fieldset>`), `tm-form-label` (its `<legend>`), `tm-form-control-label` (a `<label>`), `tm-form-group`, `tm-form-helper-text` | [FormControl, FormLabel, FormControlLabel, FormGroup, FormHelperText](https://mui.com/material-ui/api/form-control/) | [form-control/](form-control/) | Not needed: a stylesheet, [form-control.css](form-control/form-control.css) |
| `<tm-accordion>` | [Accordion](https://mui.com/material-ui/react-accordion/), with AccordionSummary, AccordionDetails and AccordionActions as slots | [accordion/](accordion/) | Not yet |
| `<tm-alert>` | [Alert](https://mui.com/material-ui/react-alert/), with AlertTitle as a slot | [alert/](alert/) | Not yet |
| `<tm-card>` | [Card](https://mui.com/material-ui/react-card/), with CardHeader, CardMedia, CardContent and CardActions as slots | [card/](card/) | Yes: [demo](demo/card-ssr.html).  No stand-ins: CSS lays out the light DOM until it is defined ([docs/SSR.md](docs/SSR.md#components-with-no-state)) |
| `<tm-app-bar>` | [AppBar](https://mui.com/material-ui/react-app-bar/), with its Toolbar built in | [app-bar/](app-bar/) | Not yet |
| `<tm-autocomplete>` | [Autocomplete](https://mui.com/material-ui/react-autocomplete/) (combo box, free solo), built on tm-text-field and the browser's `<datalist>` | [autocomplete/](autocomplete/) | Not yet |
| `<tm-number-field>` | [NumberField](https://mui.com/material-ui/react-number-field/) (the outlined field and the spinner field), built on tm-text-field and a native `type=number` input | [number-field/](number-field/) | Yes: [demo](demo/number-field-ssr.html), with stand-ins, as for tm-text-field |
| `<tm-avatar>` | [Avatar](https://mui.com/material-ui/react-avatar/) | [avatar/](avatar/) | Not yet |
| `<tm-backdrop>` | [Backdrop](https://mui.com/material-ui/react-backdrop/) | [backdrop/](backdrop/) | Not yet |
| `<tm-badge>` | [Badge](https://mui.com/material-ui/react-badge/) | [badge/](badge/) | Not yet |
| `<tm-bottom-navigation>` | [BottomNavigation](https://mui.com/material-ui/react-bottom-navigation/), with BottomNavigationAction built in | [bottom-navigation/](bottom-navigation/) | Not yet |
| `<tm-breadcrumbs>` | [Breadcrumbs](https://mui.com/material-ui/react-breadcrumbs/) | [breadcrumbs/](breadcrumbs/) | Not yet |

Components that need script or a shadow root are custom elements, `<tm-x>`, with MUI's props as attributes.  Components that are only CSS are a `tm-x` class on the native element MUI renders, with MUI's props as `data-` attributes (`<a class=tm-link data-underline=hover>`), and their rules in the `tm` cascade layer, so a page's own styles win.

`tm-button` and `tm-icon-button` share their ButtonBase configuration (link, form submit and reset, disabled, loading, ripple switches, ARIA forwarding) from [button-base/](button-base/).

## Server rendering

Components can be served with working stand-in fields that the user can type into before any JavaScript loads, and that hand over to the component without losing what was typed. [docs/SSR.md](docs/SSR.md) explains how to set this up for a component, with `tm-text-field` as the example.

## Viewing Demos Locally

1. Install git
2. Fork/clone this repo
3. Install node.js
4. Open command window to folder where you cloned this repo
5. > git submodule add https://github.com/bahrus/types.git types
6. > git submodule update --init --recursive
7. > npm install
8. > npm run serve
9. Open http://localhost:8000/demo/text-field.html in a modern browser (Chrome 146+), or http://localhost:8000/demo/text-field-ssr.html for the server-rendered version (functional stand-ins before JavaScript loads, then a seamless handoff). The button demos are http://localhost:8000/demo/button.html and http://localhost:8000/demo/icon-button.html, the accordion demo is http://localhost:8000/demo/accordion.html, the alert demo is http://localhost:8000/demo/alert.html, the card demo is http://localhost:8000/demo/card.html (server-rendered: http://localhost:8000/demo/card-ssr.html), the app bar demo is http://localhost:8000/demo/app-bar.html, the autocomplete demo is http://localhost:8000/demo/autocomplete.html, the avatar demo is http://localhost:8000/demo/avatar.html, the backdrop demo is http://localhost:8000/demo/backdrop.html, the badge demo is http://localhost:8000/demo/badge.html, the bottom navigation demo is http://localhost:8000/demo/bottom-navigation.html, the breadcrumbs demo is http://localhost:8000/demo/breadcrumbs.html, the button group demo is http://localhost:8000/demo/button-group.html, and the checkbox demos are http://localhost:8000/demo/checkbox.html and http://localhost:8000/demo/checkbox-ssr.html (server-rendered), the chip demos are http://localhost:8000/demo/chip.html and http://localhost:8000/demo/chip-ssr.html (server-rendered), the circular progress demo is http://localhost:8000/demo/circular-progress.html, the drawer demos are http://localhost:8000/demo/drawer.html and http://localhost:8000/demo/drawer-ssr.html (server-rendered), the Fab demos are http://localhost:8000/demo/fab.html and http://localhost:8000/demo/fab-ssr.html (server-rendered), the grid demo is http://localhost:8000/demo/grid.html, the icon demo is http://localhost:8000/demo/icon.html, the image list demo is http://localhost:8000/demo/image-list.html, the linear progress demo is http://localhost:8000/demo/linear-progress.html (and http://localhost:8000/demo/progress.html has the rest of MUI's Progress page: loading buttons, delayed appearance, custom value text), the link demo is http://localhost:8000/demo/link.html, the list demo is http://localhost:8000/demo/list.html, the modal demo is http://localhost:8000/demo/modal.html, the dialog demo is http://localhost:8000/demo/dialog.html, the paper demo is http://localhost:8000/demo/paper.html, the radio demo is http://localhost:8000/demo/radio.html, the switch demo is http://localhost:8000/demo/switch.html, the skeleton demo is http://localhost:8000/demo/skeleton.html, the table demo is http://localhost:8000/demo/table.html, the tabs demo is http://localhost:8000/demo/tabs.html (Chrome 150 or later), the number field demos are http://localhost:8000/demo/number-field.html and http://localhost:8000/demo/number-field-ssr.html (server-rendered), and the menu demo is http://localhost:8000/demo/menu.html (in Chrome 162 or later; its tests run in Chrome Canary, where it's installed).


## Running Tests

```
> npm test
```

[tests/a11y.spec.mjs](tests/a11y.spec.mjs) scans each demo page with axe-core, inside the components' shadow roots too. Known violations are listed in it with the reason they're not fixed yet.

After editing a component's `el-maker.mjs`, regenerate its `el-maker.json` (`npm run build-text-field`, `npm run build-button`, `npm run build-icon-button`, `npm run build-accordion`, `npm run build-alert`, `npm run build-card`, `npm run build-app-bar`, `npm run build-autocomplete`, `npm run build-number-field`, `npm run build-avatar`, `npm run build-backdrop`, `npm run build-badge`, `npm run build-bottom-navigation`, `npm run build-breadcrumbs`, `npm run build-button-group` `npm run build-checkbox`, `npm run build-chip`, `npm run build-circular-progress`, `npm run build-drawer`, `npm run build-fab`, `npm run build-icon`, `npm run build-image-list` (which builds all three image list elements), `npm run build-linear-progress` or `npm run build-list` (all five list elements)).  After editing [button-base/config.mjs](button-base/config.mjs), regenerate the list item button's config too. grid.css is generated: after editing [grid/build.mjs](grid/build.mjs), run `npm run build-grid`. So is paper.css: after editing [paper/build.mjs](paper/build.mjs), run `npm run build-paper`. After editing [button-base/config.mjs](button-base/config.mjs), regenerate the button, icon button and Fab configs. tm-autocomplete and tm-number-field build on tm-text-field: after editing text-field's `root.html` or `el-maker.mjs`, run `npm run build-autocomplete` and `npm run build-number-field` too (each writes its element's `root.html` and `el-maker.json`).
