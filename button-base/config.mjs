//@ts-check

/**
 * The el-maker configuration that tm-button and tm-icon-button share: MUI's
 * ButtonBase, plus loading and ARIA forwarding.  Each element's el-maker.mjs
 * passes its own props, merges and attributes to buttonBase(), which adds
 * these and returns the whole el-maker.json content.
 *
 * The template must have, as tm-button's root.html does:
 *  - a <button class=root type=button> and an <a class=root>;
 *  - a .content element inside the button, wrapping everything shown in it
 *    (it moves to the <a> when there's an href).
 */

/** @import { BaseAllProps as AP } from './types' */
/** @import { Merges } from '../types/roundabout/types' */
/** @import { AttrPatterns } from '../types/assign-gingerly/types' */

/**
 * Centralizes property names so a rename is a one-place change.
 * @type {{ [K in keyof AP]: K }}
 */
export const baseProps = {
    disabled: 'disabled',
    disableRipple: 'disableRipple',
    disableFocusRipple: 'disableFocusRipple',
    href: 'href',
    target: 'target',
    rel: 'rel',
    download: 'download',
    type: 'type',
    loading: 'loading',
    'aria-label': 'aria-label',
    'aria-pressed': 'aria-pressed',
    'aria-expanded': 'aria-expanded',
    'aria-haspopup': 'aria-haspopup',
    'aria-current': 'aria-current',
    formDisabled: 'formDisabled',
    inactive: 'inactive',
    clone: 'clone',
    buttonEl: 'buttonEl',
    linkEl: 'linkEl',
    contentEl: 'contentEl',
    clickEvent: 'clickEvent',
    activation: 'activation',
};
const props = baseProps;

/** Forwarded from the host to the inner <button> and <a>. */
const ariaProps = [
    props['aria-label'], props['aria-pressed'], props['aria-expanded'], props['aria-haspopup'], props['aria-current'],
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
        }
    },
    {
        // MUI renders an <a> when there's an href.  Slots can't be in both, so
        // the content moves to whichever is shown.
        ifKeyIn: [props.href],
        ifAllOf: [props.contentEl],
        assign: {
            '?.linkEl?.append ?=': ['?.href', '?.contentEl'],
            '?.buttonEl?.append ?=': ['!?.href', '?.contentEl'],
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
        // ARIA on the host, forwarded to the button and the link: the focused
        // element is the one assistive technology reads.  The props are named
        // after the attributes, so truth-sourcer follows later changes, and the
        // native el.ariaLabel etc. (which set the attribute) aren't shadowed.
        // A removed attribute comes through as '', which ARIA reads as absent.
        // aria-pressed isn't allowed on a link.
        ifKeyIn: ariaProps,
        ifAllOf: [props.buttonEl],
        assign: {
            '?.buttonEl?.aria-label :=': '?.aria-label',
            '?.buttonEl?.aria-pressed :=': '?.aria-pressed',
            '?.buttonEl?.aria-expanded :=': '?.aria-expanded',
            '?.buttonEl?.aria-haspopup :=': '?.aria-haspopup',
            '?.buttonEl?.aria-current :=': '?.aria-current',
            '?.linkEl?.aria-label :=': '?.aria-label',
            '?.linkEl?.aria-expanded :=': '?.aria-expanded',
            '?.linkEl?.aria-haspopup :=': '?.aria-haspopup',
            '?.linkEl?.aria-current :=': '?.aria-current',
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
            // face-up calls HTMLFormElement.prototype's methods, so a control
            // named or with id `reset` or `requestSubmit` can't hide them.
            '?.faceUp?.requestSubmit| ?=': [['?.type', 'submit'], true],
            '?.faceUp?.resetForm| ?=': [['?.type', 'reset'], true],
        }
    },
    {
        // Attributes with a dash, which truth-sourcer can't reflect.  The CSS keys off them.
        ifKeyIn: [props.disableRipple, props.disableFocusRipple],
        assign: {
            '?.toggleAttribute =*': [
                ['disable-ripple', '!!?.disableRipple'],
                ['disable-focus-ripple', '!!?.disableFocusRipple'],
            ],
        }
    },
];

/**
 * Single-word attributes are sources of truth, so setting the property also
 * updates the attribute that the CSS keys off.  `disabled` comes from face-up's
 * integrateWithRoundabout.
 * @type {AttrPatterns<AP>}
 */
const withAttrs = {
    [props.loading]: 'loading',
    [`_${props.loading}`]: { mapsTo: props.loading, instanceOf: 'Boolean', sourceOfTruth: true, valIfNull: false },
    [props.href]: 'href',
    [`_${props.href}`]: { mapsTo: props.href, sourceOfTruth: true },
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
    ...Object.fromEntries(ariaProps.flatMap(p => [
        [p, p],
        [`_${p}`, { mapsTo: p, sourceOfTruth: true }],
    ])),
};

/**
 * The el-maker.json content for an element built on ButtonBase.
 * The element's own parts come first where order matters (propagate, merges).
 * @param {{
 *   propagate?: string[],
 *   merges?: any[],
 *   compacts?: Record<string, any>,
 *   withAttrs?: Record<string, any>,
 *   defaultPropVals?: Record<string, any>,
 *   withMethods?: string[],
 *   weakRefs?: string[],
 * }} element
 */
export function buttonBase(element) {
    const raConfig = {
        propagate: [
            ...(element.propagate ?? []),
            props.disableRipple, props.disableFocusRipple, props.href, props.target, props.rel,
            props.download, props.type, props.loading, props.formDisabled,
            ...ariaProps,
        ],
        weakRef: {
            properties: [props.buttonEl, props.linkEl, props.contentEl, ...(element.weakRefs ?? [])],
            logIfCollected: 'warn',
        },
        assignOptions: {
            withMethods: [...new Set([
                'querySelector', 'toggleAttribute', 'append', 'requestSubmit', 'resetForm',
                ...(element.withMethods ?? []),
            ])],
        },
        compacts: {
            ...element.compacts,
            on_click_of_buttonEl_assignFromEvent: {
                '?.clickEvent': '?.',
            },
        },
        merges: [...merges, ...(element.merges ?? [])],
        // Defaults for the attributes that truth-sourcer reflects come from
        // `valIfNull` in withAttrs instead (see text-field).
        defaultPropVals: {
            disableRipple: false,
            disableFocusRipple: false,
            // MUI's default, unlike a native <button>: a button in a form doesn't
            // submit it unless type is submit.
            type: 'button',
            ...element.defaultPropVals,
        },
    };
    return {
        assignFeatures: {
            faceUp: {
                // Form association: the form to submit or reset, and a disabled
                // <fieldset> (host.formDisabled).  valueless: a button has no value
                // of its own, so nothing goes in the form data, even after a reset.
                // integrateWithRoundabout then adds only disabled (reflected),
                // name and validationMessage.
                customData: {
                    valueless: true,
                    integrateWithRoundabout: true,
                },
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
                withAttrs: { ...element.withAttrs, ...withAttrs },
            },
            templateMaker: {},
        }
    };
}
