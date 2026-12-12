import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';
import {BaseEndUserProps, BaseAllProps} from '../button-base/types';

/**
 * The public API of <tm-icon-button>.  Property names match the MUI IconButton
 * props.  disabled, href, type, loading, the ripple switches and ARIA come
 * from BaseEndUserProps.  An icon-only button has no text, so give it an
 * aria-label.
 */
export interface EndUserProps extends BaseEndUserProps {
    /** @default 'default' (action.active, a grey) */
    color: 'inherit' | 'default' | 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning';
    /** @default 'medium' */
    size: 'small' | 'medium' | 'large';
    /**
     * A negative margin on that side, so the icon lines up with content
     * outside the button.  Unset: none (MUI's false).
     */
    edge: 'start' | 'end';
}

export interface AllProps extends EndUserProps, BaseAllProps {}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class IconButtonInfo implements SimpleWCInfo {
    src: './icon-button/root.html';
    tagName: 'tm-icon-button';
    props: EndUserProps;
    cssParts?: {
        root: 'The native <button>, or <a> with href (MUI: MuiIconButton-root)';
        loadingIndicator: 'Wrapper of the spinner (MUI: MuiIconButton-loadingIndicator)';
        ripple: 'The ripple container (MUI: MuiTouchRipple-root)';
    };
    slots: {
        '': 'The icon (MUI: children)';
        'loading-indicator': 'Replaces the spinner while loading. MUI: loadingIndicator';
    };
}

export type Package = [IconButtonInfo];
