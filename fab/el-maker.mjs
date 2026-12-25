//@ts-check

import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { buttonBase } from '../button-base/config.mjs';

/** @import { AP } from './types'; */
/** @import { Merges } from '../types/roundabout/types' */
/** @import { AttrPatterns } from '../types/assign-gingerly/types' */

/**
 * Fab's own property names.  The rest (disabled, href, type, loading, ARIA,
 * the ripple switches and the shadow DOM parts) come from button-base.
 * @type {{ [K in Exclude<keyof AP, keyof import('../button-base/types').BaseAllProps>]: K }}
 */
const props = {
    variant: 'variant',
    color: 'color',
    size: 'size',
    rippleX: 'rippleX',
    rippleY: 'rippleY',
};

/** @type {Merges<AP>} */
const merges = [
    {
        // Where the ripple starts.  null (the keyboard) is the middle.
        ifKeyIn: [props.rippleX, props.rippleY],
        ifAllOf: ['contentEl'],
        assign: {
            '?.contentEl?.style?.setProperty =*': [
                ['--_x', '?.rippleX'],
                ['--_y', '?.rippleY'],
            ],
        }
    },
];

/**
 * Single-word attributes are sources of truth, so setting the property also
 * updates the attribute that the CSS keys off.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'circular' },
    [props.color]: 'color',
    [`_${props.color}`]: { mapsTo: props.color, sourceOfTruth: true, valIfNull: 'default' },
    // MUI's default is large (56px).
    [props.size]: 'size',
    [`_${props.size}`]: { mapsTo: props.size, sourceOfTruth: true, valIfNull: 'large' },
};

const features = buttonBase({
    propagate: [props.variant, props.color, props.size],
    withMethods: ['setProperty'],
    // The pointer offsets are relative to the button: its contents don't
    // take pointer events.  As in tm-button.
    compacts: {
        on_pointerdown_of_buttonEl_assignFromEvent: {
            '?.rippleX': '?.offsetX',
            '?.rippleY': '?.offsetY',
        },
        on_pointerdown_of_linkEl_assignFromEvent: {
            '?.rippleX': '?.offsetX',
            '?.rippleY': '?.offsetY',
        },
        on_keydown_of_buttonEl_assign: {
            '?.rippleX': null,
            '?.rippleY': null,
        },
        on_keydown_of_linkEl_assign: {
            '?.rippleX': null,
            '?.rippleY': null,
        },
    },
    merges,
    withAttrs,
});

export function render() {
    return JSON.stringify(features, null, 4);
}

const __filename = fileURLToPath(import.meta.url);
const outputFile = __filename.replace(/\.mjs$/, '.json');
writeFileSync(outputFile, render(), 'utf8');
