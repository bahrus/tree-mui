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
    badgeContent: 'badgeContent',
    max: 'max',
    showZero: 'showZero',
    invisible: 'invisible',
    variant: 'variant',
    color: 'color',
    overlap: 'overlap',
    anchorOrigin: 'anchorOrigin',
    clone: 'clone',
    contentEl: 'contentEl',
    maxEl: 'maxEl',
    countEl: 'countEl',
};

const elementRefs = [props.contentEl, props.maxEl, props.countEl];

/**
 * The rest is CSS keyed off the host's attributes: colors, dot, position,
 * overlap and when the badge hides.
 * @type {Merges<AP>}
 */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: [props.clone],
        assign: {
            '?.contentEl': '?.clone?.querySelector?..content',
            '?.maxEl': '?.clone?.querySelector?..max-value',
            '?.countEl': '?.clone?.querySelector?..count',
        }
    },
    {
        // The content, and the hidden number input that compares it with max.
        ifKeyIn: [props.badgeContent, props.contentEl, props.countEl],
        ifAllOf: [props.contentEl, props.countEl],
        assign: {
            '?.contentEl?.textContent': '?.badgeContent',
            '?.countEl?.value': '?.badgeContent',
        }
    },
    {
        // max+, shown when the input is out of range.  The + is in the template.
        ifKeyIn: [props.max, props.maxEl, props.countEl],
        ifAllOf: [props.maxEl, props.countEl],
        assign: {
            '?.maxEl?.textContent': '?.max',
            '?.countEl?.max': '?.max',
        }
    },
    {
        // Dashed attributes, which truth-sourcer can't reflect.  The CSS keys off them.
        ifKeyIn: [props.showZero],
        assign: {
            '?.toggleAttribute =*': [['show-zero', '!!?.showZero']],
        }
    },
    {
        ifKeyIn: [props.badgeContent],
        assign: {
            'badge-content :=': '?.badgeContent',
        }
    },
    {
        ifKeyIn: [props.anchorOrigin],
        assign: {
            'anchor-origin :=': '?.anchorOrigin',
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP>}
 */
const raConfig = {
    propagate: [
        props.badgeContent, props.max, props.showZero, props.invisible,
        props.variant, props.color, props.overlap, props.anchorOrigin,
    ],
    weakRef: {
        properties: elementRefs,
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'toggleAttribute'],
    },
    merges,
    // Defaults for the attributes that truth-sourcer reflects come from
    // `valIfNull` in withAttrs instead (see text-field).
    defaultPropVals: {
        showZero: false,
        anchorOrigin: 'top right',
    },
};

/**
 * Single-word attributes are sources of truth, so setting the property also
 * updates the attribute that the CSS keys off.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.badgeContent]: 'badge-content',
    [`_${props.badgeContent}`]: { mapsTo: props.badgeContent },
    [props.max]: 'max',
    [`_${props.max}`]: { mapsTo: props.max, instanceOf: 'Number', sourceOfTruth: true, valIfNull: 99 },
    [props.showZero]: 'show-zero',
    [`_${props.showZero}`]: { mapsTo: props.showZero, instanceOf: 'Boolean' },
    [props.invisible]: 'invisible',
    [`_${props.invisible}`]: { mapsTo: props.invisible, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'standard' },
    [props.color]: 'color',
    [`_${props.color}`]: { mapsTo: props.color, sourceOfTruth: true, valIfNull: 'default' },
    [props.overlap]: 'overlap',
    [`_${props.overlap}`]: { mapsTo: props.overlap, sourceOfTruth: true, valIfNull: 'rectangular' },
    [props.anchorOrigin]: 'anchor-origin',
    [`_${props.anchorOrigin}`]: { mapsTo: props.anchorOrigin },
};

/** @type {ElMakerConfig<AP>} */
const features = {
    assignFeatures: {
        truthSourcer: {
            customData: {
                booleanAttributes: ['invisible'],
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
