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
    maxItems: 'maxItems',
    itemsBeforeCollapse: 'itemsBeforeCollapse',
    itemsAfterCollapse: 'itemsAfterCollapse',
    expandText: 'expandText',
    clone: 'clone',
    navEl: 'navEl',
    itemsSlot: 'itemsSlot',
    countEl: 'countEl',
    collapsedBtn: 'collapsedBtn',
};

const elementRefs = [props.navEl, props.itemsSlot, props.countEl, props.collapsedBtn];

/** @type {Merges<AP>} */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: [props.clone],
        assign: {
            '?.navEl': '?.clone?.querySelector?..nav',
            '?.itemsSlot': '?.clone?.querySelector?..items',
            '?.countEl': '?.clone?.querySelector?..count',
            '?.collapsedBtn': '?.clone?.querySelector?..collapsed',
        }
    },
    {
        // MUI passes aria-label to the <nav>, naming the landmark.  The host
        // has no role, so the label goes on the nav inside.  The prop is named
        // after the attribute, so truth-sourcer follows later changes, as in
        // button-base.
        ifKeyIn: [props['aria-label']],
        ifAllOf: [props.navEl],
        assign: {
            '?.navEl?.aria-label :=': '?.aria-label',
        }
    },
    {
        // The child count, for the comparison with maxItems (on upgrade; later
        // changes come through the slotchange compact).
        ifAllOf: [props.itemsSlot, props.countEl],
        assign: {
            '?.countEl?.value': '?.itemsSlot?.assignedElements|?.length',
        }
    },
    {
        // More children than maxItems: the input is out of range, and the CSS
        // collapses.
        ifKeyIn: [props.maxItems, props.countEl],
        ifAllOf: [props.countEl],
        assign: {
            '?.countEl?.max': '?.maxItems',
        }
    },
    {
        // MUI's expandText: the "…" button's name.
        ifKeyIn: [props.expandText, props.collapsedBtn],
        ifAllOf: [props.collapsedBtn],
        assign: {
            '?.collapsedBtn?.aria-label :=': '?.expandText',
        }
    },
    {
        // Dashed attributes, which truth-sourcer can't reflect.  The CSS keys
        // off them, so the defaults are reflected too.
        ifKeyIn: [props.itemsBeforeCollapse, props.itemsAfterCollapse],
        assign: {
            'items-before-collapse :=': '?.itemsBeforeCollapse',
            'items-after-collapse :=': '?.itemsAfterCollapse',
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP, 'slotchange' | 'click'>}
 */
const raConfig = {
    propagate: [
        props['aria-label'], props.maxItems, props.itemsBeforeCollapse,
        props.itemsAfterCollapse, props.expandText,
    ],
    weakRef: {
        properties: elementRefs,
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'assignedElements', 'add', 'focus'],
    },
    compacts: {
        // Children added or removed later.
        on_slotchange_of_itemsSlot_assign: {
            '?.countEl?.value': '?.itemsSlot?.assignedElements|?.length',
        },
        // As in MUI: the "…" button shows the whole path, for good, and the
        // focus moves to the first breadcrumb (the button is gone).
        on_click_of_collapsedBtn_assign: {
            '?.navEl?.classList?.add': 'expanded',
            '?.itemsSlot?.assignedElements|?.0?.focus|': true,
        },
    },
    merges,
    defaultPropVals: {
        maxItems: 8,
        itemsBeforeCollapse: 1,
        itemsAfterCollapse: 1,
        expandText: 'Show path',
    },
};

/** @type {AttrPatterns<AP>} */
const withAttrs = {
    [props['aria-label']]: 'aria-label',
    [`_${props['aria-label']}`]: { mapsTo: props['aria-label'], sourceOfTruth: true },
    [props.maxItems]: 'max-items',
    [`_${props.maxItems}`]: { mapsTo: props.maxItems, instanceOf: 'Number' },
    [props.itemsBeforeCollapse]: 'items-before-collapse',
    [`_${props.itemsBeforeCollapse}`]: { mapsTo: props.itemsBeforeCollapse, instanceOf: 'Number' },
    [props.itemsAfterCollapse]: 'items-after-collapse',
    [`_${props.itemsAfterCollapse}`]: { mapsTo: props.itemsAfterCollapse, instanceOf: 'Number' },
    [props.expandText]: 'expand-text',
    [`_${props.expandText}`]: { mapsTo: props.expandText },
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
