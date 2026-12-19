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
    expanded: 'expanded',
    disabled: 'disabled',
    disableGutters: 'disableGutters',
    square: 'square',
    variant: 'variant',
    clone: 'clone',
    detailsEl: 'detailsEl',
    summaryEl: 'summaryEl',
    actionsEl: 'actionsEl',
    actionsSlot: 'actionsSlot',
    actions: 'actions',
    toggleEvent: 'toggleEvent',
};

const elementRefs = [props.detailsEl, props.summaryEl, props.actionsEl, props.actionsSlot];

/** @type {Merges<AP>} */
const merges = [
    {
        // Capture the parts of the shadow DOM that the rules below update.
        ifAllOf: [props.clone],
        assign: {
            '?.detailsEl': '?.clone?.querySelector?.details',
            '?.summaryEl': '?.clone?.querySelector?.summary',
            '?.actionsEl': '?.clone?.querySelector?..actions',
            '?.actionsSlot': '?.clone?.querySelector?.[name=actions]',
        }
    },
    {
        // Actions already in the light DOM when the element upgrades.
        // Later changes come through the slotchange compact.
        ifAllOf: [props.actionsSlot],
        assign: {
            '?.actions': '?.actionsSlot?.assignedElements',
        }
    },
    {
        // An empty actions bar takes no room (MUI only renders AccordionActions if given).
        ifKeyIn: [props.actions],
        ifAllOf: [props.actionsEl],
        assign: {
            '?.actionsEl?.classList?.toggle =*': [['filled', '!!?.actions?.length']],
        }
    },
    {
        // The <details> opened or closed itself (the summary, or the page's
        // find): expanded follows, unless disabled.  A disabled summary can't
        // be clicked or tabbed to, but assistive technology can still activate
        // it; then expanded stays, and the next merge closes it again.
        ifKeyIn: [props.toggleEvent],
        ifAllOf: [props.detailsEl],
        assign: {
            '?.expanded ?=': ['?.disabled', '?.expanded', '?.detailsEl?.open'],
        }
    },
    {
        // The other way: expanded (the attribute, a property, or the line
        // above) opens or closes the <details>.  The browser gives the summary
        // its expanded state, and the CSS keys off the host's attribute.
        ifKeyIn: [props.expanded, props.toggleEvent],
        ifAllOf: [props.detailsEl],
        assign: {
            '?.detailsEl?.open': '!!?.expanded',
        }
    },
    {
        // <details> has no disabled: out of the tab order and marked.  The
        // CSS stops the pointer.
        ifKeyIn: [props.disabled],
        ifAllOf: [props.summaryEl],
        assign: {
            '?.summaryEl?.tabIndex ?=': ['?.disabled', -1, 0],
            '?.summaryEl?.ariaDisabled ?=': ['?.disabled', 'true', null],
        }
    },
    {
        // A dashed attribute, which truth-sourcer can't reflect.  The CSS keys off it.
        ifKeyIn: [props.disableGutters],
        assign: {
            '?.toggleAttribute =*': [['disable-gutters', '!!?.disableGutters']],
        }
    },
];

/**
 * @type {RoundaboutOptions<AP, Actions, AP, 'toggle' | 'slotchange'>}
 */
const raConfig = {
    propagate: [
        props.expanded, props.disabled, props.disableGutters, props.square, props.variant,
    ],
    weakRef: {
        properties: elementRefs,
        logIfCollected: 'warn',
    },
    assignOptions: {
        withMethods: ['querySelector', 'assignedElements', 'toggle', 'toggleAttribute'],
    },
    compacts: {
        // The <details> toggles itself; the merges above take it from there.
        // (toggle doesn't bubble, so this listens on the <details> itself.)
        on_toggle_of_detailsEl_assignFromEvent: {
            '?.toggleEvent': '?.',
        },
        // Reads the slot ref from the view model, not `?.target` from the
        // event (see text-field).
        on_slotchange_of_actionsSlot_assign: {
            '?.actions': '?.actionsSlot?.assignedElements',
        },
    },
    merges,
    // Defaults for the attributes that truth-sourcer reflects come from
    // `valIfNull` in withAttrs instead (see text-field).
    defaultPropVals: {
        disableGutters: false,
    },
};

/**
 * Single-word attributes are sources of truth, so setting the property also
 * updates the attribute that the CSS keys off.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.expanded]: 'expanded',
    [`_${props.expanded}`]: { mapsTo: props.expanded, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.disabled]: 'disabled',
    [`_${props.disabled}`]: { mapsTo: props.disabled, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.square]: 'square',
    [`_${props.square}`]: { mapsTo: props.square, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.variant]: 'variant',
    [`_${props.variant}`]: { mapsTo: props.variant, sourceOfTruth: true, valIfNull: 'elevation' },
    [props.disableGutters]: 'disable-gutters',
    [`_${props.disableGutters}`]: { mapsTo: props.disableGutters, instanceOf: 'Boolean' },
};

/** @type {ElMakerConfig<AP>} */
const features = {
    assignFeatures: {
        truthSourcer: {
            customData: {
                booleanAttributes: ['expanded', 'disabled', 'square'],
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
