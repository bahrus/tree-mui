//@ts-check

import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';

/** @import { AP, Actions } from './types'; */
/** @import { RoundaboutOptions } from '../types/roundabout/types' */
/** @import { ElMakerConfig } from '../types/el-maker/types' */
/** @import { AttrPatterns } from '../types/assign-gingerly/types' */

/**
 * Centralizes property names so a rename is a one-place change.
 * @type {{ [K in keyof AP]: K }}
 */
const props = {
    open: 'open',
    invisible: 'invisible',
};

/**
 * Everything is CSS keyed off the host's attributes: no shadow DOM parts to
 * update, so no element refs and no merges.  The config only gives the
 * properties and keeps them in step with the attributes.
 * @type {RoundaboutOptions<AP, Actions, AP>}
 */
const raConfig = {
    propagate: [props.open, props.invisible],
};

/**
 * Both are sources of truth, so setting the property also updates the
 * attribute that the CSS keys off.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.open]: 'open',
    [`_${props.open}`]: { mapsTo: props.open, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.invisible]: 'invisible',
    [`_${props.invisible}`]: { mapsTo: props.invisible, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
};

/** @type {ElMakerConfig<AP>} */
const features = {
    assignFeatures: {
        truthSourcer: {
            customData: {
                booleanAttributes: ['open', 'invisible'],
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
