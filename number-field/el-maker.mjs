//@ts-check

/**
 * tm-number-field is tm-text-field with a native type=number input and
 * increase / decrease buttons: text-field's config, with the additions below.
 * `npm run build-number-field` also writes root.html from text-field's (see
 * template.mjs).
 *
 * The native input does the number work: ArrowUp / ArrowDown, min / max /
 * step validation (face-up mirrors it), stepUp() and stepDown() (which
 * respect min, max and step, and clamp), and the form value.
 */

import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { features as textFieldFeatures } from '../text-field/el-maker.mjs';
import './template.mjs';

/** @import { AP, Actions } from './types'; */
/** @import { RoundaboutOptions, Merges } from '../types/roundabout/types' */
/** @import { ElMakerConfig } from '../types/el-maker/types' */
/** @import { AttrPatterns } from '../types/assign-gingerly/types' */

/**
 * Number field's own property names.  The rest come from text-field.
 * @type {{ [K in Exclude<keyof AP, keyof import('../text-field/types').AP>]: K }}
 */
const props = {
    spinner: 'spinner',
    incrementBtn: 'incrementBtn',
    decrementBtn: 'decrementBtn',
};

/**
 * A stepper is disabled with the field, while read only, and (as in Base UI)
 * at the end it steps towards.  An empty or unparsable value has a
 * valueAsNumber of NaN, and an absent min / max is undefined: both compare
 * false, so the button stays enabled.
 * @param {'>=' | '<='} op
 * @param {'?.max' | '?.min'} bound
 */
const stepperDisabled = (op, bound) => ['?.disabled', true, ['?.formDisabled', true, ['?.readOnly', true,
    [['?.inputEl?.valueAsNumber', op, bound], true, false]]]];

/** @type {Merges<AP>} */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: ['clone'],
        assign: {
            '?.incrementBtn': '?.clone?.querySelector?..increment',
            '?.decrementBtn': '?.clone?.querySelector?..decrement',
        }
    },
    {
        // A stepper click steps the native input (by `step`, within min and
        // max; from empty, it starts at 0, clamped), keeps the focus there,
        // as Base UI does, and then fires input and change at it, as the
        // browser does when it steps the input itself.  face-up's input
        // listener sets the value from it, and its change listener
        // re-dispatches change from the host.  These listeners run
        // synchronously, so a fast second click steps from the new value.
        ifAllOf: [props.incrementBtn, 'inputEl'],
        assign: {
            '?.incrementBtn +=': {
                on: 'click',
                get: { key: 'step' },
                '?.inputEl?.stepUp|': true,
                '?.inputEl?.focus|': true,
                dispatch: { type: 'input', eventCtr: 'Event', bubbles: true, composed: true, at: '?.inputEl' },
            },
            '?.decrementBtn +=': {
                on: 'click',
                get: { key: 'step' },
                '?.inputEl?.stepDown|': true,
                '?.inputEl?.focus|': true,
                dispatch: { type: 'input', eventCtr: 'Event', bubbles: true, composed: true, at: '?.inputEl' },
            },
        }
    },
    {
        // Registered after the listeners above, so it fires after input.
        ifAllOf: [props.incrementBtn, 'inputEl'],
        assign: {
            '?.incrementBtn +=': {
                on: 'click',
                get: { key: 'change' },
                dispatch: { type: 'change', eventCtr: 'Event', bubbles: true, composed: false, at: '?.inputEl' },
            },
            '?.decrementBtn +=': {
                on: 'click',
                get: { key: 'change' },
                dispatch: { type: 'change', eventCtr: 'Event', bubbles: true, composed: false, at: '?.inputEl' },
            },
        }
    },
    {
        ifKeyIn: ['value', 'min', 'max', 'disabled', 'formDisabled', 'readOnly', props.incrementBtn],
        ifAllOf: [props.incrementBtn, 'inputEl'],
        assign: {
            '?.incrementBtn?.disabled ?=': stepperDisabled('>=', '?.max'),
            '?.decrementBtn?.disabled ?=': stepperDisabled('<=', '?.min'),
        }
    },
];

/** @type {Partial<RoundaboutOptions<AP, Actions, AP, never>>} */
const ra = {
    propagate: [props.spinner],
    weakRef: [props.incrementBtn, props.decrementBtn],
    withMethods: ['stepUp', 'stepDown'],
    defaultPropVals: {
        type: 'number',
        // Base UI turns the browser's autofill off for a number field.
        autoComplete: 'off',
    },
};

/** @type {AttrPatterns<AP>} */
const withAttrs = {
    [props.spinner]: 'spinner',
    [`_${props.spinner}`]: { mapsTo: props.spinner, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
};

/** text-field's features, extended.  A copy, so text-field's stay as they are. */
const features = structuredClone(textFieldFeatures);
const roundabout = features.assignFeatures.roundabout;
const raConfig = roundabout.customData.raConfig;
raConfig.propagate = [...raConfig.propagate, ...ra.propagate];
raConfig.weakRef.properties = [...raConfig.weakRef.properties, ...ra.weakRef];
raConfig.assignOptions.withMethods = [...raConfig.assignOptions.withMethods, ...ra.withMethods];
raConfig.merges = [...raConfig.merges, ...merges];
raConfig.defaultPropVals = { ...raConfig.defaultPropVals, ...ra.defaultPropVals };
roundabout.withAttrs = { ...roundabout.withAttrs, ...withAttrs };
const truthSourcer = features.assignFeatures.truthSourcer.customData;
truthSourcer.booleanAttributes = [...truthSourcer.booleanAttributes, props.spinner];

export function render() {
    return JSON.stringify(features, null, 4);
}

const __filename = fileURLToPath(import.meta.url);
writeFileSync(__filename.replace(/\.mjs$/, '.json'), render(), 'utf8');
