import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-image-list>: MUI's ImageList.  Property names match
 * the MUI props; attributes are the kebab-case form (rowHeight -> row-height).
 * Its children are <tm-image-list-item>s.  The host is the list (role=list).
 */
export interface EndUserProps {
    /** Columns. @default 2 */
    cols: number;
    /** The gap between items, in px. @default 4 */
    gap: number;
    /** Each row's height, in px, or 'auto' to fit the images. @default 'auto' */
    rowHeight: number | 'auto';
    /** @default 'standard' */
    variant: 'standard' | 'quilted' | 'woven' | 'masonry';
}

export interface AllProps extends EndUserProps {}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class ImageListInfo implements SimpleWCInfo {
    src: './image-list/root.html';
    tagName: 'tm-image-list';
    props: EndUserProps;
    slots: {
        '': 'The items: <tm-image-list-item>s (MUI: children)';
    };
}

export type Package = [ImageListInfo];
