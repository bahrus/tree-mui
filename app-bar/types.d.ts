import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-app-bar>: MUI's AppBar, with its usual Toolbar built
 * in.  Property names match the MUI props (variant and disableGutters are
 * Toolbar's); attributes are the kebab-case form.
 */
export interface EndUserProps {
    /** On the host. @default 'fixed' */
    position: 'fixed' | 'absolute' | 'sticky' | 'static' | 'relative';
    /** @default 'primary' */
    color: 'default' | 'inherit' | 'primary' | 'secondary' | 'transparent' | 'error' | 'info' | 'success' | 'warning';
    /** Paper's elevation.  4 or 0 (no shadow). @default 4 */
    elevation: 0 | 4;
    /** The Toolbar's height: 56/64px, or 48px when dense. @default 'regular' */
    variant: 'regular' | 'dense';
    /** No padding on the Toolbar's sides. */
    disableGutters: boolean;
}

export interface AllProps extends EndUserProps {}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class AppBarInfo implements SimpleWCInfo {
    src: './app-bar/root.html';
    tagName: 'tm-app-bar';
    props: EndUserProps;
    cssParts?: {
        root: 'The <header> (MUI: MuiAppBar-root)';
        toolbar: 'MUI: MuiToolbar-root';
    };
    slots: {
        start: 'First, with 16px after it, e.g. a menu tm-icon-button with edge=start';
        title: 'Typography h6 that takes the free space (MUI demos: <Typography variant="h6" sx={{ flexGrow: 1 }}>)';
        '': 'After the title, e.g. buttons';
    };
}

export type Package = [AppBarInfo];
