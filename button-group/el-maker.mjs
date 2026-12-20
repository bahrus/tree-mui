//@ts-check

import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';

/** @import { AP, Actions } from './types'; */
/** @import { RoundaboutOptions, Merges } from '../types/roundabout/types' */
/** @import { ElMakerConfig } from '../types/el-maker/types' */
/** @import { AttrPatterns } from '../types/assign-gingerly/types' */

/**
 * Centralizes property names so a rename is a one-place change.
 * @type {{ [K in keyof AP]: K }}
 */
const props = {
    'aria-label': 'aria-label',
    variant: 'variant',
    color: 'color',
    size: 'size',
    orientation: 'orientation',
    disabled: 'disabled',
    disableElevation: 'disableElevation',
    disableRipple: 'disableRipple',
    fullWidth: 'fullWidth',
    clone: 'clone',
    rootEl: 'rootEl',
    itemsSlot: 'itemsSlot',
    buttons: 'buttons',
    disabledPassed: 'disabledPassed',
    disableRipplePassed: 'disableRipplePassed',
};

const elementRefs = [props.rootEl, props.itemsSlot];

/**
 * What the group passes to its buttons (disableElevation stays on the group:
 * grouped buttons have no shadow).
 * - variant and fullWidth, always.  A group's buttons are outlined by
 *   default, though a lone tm-button is text.
 * - color and size, once set on the group (an absent attribute is null).
 * - disabled and disableRipple, once true.  When the group turns one off
 *   again, it's turned off on the buttons too (the *Passed flag), but never
 *   before: a button's own disabled stays.
 */
const always = [props.variant, props.fullWidth];
const ifSet = [props.color, props.size];
const ifTrue = /** @type {const} */ ([[props.disabled, props.disabledPassed], [props.disableRipple, props.disableRipplePassed]]);

/** @type {Merges<AP>} */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: [props.clone],
        assign: {
            '?.rootEl': '?.clone?.querySelector?..root',
            '?.itemsSlot': '?.clone?.querySelector?..items',
        }
    },
    {
        // The buttons, once the slot is captured (a merge resolves its right
        // sides before assigning, so not in the merge above).  Later changes
        // come through the slotchange compact.
        ifAllOf: [props.itemsSlot],
        assign: {
            '?.buttons': '?.itemsSlot?.assignedElements|',
        }
    },
    {
        // MUI passes aria-label to the role=group element.  The host has no
        // role, so the label goes on the root inside (see tm-breadcrumbs).
        ifKeyIn: [props['aria-label']],
        ifAllOf: [props.rootEl],
        assign: {
            '?.rootEl?.aria-label :=': '?.aria-label',
        }
    },
    ...always.map(prop => ({
        ifKeyIn: [prop, props.buttons],
        ifAllOf: [props.buttons],
        assign: {
            [`?.buttons?.@each?.${prop}`]: `?.${prop}`,
        },
    })),
    ...ifSet.map(prop => ({
        ifKeyIn: [prop, props.buttons],
        ifAllOf: [prop, props.buttons],
        assign: {
            [`?.buttons?.@each?.${prop}`]: `?.${prop}`,
        },
    })),
    ...ifTrue.flatMap(([prop, passed]) => [{
        ifKeyIn: [prop, props.buttons],
        ifAllOf: [prop, props.buttons],
        assign: {
            [`?.buttons?.@each?.${prop}`]: true,
            [`?.${passed}`]: true,
        },
    }, {
        // Off again on the group: off on the buttons.
        ifAllOf: [passed],
        ifNoneOf: [prop],
        assign: {
            [`?.buttons?.@each?.${prop}`]: false,
            [`?.${passed}`]: false,
        },
    }]),
    {
        // Dashed attributes, which truth-sourcer can't reflect.  The CSS keys off them.
        ifKeyIn: [props.disableElevation, props.fullWidth],
        assign: {
            '?.toggleAttribute =*': [
                ['disable-elevation', '!!?.disableElevation'],
                ['full-width', '!!?.fullWidth'],
            ],
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP, 'slotchange'>}
 */
const raConfig = {
    propagate: [
        props.buttons, props['aria-label'], props.variant, props.color, props.size, props.orientation,
        props.disabled, props.disableElevation, props.disableRipple, props.fullWidth,
    ],
    weakRef: {
        properties: elementRefs,
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'assignedElements', 'toggleAttribute'],
    },
    compacts: {
        // Buttons added or removed later: a new array, so the merges above
        // run again.
        on_slotchange_of_itemsSlot_assign: {
            '?.buttons': '?.itemsSlot?.assignedElements|',
        },
    },
    merges,
    defaultPropVals: {
        fullWidth: false,
        disableElevation: false,
    },
};

/** @type {AttrPatterns<AP>} */
const withAttrs = {
    [props['aria-label']]: 'aria-label',
    [`_${props['aria-label']}`]: { mapsTo: props['aria-label'], sourceOfTruth: true },
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'outlined' },
    [props.color]: 'color',
    [`_${props.color}`]: { mapsTo: props.color },
    [props.size]: 'size',
    [`_${props.size}`]: { mapsTo: props.size },
    [props.orientation]: 'orientation',
    [`_${props.orientation}`]: { mapsTo: props.orientation, sourceOfTruth: true, valIfNull: 'horizontal' },
    [props.disabled]: 'disabled',
    [`_${props.disabled}`]: { mapsTo: props.disabled, instanceOf: 'Boolean' },
    [props.disableElevation]: 'disable-elevation',
    [`_${props.disableElevation}`]: { mapsTo: props.disableElevation, instanceOf: 'Boolean' },
    [props.disableRipple]: 'disable-ripple',
    [`_${props.disableRipple}`]: { mapsTo: props.disableRipple, instanceOf: 'Boolean' },
    [props.fullWidth]: 'full-width',
    [`_${props.fullWidth}`]: { mapsTo: props.fullWidth, instanceOf: 'Boolean' },
};

/** @type {ElMakerConfig<AP>} */
const features = {
    assignFeatures: {
        truthSourcer: {},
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
writeFileSync(__filename.replace(/\.mjs$/, '.json'), render(), 'utf8');
