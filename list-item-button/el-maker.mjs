//@ts-check

import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { buttonBase } from '../button-base/config.mjs';

/** @import { AP } from './types'; */
/** @import { Merges } from '../types/roundabout/types' */
/** @import { AttrPatterns } from '../types/assign-gingerly/types' */

/**
 * ListItemButton's own property names.  The rest (disabled, href, ARIA, the
 * ripple switches and the shadow DOM parts) come from button-base.
 * @type {{ [K in Exclude<keyof AP, keyof import('../button-base/types').BaseAllProps>]: K }}
 */
const props = {
    selected: 'selected',
    dense: 'dense',
    divider: 'divider',
    disableGutters: 'disableGutters',
    alignItems: 'alignItems',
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
    {
        // Dashed attributes, which truth-sourcer can't reflect.  The CSS keys off them.
        ifKeyIn: [props.disableGutters, props.alignItems],
        assign: {
            '?.toggleAttribute =*': [['disable-gutters', '!!?.disableGutters']],
            'align-items :=': '?.alignItems',
        }
    },
];

/**
 * Single-word attributes are sources of truth, so setting the property also
 * updates the attribute that the CSS keys off.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.selected]: 'selected',
    [`_${props.selected}`]: { mapsTo: props.selected, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.dense]: 'dense',
    [`_${props.dense}`]: { mapsTo: props.dense, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.divider]: 'divider',
    [`_${props.divider}`]: { mapsTo: props.divider, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.disableGutters]: 'disable-gutters',
    [`_${props.disableGutters}`]: { mapsTo: props.disableGutters, instanceOf: 'Boolean' },
    [props.alignItems]: 'align-items',
    [`_${props.alignItems}`]: { mapsTo: props.alignItems },
};

const features = buttonBase({
    propagate: [props.selected, props.dense, props.divider, props.disableGutters, props.alignItems],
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
    defaultPropVals: {
        disableGutters: false,
    },
});
// selected, dense and divider are boolean attributes too.
features.assignFeatures.truthSourcer.customData.booleanAttributes.push(props.selected, props.dense, props.divider);

export function render() {
    return JSON.stringify(features, null, 4);
}

const __filename = fileURLToPath(import.meta.url);
writeFileSync(__filename.replace(/\.mjs$/, '.json'), render(), 'utf8');
