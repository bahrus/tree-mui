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
    min: 'min',
    max: 'max',
    size: 'size',
    thickness: 'thickness',
    color: 'color',
    disableShrink: 'disableShrink',
    enableTrackSlot: 'enableTrackSlot',
};

/**
 * The drawing is all CSS, keyed off the host's attributes (see root.html).
 * These rules only give the host its role and values, as MUI does on its
 * root.  So the page's own aria-label or aria-labelledby on the host name it,
 * with no forwarding.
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
        ifKeyIn: [props.variant, props.value, props.min, props.max, props.size, props.thickness, props.color],
        assign: {
            'variant :=': '?.variant',
            'value :=': '?.value',
            'min :=': '?.min',
            'max :=': '?.max',
            'size :=': '?.size',
            'thickness :=': '?.thickness',
            'color :=': '?.color',
        }
    },
    {
        // MUI sets these only when determinate.  null removes them.
        ifKeyIn: [props.variant, props.value, props.min, props.max],
        assign: {
            '?.ariaValueNow ?=': [['?.variant', '===', 'determinate'], '?.value', null],
            '?.ariaValueMin ?=': [['?.variant', '===', 'determinate'], '?.min', null],
            '?.ariaValueMax ?=': [['?.variant', '===', 'determinate'], '?.max', null],
        }
    },
    {
        // Dashed attributes, which truth-sourcer can't reflect.  The CSS keys off them.
        ifKeyIn: [props.disableShrink, props.enableTrackSlot],
        assign: {
            '?.toggleAttribute =*': [
                ['disable-shrink', '!!?.disableShrink'],
                ['enable-track-slot', '!!?.enableTrackSlot'],
            ],
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP>}
 */
const raConfig = {
    propagate: [
        props.variant, props.value, props.min, props.max, props.size, props.thickness,
        props.color, props.disableShrink, props.enableTrackSlot,
    ],
    assignOptions: {
        withMethods: ['toggleAttribute'],
    },
    merges,
    defaultPropVals: {
        disableShrink: false,
        enableTrackSlot: false,
    },
};

/**
 * Single-word attributes are sources of truth, so setting the property also
 * updates the attribute that the CSS reads.  size and thickness have no
 * default here: the CSS has them (40px, 3.6).
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'indeterminate' },
    [props.value]: 'value',
    [`_${props.value}`]: { mapsTo: props.value, instanceOf: 'Number', sourceOfTruth: true, valIfNull: 0 },
    [props.min]: 'min',
    [`_${props.min}`]: { mapsTo: props.min, instanceOf: 'Number', sourceOfTruth: true, valIfNull: 0 },
    [props.max]: 'max',
    [`_${props.max}`]: { mapsTo: props.max, instanceOf: 'Number', sourceOfTruth: true, valIfNull: 100 },
    [props.size]: 'size',
    [`_${props.size}`]: { mapsTo: props.size, sourceOfTruth: true },
    [props.thickness]: 'thickness',
    [`_${props.thickness}`]: { mapsTo: props.thickness, instanceOf: 'Number', sourceOfTruth: true },
    [props.color]: 'color',
    [`_${props.color}`]: { mapsTo: props.color, sourceOfTruth: true, valIfNull: 'primary' },
    [props.disableShrink]: 'disable-shrink',
    [`_${props.disableShrink}`]: { mapsTo: props.disableShrink, instanceOf: 'Boolean' },
    [props.enableTrackSlot]: 'enable-track-slot',
    [`_${props.enableTrackSlot}`]: { mapsTo: props.enableTrackSlot, instanceOf: 'Boolean' },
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
