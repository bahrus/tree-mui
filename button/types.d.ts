import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-button>.  Property names match the MUI Button props;
 * attributes are the kebab-case form (fullWidth -> full-width).
 */
export interface EndUserProps {
    /** @default 'text' */
    variant: 'text' | 'outlined' | 'contained';
    /** @default 'primary' */
    color: 'inherit' | 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning';
    /** @default 'medium' */
    size: 'small' | 'medium' | 'large';
    /** Also disabled by an ancestor disabled <fieldset>. */
    disabled: boolean;
    /** No drop shadow on a contained button. */
    disableElevation: boolean;
    /** No ripple when pressed (the focus ripple is kept, as in MUI). */
    disableRipple: boolean;
    /** No pulsating ripple on keyboard focus. */
    disableFocusRipple: boolean;
    /** Takes up the full width of its container. */
    fullWidth: boolean;
    /** Renders a link (<a>) instead of a <button>. */
    href: string;
    /** For a link (href).  Native <a> attribute. */
    target: string;
    /** For a link (href).  Native <a> attribute. */
    rel: string;
    /** For a link (href).  Native <a> attribute. */
    download: string;
    /**
     * 'submit' submits the host's form, 'reset' resets it.
     * @default 'button' (MUI's default, not the native 'submit')
     */
    type: 'button' | 'submit' | 'reset';
    /** Shows a spinner and disables the button. */
    loading: boolean;
    /** @default 'center' */
    loadingPosition: 'start' | 'end' | 'center';
}

export interface AllProps extends EndUserProps {
    /** Disabled by an ancestor <fieldset> (set by face-up). */
    formDisabled: boolean;
    /** disabled, formDisabled or loading. */
    inactive: boolean;
    /** Has an href, so the link is shown. */
    isLink: boolean;
    clone: Element | DocumentFragment | ShadowRoot;
    buttonEl: HTMLButtonElement;
    linkEl: HTMLAnchorElement;
    /** Wraps everything inside the button; moves to the link when there's an href. */
    contentEl: HTMLSpanElement;
    startSlot: HTMLSlotElement;
    endSlot: HTMLSlotElement;
    /** Elements in the start-icon slot. */
    startIcons: Element[];
    /** Elements in the end-icon slot. */
    endIcons: Element[];
    /** Where the pointer went down, in px from the button's padding edge.  null for the keyboard. */
    rippleX: number | null;
    rippleY: number | null;
    /** The last click on the inner button. */
    clickEvent: MouseEvent;
    /** The last click that wasn't cancelled, once it has been dispatched. */
    activation: MouseEvent;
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
