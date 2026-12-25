import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-icon>: MUI's Icon, a font icon.  Property names match
 * the MUI props; attributes are the kebab-case form (fontSize -> font-size).
 *
 * The light DOM text is the icon's name: <tm-icon>star</tm-icon>.  As MUI
 * does, the host gets aria-hidden="true" (unless the page set aria-hidden)
 * and translate="no".
 */
export interface EndUserProps {
    /**
     * The icon font family: material-icons, material-icons-outlined, -round,
     * -sharp, -two-tone, or material-symbols-outlined, -rounded, -sharp.  For
     * another font (Font Awesome), use its class on the host instead.
     * @default 'material-icons'
     */
    baseClassName: string;
    /** @default 'inherit' */
    color: 'inherit' | 'action' | 'disabled' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
    /** 1.25rem, 1.5rem or 2.25rem, or the parent's. @default 'medium' */
    fontSize: 'inherit' | 'small' | 'medium' | 'large';
}

export interface AllProps extends EndUserProps {}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}
