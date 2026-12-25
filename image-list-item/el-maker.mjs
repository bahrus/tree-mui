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
    rows: 'rows',
};

/**
 * The layout is all CSS, keyed off the host's attributes (see root.html).
 * @type {Merges<AP>}
 */
const merges = [
    {
        // MUI's root is an <li>.
        ifKeyIn: [props.cols],
        assign: {
            '?.role': 'listitem',
        }
    },
    {
        // The CSS reads the attributes, so a property set from script
        // goes to its attribute.
        ifKeyIn: [props.cols, props.rows],
        assign: {
            'cols :=': '?.cols',
            'rows :=': '?.rows',
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP>}
 */
const raConfig = {
    propagate: [props.cols, props.rows],
    merges,
};

/**
 * Sources of truth, so setting an attribute updates the property.  The
 * defaults are MUI's.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.cols]: 'cols',
    [`_${props.cols}`]: { mapsTo: props.cols, instanceOf: 'Number', sourceOfTruth: true, valIfNull: 1 },
    [props.rows]: 'rows',
    [`_${props.rows}`]: { mapsTo: props.rows, instanceOf: 'Number', sourceOfTruth: true, valIfNull: 1 },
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
