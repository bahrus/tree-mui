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
    label: 'label',
    helperText: 'helperText',
    variant: 'variant',
    size: 'size',
    margin: 'margin',
    color: 'color',
    error: 'error',
    fullWidth: 'fullWidth',
    shrink: 'shrink',
    value: 'value',
    name: 'name',
    disabled: 'disabled',
    required: 'required',
    readOnly: 'readOnly',
    type: 'type',
    placeholder: 'placeholder',
    autoComplete: 'autoComplete',
    'aria-label': 'aria-label',
    autoFocus: 'autoFocus',
    pattern: 'pattern',
    minLength: 'minLength',
    maxLength: 'maxLength',
    min: 'min',
    max: 'max',
    step: 'step',
    multiline: 'multiline',
    rows: 'rows',
    minRows: 'minRows',
    maxRows: 'maxRows',
    validationMessage: 'validationMessage',
    formDisabled: 'formDisabled',
    clone: 'clone',
    rootEl: 'rootEl',
    labelEl: 'labelEl',
    labelTextEl: 'labelTextEl',
    legendTextEl: 'legendTextEl',
    helperTextEl: 'helperTextEl',
    inputEl: 'inputEl',
    textareaEl: 'textareaEl',
    startSlot: 'startSlot',
    endSlot: 'endSlot',
    adornedStart: 'adornedStart',
    adornedEnd: 'adornedEnd',
};

const elementRefs = [
    props.rootEl, props.labelEl, props.labelTextEl, props.legendTextEl,
    props.helperTextEl, props.inputEl, props.textareaEl, props.startSlot, props.endSlot,
];

/**
 * Forward a host property to both native controls.  Only one of them is shown
 * (`multiline` picks), but keeping both in step makes switching `multiline`
 * at run time free.
 * @param {keyof AP} prop
 * @param {string} [controlProp]
 * @returns {Merges<AP>[number]}
 */
const toBothControls = (prop, controlProp = prop) => ({
    ifKeyIn: [prop],
    ifAllOf: [props.inputEl],
    assign: {
        [`?.inputEl?.${controlProp}`]: `?.${prop}`,
        [`?.textareaEl?.${controlProp}`]: `?.${prop}`,
    }
});

/** @type {Merges<AP>} */
export const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: [props.clone],
        assign: {
            '?.rootEl': '?.clone?.querySelector?..root',
            '?.labelEl': '?.clone?.querySelector?..label',
            '?.labelTextEl': '?.clone?.querySelector?..label-text',
            '?.legendTextEl': '?.clone?.querySelector?..legend-text',
            '?.helperTextEl': '?.clone?.querySelector?..helper-text',
            '?.inputEl': '?.clone?.querySelector?.input',
            '?.textareaEl': '?.clone?.querySelector?.textarea',
            '?.startSlot': '?.clone?.querySelector?.[name=start-adornment]',
            '?.endSlot': '?.clone?.querySelector?.[name=end-adornment]',
        }
    },
    {
        // Adornments already in the light DOM when the element upgrades.
        // Later changes come through the slotchange compacts.
        ifAllOf: [props.rootEl],
        assign: {
            '?.adornedStart': '?.startSlot?.assignedElements',
            '?.adornedEnd': '?.endSlot?.assignedElements',
        }
    },
    {
        // The label is shown twice: in the <label>, and (invisibly) in the
        // outlined border's <legend>, which sizes the notch.
        ifKeyIn: [props.label],
        ifAllOf: [props.labelTextEl],
        assign: {
            '?.labelTextEl?.textContent': '?.label',
            '?.legendTextEl?.textContent': '?.label',
        }
    },
    {
        ifKeyIn: [props.helperText],
        ifAllOf: [props.helperTextEl],
        assign: {
            '?.helperTextEl?.textContent': '?.helperText',
        }
    },
    {
        // Only when it differs: typing sets `value`, which comes back here, and
        // setting a control's value from script, even to the same text, makes
        // the browser forget it was a user edit, which drops tooShort / tooLong.
        ifKeyIn: [props.value],
        ifAllOf: [props.inputEl],
        assign: {
            '?.inputEl?.value ?=': [['?.inputEl?.value', '!==', '?.value'], '?.value'],
            '?.textareaEl?.value ?=': [['?.textareaEl?.value', '!==', '?.value'], '?.value'],
        }
    },
    {
        // Disabled by its own attribute, or by a disabled <fieldset> (formDisabled).
        ifKeyIn: [props.disabled, props.formDisabled],
        ifAllOf: [props.inputEl],
        assign: {
            '?.inputEl?.disabled ?=': ['?.disabled', true, '?.formDisabled'],
            '?.textareaEl?.disabled ?=': ['?.disabled', true, '?.formDisabled'],
        }
    },
    toBothControls(props.required),
    toBothControls(props.readOnly),
    {
        // Attributes, through ` :=`, so that an unset value removes them.
        // Assigning the properties instead would write maxlength="0" or
        // pattern="null", and autocomplete="".  A <textarea> only supports
        // minlength and maxlength of the constraints.
        ifKeyIn: [props.autoComplete, props.pattern, props.minLength, props.maxLength, props.min, props.max, props.step],
        ifAllOf: [props.inputEl],
        assign: {
            '?.inputEl?.autocomplete :=': '?.autoComplete',
            '?.textareaEl?.autocomplete :=': '?.autoComplete',
            '?.inputEl?.pattern :=': '?.pattern',
            '?.inputEl?.minlength :=': '?.minLength',
            '?.inputEl?.maxlength :=': '?.maxLength',
            '?.inputEl?.min :=': '?.min',
            '?.inputEl?.max :=': '?.max',
            '?.inputEl?.step :=': '?.step',
            '?.textareaEl?.minlength :=': '?.minLength',
            '?.textareaEl?.maxlength :=': '?.maxLength',
        }
    },
    {
        // The host isn't what gets focus, so an aria-label on it would name
        // nothing (axe: "Form elements must have labels").  The prop is named
        // after the attribute, so truth-sourcer follows later changes, as in
        // button-base.  A removed attribute comes through as '', which ARIA
        // reads as absent: the <label> names the control again.
        ifKeyIn: [props['aria-label']],
        ifAllOf: [props.inputEl],
        assign: {
            '?.inputEl?.aria-label :=': '?.aria-label',
            '?.textareaEl?.aria-label :=': '?.aria-label',
        }
    },
    {
        ifKeyIn: [props.type],
        ifAllOf: [props.inputEl, props.type],
        assign: {
            '?.inputEl?.type': '?.type',
        }
    },
    {
        // The label floats when the control's placeholder is not shown, so an
        // empty control always carries a placeholder: the author's, or a space.
        ifKeyIn: [props.placeholder],
        ifAllOf: [props.inputEl],
        assign: {
            '?.inputEl?.placeholder ?=': ['?.placeholder', '?.placeholder', ' '],
            '?.textareaEl?.placeholder ?=': ['?.placeholder', '?.placeholder', ' '],
        }
    },
    {
        ifKeyIn: [props.multiline],
        ifAllOf: [props.labelEl],
        assign: {
            '?.labelEl?.htmlFor ?=': ['?.multiline', 'textarea', 'input'],
        }
    },
    {
        // Which native control face-up reads (customData.control): its value on
        // input, its change event, and its validity.  Both are always present;
        // multiline picks the one shown.
        ifKeyIn: [props.multiline],
        ifAllOf: [props.inputEl],
        assign: {
            '?.inputEl?.toggleAttribute =*': [['data-active', '!?.multiline']],
            '?.textareaEl?.toggleAttribute =*': [['data-active', '!!?.multiline']],
        }
    },
    {
        ifKeyIn: [props.rows, props.minRows, props.maxRows],
        ifAllOf: [props.textareaEl],
        assign: {
            '?.textareaEl?.rows ?=': ['?.rows', '?.rows', '?.minRows'],
            '?.textareaEl?.style?.minHeight =&': { join: ['?.minRows', 'lh'] },
            '?.textareaEl?.style?.maxHeight =&': { join: ['?.maxRows', 'lh'] },
        }
    },
    {
        // Presentation state that CSS keys off.
        ifKeyIn: [props.rootEl, props.adornedStart, props.adornedEnd, props.rows],
        ifAllOf: [props.rootEl],
        assign: {
            '?.rootEl?.classList?.toggle =*': [
                ['adorned-start', '!!?.adornedStart?.length'],
                ['adorned-end', '!!?.adornedEnd?.length'],
                ['fixed-rows', '!!?.rows'],
            ],
        }
    },
    {
        // `full-width` has a dash, so truth-sourcer can't reflect it; do it here.
        ifKeyIn: [props.fullWidth],
        assign: {
            '?.toggleAttribute =*': [
                ['full-width', '!!?.fullWidth'],
            ],
        }
    },
    {
        // Constraints forwarded to the controls above change their validity
        // without a value change, so face-up checks the active control again.
        // Last, so it runs after the merges that forward them.
        ifKeyIn: [
            props.type, props.required, props.disabled, props.formDisabled, props.readOnly, props.multiline,
            props.pattern, props.minLength, props.maxLength, props.min, props.max, props.step,
        ],
        ifAllOf: [props.inputEl],
        assign: {
            '?.faceUp?.revalidate|': true,
        }
    },
    {
        // The shadow root delegates focus (shadowrootdelegatesfocus in root.html),
        // so focusing the host focuses whichever control is shown.
        delay: 0,
        ifAllOf: [props.autoFocus, props.inputEl],
        assign: {
            '?.focus': {},
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP, 'slotchange'>}
 */
export const raConfig = {
    propagate: [
        props.label, props.helperText, props.variant, props.size, props.margin,
        props.color, props.error, props.fullWidth, props.shrink, props.readOnly,
        props.type, props.placeholder, props.autoComplete, props.autoFocus,
        props.multiline, props.rows, props.minRows, props.maxRows, props.formDisabled,
        props.pattern, props.minLength, props.maxLength, props.min, props.max, props.step,
        props['aria-label'],
    ],
    weakRef: {
        properties: elementRefs,
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'assignedElements', 'toggle', 'toggleAttribute', 'focus', 'revalidate'],
    },
    // Typing reaches `value` through face-up's `control` option, synchronously.
    // These read the slot refs from the view model, not `?.target` from the
    // event: roundabout reads the event after an `await`, by which time the
    // browser has cleared `target` on events from inside a shadow root.
    compacts: {
        on_slotchange_of_startSlot_assign: {
            '?.adornedStart': '?.startSlot?.assignedElements',
        },
        on_slotchange_of_endSlot_assign: {
            '?.adornedEnd': '?.endSlot?.assignedElements',
        },
    },
    merges,
    // Defaults for the attributes that truth-sourcer reflects (variant, size,
    // margin, color, error, shrink, multiline) come from `valIfNull` in
    // withAttrs instead.  A default set here races the reflection and can
    // overwrite the author's attribute (variant=filled became outlined).
    defaultPropVals: {
        label: '',
        helperText: '',
        fullWidth: false,
        readOnly: false,
        type: 'text',
        placeholder: '',
        autoFocus: false,
        minRows: 1,
    },
};

/**
 * value, name, disabled, required and validation-message come from face-up.
 * Single-word attributes are sources of truth, so setting the property also
 * updates the attribute that the CSS keys off.
 * @type {AttrPatterns<AP>}
 */
export const withAttrs = {
    [props.label]: 'label',
    [`_${props.label}`]: { mapsTo: props.label },
    [props.helperText]: 'helper-text',
    [`_${props.helperText}`]: { mapsTo: props.helperText },
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'outlined' },
    [props.size]: 'size',
    [`_${props.size}`]: { mapsTo: props.size, sourceOfTruth: true, valIfNull: 'medium' },
    [props.margin]: 'margin',
    [`_${props.margin}`]: { mapsTo: props.margin, sourceOfTruth: true, valIfNull: 'none' },
    [props.color]: 'color',
    [`_${props.color}`]: { mapsTo: props.color, sourceOfTruth: true, valIfNull: 'primary' },
    [props.error]: 'error',
    [`_${props.error}`]: { mapsTo: props.error, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.shrink]: 'shrink',
    [`_${props.shrink}`]: { mapsTo: props.shrink, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.multiline]: 'multiline',
    [`_${props.multiline}`]: { mapsTo: props.multiline, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.fullWidth]: 'full-width',
    [`_${props.fullWidth}`]: { mapsTo: props.fullWidth, instanceOf: 'Boolean' },
    [props.readOnly]: 'readonly',
    [`_${props.readOnly}`]: { mapsTo: props.readOnly, instanceOf: 'Boolean' },
    [props.autoFocus]: 'autofocus',
    [`_${props.autoFocus}`]: { mapsTo: props.autoFocus, instanceOf: 'Boolean' },
    [props.type]: 'type',
    [`_${props.type}`]: { mapsTo: props.type },
    [props.placeholder]: 'placeholder',
    [`_${props.placeholder}`]: { mapsTo: props.placeholder },
    [props.autoComplete]: 'autocomplete',
    [`_${props.autoComplete}`]: { mapsTo: props.autoComplete },
    [props.pattern]: 'pattern',
    [`_${props.pattern}`]: { mapsTo: props.pattern },
    [props.minLength]: 'minlength',
    [`_${props.minLength}`]: { mapsTo: props.minLength, instanceOf: 'Number' },
    [props.maxLength]: 'maxlength',
    [`_${props.maxLength}`]: { mapsTo: props.maxLength, instanceOf: 'Number' },
    [props.min]: 'min',
    [`_${props.min}`]: { mapsTo: props.min },
    [props.max]: 'max',
    [`_${props.max}`]: { mapsTo: props.max },
    [props.step]: 'step',
    [`_${props.step}`]: { mapsTo: props.step },
    [props.rows]: 'rows',
    [`_${props.rows}`]: { mapsTo: props.rows, instanceOf: 'Number' },
    [props.minRows]: 'min-rows',
    [`_${props.minRows}`]: { mapsTo: props.minRows, instanceOf: 'Number' },
    [props.maxRows]: 'max-rows',
    [`_${props.maxRows}`]: { mapsTo: props.maxRows, instanceOf: 'Number' },
    [props['aria-label']]: 'aria-label',
    [`_${props['aria-label']}`]: { mapsTo: props['aria-label'], sourceOfTruth: true },
};

/** @type {ElMakerConfig<AP>} */
export const features = {
    assignFeatures: {
        faceUp: {
            customData: {
                integrateWithRoundabout: true,
                // The active native control (see the data-active merge): face-up
                // takes value from its input events synchronously, re-dispatches
                // its change from the host, and mirrors its validity.  Form reset
                // goes back to the value attribute, and a disabled <fieldset>
                // sets host.formDisabled.
                control: '.control[data-active]',
            }
        },
        truthSourcer: {
            // Read by presence, as HTML does, from the first attributeChangedCallback
            // (before roundabout's defaults), and seeded false when absent.
            customData: {
                booleanAttributes: ['error', 'shrink', 'multiline', 'disabled', 'required'],
            },
        },
        roundabout: {
            // roundabout (0.0.40+) applies defaults and attribute values
            // synchronously, so values set right after the element is defined
            // (soak-up during SSR hydration) aren't overwritten.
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

// Written only when run, not when imported (autocomplete builds on this config).
const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    writeFileSync(__filename.replace(/\.mjs$/, '.json'), render(), 'utf8');
}
