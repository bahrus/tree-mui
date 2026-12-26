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
    divider: 'divider',
    disableGutters: 'disableGutters',
    disablePadding: 'disablePadding',
    alignItems: 'alignItems',
    clone: 'clone',
    rootEl: 'rootEl',
    secondaryActionSlot: 'secondaryActionSlot',
    slotchangeEvent: 'slotchangeEvent',
};

/** @type {Merges<AP>} */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        // MUI's root is an <li>: role=listitem, unless the page gave it a role.
        ifAllOf: [props.clone],
        assign: {
            '?.rootEl': '?.clone?.querySelector?..root',
            '?.secondaryActionSlot': '?.clone?.querySelector?.[name=secondary-action]',
            '?.role ?=': ['!?.role', 'listitem'],
        }
    },
    {
        // MUI renders the secondary action only when given: an empty slot is
        // marked, and the CSS leaves out the action and its padding.
        ifKeyIn: [props.secondaryActionSlot, props.slotchangeEvent],
        ifAllOf: [props.secondaryActionSlot],
        assign: {
            '?.secondaryActionSlot?.classList?.toggle =*': [['empty', '!?.secondaryActionSlot?.assignedElements|?.length']],
        }
    },
    {
        // Dashed attributes, which truth-sourcer can't reflect.  The CSS keys off them.
        ifKeyIn: [props.disableGutters, props.disablePadding, props.alignItems],
        assign: {
            '?.toggleAttribute =*': [
                ['disable-gutters', '!!?.disableGutters'],
                ['disable-padding', '!!?.disablePadding'],
            ],
            'align-items :=': '?.alignItems',
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP, 'slotchange'>}
 */
const raConfig = {
    propagate: [props.dense, props.divider, props.disableGutters, props.disablePadding, props.alignItems],
    weakRef: {
        properties: [props.rootEl, props.secondaryActionSlot],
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
        disableGutters: false,
        disablePadding: false,
    },
};

/** @type {AttrPatterns<AP>} */
const withAttrs = {
    [props.dense]: 'dense',
    [`_${props.dense}`]: { mapsTo: props.dense, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.divider]: 'divider',
    [`_${props.divider}`]: { mapsTo: props.divider, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.disableGutters]: 'disable-gutters',
    [`_${props.disableGutters}`]: { mapsTo: props.disableGutters, instanceOf: 'Boolean' },
    [props.disablePadding]: 'disable-padding',
    [`_${props.disablePadding}`]: { mapsTo: props.disablePadding, instanceOf: 'Boolean' },
    [props.alignItems]: 'align-items',
    [`_${props.alignItems}`]: { mapsTo: props.alignItems },
};

/** @type {ElMakerConfig<AP>} */
const features = {
    assignFeatures: {
        truthSourcer: {
            customData: {
                booleanAttributes: ['dense', 'divider'],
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
