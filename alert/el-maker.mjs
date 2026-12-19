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
    severity: 'severity',
    variant: 'variant',
    color: 'color',
    closable: 'closable',
    closeText: 'closeText',
    clone: 'clone',
    closeBtn: 'closeBtn',
    actionEl: 'actionEl',
    actionSlot: 'actionSlot',
    action: 'action',
};

const elementRefs = [props.closeBtn, props.actionEl, props.actionSlot];

/** @type {Merges<AP>} */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: [props.clone],
        assign: {
            '?.closeBtn': '?.clone?.querySelector?..close',
            '?.actionEl': '?.clone?.querySelector?..action',
            '?.actionSlot': '?.clone?.querySelector?.[name=action]',
        }
    },
    {
        // An action already in the light DOM when the element upgrades.
        // Later changes come through the slotchange compact.
        ifAllOf: [props.actionSlot],
        assign: {
            '?.action': '?.actionSlot?.assignedElements',
        }
    },
    {
        // Without an action, and not closable, the action area takes no room
        // (MUI renders it only with an action or onClose).
        ifKeyIn: [props.action],
        ifAllOf: [props.actionEl],
        assign: {
            '?.actionEl?.classList?.toggle =*': [['filled', '!!?.action?.length']],
        }
    },
    {
        // MUI's onClose: the close button fires `close` at the host.  It
        // doesn't bubble past the host (so an enclosing <dialog onclose>
        // doesn't hear it), and the host's onclose attribute works, since
        // close is one of the global event handlers.  What closing means
        // (hidden, removed, a transition) is up to the page, as in MUI.
        ifAllOf: [props.closeBtn],
        assign: {
            '?.closeBtn +=': {
                on: 'click',
                get: {
                    key: 'close',
                    dispatch: { type: 'close', eventCtr: 'Event', bubbles: false, composed: true },
                },
            },
        }
    },
    {
        // MUI's closeText: the close button's accessible name and tooltip.
        ifKeyIn: [props.closeText],
        ifAllOf: [props.closeBtn],
        assign: {
            '?.closeBtn?.ariaLabel': '?.closeText',
            '?.closeBtn?.title': '?.closeText',
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP, 'slotchange'>}
 */
const raConfig = {
    propagate: [
        props.severity, props.variant, props.color, props.closable, props.closeText,
    ],
    weakRef: {
        properties: elementRefs,
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'assignedElements', 'toggle'],
    },
    compacts: {
        // Reads the slot ref from the view model, not `?.target` from the
        // event (see text-field).
        on_slotchange_of_actionSlot_assign: {
            '?.action': '?.actionSlot?.assignedElements',
        },
    },
    merges,
    // Defaults for the attributes that truth-sourcer reflects come from
    // `valIfNull` in withAttrs instead (see text-field).
    defaultPropVals: {
        closeText: 'Close',
    },
};

/**
 * Single-word attributes are sources of truth, so setting the property also
 * updates the attribute that the CSS keys off.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.severity]: 'severity',
    [`_${props.severity}`]: { mapsTo: props.severity, sourceOfTruth: true, valIfNull: 'success' },
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'standard' },
    // No default: without it the severity's colors apply.
    [props.color]: 'color',
    [`_${props.color}`]: { mapsTo: props.color, sourceOfTruth: true },
    [props.closable]: 'closable',
    [`_${props.closable}`]: { mapsTo: props.closable, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    // A dashed attribute: read when the element upgrades; later, set the property.
    [props.closeText]: 'close-text',
    [`_${props.closeText}`]: { mapsTo: props.closeText },
};

/** @type {ElMakerConfig<AP>} */
const features = {
    assignFeatures: {
        truthSourcer: {
            customData: {
                booleanAttributes: ['closable'],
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
const outputFile = __filename.replace(/\.mjs$/, '.json');
writeFileSync(outputFile, render(), 'utf8');
