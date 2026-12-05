import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-text-field>.  Property names match the MUI TextField
 * props; attributes are the kebab-case form (helperText -> helper-text).
 */
export interface EndUserProps {
    /** The label content. */
    label: string;
    /** Helper text shown under the input.  Use it for error messages too. */
    helperText: string;
    /** @default 'outlined' */
    variant: 'outlined' | 'filled' | 'standard';
    /** @default 'medium' */
    size: 'small' | 'medium';
    /** @default 'none' */
    margin: 'none' | 'dense' | 'normal';
    /** @default 'primary' */
    color: 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
    /** Displays the field in an error state.  Visual only, as in MUI. */
    error: boolean;
    /** Takes up the full width of its container. */
    fullWidth: boolean;
    /** Forces the label into its shrunk (floating) position.  MUI: InputLabelProps.shrink */
    shrink: boolean;
    /** The input's current value; the `value` attribute sets the initial value. */
    value: string;
    name: string;
    disabled: boolean;
    required: boolean;
    /** MUI: slotProps.input.readOnly */
    readOnly: boolean;
    /** Type of the <input> (text, password, number, email, search, date, ...). */
    type: string;
    placeholder: string;
    autoComplete: string;
    autoFocus: boolean;
    /** Renders a <textarea> that grows with its content. */
    multiline: boolean;
    /** Fixed number of rows (multiline only). */
    rows: number;
    /** Minimum number of rows (multiline only). */
    minRows: number;
    /** Maximum number of rows before scrolling (multiline only). */
    maxRows: number;
    /** Custom validity message (from face-up). */
    validationMessage: string;
}

export interface AllProps extends EndUserProps {
    /** Disabled by its own attribute or an ancestor <fieldset> (set by ResettingFaceUp). */
    formDisabled: boolean;
    clone: Element | DocumentFragment | ShadowRoot;
    rootEl: HTMLDivElement;
    labelEl: HTMLLabelElement;
    labelTextEl: HTMLSpanElement;
    legendTextEl: HTMLSpanElement;
    helperTextEl: HTMLSpanElement;
    inputEl: HTMLInputElement;
    textareaEl: HTMLTextAreaElement;
    startSlot: HTMLSlotElement;
    endSlot: HTMLSlotElement;
    /** Number of elements in the start-adornment slot. */
    adornedStart: number;
    /** Number of elements in the end-adornment slot. */
    adornedEnd: number;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class TextFieldInfo implements SimpleWCInfo {
    src: './text-field/root.html';
    tagName: 'tm-text-field';
    props: EndUserProps;
    cssParts?: {
        root: 'The form control wrapper (MUI: MuiFormControl-root)';
        label: 'The floating label (MUI: MuiInputLabel-root)';
        inputBase: 'Box around the input and adornments (MUI: MuiInputBase-root)';
        input: 'The native <input> or <textarea> (MUI: MuiInputBase-input)';
        notch: 'The outlined variant border (MUI: MuiOutlinedInput-notchedOutline)';
        adornment: 'Wrapper of a slotted adornment (MUI: MuiInputAdornment-root)';
        helperText: 'Text under the field (MUI: MuiFormHelperText-root)';
    };
    slots: {
        'start-adornment': 'Content before the input, such as an icon or a unit. MUI: slotProps.input.startAdornment';
        'end-adornment': 'Content after the input, such as a show-password button. MUI: slotProps.input.endAdornment';
    };
}

export type Package = [TextFieldInfo];
