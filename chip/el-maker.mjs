//@ts-check

import { writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';

/** @import { AP, Actions } from './types'; */
/** @import { RoundaboutOptions, Merges } from '../types/roundabout/types' */
/** @import { ElMakerConfig } from '../types/el-maker/types' */
/** @import { AttrPatterns } from '../types/assign-gingerly/types' */

/**
 * Centralizes property names so a rename is a one-place change.
 * @type {{ [K in keyof AP]: K }}
 */
export const props = {
    label: 'label',
    variant: 'variant',
    color: 'color',
    size: 'size',
    clickable: 'clickable',
    deletable: 'deletable',
    deleteLabel: 'deleteLabel',
    disabled: 'disabled',
    href: 'href',
    target: 'target',
    rel: 'rel',
    'aria-label': 'aria-label',
    deleteRequestedAt: 'deleteRequestedAt',
    clone: 'clone',
    rootEl: 'rootEl',
    contentEl: 'contentEl',
    staticEl: 'staticEl',
    buttonEl: 'buttonEl',
    linkEl: 'linkEl',
    labelTextEl: 'labelTextEl',
    deleteWordEl: 'deleteWordEl',
    deleteEl: 'deleteEl',
};

const elementRefs = [
    props.rootEl, props.contentEl, props.staticEl, props.buttonEl, props.linkEl,
    props.labelTextEl, props.deleteWordEl, props.deleteEl,
];

/** @type {Merges<AP>} */
export const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: [props.clone],
        assign: {
            '?.rootEl': '?.clone?.querySelector?..root',
            '?.contentEl': '?.clone?.querySelector?..content',
            '?.staticEl': '?.clone?.querySelector?..main.static',
            '?.buttonEl': '?.clone?.querySelector?..main.button',
            '?.linkEl': '?.clone?.querySelector?..main.link',
            '?.labelTextEl': '?.clone?.querySelector?..label-text',
            '?.deleteWordEl': '?.clone?.querySelector?..delete-word',
            '?.deleteEl': '?.clone?.querySelector?..delete',
        }
    },
    {
        // The content goes to the container that matches: a link with an
        // href (MUI: component="a", which is clickable too), a button when
        // clickable, a plain <span> otherwise.  The CSS hides the empty ones.
        ifKeyIn: [props.href, props.clickable],
        ifAllOf: [props.contentEl],
        assign: {
            '?.linkEl?.append ?=': ['?.href', '?.contentEl'],
            '?.buttonEl?.append ?=': ['!?.href', ['?.clickable', '?.contentEl']],
            '?.staticEl?.append ?=': ['!?.href', ['!?.clickable', '?.contentEl']],
        }
    },
    {
        // Attributes, through ` :=`, so that an unset value removes them.
        ifKeyIn: [props.href, props.target, props.rel],
        ifAllOf: [props.linkEl],
        assign: {
            '?.linkEl?.href :=': '?.href',
            '?.linkEl?.target :=': '?.target',
            '?.linkEl?.rel :=': '?.rel',
        }
    },
    {
        // A disabled link can't be disabled natively: it leaves the tab
        // order and says so.  (The CSS also turns off the pointer.)
        ifKeyIn: [props.disabled],
        ifAllOf: [props.buttonEl],
        assign: {
            '?.buttonEl?.disabled': '!!?.disabled',
            '?.deleteEl?.disabled': '!!?.disabled',
            '?.linkEl?.ariaDisabled ?=': ['?.disabled', 'true', null],
            '?.linkEl?.tabIndex ?=': ['?.disabled', -1, 0],
        }
    },
    {
        // The host isn't what gets focus, so an aria-label on it would name
        // nothing: it goes to the button or link (whichever is shown).  A
        // static chip has no role to name, so it keeps none.
        ifKeyIn: [props['aria-label']],
        ifAllOf: [props.buttonEl],
        assign: {
            '?.buttonEl?.aria-label :=': '?.aria-label',
            '?.linkEl?.aria-label :=': '?.aria-label',
        }
    },
    {
        ifKeyIn: [props.label],
        ifAllOf: [props.labelTextEl],
        assign: {
            '?.labelTextEl?.textContent': '?.label',
        }
    },
    {
        // The delete button's name: this word, then the label ("Delete Chip").
        ifKeyIn: [props.deleteLabel],
        ifAllOf: [props.deleteWordEl],
        assign: {
            '?.deleteWordEl?.textContent': '?.deleteLabel',
        }
    },
    {
        // MUI: clicking the delete icon doesn't click the chip.
        ifAllOf: [props.deleteEl],
        assign: {
            '?.deleteEl +=': {
                on: 'click',
                get: { key: 'delete', stopPropagation: true },
            },
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP, 'click' | 'keydown'>}
 */
export const raConfig = {
    propagate: [
        props.label, props.variant, props.color, props.size, props.clickable, props.deletable,
        props.deleteLabel, props.disabled, props.href, props.target, props.rel, props['aria-label'],
        props.deleteRequestedAt,
    ],
    weakRef: {
        properties: elementRefs,
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'append'],
    },
    compacts: {
        // MUI's onDelete: the delete button, or Backspace or Delete on the
        // focused chip.  Each sets the time of the request, which fires
        // `delete` at the host (on `ondelete`-style listeners: it doesn't
        // bubble).  $0 is the element; the rest is read from the event.
        on_click_of_deleteEl_assignFromEvent: {
            '?.deleteRequestedAt': '?.timeStamp',
        },
        on_keydown_of_rootEl_assignFromEvent: {
            '?.deleteRequestedAt ?=': ['$0?.deletable',
                [['?.key', '===', 'Backspace'], '?.timeStamp',
                    [['?.key', '===', 'Delete'], '?.timeStamp']]],
        },
        when_deleteRequestedAt_changes_dispatch: 'delete',
    },
    merges,
    defaultPropVals: {
        label: '',
        deleteLabel: 'Delete',
    },
};

/** @type {AttrPatterns<AP>} */
export const withAttrs = {
    [props.label]: 'label',
    [`_${props.label}`]: { mapsTo: props.label },
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'filled' },
    [props.color]: 'color',
    [`_${props.color}`]: { mapsTo: props.color, sourceOfTruth: true, valIfNull: 'default' },
    [props.size]: 'size',
    [`_${props.size}`]: { mapsTo: props.size, sourceOfTruth: true, valIfNull: 'medium' },
    [props.clickable]: 'clickable',
    [`_${props.clickable}`]: { mapsTo: props.clickable, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.deletable]: 'deletable',
    [`_${props.deletable}`]: { mapsTo: props.deletable, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.disabled]: 'disabled',
    [`_${props.disabled}`]: { mapsTo: props.disabled, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.deleteLabel]: 'delete-label',
    [`_${props.deleteLabel}`]: { mapsTo: props.deleteLabel },
    [props.href]: 'href',
    [`_${props.href}`]: { mapsTo: props.href, sourceOfTruth: true },
    [props.target]: 'target',
    [`_${props.target}`]: { mapsTo: props.target, sourceOfTruth: true },
    [props.rel]: 'rel',
    [`_${props.rel}`]: { mapsTo: props.rel, sourceOfTruth: true },
    [props['aria-label']]: 'aria-label',
    [`_${props['aria-label']}`]: { mapsTo: props['aria-label'], sourceOfTruth: true },
};

/** @type {ElMakerConfig<AP>} */
export const features = {
    assignFeatures: {
        truthSourcer: {
            customData: {
                booleanAttributes: ['clickable', 'deletable', 'disabled'],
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
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    writeFileSync(__filename.replace(/\.mjs$/, '.json'), render(), 'utf8');
}
