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
    color: 'color',
    elevation: 'elevation',
    variant: 'variant',
    disableGutters: 'disableGutters',
};

/**
 * Everything else is CSS keyed off the host's attributes: no shadow DOM
 * parts to update, so no element refs.
 * @type {Merges<AP>}
 */
const merges = [
    {
        // A dashed attribute, which truth-sourcer can't reflect.  The CSS keys off it.
        ifKeyIn: [props.disableGutters],
        assign: {
            '?.toggleAttribute =*': [['disable-gutters', '!!?.disableGutters']],
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP>}
 */
const raConfig = {
    propagate: [
        props.position, props.color, props.elevation, props.variant, props.disableGutters,
    ],
    assignOptions: {
        withMethods: ['toggleAttribute'],
    },
    merges,
    // Defaults for the attributes that truth-sourcer reflects come from
    // `valIfNull` in withAttrs instead (see text-field).
    defaultPropVals: {
        disableGutters: false,
    },
};

/**
 * Single-word attributes are sources of truth, so setting the property also
 * updates the attribute that the CSS keys off.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.position]: 'position',
    [`_${props.position}`]: { mapsTo: props.position, sourceOfTruth: true, valIfNull: 'fixed' },
    [props.color]: 'color',
    [`_${props.color}`]: { mapsTo: props.color, sourceOfTruth: true, valIfNull: 'primary' },
    [props.elevation]: 'elevation',
    [`_${props.elevation}`]: { mapsTo: props.elevation, instanceOf: 'Number', sourceOfTruth: true, valIfNull: 4 },
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'regular' },
    [props.disableGutters]: 'disable-gutters',
    [`_${props.disableGutters}`]: { mapsTo: props.disableGutters, instanceOf: 'Boolean' },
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
const outputFile = __filename.replace(/\.mjs$/, '.json');
writeFileSync(outputFile, render(), 'utf8');
