# tree-mui


## Components

| Element | MUI equivalent | Folder | Server rendering |
|---|---|---|---|
| `<tm-text-field>` | [TextField](https://mui.com/material-ui/react-text-field/) | [text-field/](text-field/) | Yes: [demo](demo/text-field-ssr.html), following [docs/SSR.md](docs/SSR.md) |
| `<tm-button>` | [Button](https://mui.com/material-ui/react-button/) | [button/](button/) | Not yet |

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
9. Open http://localhost:8000/demo/text-field.html in a modern browser (Chrome 146+), or http://localhost:8000/demo/text-field-ssr.html for the server-rendered version (functional stand-ins before JavaScript loads, then a seamless handoff). The button demo is http://localhost:8000/demo/button.html.


## Running Tests

```
> npm test
```

After editing a component's `el-maker.mjs`, regenerate its `el-maker.json` (`npm run build-text-field` or `npm run build-button`).
