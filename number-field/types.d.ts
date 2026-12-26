import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';
import {EndUserProps as TextFieldEndUserProps, AllProps as TextFieldAllProps, TextFieldInfo} from '../text-field/types';

/**
 * The public API of <tm-number-field>: MUI's NumberField demos (built on
 * Base UI's NumberField).  Everything tm-text-field has (label, variant,
 * size, helperText, value, name, required, min, max, step, ...), with a
 * native type=number input, plus increase and decrease buttons.  value is
 * the input's text ('' when empty).
 */
export interface EndUserProps extends TextFieldEndUserProps {
    /**
     * MUI's "Spinner field": the label above, and minus / plus buttons on
     * either side of a centered input.  Without it, MUI's "Outlined field":
     * a column of arrows at the end.  Outlined only.
     * @default false
     */
    spinner: boolean;
}

export interface AllProps extends EndUserProps, Omit<TextFieldAllProps, keyof TextFieldEndUserProps> {
    incrementBtn: HTMLButtonElement;
    decrementBtn: HTMLButtonElement;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class NumberFieldInfo implements SimpleWCInfo {
    src: './number-field/root.html';
    tagName: 'tm-number-field';
    props: EndUserProps;
    cssParts?: TextFieldInfo['cssParts'] & {
        steppers: 'Wrapper of the two buttons (MUI: the end InputAdornment)';
        stepper: 'Both buttons';
        increment: 'The increase button';
        decrement: 'The decrease button';
    };
    slots: TextFieldInfo['slots'];
}

export type Package = [NumberFieldInfo];
