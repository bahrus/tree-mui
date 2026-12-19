//@ts-check

/**
 * Writes autocomplete/root.html from text-field/root.html, so the text field
 * look has one source.  Autocomplete adds:
 *  - list=options on the input, and the <datalist> it points to, which the
 *    el-maker config fills from the `options` property;
 *  - MUI's clear and popup indicators;
 *  - the CSS for those.
 * The suggestions popup is the browser's own (see Chats/WIP/Autocomplete.md).
 * Run with `npm run build-autocomplete`; don't edit root.html by hand.
 */

import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';

const here = fileURLToPath(new URL('.', import.meta.url));
let html = readFileSync(`${here}../text-field/root.html`, 'utf8').replace(/\r\n/g, '\n');

/**
 * @param {string} from
 * @param {string} to
 */
function replaceOnce(from, to) {
    const at = html.indexOf(from);
    if (at < 0 || html.indexOf(from, at + 1) >= 0) {
        throw new Error(`autocomplete/template.mjs: expected exactly one ${JSON.stringify(from)} in text-field/root.html`);
    }
    html = html.replace(from, to);
}

const css = /* css */ `
                /* ================= Autocomplete ================= */
                /* Chrome's own datalist arrow: the popup indicator below replaces it. */
                .control::-webkit-calendar-picker-indicator { display: none !important; }

                /* Room for the indicators: 39px, 65px with a value (MUI).  :host(...) outweighs
                   text-field's variant padding. */
                :host(:not([variant=standard])) .root input.control { padding-right: 39px; }
                :host(:not([variant=standard])) .root:has(input.control:not(:placeholder-shown)) input.control { padding-right: 65px; }
                :host([variant=standard]) .root input.control { padding-right: 30px; }
                :host([variant=standard]) .root:has(input.control:not(:placeholder-shown)) input.control { padding-right: 56px; }

                .indicators {
                    position: absolute;
                    right: 9px;
                    top: 50%;
                    translate: 0 -50%;
                    display: flex;
                    align-items: center;
                }
                :host([variant=standard]) .indicators { right: 0; }
                .indicator {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    box-sizing: border-box;
                    margin: 0;
                    border: 0;
                    border-radius: 50%;
                    outline: 0;
                    background-color: transparent;
                    color: var(--_adornment);
                    cursor: pointer;
                    -webkit-tap-highlight-color: transparent;
                    transition: background-color 150ms var(--_ease) 0ms;
                }
                .indicator:hover {
                    background-color: rgba(var(--mui-palette-action-activeChannel, 0 0 0) / var(--mui-palette-action-hoverOpacity, 0.04));
                }
                .indicator svg { fill: currentColor; }
                .clear { padding: 4px; margin-right: -2px; }
                .clear svg { width: 20px; height: 20px; }
                .popup { padding: 2px; margin-right: -2px; }
                .popup svg { width: 24px; height: 24px; }
                /* MUI shows the clear button only with a value, while hovered or focused. */
                .clear { visibility: hidden; }
                .root:hover .clear,
                .root:has(.control:focus) .clear { visibility: visible; }
                .root:has(input.control:placeholder-shown) .clear { display: none; }
                :host(:disabled) .indicators,
                :host([readonly]) .indicators { display: none; }
                /* Multiline isn't an autocomplete. */
                :host([multiline]) .indicators { display: none; }
`;

replaceOnce('<title>tm-text-field</title>', '<title>tm-autocomplete</title>');
replaceOnce('    <tm-text-field>', '    <tm-autocomplete label=Movie options=\'["The Godfather", "Pulp Fiction", "Casablanca"]\'>');
replaceOnce('    </tm-text-field>', '    </tm-autocomplete>');
// text-field's own server-rendering markers: not for a new element (see the guide).
html = html.replace(/<\?start>/g, '').replace(/<\?end>/g, '');
replaceOnce('            </style>\n            <div class=root part=root>', `${css}            </style>\n            <div class=root part=root>`);
replaceOnce(
    '<input class=control part=input id=input placeholder=" " aria-describedby=helper data-active>',
    '<input class=control part=input id=input placeholder=" " aria-describedby=helper data-active list=options>'
);
replaceOnce(
    '<span class="adornment end" part=adornment><slot name=end-adornment></slot></span>',
    `<span class="adornment end" part=adornment><slot name=end-adornment></slot></span>
                    <span class=indicators part=indicators>
                        <button class="indicator clear" part=clear-indicator type=button tabindex=-1 aria-label=Clear title=Clear><svg viewBox="0 0 24 24" aria-hidden=true><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button>
                        <button class="indicator popup" part=popup-indicator type=button tabindex=-1 aria-label=Open title=Open><svg viewBox="0 0 24 24" aria-hidden=true><path d="M7 10l5 5 5-5z"/></svg></button>
                    </span>
                    <datalist id=options><template class=option-template><option></option></template></datalist>`
);

writeFileSync(`${here}root.html`, html, 'utf8');
