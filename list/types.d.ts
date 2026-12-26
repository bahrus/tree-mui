import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-list>: MUI's List.  Property names match the MUI
 * props; attributes are the kebab-case form (disablePadding ->
 * disable-padding).  The host is the list: role=list, unless the page gives
 * it another role (navigation, for MUI's component="nav").
 */
export interface EndUserProps {
    /** Less vertical padding in the items, and body2 text. @default false */
    dense: boolean;
    /** No padding above and below the list. @default false */
    disablePadding: boolean;
}

export interface AllProps extends EndUserProps {
    clone: Element | DocumentFragment | ShadowRoot;
    rootEl: HTMLDivElement;
    subheaderSlot: HTMLSlotElement;
    slotchangeEvent: Event;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class ListInfo implements SimpleWCInfo {
    src: './list/root.html';
    tagName: 'tm-list';
    props: EndUserProps;
    cssParts?: {
        root: 'The list (MUI: MuiList-root)';
    };
    slots: {
        subheader: 'A tm-list-subheader (MUI: subheader)';
        '': 'The items: tm-list-items, tm-list-item-buttons, tm-dividers (MUI: children)';
    };
}

export type Package = [ListInfo];
