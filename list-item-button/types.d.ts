import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';
import {BaseEndUserProps, BaseAllProps} from '../button-base/types';

/**
 * The public API of <tm-list-item-button>: MUI's ListItemButton.  Property
 * names match the MUI props; attributes are the kebab-case form.  disabled,
 * href, the ripple switches and ARIA come from BaseEndUserProps.
 */
export interface EndUserProps extends BaseEndUserProps {
    /** Highlighted in the primary color.  Set aria-current or aria-selected yourself, as with MUI. @default false */
    selected: boolean;
    /** @default false (or the list's or item's) */
    dense: boolean;
    /** A line below. @default false */
    divider: boolean;
    /** No padding left and right. @default false */
    disableGutters: boolean;
    /** flex-start for multi-line buttons. @default 'center' */
    alignItems: 'center' | 'flex-start';
}

export interface AllProps extends EndUserProps, BaseAllProps {
    rippleX: number | null;
    rippleY: number | null;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class ListItemButtonInfo implements SimpleWCInfo {
    src: './list-item-button/root.html';
    tagName: 'tm-list-item-button';
    props: EndUserProps;
    cssParts?: {
        root: 'The native <button>, or <a> with href (MUI: MuiListItemButton-root)';
        ripple: 'The ripple container (MUI: MuiTouchRipple-root)';
    };
    slots: {
        '': 'A <div class=tm-list-item-icon> or <div class=tm-list-item-avatar>, and a tm-list-item-text (MUI: children)';
    };
}

export type Package = [ListItemButtonInfo];
