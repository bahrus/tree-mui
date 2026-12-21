import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-checkbox>: MUI's Checkbox, with FormControlLabel
 * built in.  Property names match the MUI props; attributes are the
 * kebab-case form (labelPlacement -> label-placement).
 */
export interface EndUserProps {
    /**
     * Whether it is checked now.  The `checked` attribute is the default, as
     * on a native checkbox: it sets the initial state, and form reset goes
     * back to it.
     */
    checked: boolean;
    /** Shows the indeterminate icon.  A click clears it, as on a native checkbox. */
    indeterminate: boolean;
    /** What the form gets when checked.  @default 'on' */
    value: string;
    name: string;
    /** The label text (MUI: FormControlLabel label).  The children work too. */
    label: string;
    /** @default 'end' */
    labelPlacement: 'end' | 'start' | 'top' | 'bottom';
    /** @default 'primary' */
    color: 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' | 'default';
    /** @default 'medium' */
    size: 'small' | 'medium' | 'large';
    disabled: boolean;
    /** The form is invalid until it is checked. */
    required: boolean;
    disableRipple: boolean;
    /** Forwarded to the inner checkbox, for a checkbox with no visible label. */
    'aria-label': string;
    /** A custom error message; the form is invalid while it is set. */
    validationMessage: string;
}

export interface AllProps extends EndUserProps {
    /** Set by face-up when an enclosing <fieldset> is disabled. */
    formDisabled: boolean;
    clone: Element | DocumentFragment | ShadowRoot;
    /** The <label>: marked labelled for FormControlLabel's margins. */
    rootEl: HTMLLabelElement;
    /** The native <input type=checkbox>. */
    inputEl: HTMLInputElement;
    labelTextEl: HTMLSpanElement;
    /** The default slot: label content from the children. */
    labelSlot: HTMLSlotElement;
    /** The children's text, trimmed: whether they label the box. */
    childText: string;
    /** The form, for its reset event. */
    formEl: HTMLFormElement | null;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class CheckboxInfo implements SimpleWCInfo {
    src: './checkbox/root.html';
    tagName: 'tm-checkbox';
    props: EndUserProps;
    cssParts?: {
        root: 'The <label> wrapping box and label (MUI: MuiFormControlLabel-root)';
        button: 'The round box around the icon (MUI: MuiCheckbox-root)';
        input: 'The native checkbox, invisible, on top of the icon';
        icon: 'The unchecked icon';
        'checked-icon': 'The checked icon';
        'indeterminate-icon': 'The indeterminate icon';
        ripple: 'The ripple container';
        label: 'The label text (MUI: MuiFormControlLabel-label)';
    };
    slots: {
        '': 'The label content (MUI: FormControlLabel label)';
        icon: 'Replaces the unchecked icon (MUI: icon)';
        'checked-icon': 'Replaces the checked icon (MUI: checkedIcon)';
        'indeterminate-icon': 'Replaces the indeterminate icon (MUI: indeterminateIcon)';
    };
}

export type Package = [CheckboxInfo];
