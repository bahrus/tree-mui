import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-list-item-text>: MUI's ListItemText.  MUI's primary
 * prop (or children) is the default slot, and secondary is the secondary
 * slot.
 */
export interface EndUserProps {
    /** Indented, to line up with items that have an icon. @default false */
    inset: boolean;
    /** The content as it is, without MUI's Typography. @default false */
    disableTypography: boolean;
}

export interface AllProps extends EndUserProps {
    clone: Element | DocumentFragment | ShadowRoot;
    rootEl: HTMLDivElement;
    secondarySlot: HTMLSlotElement;
    slotchangeEvent: Event;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class ListItemTextInfo implements SimpleWCInfo {
    src: './list-item-text/root.html';
    tagName: 'tm-list-item-text';
    props: EndUserProps;
    cssParts?: {
        root: 'MUI: MuiListItemText-root';
        primary: 'MUI: MuiListItemText-primary';
        secondary: 'MUI: MuiListItemText-secondary';
    };
    slots: {
        '': 'The primary text (MUI: primary, or children)';
        secondary: 'The secondary text (MUI: secondary)';
    };
}

export type Package = [ListItemTextInfo];
