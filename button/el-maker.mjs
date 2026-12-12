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
    color: 'color',
    size: 'size',
    disabled: 'disabled',
    disableElevation: 'disableElevation',
    disableRipple: 'disableRipple',
    disableFocusRipple: 'disableFocusRipple',
    fullWidth: 'fullWidth',
    href: 'href',
    target: 'target',
    rel: 'rel',
    download: 'download',
    type: 'type',
    loading: 'loading',
    loadingPosition: 'loadingPosition',
    formDisabled: 'formDisabled',
    inactive: 'inactive',
    isLink: 'isLink',
    clone: 'clone',
    buttonEl: 'buttonEl',
    linkEl: 'linkEl',
    contentEl: 'contentEl',
    startSlot: 'startSlot',
    endSlot: 'endSlot',
    startIcons: 'startIcons',
    endIcons: 'endIcons',
    rippleX: 'rippleX',
    rippleY: 'rippleY',
    clickEvent: 'clickEvent',
    activation: 'activation',
};

const elementRefs = [
    props.buttonEl, props.linkEl, props.contentEl, props.startSlot, props.endSlot,
];

/** @type {Merges<AP>} */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: [props.clone],
        assign: {
            '?.buttonEl': '?.clone?.querySelector?.button',
            '?.linkEl': '?.clone?.querySelector?.a',
            '?.contentEl': '?.clone?.querySelector?..content',
            '?.startSlot': '?.clone?.querySelector?.[name=start-icon]',
            '?.endSlot': '?.clone?.querySelector?.[name=end-icon]',
        }
    },
    {
        // Icons already in the light DOM when the element upgrades.
        // Later changes come through the slotchange compacts.
        ifAllOf: [props.contentEl],
        assign: {
            '?.startIcons': '?.startSlot?.assignedElements',
            '?.endIcons': '?.endSlot?.assignedElements',
        }
    },
    {
        ifKeyIn: [props.startIcons, props.endIcons],
        ifAllOf: [props.contentEl],
        assign: {
            '?.contentEl?.classList?.toggle =*': [
                ['has-start', '!!?.startIcons?.length'],
                ['has-end', '!!?.endIcons?.length'],
            ],
        }
    },
    {
        ifKeyIn: [props.href],
        assign: {
            '?.isLink': '!!?.href',
        }
    },
    {
        // MUI renders an <a> when there's an href.  Slots can't be in both, so
        // the content moves to whichever is shown.  (A ` ?=` condition doesn't
        // take the `!` marker, so this compares isLink instead of '!?.href'.)
        ifKeyIn: [props.isLink],
        ifAllOf: [props.contentEl],
        assign: {
            '?.linkEl?.append ?=': [['?.isLink', true], '?.contentEl'],
            '?.buttonEl?.append ?=': [['?.isLink', false], '?.contentEl'],
        }
    },
    {
        // Attributes, through ` :=`, so that an unset value removes them.
        ifKeyIn: [props.href, props.target, props.rel, props.download],
        ifAllOf: [props.linkEl],
        assign: {
            '?.linkEl?.href :=': '?.href',
            '?.linkEl?.target :=': '?.target',
            '?.linkEl?.rel :=': '?.rel',
            '?.linkEl?.download :=': '?.download',
        }
    },
    {
        // Loading disables the button, as in MUI.  So does a disabled <fieldset>.
        ifKeyIn: [props.disabled, props.formDisabled, props.loading],
        assign: {
            '?.inactive ?=': ['?.disabled', '||', '?.formDisabled', '||', '?.loading', '||', false],
        }
    },
    {
        // A link can't be disabled natively: take it out of the tab order and
        // mark it, as MUI does.  CSS stops the pointer.
        ifKeyIn: [props.inactive],
        ifAllOf: [props.buttonEl],
        assign: {
            '?.buttonEl?.disabled': '!!?.inactive',
            '?.linkEl?.ariaDisabled ?=': ['?.inactive', 'true', null],
            '?.linkEl?.tabIndex ?=': ['?.inactive', -1, 0],
        }
    },
    {
        // Where the ripple starts.  null (the keyboard) is the middle.
        ifKeyIn: [props.rippleX, props.rippleY],
        ifAllOf: [props.contentEl],
        assign: {
            '?.contentEl?.style?.setProperty =*': [
                ['--_x', '?.rippleX'],
                ['--_y', '?.rippleY'],
            ],
        }
    },
    {
        // The inner <button> can't submit the host's form (it's in the shadow
        // root, so it has no form owner).  After the click has been dispatched,
        // so that a click listener can still cancel it with preventDefault, as
        // on a native submit button.
        delay: 0,
        ifKeyIn: [props.clickEvent],
        ifAllOf: [props.clickEvent],
        assign: {
            '?.activation ?=': [['?.clickEvent?.defaultPrevented', false], '?.clickEvent'],
        }
    },
    {
        ifKeyIn: [props.activation],
        ifAllOf: [props.activation],
        assign: {
            '?.faceUp?.form?.requestSubmit| ?=': [['?.type', 'submit'], true],
            '?.faceUp?.form?.reset| ?=': [['?.type', 'reset'], true],
        }
    },
    {
        // Attributes with a dash, which truth-sourcer can't reflect.  The CSS keys off them.
        ifKeyIn: [props.fullWidth, props.disableElevation, props.disableRipple, props.disableFocusRipple],
        assign: {
            '?.toggleAttribute =*': [
                ['full-width', '!!?.fullWidth'],
                ['disable-elevation', '!!?.disableElevation'],
                ['disable-ripple', '!!?.disableRipple'],
                ['disable-focus-ripple', '!!?.disableFocusRipple'],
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
 * @type {RoundaboutOptions<AP, Actions, AP, 'slotchange' | 'pointerdown' | 'keydown' | 'click'>}
 */
const raConfig = {
    propagate: [
        props.variant, props.color, props.size, props.fullWidth, props.disableElevation,
        props.disableRipple, props.disableFocusRipple, props.href, props.target, props.rel,
        props.download, props.type, props.loading, props.loadingPosition, props.formDisabled,
    ],
    weakRef: {
        properties: elementRefs,
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'assignedElements', 'toggle', 'toggleAttribute', 'append', 'setProperty', 'requestSubmit', 'reset'],
    },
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
        on_click_of_buttonEl_assignFromEvent: {
            '?.clickEvent': '?.',
        },
    },
    merges,
    // Defaults for the attributes that truth-sourcer reflects (variant, color,
    // size) come from `valIfNull` in withAttrs instead (see text-field).
    defaultPropVals: {
        fullWidth: false,
        disableElevation: false,
        disableRipple: false,
        disableFocusRipple: false,
        // MUI's default, unlike a native <button>: a button in a form doesn't
        // submit it unless type is submit.
        type: 'button',
    },
};

/**
 * Single-word attributes are sources of truth, so setting the property also
 * updates the attribute that the CSS keys off.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'text' },
    [props.color]: 'color',
    [`_${props.color}`]: { mapsTo: props.color, sourceOfTruth: true, valIfNull: 'primary' },
    [props.size]: 'size',
    [`_${props.size}`]: { mapsTo: props.size, sourceOfTruth: true, valIfNull: 'medium' },
    [props.disabled]: 'disabled',
    [`_${props.disabled}`]: { mapsTo: props.disabled, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.loading]: 'loading',
    [`_${props.loading}`]: { mapsTo: props.loading, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.href]: 'href',
    [`_${props.href}`]: { mapsTo: props.href, sourceOfTruth: true },
    [props.fullWidth]: 'full-width',
    [`_${props.fullWidth}`]: { mapsTo: props.fullWidth, instanceOf: 'Boolean' },
    [props.disableElevation]: 'disable-elevation',
    [`_${props.disableElevation}`]: { mapsTo: props.disableElevation, instanceOf: 'Boolean' },
    [props.disableRipple]: 'disable-ripple',
    [`_${props.disableRipple}`]: { mapsTo: props.disableRipple, instanceOf: 'Boolean' },
    [props.disableFocusRipple]: 'disable-focus-ripple',
    [`_${props.disableFocusRipple}`]: { mapsTo: props.disableFocusRipple, instanceOf: 'Boolean' },
    [props.target]: 'target',
    [`_${props.target}`]: { mapsTo: props.target },
    [props.rel]: 'rel',
    [`_${props.rel}`]: { mapsTo: props.rel },
    [props.download]: 'download',
    [`_${props.download}`]: { mapsTo: props.download },
    [props.type]: 'type',
    [`_${props.type}`]: { mapsTo: props.type },
    [props.loadingPosition]: 'loading-position',
    [`_${props.loadingPosition}`]: { mapsTo: props.loadingPosition },
};

/** @type {ElMakerConfig<AP>} */
const features = {
    assignFeatures: {
        faceUp: {
            // Only for form association: the form to submit or reset, and a
            // disabled <fieldset> (host.formDisabled).  Not integrateWithRoundabout:
            // a button has no value of its own to put in the form data.
            customData: {},
        },
        truthSourcer: {
            customData: {
                booleanAttributes: ['disabled', 'loading'],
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
