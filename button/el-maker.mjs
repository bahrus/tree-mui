//@ts-check

import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { buttonBase } from '../button-base/config.mjs';

/** @import { AP } from './types'; */
/** @import { Merges } from '../types/roundabout/types' */
/** @import { AttrPatterns } from '../types/assign-gingerly/types' */

/**
 * Button's own property names.  The rest (disabled, href, type, loading, ARIA,
 * the ripple switches and the shadow DOM parts) come from button-base.
 * @type {{ [K in Exclude<keyof AP, keyof import('../button-base/types').BaseAllProps>]: K }}
 */
const props = {
    variant: 'variant',
    color: 'color',
    size: 'size',
    disableElevation: 'disableElevation',
    fullWidth: 'fullWidth',
    loadingPosition: 'loadingPosition',
    startSlot: 'startSlot',
    endSlot: 'endSlot',
    startIcons: 'startIcons',
    endIcons: 'endIcons',
    rippleX: 'rippleX',
    rippleY: 'rippleY',
};

/** @type {Merges<AP>} */
const merges = [
    {
        ifAllOf: ['clone'],
        assign: {
            '?.startSlot': '?.clone?.querySelector?.[name=start-icon]',
            '?.endSlot': '?.clone?.querySelector?.[name=end-icon]',
        }
    },
    {
        // Icons already in the light DOM when the element upgrades.
        // Later changes come through the slotchange compacts.
        ifAllOf: ['contentEl', props.startSlot],
        assign: {
            '?.startIcons': '?.startSlot?.assignedElements',
            '?.endIcons': '?.endSlot?.assignedElements',
        }
    },
    {
        ifKeyIn: [props.startIcons, props.endIcons],
        ifAllOf: ['contentEl'],
        assign: {
            '?.contentEl?.classList?.toggle =*': [
                ['has-start', '!!?.startIcons?.length'],
                ['has-end', '!!?.endIcons?.length'],
            ],
        }
    },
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
        // Attributes with a dash, which truth-sourcer can't reflect.  The CSS keys off them.
        ifKeyIn: [props.fullWidth, props.disableElevation],
        assign: {
            '?.toggleAttribute =*': [
                ['full-width', '!!?.fullWidth'],
                ['disable-elevation', '!!?.disableElevation'],
            ],
        }
    },
    {
        ifKeyIn: [props.loadingPosition],
        assign: {
            'loading-position :=': '?.loadingPosition',
        }
    },
];

/**
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'text' },
    [props.color]: 'color',
    [`_${props.color}`]: { mapsTo: props.color, sourceOfTruth: true, valIfNull: 'primary' },
    [props.size]: 'size',
    [`_${props.size}`]: { mapsTo: props.size, sourceOfTruth: true, valIfNull: 'medium' },
    [props.fullWidth]: 'full-width',
    [`_${props.fullWidth}`]: { mapsTo: props.fullWidth, instanceOf: 'Boolean' },
    [props.disableElevation]: 'disable-elevation',
    [`_${props.disableElevation}`]: { mapsTo: props.disableElevation, instanceOf: 'Boolean' },
    [props.loadingPosition]: 'loading-position',
    [`_${props.loadingPosition}`]: { mapsTo: props.loadingPosition },
};

const features = buttonBase({
    propagate: [
        props.variant, props.color, props.size, props.fullWidth, props.disableElevation,
        props.loadingPosition,
    ],
    weakRefs: [props.startSlot, props.endSlot],
    withMethods: ['assignedElements', 'toggle', 'setProperty'],
    // These read the slot refs from the view model, not `?.target` from the
    // event (see text-field).  The pointer offsets are relative to the
    // button: its contents don't take pointer events.
    compacts: {
        on_slotchange_of_startSlot_assign: {
            '?.startIcons': '?.startSlot?.assignedElements',
        },
        on_slotchange_of_endSlot_assign: {
            '?.endIcons': '?.endSlot?.assignedElements',
        },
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
        fullWidth: false,
        disableElevation: false,
    },
});

export function render() {
    return JSON.stringify(features, null, 4);
}

const __filename = fileURLToPath(import.meta.url);
const outputFile = __filename.replace(/\.mjs$/, '.json');
writeFileSync(outputFile, render(), 'utf8');
