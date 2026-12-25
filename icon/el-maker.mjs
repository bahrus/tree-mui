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
    baseClassName: 'baseClassName',
    color: 'color',
    fontSize: 'fontSize',
};

/**
 * The look is all CSS, keyed off the host's attributes (see root.html).
 * @type {Merges<AP>}
 */
const merges = [
    {
        // MUI's Icon root is aria-hidden, with the notranslate class: the
        // text is a ligature name ("star"), not words to read or translate.
        // A page's own aria-hidden (false, for a labelled icon) stays.
        ifKeyIn: [props.color],
        assign: {
            '?.ariaHidden ?=': ['!?.ariaHidden', 'true'],
            '?.translate': false,
        }
    },
    {
        // The CSS reads the attributes, so a property set from script
        // goes to its attribute.  An unset value removes it.
        ifKeyIn: [props.baseClassName, props.color, props.fontSize],
        assign: {
            'base-class-name :=': '?.baseClassName',
            'color :=': '?.color',
            'font-size :=': '?.fontSize',
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP>}
 */
const raConfig = {
    propagate: [props.baseClassName, props.color, props.fontSize],
    merges,
};

/**
 * Sources of truth, so setting an attribute updates the property.  The
 * defaults are MUI's.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.baseClassName]: 'base-class-name',
    [`_${props.baseClassName}`]: { mapsTo: props.baseClassName, sourceOfTruth: true },
    [props.color]: 'color',
    [`_${props.color}`]: { mapsTo: props.color, sourceOfTruth: true, valIfNull: 'inherit' },
    [props.fontSize]: 'font-size',
    [`_${props.fontSize}`]: { mapsTo: props.fontSize, sourceOfTruth: true },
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
