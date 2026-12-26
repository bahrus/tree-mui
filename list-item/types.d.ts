import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-list-item>: MUI's ListItem.  Property names match the
 * MUI props; attributes are the kebab-case form (disableGutters ->
 * disable-gutters).  The host is the list item: role=listitem, unless the
 * page gives it another role.
 */
export interface EndUserProps {
    /** @default false (or the list's) */
    dense: boolean;
    /** A line below. @default false */
    divider: boolean;
    /** No padding left and right. @default false */
    disableGutters: boolean;
    /** No padding at all: for a tm-list-item-button inside. @default false */
    disablePadding: boolean;
    /** flex-start for multi-line items: icons and avatars stay at the top. @default 'center' */
    alignItems: 'center' | 'flex-start';
}

export interface AllProps extends EndUserProps {
    clone: Element | DocumentFragment | ShadowRoot;
    rootEl: HTMLDivElement;
    secondaryActionSlot: HTMLSlotElement;
    slotchangeEvent: Event;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class ListItemInfo implements SimpleWCInfo {
    src: './list-item/root.html';
    tagName: 'tm-list-item';
    props: EndUserProps;
    cssParts?: {
        root: 'The item (MUI: MuiListItem-root)';
        secondaryAction: 'Wrapper of the secondary-action slot, part secondary-action (MUI: MuiListItemSecondaryAction-root)';
    };
    slots: {
        '': 'A <div class=tm-list-item-icon> or <div class=tm-list-item-avatar>, a tm-list-item-text, or a tm-list-item-button (MUI: children)';
        'secondary-action': 'At the right, e.g. a tm-icon-button (MUI: secondaryAction)';
    };
}

export type Package = [ListItemInfo];
