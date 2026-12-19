//@ts-check

/**
 * tm-autocomplete is tm-text-field plus a list of options: text-field's
 * config, with the additions below.  `npm run build-autocomplete` also writes
 * root.html from text-field's (see template.mjs).
 */

import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { features as textFieldFeatures } from '../text-field/el-maker.mjs';
import './template.mjs';

/** @import { AP, Actions } from './types'; */
/** @import { RoundaboutOptions, Merges } from '../types/roundabout/types' */
/** @import { ElMakerConfig } from '../types/el-maker/types' */
/** @import { AttrPatterns } from '../types/assign-gingerly/types' */

/**
 * Autocomplete's own property names.  The rest come from text-field.
 * @type {{ [K in Exclude<keyof AP, keyof import('../text-field/types').AP>]: K }}
 */
const props = {
    options: 'options',
    datalistEl: 'datalistEl',
    optionTemplate: 'optionTemplate',
    clearBtn: 'clearBtn',
    popupBtn: 'popupBtn',
    clearText: 'clearText',
    openText: 'openText',
};

/** @type {Merges<AP>} */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: ['clone'],
        assign: {
            '?.datalistEl': '?.clone?.querySelector?.datalist',
            '?.optionTemplate': '?.clone?.querySelector?..option-template',
            '?.clearBtn': '?.clone?.querySelector?..clear',
            '?.popupBtn': '?.clone?.querySelector?..popup',
        }
    },
    {
        // MUI's options: strings, or objects with a label (MUI's default
        // getOptionLabel).  One <option> each, in the input's <datalist>,
        // which gives the suggestions popup, its filtering and its keyboard.
        ifKeyIn: [props.options, props.datalistEl],
        ifAllOf: [props.datalistEl, props.optionTemplate],
        assign: {
            '?.datalistEl =>': {
                do: 'builtIns.manageTemplateList',
                get: {
                    forEach: '?.options',
                    instantiate: '?.optionTemplate',
                    forget: true,
                },
                fromEachItem: {
                    toClone: {
                        '?.value ?=': ['?.label', '?.label', '?.'],
                    },
                },
            },
        }
    },
    {
        // MUI's clearText and openText: the indicators' names and tooltips.
        ifKeyIn: [props.clearText, props.openText],
        ifAllOf: [props.clearBtn],
        assign: {
            '?.clearBtn?.ariaLabel': '?.clearText',
            '?.clearBtn?.title': '?.clearText',
            '?.popupBtn?.ariaLabel': '?.openText',
            '?.popupBtn?.title': '?.openText',
        }
    },
];

/** @type {Partial<RoundaboutOptions<AP, Actions, AP, 'click'>>} */
const ra = {
    propagate: [props.options, props.clearText, props.openText],
    weakRef: [props.datalistEl, props.optionTemplate, props.clearBtn, props.popupBtn],
    withMethods: ['showPicker'],
    compacts: {
        // The clear indicator empties the value and keeps the focus in the input.
        on_click_of_clearBtn_assign: {
            '?.value': '',
            '?.inputEl?.focus|': true,
        },
        // The popup indicator opens the browser's suggestions (a click is the
        // user activation that showPicker needs).
        on_click_of_popupBtn_assign: {
            '?.inputEl?.focus|': true,
            '?.inputEl?.showPicker|': true,
        },
    },
    defaultPropVals: {
        options: [],
        clearText: 'Clear',
        openText: 'Open',
        // The browser's autofill would mix its own entries into the suggestions.
        autoComplete: 'off',
    },
};

/** @type {AttrPatterns<AP>} */
const withAttrs = {
    [props.options]: 'options',
    [`_${props.options}`]: { mapsTo: props.options, instanceOf: 'Array' },
    [props.clearText]: 'clear-text',
    [`_${props.clearText}`]: { mapsTo: props.clearText },
    [props.openText]: 'open-text',
    [`_${props.openText}`]: { mapsTo: props.openText },
};

/** text-field's features, extended.  A copy, so text-field's stay as they are. */
const features = structuredClone(textFieldFeatures);
const roundabout = features.assignFeatures.roundabout;
const raConfig = roundabout.customData.raConfig;
raConfig.propagate = [...raConfig.propagate, ...ra.propagate];
raConfig.weakRef.properties = [...raConfig.weakRef.properties, ...ra.weakRef];
raConfig.assignOptions.withMethods = [...raConfig.assignOptions.withMethods, ...ra.withMethods];
raConfig.compacts = { ...raConfig.compacts, ...ra.compacts };
raConfig.merges = [...raConfig.merges, ...merges];
raConfig.defaultPropVals = { ...raConfig.defaultPropVals, ...ra.defaultPropVals };
roundabout.withAttrs = { ...roundabout.withAttrs, ...withAttrs };

export function render() {
    return JSON.stringify(features, null, 4);
}

const __filename = fileURLToPath(import.meta.url);
writeFileSync(__filename.replace(/\.mjs$/, '.json'), render(), 'utf8');
