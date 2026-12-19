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
    raised: 'raised',
    variant: 'variant',
    square: 'square',
    disableSpacing: 'disableSpacing',
    clone: 'clone',
    rootEl: 'rootEl',
    avatarSlot: 'avatarSlot',
    titleSlot: 'titleSlot',
    subheaderSlot: 'subheaderSlot',
    headerActionSlot: 'headerActionSlot',
    mediaSlot: 'mediaSlot',
    contentSlot: 'contentSlot',
    actionsSlot: 'actionsSlot',
    slotchangeEvent: 'slotchangeEvent',
};

const slots = [
    props.avatarSlot, props.titleSlot, props.subheaderSlot, props.headerActionSlot,
    props.mediaSlot, props.contentSlot, props.actionsSlot,
];

/** @type {Merges<AP>} */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: [props.clone],
        assign: {
            '?.rootEl': '?.clone?.querySelector?..root',
            '?.avatarSlot': '?.clone?.querySelector?.[name=avatar]',
            '?.titleSlot': '?.clone?.querySelector?.[name=title]',
            '?.subheaderSlot': '?.clone?.querySelector?.[name=subheader]',
            '?.headerActionSlot': '?.clone?.querySelector?.[name=header-action]',
            '?.mediaSlot': '?.clone?.querySelector?.[name=media]',
            '?.contentSlot': '?.clone?.querySelector?..content-slot',
            '?.actionsSlot': '?.clone?.querySelector?.[name=actions]',
        }
    },
    {
        // MUI renders only the parts you use: a slot with no element in it is
        // marked empty, and the CSS hides its section.  On upgrade, and on any
        // slotchange (which bubbles to the root).  Elements only: bare text in
        // the default slot needs an element around it (MUI's Typography).
        ifKeyIn: [props.actionsSlot, props.slotchangeEvent],
        ifAllOf: [props.actionsSlot],
        assign: Object.fromEntries(slots.map(s => [
            `?.${s}?.classList?.toggle =*`, [['empty', `!?.${s}?.assignedElements|?.length`]]
        ])),
    },
    {
        // A dashed attribute, which truth-sourcer can't reflect.  The CSS keys off it.
        ifKeyIn: [props.disableSpacing],
        assign: {
            '?.toggleAttribute =*': [['disable-spacing', '!!?.disableSpacing']],
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP, 'slotchange'>}
 */
const raConfig = {
    propagate: [
        props.raised, props.variant, props.square, props.disableSpacing,
    ],
    weakRef: {
        properties: [props.rootEl, ...slots],
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'assignedElements', 'toggle', 'toggleAttribute'],
    },
    compacts: {
        // One listener for all seven slots: slotchange bubbles.
        on_slotchange_of_rootEl_assignFromEvent: {
            '?.slotchangeEvent': '?.',
        },
    },
    merges,
    // Defaults for the attributes that truth-sourcer reflects come from
    // `valIfNull` in withAttrs instead (see text-field).
    defaultPropVals: {
        disableSpacing: false,
    },
};

/**
 * Single-word attributes are sources of truth, so setting the property also
 * updates the attribute that the CSS keys off.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.raised]: 'raised',
    [`_${props.raised}`]: { mapsTo: props.raised, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'elevation' },
    [props.square]: 'square',
    [`_${props.square}`]: { mapsTo: props.square, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.disableSpacing]: 'disable-spacing',
    [`_${props.disableSpacing}`]: { mapsTo: props.disableSpacing, instanceOf: 'Boolean' },
};

/** @type {ElMakerConfig<AP>} */
const features = {
    assignFeatures: {
        truthSourcer: {
            customData: {
                booleanAttributes: ['raised', 'square'],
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
const outputFile = __filename.replace(/\.mjs$/, '.json');
writeFileSync(outputFile, render(), 'utf8');
