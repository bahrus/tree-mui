import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-alert>: MUI's Alert, with AlertTitle as a slot.
 * Property names match the MUI Alert props; attributes are the kebab-case form.
 */
export interface EndUserProps {
    /** Sets the colors and the default icon. @default 'success' */
    severity: 'success' | 'info' | 'warning' | 'error';
    /** @default 'standard' */
    variant: 'standard' | 'filled' | 'outlined';
    /** Overrides the severity's colors, not its icon.  Unset: the severity's. */
    color?: 'success' | 'info' | 'warning' | 'error';
    /**
     * Shows the close button, which fires `close` at the host (MUI's onClose).
     * Not needed with an action, which replaces the close button, as in MUI.
     */
    closable: boolean;
    /** The close button's accessible name and tooltip. @default 'Close' */
    closeText: string;
}

export interface AllProps extends EndUserProps {
    clone: Element | DocumentFragment | ShadowRoot;
    /** The close button (the action slot's fallback). */
    closeBtn: HTMLButtonElement;
    /** The action area, hidden while empty and not closable. */
    actionEl: HTMLDivElement;
    actionSlot: HTMLSlotElement;
    /** Elements in the action slot. */
    action: Element[];
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class AlertInfo implements SimpleWCInfo {
    src: './alert/root.html';
    tagName: 'tm-alert';
    props: EndUserProps;
    cssParts?: {
        root: 'The alert, with role=alert (MUI: MuiAlert-root)';
        icon: 'Wrapper of the icon slot (MUI: MuiAlert-icon)';
        message: 'Wrapper of the title and default slots (MUI: MuiAlert-message)';
        action: 'Wrapper of the action slot (MUI: MuiAlert-action)';
        closeButton: 'The close button, part close-button (MUI: the IconButton from onClose)';
    };
    slots: {
        icon: 'Replaces the severity icon (MUI: icon, iconMapping).  icon="false" on the host hides it (MUI: icon={false})';
        title: 'MUI: AlertTitle';
        '': 'The message (MUI: children)';
        action: 'Replaces the close button (MUI: action)';
    };
    events: {
        close: 'The close button was clicked (MUI: onClose).  Doesn\'t bubble past the host.';
    };
}

export type Package = [AlertInfo];
