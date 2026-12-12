//@ts-check

import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { buttonBase } from '../button-base/config.mjs';

/** @import { AP } from './types'; */
/** @import { AttrPatterns } from '../types/assign-gingerly/types' */

/**
 * IconButton's own property names.  The rest (disabled, href, type, loading,
 * ARIA, the ripple switches and the shadow DOM parts) come from button-base.
 * The ripple always starts in the middle (MUI's centerRipple), which the CSS
 * does on its own, so there are no pointer merges as in tm-button.
 * @type {{ [K in Exclude<keyof AP, keyof import('../button-base/types').BaseAllProps>]: K }}
 */
const props = {
    color: 'color',
    size: 'size',
    edge: 'edge',
};

/**
 * Single-word attributes are sources of truth, so setting the property also
 * updates the attribute that the CSS keys off.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.color]: 'color',
    [`_${props.color}`]: { mapsTo: props.color, sourceOfTruth: true, valIfNull: 'default' },
    [props.size]: 'size',
    [`_${props.size}`]: { mapsTo: props.size, sourceOfTruth: true, valIfNull: 'medium' },
    // No default: without it there's no negative margin (MUI's edge={false}).
    [props.edge]: 'edge',
    [`_${props.edge}`]: { mapsTo: props.edge, sourceOfTruth: true },
};

const features = buttonBase({
    propagate: [props.color, props.size, props.edge],
    withAttrs,
});

export function render() {
    return JSON.stringify(features, null, 4);
}

const __filename = fileURLToPath(import.meta.url);
const outputFile = __filename.replace(/\.mjs$/, '.json');
writeFileSync(outputFile, render(), 'utf8');
