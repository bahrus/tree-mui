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
    cols: 'cols',
    gap: 'gap',
    rowHeight: 'rowHeight',
    variant: 'variant',
};

/**
 * The layout is all CSS, keyed off the host's attributes (see root.html).
 * @type {Merges<AP>}
 */
const merges = [
    {
        // MUI's root is a <ul>.
        ifKeyIn: [props.variant],
        assign: {
            '?.role': 'list',
        }
    },
    {
        // The CSS reads the attributes, so a property set from script
        // goes to its attribute.  An unset value removes it.
        ifKeyIn: [props.cols, props.gap, props.rowHeight, props.variant],
        assign: {
            'cols :=': '?.cols',
            'gap :=': '?.gap',
            'row-height :=': '?.rowHeight',
            'variant :=': '?.variant',
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP>}
 */
const raConfig = {
    propagate: [props.cols, props.gap, props.rowHeight, props.variant],
    merges,
};

/**
 * Sources of truth, so setting an attribute updates the property (not
 * row-height: truth-sourcer can't reflect dashed names).  The defaults are
 * MUI's.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.cols]: 'cols',
    [`_${props.cols}`]: { mapsTo: props.cols, instanceOf: 'Number', sourceOfTruth: true, valIfNull: 2 },
    [props.gap]: 'gap',
    [`_${props.gap}`]: { mapsTo: props.gap, instanceOf: 'Number', sourceOfTruth: true, valIfNull: 4 },
    [props.rowHeight]: 'row-height',
    [`_${props.rowHeight}`]: { mapsTo: props.rowHeight, sourceOfTruth: true },
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'standard' },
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
