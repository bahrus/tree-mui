import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';
import {EndUserProps as TextFieldEndUserProps, AllProps as TextFieldAllProps, TextFieldInfo} from '../text-field/types';

/** MUI's default getOptionLabel: a string, or an object's label. */
export type Option = string | { label: string; [key: string]: unknown };

/**
 * The public API of <tm-autocomplete>: MUI's Autocomplete with its usual
 * renderInput, a TextField.  Everything tm-text-field has (label, variant,
 * value, name, required, ...), plus the options.  value is the input's text.
 */
export interface EndUserProps extends TextFieldEndUserProps {
    /** As a JSON attribute or a property. @default [] */
    options: Option[];
    /** The clear indicator's name and tooltip. @default 'Clear' */
    clearText: string;
    /** The popup indicator's name and tooltip. @default 'Open' */
    openText: string;
}

export interface AllProps extends EndUserProps, Omit<TextFieldAllProps, keyof TextFieldEndUserProps> {
    /** The input's <datalist>, one <option> per option. */
    datalistEl: HTMLDataListElement;
    optionTemplate: HTMLTemplateElement;
    clearBtn: HTMLButtonElement;
    popupBtn: HTMLButtonElement;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class AutocompleteInfo implements SimpleWCInfo {
    src: './autocomplete/root.html';
    tagName: 'tm-autocomplete';
    props: EndUserProps;
    cssParts?: TextFieldInfo['cssParts'] & {
        indicators: 'Wrapper of the two indicators (MUI: MuiAutocomplete-endAdornment)';
        clearIndicator: 'Part clear-indicator (MUI: MuiAutocomplete-clearIndicator)';
        popupIndicator: 'Part popup-indicator (MUI: MuiAutocomplete-popupIndicator)';
    };
    slots: TextFieldInfo['slots'];
}

export type Package = [AutocompleteInfo];
