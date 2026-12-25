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
    position: 'position',
    actionPosition: 'actionPosition',
    clone: 'clone',
    titleWrapEl: 'titleWrapEl',
    subtitleSlot: 'subtitleSlot',
    actionIconSlot: 'actionIconSlot',
    slotchangeEvent: 'slotchangeEvent',
};

const slots = [props.subtitleSlot, props.actionIconSlot];

/** @type {Merges<AP>} */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: [props.clone],
        assign: {
            '?.titleWrapEl': '?.clone?.querySelector?..title-wrap',
            '?.subtitleSlot': '?.clone?.querySelector?.[name=subtitle]',
            '?.actionIconSlot': '?.clone?.querySelector?.[name=action-icon]',
        }
    },
    {
        // MUI renders the subtitle and action icon only when given: a slot
        // with no element in it is marked empty, and the CSS hides it (and
        // keeps the title's padding on that side).  On upgrade, and on any
        // slotchange.
        ifKeyIn: [props.actionIconSlot, props.slotchangeEvent],
        ifAllOf: [props.actionIconSlot],
        assign: Object.fromEntries(slots.map(s => [
            `?.${s}?.classList?.toggle =*`, [['empty', `!?.${s}?.assignedElements|?.length`]]
        ])),
    },
    {
        // The CSS reads the attributes, so a property set from script
        // goes to its attribute.
        ifKeyIn: [props.position, props.actionPosition],
        assign: {
            'position :=': '?.position',
            'action-position :=': '?.actionPosition',
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP, 'slotchange'>}
 */
const raConfig = {
    propagate: [props.position, props.actionPosition],
    weakRef: {
        properties: [props.titleWrapEl, ...slots],
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'assignedElements', 'toggle'],
    },
    compacts: {
        // slotchange bubbles to the title wrap from both slots in it, but
        // not from the action icon's: listen on that slot too.
        on_slotchange_of_titleWrapEl_assignFromEvent: {
            '?.slotchangeEvent': '?.',
        },
        on_slotchange_of_actionIconSlot_assignFromEvent: {
            '?.slotchangeEvent': '?.',
        },
    },
    merges,
};

/**
 * position is a source of truth (action-position can't be: truth-sourcer
 * doesn't reflect dashed names).  The defaults are MUI's.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.position]: 'position',
    [`_${props.position}`]: { mapsTo: props.position, sourceOfTruth: true, valIfNull: 'bottom' },
    [props.actionPosition]: 'action-position',
    [`_${props.actionPosition}`]: { mapsTo: props.actionPosition, sourceOfTruth: true },
};

/** @type {ElMakerConfig<AP>} */
const features = {
    assignFeatures: {
        // Watches the attributes after the upgrade, too.
        truthSourcer: {
            customData: {
                booleanAttributes: [],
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
