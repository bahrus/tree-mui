import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-image-list-item>: MUI's ImageListItem.  An <img>
 * child fills it.  The host is a list item (role=listitem).
 */
export interface EndUserProps {
    /** Columns it spans. @default 1 */
    cols: number;
    /** Rows it spans. @default 1 */
    rows: number;
}

export interface AllProps extends EndUserProps {}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class ImageListItemInfo implements SimpleWCInfo {
    src: './image-list-item/root.html';
    tagName: 'tm-image-list-item';
    props: EndUserProps;
    slots: {
        '': 'An <img>, and a <tm-image-list-item-bar> (MUI: children)';
    };
}

export type Package = [ImageListItemInfo];
