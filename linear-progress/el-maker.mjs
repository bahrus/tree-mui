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
    variant: 'variant',
    value: 'value',
    valueBuffer: 'valueBuffer',
    min: 'min',
    max: 'max',
    color: 'color',
};

/**
 * The drawing is all CSS, keyed off the host's attributes (see root.html).
 * These rules only give the host its role and values, as MUI does on its
 * root.  So the page's own aria-label or aria-labelledby on the host name it,
 * with no forwarding.  As tm-circular-progress.
 * @type {Merges<AP>}
 */
const merges = [
    {
        ifKeyIn: [props.variant],
        assign: {
            '?.role': 'progressbar',
        }
    },
    {
        // The CSS reads the attributes, so a property set from script
        // goes to its attribute.  An unset value removes it.
        ifKeyIn: [props.variant, props.value, props.valueBuffer, props.min, props.max, props.color],
        assign: {
            'variant :=': '?.variant',
            'value :=': '?.value',
            'value-buffer :=': '?.valueBuffer',
            'min :=': '?.min',
            'max :=': '?.max',
            'color :=': '?.color',
        }
    },
    {
        // MUI sets these for determinate and buffer only.  null removes them.
        ifKeyIn: [props.variant, props.value, props.min, props.max],
        assign: {
            '?.ariaValueNow ?=': [['?.variant', '===', 'determinate'], '?.value', [['?.variant', '===', 'buffer'], '?.value', null]],
            '?.ariaValueMin ?=': [['?.variant', '===', 'determinate'], '?.min', [['?.variant', '===', 'buffer'], '?.min', null]],
            '?.ariaValueMax ?=': [['?.variant', '===', 'determinate'], '?.max', [['?.variant', '===', 'buffer'], '?.max', null]],
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP>}
 */
const raConfig = {
    propagate: [props.variant, props.value, props.valueBuffer, props.min, props.max, props.color],
    merges,
};

/**
 * Single-word attributes are sources of truth, so setting the property also
 * updates the attribute that the CSS reads (value-buffer only that way:
 * truth-sourcer can't reflect dashed names).  The defaults are MUI's.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'indeterminate' },
    [props.value]: 'value',
    [`_${props.value}`]: { mapsTo: props.value, instanceOf: 'Number', sourceOfTruth: true, valIfNull: 0 },
    [props.valueBuffer]: 'value-buffer',
    [`_${props.valueBuffer}`]: { mapsTo: props.valueBuffer, instanceOf: 'Number', sourceOfTruth: true },
    [props.min]: 'min',
    [`_${props.min}`]: { mapsTo: props.min, instanceOf: 'Number', sourceOfTruth: true, valIfNull: 0 },
    [props.max]: 'max',
    [`_${props.max}`]: { mapsTo: props.max, instanceOf: 'Number', sourceOfTruth: true, valIfNull: 100 },
    [props.color]: 'color',
    [`_${props.color}`]: { mapsTo: props.color, sourceOfTruth: true, valIfNull: 'primary' },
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
