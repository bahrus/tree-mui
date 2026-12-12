import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';
import {BaseEndUserProps, BaseAllProps} from '../button-base/types';

/**
 * The public API of <tm-button>.  Property names match the MUI Button props;
 * attributes are the kebab-case form (fullWidth -> full-width).
 * disabled, href, type, loading, the ripple switches and ARIA come from
 * BaseEndUserProps.
 */
export interface EndUserProps extends BaseEndUserProps {
    /** @default 'text' */
    variant: 'text' | 'outlined' | 'contained';
    /** @default 'primary' */
    color: 'inherit' | 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning';
    /** @default 'medium' */
    size: 'small' | 'medium' | 'large';
    /** No drop shadow on a contained button. */
    disableElevation: boolean;
    /** Takes up the full width of its container. */
    fullWidth: boolean;
    /** @default 'center' */
    loadingPosition: 'start' | 'end' | 'center';
}

export interface AllProps extends EndUserProps, BaseAllProps {
    startSlot: HTMLSlotElement;
    endSlot: HTMLSlotElement;
    /** Elements in the start-icon slot. */
    startIcons: Element[];
    /** Elements in the end-icon slot. */
    endIcons: Element[];
    /** Where the pointer went down, in px from the button's padding edge.  null for the keyboard. */
    rippleX: number | null;
    rippleY: number | null;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class ButtonInfo implements SimpleWCInfo {
    src: './button/root.html';
    tagName: 'tm-button';
    props: EndUserProps;
    cssParts?: {
        root: 'The native <button>, or <a> with href (MUI: MuiButton-root)';
        startIcon: 'Wrapper of the start-icon slot (MUI: MuiButton-startIcon)';
        endIcon: 'Wrapper of the end-icon slot (MUI: MuiButton-endIcon)';
        loadingIndicator: 'Wrapper of the spinner (MUI: MuiButton-loadingIndicator)';
        ripple: 'The ripple container (MUI: MuiTouchRipple-root)';
    };
    slots: {
        '': 'The button text (MUI: children)';
        'start-icon': 'An icon before the text. MUI: startIcon';
        'end-icon': 'An icon after the text. MUI: endIcon';
        'loading-indicator': 'Replaces the spinner while loading. MUI: loadingIndicator';
    };
}

export type Package = [ButtonInfo];
