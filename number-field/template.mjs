//@ts-check

/**
 * Writes number-field/root.html from text-field/root.html, so the text field
 * look has one source.  Number field adds:
 *  - the increase and decrease buttons (MUI's NumberField demos, which build
 *    on Base UI's NumberField);
 *  - the CSS for those, for the default look (a column of arrows at the end,
 *    MUI's "Outlined field") and for `spinner` (minus and plus buttons on
 *    either side, MUI's "Spinner field").
 * The input itself is a native type=number input (see el-maker.mjs).
 * Run with `npm run build-number-field`; don't edit root.html by hand.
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
        throw new Error(`number-field/template.mjs: expected exactly one ${JSON.stringify(from)} in text-field/root.html`);
    }
    html = html.replace(from, to);
}

const css = /* css */ `
                /* ================= Number field ================= */
                :host {
                    --_divider: var(--mui-palette-divider, rgba(0, 0, 0, 0.12));
                    --_hover: rgba(var(--mui-palette-action-activeChannel, 0 0 0) / var(--mui-palette-action-hoverOpacity, 0.04));
                    --_action-hover: var(--mui-palette-action-hover, rgba(0, 0, 0, 0.04));
                }
                /* The browser's own spin buttons: the steppers below replace them. */
                input.control { appearance: textfield; -moz-appearance: textfield; }
                /* Chrome sizes a number input by its min and max, which reach the input
                   just after the element is defined: a field with a max would show wide
                   for a frame, then narrow (a layout shift after server rendering).  So
                   its default width is a text field's, whatever min and max are, as in
                   MUI, whose number field input is type=text.  A width the page sets
                   still stretches it. */
                input.control { contain: inline-size; contain-intrinsic-inline-size: 11em; }
                input.control::-webkit-inner-spin-button,
                input.control::-webkit-outer-spin-button { -webkit-appearance: none; display: none; margin: 0; }

                .stepper {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    box-sizing: border-box;
                    margin: 0;
                    border: 0;
                    outline: 0;
                    background-color: transparent;
                    color: var(--_adornment);
                    cursor: pointer;
                    -webkit-tap-highlight-color: transparent;
                    transition: background-color 150ms var(--_ease) 0ms;
                }
                .stepper:hover { background-color: var(--_hover); }
                .stepper:disabled { color: var(--_outline-disabled); cursor: default; background-color: transparent; }
                .stepper svg { fill: currentColor; width: 20px; height: 20px; }
                /* One icon each, two drawings: arrows (KeyboardArrowUp/Down) by default,
                   plus and minus (Add, Remove) for spinner. */
                .stepper :is(.plus, .minus) { display: none; }
                :host([spinner]) .stepper .arrow { display: none; }
                :host([spinner]) .stepper :is(.plus, .minus) { display: inline; }

                /* ---------- Outlined field: a column of arrows at the end ---------- */
                /* MUI: an end InputAdornment with a left divider, stretched to the
                   input's height; the input loses its right padding. */
                :host(:not([spinner])) {
                    .steppers {
                        display: flex;
                        flex-direction: column;
                        align-self: stretch;
                        flex: none;
                        border-left: 1px solid var(--_divider);
                    }
                    .stepper {
                        flex: 1;
                        padding: 0 4px;
                        border-radius: calc(var(--_radius) / 2);
                    }
                    .increment svg { translate: 0 2px; }
                    .decrement svg { translate: 0 -2px; }
                    /* !important: text-field's per-variant and per-size padding is more specific. */
                    input.control { padding-right: 0 !important; }
                    .root.adorned-end .input-base { padding-right: 0; }
                    .root.adorned-end .adornment.end { margin-right: 8px; }
                }
                :host([variant=standard]:not([spinner])) .steppers { margin-left: 8px; }

                /* ---------- Spinner field: minus and plus on either side ---------- */
                /* MUI: a FormLabel above, then an outlined Button, the input (centered,
                   square corners) and another outlined Button.  Outlined only. */
                :host([spinner]) {
                    --_stepper-width: 40px;
                    /* !important: text-field's float and notch rules are more specific,
                       and a spinner's label never floats. */
                    .label {
                        position: static;
                        transform: none !important;
                        max-width: 100% !important;
                        margin-bottom: 4px;
                        font-size: 0.875rem;
                        font-weight: 500;
                        line-height: 1.5;
                        transition: none;
                    }
                    .steppers { display: contents; }
                    .decrement { order: -1; }
                    .stepper {
                        align-self: stretch;
                        flex: none;
                        width: var(--_stepper-width);
                        padding: 0;
                        border: 1px solid var(--_divider);
                        background-color: var(--_action-hover);
                        color: var(--_text);
                    }
                    .stepper:hover { background-color: rgba(var(--mui-palette-action-activeChannel, 0 0 0) / 0.08); }
                    .stepper:disabled { color: var(--_outline-disabled); background-color: var(--_action-hover); }
                    .decrement { border-radius: var(--_radius) 0 0 var(--_radius); border-right: 0; }
                    .increment { border-radius: 0 var(--_radius) var(--_radius) 0; border-left: 0; }
                    .stepper svg { width: 24px; height: 24px; }
                    input.control { text-align: center; }
                    .root.adorned-start .input-base,
                    .root.adorned-end .input-base { padding-left: 0; padding-right: 0; }
                    .root.adorned-start .adornment.start { margin-left: 14px; }
                    .root.adorned-end .adornment.end { margin-right: 14px; }
                    .notch legend { display: none !important; }
                }
                /* The outline frames the input only, between the buttons, with square
                   corners and no room for a notch.  As specific as text-field's
                   outlined rules, plus [spinner], so it wins. */
                :host([spinner]:not([variant=filled]):not([variant=standard])) .notch {
                    inset: 0 var(--_stepper-width);
                    border-radius: 0;
                }
                :host([spinner][size=small]) { --_stepper-width: 32px; }
                :host([spinner][size=small]) .stepper svg { width: 20px; height: 20px; }

                :host([multiline]) .steppers { display: none; }
`;

replaceOnce('<title>tm-text-field</title>', '<title>tm-number-field</title>');
replaceOnce('    <tm-text-field>', '    <tm-number-field label=Amount min=10 max=40>');
replaceOnce('    </tm-text-field>', '    </tm-number-field>');
// text-field's own server-rendering markers: not for a new element (see the guide).
html = html.replace(/<\?start>/g, '').replace(/<\?end>/g, '');
replaceOnce('            </style>\n            <div class=root part=root>', `${css}            </style>\n            <div class=root part=root>`);
replaceOnce(
    '<span class="adornment end" part=adornment><slot name=end-adornment></slot></span>',
    `<span class="adornment end" part=adornment><slot name=end-adornment></slot></span>
                    <span class=steppers part=steppers>
                        <button class="stepper increment" part="stepper increment" type=button tabindex=-1 aria-label=Increase><svg viewBox="0 0 24 24" aria-hidden=true><path class=arrow d="M7.41 15.41 12 10.83l4.59 4.58L18 14l-6-6-6 6z"/><path class=plus d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z"/></svg></button>
                        <button class="stepper decrement" part="stepper decrement" type=button tabindex=-1 aria-label=Decrease><svg viewBox="0 0 24 24" aria-hidden=true><path class=arrow d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"/><path class=minus d="M19 13H5v-2h14z"/></svg></button>
                    </span>`
);

writeFileSync(`${here}root.html`, html, 'utf8');
