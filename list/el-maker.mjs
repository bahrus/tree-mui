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
    dense: 'dense',
    disablePadding: 'disablePadding',
    clone: 'clone',
    rootEl: 'rootEl',
    subheaderSlot: 'subheaderSlot',
    slotchangeEvent: 'slotchangeEvent',
};

/** @type {Merges<AP>} */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        // MUI's root is a <ul>: role=list, unless the page gave it a role
        // (navigation, for MUI's component="nav").
        ifAllOf: [props.clone],
        assign: {
            '?.rootEl': '?.clone?.querySelector?..root',
            '?.subheaderSlot': '?.clone?.querySelector?.[name=subheader]',
            '?.role ?=': ['!?.role', 'list'],
        }
    },
    {
        // A subheader takes the list's top padding.  On upgrade, and on any
        // slotchange (which bubbles to the root).
        ifKeyIn: [props.subheaderSlot, props.slotchangeEvent],
        ifAllOf: [props.subheaderSlot],
        assign: {
            '?.subheaderSlot?.classList?.toggle =*': [['empty', '!?.subheaderSlot?.assignedElements|?.length']],
        }
    },
    {
        // A dashed attribute, which truth-sourcer can't reflect.  The CSS keys off it.
        ifKeyIn: [props.disablePadding],
        assign: {
            '?.toggleAttribute =*': [['disable-padding', '!!?.disablePadding']],
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP, 'slotchange'>}
 */
const raConfig = {
    propagate: [props.dense, props.disablePadding],
    weakRef: {
        properties: [props.rootEl, props.subheaderSlot],
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'assignedElements', 'toggle', 'toggleAttribute'],
    },
    compacts: {
        on_slotchange_of_rootEl_assignFromEvent: {
            '?.slotchangeEvent': '?.',
        },
    },
    merges,
    defaultPropVals: {
        disablePadding: false,
    },
};

/** @type {AttrPatterns<AP>} */
const withAttrs = {
    [props.dense]: 'dense',
    [`_${props.dense}`]: { mapsTo: props.dense, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.disablePadding]: 'disable-padding',
    [`_${props.disablePadding}`]: { mapsTo: props.disablePadding, instanceOf: 'Boolean' },
};

/** @type {ElMakerConfig<AP>} */
const features = {
    assignFeatures: {
        truthSourcer: {
            customData: {
                booleanAttributes: ['dense'],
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
writeFileSync(__filename.replace(/\.mjs$/, '.json'), render(), 'utf8');
