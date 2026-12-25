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
    open: 'open',
    anchor: 'anchor',
    variant: 'variant',
    hideBackdrop: 'hideBackdrop',
    'aria-label': 'aria-label',
    closeRequestedAt: 'closeRequestedAt',
    clone: 'clone',
    dialogEl: 'dialogEl',
    dockEl: 'dockEl',
    paperEl: 'paperEl',
};

const elementRefs = [props.dialogEl, props.dockEl, props.paperEl];

/** @type {Merges<AP>} */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: [props.clone],
        assign: {
            '?.dialogEl': '?.clone?.querySelector?..dialog',
            '?.dockEl': '?.clone?.querySelector?..dock',
            '?.paperEl': '?.clone?.querySelector?..paper',
        }
    },
    {
        // The paper goes in the dialog when temporary (MUI's Modal), and in
        // the dock otherwise.  So a docked drawer has no dialog role.
        ifKeyIn: [props.variant, props.paperEl],
        ifAllOf: [props.paperEl],
        assign: {
            '?.dialogEl?.append ?=': [['?.variant', '===', 'temporary'], '?.paperEl'],
            '?.dockEl?.append ?=': [['?.variant', '!==', 'temporary'], '?.paperEl'],
        }
    },
    {
        // Opens the dialog as a modal when temporary and open; closes it
        // otherwise.  (Both do nothing when it's already so.)  Its own closes
        // leave a mark in returnValue, so the close listener below can tell
        // them from the user's.
        ifKeyIn: [props.open, props.variant, props.paperEl],
        ifAllOf: [props.dialogEl],
        assign: {
            '?.dialogEl?.close ?=': [['?.variant', '!==', 'temporary'], 'tm-drawer', ['!?.open', 'tm-drawer']],
            '?.dialogEl?.returnValue ?=': ['?.open', [['?.variant', '===', 'temporary'], '']],
            '?.dialogEl?.showModal ?=': ['?.open', [['?.variant', '===', 'temporary'], true]],
        }
    },
    {
        // The user closed the dialog (Escape, a click outside): so the
        // drawer is closed.  Not for the drawer's own closes (marked in
        // returnValue), and not if it's open again by the time the event
        // comes: the close event is queued, and the page may reopen the
        // drawer first.  A listener, so it runs at once; a compact would run
        // later still.
        ifAllOf: [props.dialogEl],
        assign: {
            '?.dialogEl +=': {
                on: 'close',
                get: { key: 'closed' },
                // read from the dialog, assigned to the host
                fromLHS: {
                    '?.open ?=': ['!?.open', [['?.returnValue', '!==', 'tm-drawer'], false]],
                },
            },
        }
    },
    {
        // Invoker commands, so a plain button opens it with no script:
        // <button commandfor=nav command=--open>.  --open, --close, --toggle.
        // The browser fires command at the drawer; $0 is the drawer.
        ifAllOf: [props.dialogEl],
        assign: {
            '?. +=': {
                on: 'command',
                get: { key: 'command' },
                fromEvent: {
                    '?.open ?=': [
                        ['?.command', '===', '--open'], true,
                        [['?.command', '===', '--close'], false,
                            [['?.command', '===', '--toggle'], '!$0?.open']],
                    ],
                },
            },
        }
    },
    {
        // Dashed attribute, which truth-sourcer can't reflect.  The CSS keys off it.
        ifKeyIn: [props.hideBackdrop],
        assign: {
            '?.toggleAttribute =*': [['hide-backdrop', '!!?.hideBackdrop']],
        }
    },
    {
        // The dialog is what has the role, so the name goes there.  A docked
        // drawer has no role to name, so it keeps none.
        ifKeyIn: [props['aria-label']],
        ifAllOf: [props.dialogEl],
        assign: {
            '?.dialogEl?.aria-label :=': '?.aria-label',
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP, 'cancel'>}
 */
const raConfig = {
    propagate: [
        props.open, props.anchor, props.variant, props.hideBackdrop, props['aria-label'],
        props.closeRequestedAt,
    ],
    weakRef: {
        properties: elementRefs,
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'append', 'showModal', 'close', 'toggleAttribute'],
    },
    compacts: {
        // MUI's onClose: the user asked to close it (Escape, a click outside).
        on_cancel_of_dialogEl_assignFromEvent: {
            '?.closeRequestedAt': '?.timeStamp',
        },
        when_closeRequestedAt_changes_dispatch: 'close',
    },
    merges,
    defaultPropVals: {
        hideBackdrop: false,
    },
};

/**
 * Single-word attributes are sources of truth, so setting the property also
 * updates the attribute that the CSS keys off.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.open]: 'open',
    [`_${props.open}`]: { mapsTo: props.open, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.anchor]: 'anchor',
    [`_${props.anchor}`]: { mapsTo: props.anchor, sourceOfTruth: true, valIfNull: 'left' },
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'temporary' },
    [props.hideBackdrop]: 'hide-backdrop',
    [`_${props.hideBackdrop}`]: { mapsTo: props.hideBackdrop, instanceOf: 'Boolean' },
    [props['aria-label']]: 'aria-label',
    [`_${props['aria-label']}`]: { mapsTo: props['aria-label'], sourceOfTruth: true },
};

/** @type {ElMakerConfig<AP>} */
const features = {
    assignFeatures: {
        truthSourcer: {
            customData: {
                booleanAttributes: ['open'],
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
