//@ts-check

import { writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';

/** @import { AP, Actions } from './types'; */
/** @import { RoundaboutOptions, Merges } from '../types/roundabout/types' */
/** @import { ElMakerConfig } from '../types/el-maker/types' */
/** @import { AttrPatterns } from '../types/assign-gingerly/types' */

/**
 * Centralizes property names so a rename is a one-place change.
 * @type {{ [K in keyof AP]: K }}
 */
export const props = {
    checked: 'checked',
    indeterminate: 'indeterminate',
    value: 'value',
    name: 'name',
    label: 'label',
    labelPlacement: 'labelPlacement',
    color: 'color',
    size: 'size',
    disabled: 'disabled',
    required: 'required',
    disableRipple: 'disableRipple',
    'aria-label': 'aria-label',
    validationMessage: 'validationMessage',
    formDisabled: 'formDisabled',
    clone: 'clone',
    rootEl: 'rootEl',
    buttonEl: 'buttonEl',
    inputEl: 'inputEl',
    labelTextEl: 'labelTextEl',
    labelSlot: 'labelSlot',
    childText: 'childText',
    formEl: 'formEl',
};

const elementRefs = [
    props.rootEl, props.buttonEl, props.inputEl, props.labelTextEl, props.labelSlot, props.formEl,
];

/** @type {Merges<AP>} */
export const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: [props.clone],
        assign: {
            '?.rootEl': '?.clone?.querySelector?..root',
            '?.buttonEl': '?.clone?.querySelector?..button',
            '?.inputEl': '?.clone?.querySelector?..control',
            '?.labelTextEl': '?.clone?.querySelector?..label-text',
            '?.labelSlot': '?.clone?.querySelector?..label-slot',
            // For the reset compact below.
            '?.formEl': '?.faceUp?.form',
            // Label text in the light DOM when the element upgrades.  Later
            // changes come through the slotchange compact.
            '?.childText': '?.textContent?.trim|',
        }
    },
    {
        // A click toggles the native checkbox, which fires input, then change.
        // This listener is on the checkbox itself, so it runs first, and it
        // runs synchronously: by the time the host's own input and change
        // listeners run, el.checked is already right.  As on a native
        // checkbox, a click clears indeterminate.
        ifAllOf: [props.inputEl],
        assign: {
            '?.inputEl +=': {
                on: 'input',
                get: { key: 'toggle' },
                '?.checked =!': '.',
                '?.indeterminate': false,
            },
        }
    },
    {
        // face-up's own input listener (on the shadow root, so before the
        // host's) sets the form value to the checkbox's value on every
        // click, unchecking too.  This listener on the host comes after it,
        // and fixes the unchecking case synchronously, so form listeners for
        // input and change already see the right form data.  It can't read
        // checked without waiting, so a selector picks: closest() from the
        // checkbox finds .button only if the checkbox is now unchecked, and
        // .root otherwise.  The event goes there without bubbling, and only
        // .button listens.
        ifAllOf: [props.inputEl],
        assign: {
            '?. +=': {
                on: 'input',
                get: { key: 'unchecking' },
                // Not in get, which is resolved once, when the listener is
                // bound: this is resolved when the event fires.
                dispatch: {
                    type: 'tm-unchecked', eventCtr: 'Event', bubbles: false, composed: false,
                    at: '?.inputEl?.closest?..button:not(:has(:checked)),.root',
                },
            },
            '?.buttonEl +=': {
                on: 'tm-unchecked',
                get: { key: 'unchecked' },
                '?.faceUp?.value': null,
            },
        }
    },
    {
        // Only when it differs, so the toggle above doesn't come back here.
        ifKeyIn: [props.checked],
        ifAllOf: [props.inputEl],
        assign: {
            '?.inputEl?.checked ?=': [['?.inputEl?.checked', '!==', '?.checked'], '!!?.checked'],
        }
    },
    {
        ifKeyIn: [props.indeterminate],
        ifAllOf: [props.inputEl],
        assign: {
            '?.inputEl?.indeterminate': '!!?.indeterminate',
        }
    },
    {
        // The form value: the value when checked, and nothing when not, as on
        // a native checkbox.  face-up (valueless) leaves the value to us.
        ifKeyIn: [props.checked, props.value],
        assign: {
            '?.faceUp?.value ?=': ['?.checked', '?.value', null],
        }
    },
    {
        ifKeyIn: [props.value],
        ifAllOf: [props.inputEl],
        assign: {
            '?.inputEl?.value': '?.value',
        }
    },
    {
        // Disabled by its own attribute, or by a disabled <fieldset> (formDisabled).
        ifKeyIn: [props.disabled, props.formDisabled],
        ifAllOf: [props.inputEl],
        assign: {
            '?.inputEl?.disabled ?=': ['?.disabled', true, '?.formDisabled'],
        }
    },
    {
        // The checkbox reports valueMissing itself, with the browser's own
        // message; face-up copies its validity.  face-up's own `required`
        // is kept in step, or it would decide valueMissing on its own.
        ifKeyIn: [props.required],
        ifAllOf: [props.inputEl],
        assign: {
            '?.inputEl?.required': '!!?.required',
            '?.faceUp?.required': '!!?.required',
        }
    },
    {
        // The host isn't what gets focus, so an aria-label on it would name
        // nothing.  A removed attribute comes through as '', which ARIA reads
        // as absent: the label names the checkbox again.
        ifKeyIn: [props['aria-label']],
        ifAllOf: [props.inputEl],
        assign: {
            '?.inputEl?.aria-label :=': '?.aria-label',
        }
    },
    {
        ifKeyIn: [props.label],
        ifAllOf: [props.labelTextEl],
        assign: {
            '?.labelTextEl?.textContent': '?.label',
        }
    },
    {
        // With a label, FormControlLabel's margins apply (see root.html).
        ifKeyIn: [props.label, props.childText],
        ifAllOf: [props.rootEl],
        assign: {
            '?.rootEl?.classList?.toggle =*': [
                ['labelled', '!!?.label'],
                ['child-labelled', '!!?.childText'],
            ],
        }
    },
    {
        // Dashed attributes: truth-sourcer can't reflect them, so do it here.
        ifKeyIn: [props.labelPlacement],
        assign: {
            'label-placement :=': '?.labelPlacement',
        }
    },
    {
        ifKeyIn: [props.disableRipple],
        assign: {
            '?.toggleAttribute =*': [
                ['disable-ripple', '!!?.disableRipple'],
            ],
        }
    },
    {
        // A programmatic checked, required or disabled changes the
        // checkbox's validity without a change event, so face-up checks again.
        // Last, so it runs after the merges that forward them.
        ifKeyIn: [props.checked, props.required, props.disabled, props.formDisabled],
        ifAllOf: [props.inputEl],
        assign: {
            '?.faceUp?.revalidate|': true,
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP, 'slotchange' | 'reset'>}
 */
export const raConfig = {
    propagate: [
        props.checked, props.indeterminate, props.value, props.label, props.labelPlacement,
        props.color, props.size, props.required, props.disableRipple, props.formDisabled,
        props['aria-label'],
    ],
    weakRef: {
        properties: elementRefs,
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'toggle', 'toggleAttribute', 'revalidate', 'trim', 'hasAttribute', 'closest'],
    },
    compacts: {
        // A backstop for the toggle listener (see the merges), which is bound
        // a moment after the element upgrades: a click before that still
        // reaches the state here, a little later.
        on_input_of_inputEl_assign: {
            '?.checked': '?.inputEl?.checked',
            '?.indeterminate': '?.inputEl?.indeterminate',
        },
        on_slotchange_of_labelSlot_assign: {
            '?.childText': '?.textContent?.trim|',
        },
        // Form reset: back to the checked attribute, as on a native checkbox.
        // The reset event fires before the form resets its controls, and this
        // runs after it, so face-up's own reset doesn't undo it.
        on_reset_of_formEl_assign: {
            '?.checked': '?.hasAttribute?.checked',
        },
    },
    merges,
    defaultPropVals: {
        label: '',
        labelPlacement: 'end',
        disableRipple: false,
    },
};

/**
 * name, disabled and validation-message come from face-up.
 * `checked` is the default, as on a native checkbox: it sets the initial
 * state, and clicking doesn't change it.  Form reset goes back to it.
 * @type {AttrPatterns<AP>}
 */
export const withAttrs = {
    [props.checked]: 'checked',
    [`_${props.checked}`]: { mapsTo: props.checked, instanceOf: 'Boolean' },
    [props.indeterminate]: 'indeterminate',
    [`_${props.indeterminate}`]: { mapsTo: props.indeterminate, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.required]: 'required',
    [`_${props.required}`]: { mapsTo: props.required, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.value]: 'value',
    [`_${props.value}`]: { mapsTo: props.value, sourceOfTruth: true, valIfNull: 'on' },
    [props.label]: 'label',
    [`_${props.label}`]: { mapsTo: props.label },
    [props.labelPlacement]: 'label-placement',
    [`_${props.labelPlacement}`]: { mapsTo: props.labelPlacement },
    [props.color]: 'color',
    [`_${props.color}`]: { mapsTo: props.color, sourceOfTruth: true, valIfNull: 'primary' },
    [props.size]: 'size',
    [`_${props.size}`]: { mapsTo: props.size, sourceOfTruth: true, valIfNull: 'medium' },
    [props.disableRipple]: 'disable-ripple',
    [`_${props.disableRipple}`]: { mapsTo: props.disableRipple, instanceOf: 'Boolean' },
    [props['aria-label']]: 'aria-label',
    [`_${props['aria-label']}`]: { mapsTo: props['aria-label'], sourceOfTruth: true },
};

/** @type {ElMakerConfig<AP>} */
export const features = {
    assignFeatures: {
        faceUp: {
            customData: {
                integrateWithRoundabout: true,
                // valueless: face-up has no checkbox mode, so the merges above
                // set the form value from checked, and form reset leaves it to
                // the reset compact.  control: the native checkbox, whose
                // validity face-up copies (required gives the browser's own
                // message) and whose change face-up re-dispatches from the host.
                valueless: true,
                control: '.control',
            }
        },
        truthSourcer: {
            customData: {
                booleanAttributes: ['indeterminate', 'disabled', 'required'],
            },
        },
        roundabout: {
            customData: {
                raConfig,
            },
            withAttrs,
        },
        templateMaker: {},
    }
};

export function render() {
    return JSON.stringify(features, null, 4);
}

const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    writeFileSync(__filename.replace(/\.mjs$/, '.json'), render(), 'utf8');
}
