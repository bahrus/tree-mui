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
    inset: 'inset',
    disableTypography: 'disableTypography',
    clone: 'clone',
    rootEl: 'rootEl',
    secondarySlot: 'secondarySlot',
    slotchangeEvent: 'slotchangeEvent',
};

/** @type {Merges<AP>} */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: [props.clone],
        assign: {
            '?.rootEl': '?.clone?.querySelector?..root',
            '?.secondarySlot': '?.clone?.querySelector?.[name=secondary]',
        }
    },
    {
        // MUI renders the secondary text only when given, and then uses
        // its two-line margins: an empty slot is marked, and the CSS keys
        // off it.  Nodes, not elements: the text can be bare.
        ifKeyIn: [props.secondarySlot, props.slotchangeEvent],
        ifAllOf: [props.secondarySlot],
        assign: {
            '?.secondarySlot?.classList?.toggle =*': [['empty', '!?.secondarySlot?.assignedNodes|?.length']],
        }
    },
    {
        // A dashed attribute, which truth-sourcer can't reflect.  The CSS keys off it.
        ifKeyIn: [props.disableTypography],
        assign: {
            '?.toggleAttribute =*': [['disable-typography', '!!?.disableTypography']],
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP, 'slotchange'>}
 */
const raConfig = {
    propagate: [props.inset, props.disableTypography],
    weakRef: {
        properties: [props.rootEl, props.secondarySlot],
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'assignedNodes', 'toggle', 'toggleAttribute'],
    },
    compacts: {
        on_slotchange_of_rootEl_assignFromEvent: {
            '?.slotchangeEvent': '?.',
        },
    },
    merges,
    defaultPropVals: {
        disableTypography: false,
    },
};

/** @type {AttrPatterns<AP>} */
const withAttrs = {
    [props.inset]: 'inset',
    [`_${props.inset}`]: { mapsTo: props.inset, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.disableTypography]: 'disable-typography',
    [`_${props.disableTypography}`]: { mapsTo: props.disableTypography, instanceOf: 'Boolean' },
};

/** @type {ElMakerConfig<AP>} */
const features = {
    assignFeatures: {
        truthSourcer: {
            customData: {
                booleanAttributes: ['inset'],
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
