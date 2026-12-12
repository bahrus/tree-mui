/**
 * What tm-button and tm-icon-button share: MUI's ButtonBase (a native
 * <button>, or an <a> with href, form submit and reset, disabled, the ripple
 * switches), plus loading and ARIA forwarding.
 */
export interface BaseEndUserProps {
    /** Also disabled by an ancestor disabled <fieldset>. */
    disabled: boolean;
    /** No ripple when pressed (the focus ripple is kept, as in MUI). */
    disableRipple: boolean;
    /** No pulsating ripple on keyboard focus. */
    disableFocusRipple: boolean;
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
    /*
     * ARIA attributes on the host are forwarded to the inner <button> (or <a>),
     * which is what gets focus.  They're named after the attributes: the native
     * ariaLabel etc. properties set the attribute, so they work too.
     * aria-pressed isn't forwarded to a link (not allowed there).
     */
    'aria-label': string;
    'aria-pressed': 'true' | 'false' | 'mixed';
    'aria-expanded': 'true' | 'false';
    'aria-haspopup': 'true' | 'false' | 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog';
    'aria-current': 'page' | 'step' | 'location' | 'date' | 'time' | 'true' | 'false';
}

export interface BaseAllProps extends BaseEndUserProps {
    /** Disabled by an ancestor <fieldset> (set by face-up). */
    formDisabled: boolean;
    /** disabled, formDisabled or loading. */
    inactive: boolean;
    clone: Element | DocumentFragment | ShadowRoot;
    buttonEl: HTMLButtonElement;
    linkEl: HTMLAnchorElement;
    /** Wraps everything inside the button; moves to the link when there's an href. */
    contentEl: HTMLSpanElement;
    /** The last click on the inner button. */
    clickEvent: MouseEvent;
    /** The last click that wasn't cancelled, once it has been dispatched. */
    activation: MouseEvent;
}
