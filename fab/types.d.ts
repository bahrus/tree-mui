import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';
import {BaseEndUserProps, BaseAllProps} from '../button-base/types';

/**
 * The public API of <tm-fab>.  Property names match the MUI Fab props.
 * disabled, href, type, the ripple switches and ARIA come from
 * BaseEndUserProps.  A circular Fab has only an icon, so give it an
 * aria-label.
 */
export interface EndUserProps extends BaseEndUserProps {
    /** extended: a pill, with a label beside the icon. @default 'circular' */
    variant: 'circular' | 'extended';
    /** @default 'default' (MUI's grey[300]) */
    color: 'default' | 'inherit' | 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning';
    /** 40, 48 or 56px (extended: 34, 40 or 48px high). @default 'large' */
    size: 'small' | 'medium' | 'large';
}

export interface AllProps extends EndUserProps, BaseAllProps {
    /** Where the pointer went down, for the ripple.  null: the middle. */
    rippleX: number | null;
    rippleY: number | null;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class FabInfo implements SimpleWCInfo {
    src: './fab/root.html';
    tagName: 'tm-fab';
    props: EndUserProps;
    cssParts?: {
        root: 'The native <button>, or <a> with href (MUI: MuiFab-root)';
        loadingIndicator: 'Wrapper of the spinner (not in MUI\'s Fab: from ButtonBase)';
        ripple: 'The ripple container (MUI: MuiTouchRipple-root)';
    };
    slots: {
        '': 'The icon, and for extended the label (MUI: children)';
        'loading-indicator': 'Replaces the spinner while loading';
    };
}

export type Package = [FabInfo];
