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
    src: 'src',
    srcSet: 'srcSet',
    sizes: 'sizes',
    alt: 'alt',
    variant: 'variant',
    clone: 'clone',
    rootEl: 'rootEl',
    imgEl: 'imgEl',
    letterEl: 'letterEl',
    childrenSlot: 'childrenSlot',
};

const elementRefs = [props.rootEl, props.imgEl, props.letterEl, props.childrenSlot];

/** @type {Merges<AP>} */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: [props.clone],
        assign: {
            '?.rootEl': '?.clone?.querySelector?..root',
            '?.imgEl': '?.clone?.querySelector?..img',
            '?.letterEl': '?.clone?.querySelector?..letter',
            '?.childrenSlot': '?.clone?.querySelector?.slot',
        }
    },
    {
        // The image (MUI: src, srcSet, sizes, alt).  An attribute that's unset
        // is removed, not set to "null".
        ifKeyIn: [props.src, props.srcSet, props.sizes, props.alt, props.imgEl],
        ifAllOf: [props.imgEl],
        assign: {
            '?.imgEl?.srcset :=': '?.srcSet',
            '?.imgEl?.sizes :=': '?.sizes',
            '?.imgEl?.alt :=': '?.alt',
            '?.imgEl?.src :=': '?.src',
        }
    },
    {
        // MUI's fallback when the image fails: the first letter of alt.
        ifKeyIn: [props.alt, props.letterEl],
        ifAllOf: [props.letterEl],
        assign: {
            '?.letterEl?.textContent': '?.alt?.0',
        }
    },
    {
        // Children (letters, an icon) already there when the element upgrades.
        // Later changes come through the slotchange compact.  Nodes, not
        // elements: letters are text.
        ifAllOf: [props.childrenSlot, props.rootEl],
        assign: {
            '?.rootEl?.classList?.toggle =*': [['no-children', '!?.childrenSlot?.assignedNodes|?.length']],
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP, 'slotchange' | 'error' | 'load'>}
 */
const raConfig = {
    propagate: [props.src, props.srcSet, props.sizes, props.alt, props.variant],
    weakRef: {
        properties: elementRefs,
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'assignedNodes', 'toggle', 'add', 'remove'],
    },
    compacts: {
        // MUI's useLoaded: a failed image gives way to the fallbacks; one that
        // loads (a new src) comes back.
        on_error_of_imgEl_assign: {
            '?.rootEl?.classList?.add': 'failed',
        },
        on_load_of_imgEl_assign: {
            '?.rootEl?.classList?.remove': 'failed',
        },
        // Reads the slot ref from the view model, not `?.target` from the
        // event (see text-field).
        on_slotchange_of_childrenSlot_assign: {
            '?.rootEl?.classList?.toggle =*': [['no-children', '!?.childrenSlot?.assignedNodes|?.length']],
        },
    },
    merges,
};

/**
 * Single-word attributes are sources of truth, so setting the property also
 * updates the attribute that the CSS keys off.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.src]: 'src',
    [`_${props.src}`]: { mapsTo: props.src, sourceOfTruth: true },
    [props.srcSet]: 'srcset',
    [`_${props.srcSet}`]: { mapsTo: props.srcSet, sourceOfTruth: true },
    [props.sizes]: 'sizes',
    [`_${props.sizes}`]: { mapsTo: props.sizes, sourceOfTruth: true },
    [props.alt]: 'alt',
    [`_${props.alt}`]: { mapsTo: props.alt, sourceOfTruth: true },
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'circular' },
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
