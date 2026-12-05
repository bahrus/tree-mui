# tree-mui

## Viewing Demos Locally

1. Install git
2. Fork/clone this repo
3. Install node.js
4. Open command window to folder where you cloned this repo
5. > git submodule add https://github.com/bahrus/types.git types
6. > git submodule update --init --recursive
7. > npm install
8. > npm run serve
9. Open http://localhost:8000/demo/text-field.html in a modern browser (Chrome 146+), or http://localhost:8000/demo/text-field-ssr.html for the server-rendered version (functional stand-ins before JavaScript loads, then a seamless handoff)

## Components

| Element | MUI equivalent | Folder |
|---|---|---|
| `<tm-text-field>` | [TextField](https://mui.com/material-ui/react-text-field/) | [text-field/](text-field/) |

## Running Tests

```
> npm test
```

After editing a component's `el-maker.mjs`, regenerate its `el-maker.json` (for example `npm run build-text-field`).
