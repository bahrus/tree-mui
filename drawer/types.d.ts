import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-drawer>: MUI's Drawer.  Property names match the MUI
 * props; attributes are the kebab-case form (hideBackdrop -> hide-backdrop).
 * The children are the drawer's content.
 *
 * Temporary drawers close themselves on Escape or a click outside, as a
 * native <dialog> does, and fire `close` (MUI: onClose).
 *
 * Plain buttons open and close it with invoker commands, no script:
 * <button commandfor=nav command=--open>.  --open, --close, --toggle.
 */
export interface EndUserProps {
    /** Temporary and persistent: shown when set.  Permanent ignores it. @default false */
    open: boolean;
    /** @default 'left' */
    anchor: 'left' | 'right' | 'top' | 'bottom';
    /** @default 'temporary' */
    variant: 'temporary' | 'persistent' | 'permanent';
    /** Temporary: no dimming behind it.  Clicks outside still close it. @default false */
    hideBackdrop: boolean;
    /** Temporary: names the dialog. */
    'aria-label': string;
}

export interface AllProps extends EndUserProps {
    /** When the user last asked to close it (the cancel event's timeStamp): fires `close`. */
    closeRequestedAt: number;
    clone: Element | DocumentFragment | ShadowRoot;
    /** Holds the paper when temporary. */
    dialogEl: HTMLDialogElement;
    /** Holds the paper when persistent or permanent. */
    dockEl: HTMLDivElement;
    paperEl: HTMLDivElement;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class DrawerInfo implements SimpleWCInfo {
    src: './drawer/root.html';
    tagName: 'tm-drawer';
    props: EndUserProps;
    cssParts?: {
        paper: 'The panel (MUI: MuiDrawer-paper).  Set its width here.';
        dialog: 'Temporary: the <dialog> around the paper.  ::part(dialog)::backdrop is the backdrop.';
        dock: 'Persistent and permanent: the <div> around the paper (MUI: MuiDrawer-docked)';
    };
    slots: {
        '': 'The content (MUI: children)';
    };
    cssProps: {
        '--tm-drawer-width': 'The panel\'s width at the sides.  Unlike ::part(paper), it works before definition too (before-defined.css).';
        '--tm-drawer-enter-duration': '@default 225ms';
        '--tm-drawer-exit-duration': '@default 195ms';
    };
    events: {
        close: 'The user asked to close a temporary drawer: Escape, or a click outside.  It has closed already.';
    };
}

export type Package = [DrawerInfo];
