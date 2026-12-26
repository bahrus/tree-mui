import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-list-subheader>: MUI's ListSubheader.  Attributes
 * only (no script logic): color, inset, disable-gutters, disable-sticky.
 */
export interface EndUserProps {
    /** @default 'default' (text.secondary) */
    color: 'default' | 'primary' | 'inherit';
    /** Indented, to line up with items that have an icon. @default false */
    inset: boolean;
    /** No padding left and right. @default false */
    disableGutters: boolean;
    /** Scrolls away, rather than sticking to the top. @default false */
    disableSticky: boolean;
}

export abstract class ListSubheaderInfo implements SimpleWCInfo {
    src: './list-subheader/root.html';
    tagName: 'tm-list-subheader';
    props: EndUserProps;
    slots: {
        '': 'The text';
    };
}

export type Package = [ListSubheaderInfo];
