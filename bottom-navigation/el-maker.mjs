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
    actions: 'actions',
    value: 'value',
    showLabels: 'showLabels',
    clone: 'clone',
    formEl: 'formEl',
    actionTemplate: 'actionTemplate',
    radioList: 'radioList',
    pickCount: 'pickCount',
};

const elementRefs = [props.formEl, props.actionTemplate];

/** @type {Merges<AP>} */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: [props.clone],
        assign: {
            '?.formEl': '?.clone?.querySelector?..form',
            '?.actionTemplate': '?.clone?.querySelector?..action-template',
        }
    },
    {
        // One action per item: its radio's value, the slot for its icon (the
        // child with slot=value), and its label.
        ifKeyIn: [props.actions, props.formEl],
        ifAllOf: [props.formEl, props.actionTemplate],
        assign: {
            '?.formEl =>': {
                do: 'builtIns.manageTemplateList',
                get: {
                    forEach: '?.actions',
                    instantiate: '?.actionTemplate',
                    forget: true,
                },
                fromEachItem: {
                    toClone: {
                        '?.querySelector?..radio?.value': '?.value',
                        '?.querySelector?.slot?.name': '?.value',
                        '?.querySelector?..label?.textContent': '?.label',
                    },
                    withOptions: { withMethods: ['querySelector'] },
                    get: { key: '?.value' },
                },
            },
        }
    },
    {
        // Select the action whose value matches: setting a RadioNodeList's
        // value checks the radio with that value.
        ifKeyIn: [props.value, props.actions, props.radioList],
        ifAllOf: [props.radioList],
        assign: {
            '?.radioList?.value': '?.value',
        }
    },
    {
        // A dashed attribute, which truth-sourcer can't reflect.  The CSS keys off it.
        ifKeyIn: [props.showLabels],
        assign: {
            '?.toggleAttribute =*': [['show-labels', '!!?.showLabels']],
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP, 'input' | 'slotchange'>}
 */
const raConfig = {
    propagate: [props.actions, props.value, props.showLabels],
    weakRef: {
        properties: elementRefs,
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'toggleAttribute', 'namedItem'],
    },
    compacts: {
        // A pick (click, tap or keyboard) sets value, then counts the pick.
        // One assignment, in order, so value is set before the count changes.
        on_input_of_formEl_assign: {
            '?.value': '?.radioList?.value',
            '?.pickCount +=': 1,
        },
        // MUI's onChange: a change event at the host, after value is set, and
        // only for the user's picks (setting value doesn't fire it).  Keyed
        // off the count, so picking the same action again after value was
        // set in code still fires it.
        when_pickCount_changes_dispatch: 'change',
        // The list renders asynchronously (its handler is fire-and-forget), so
        // nothing in the config runs after it.  Each new action's slot then
        // gets its icon, and slotchange (which bubbles) says the radios are in.
        // Capture them as a live RadioNodeList, and check the one for value.
        // namedItem, not elements.nav: before the radios exist, a plain path
        // would create an object there.
        on_slotchange_of_formEl_assign: {
            '?.radioList': '?.formEl?.elements?.namedItem?.nav',
            '?.radioList?.value': '?.value',
        },
    },
    merges,
    defaultPropVals: {
        actions: [],
        showLabels: false,
    },
};

/** @type {AttrPatterns<AP>} */
const withAttrs = {
    [props.actions]: 'actions',
    [`_${props.actions}`]: { mapsTo: props.actions, instanceOf: 'Array' },
    [props.value]: 'value',
    [`_${props.value}`]: { mapsTo: props.value, sourceOfTruth: true },
    [props.showLabels]: 'show-labels',
    [`_${props.showLabels}`]: { mapsTo: props.showLabels, instanceOf: 'Boolean' },
};

/** @type {ElMakerConfig<AP>} */
const features = {
    assignFeatures: {
        truthSourcer: {},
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
