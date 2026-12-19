import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-backdrop>: MUI's Backdrop.  Property names match the
 * MUI props; attributes are the same words.  The host is the box: color and
 * stack it with page CSS (MUI: sx).  Close it from a click handler, as MUI
 * does: onclick="this.open = false".
 */
export interface EndUserProps {
    /** Shown, fading in over 225ms; fades out over 195ms. @default false */
    open: boolean;
    /** No dark background; it still takes clicks. @default false */
    invisible: boolean;
}

export interface AllProps extends EndUserProps {}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class BackdropInfo implements SimpleWCInfo {
    src: './backdrop/root.html';
    tagName: 'tm-backdrop';
    props: EndUserProps;
    slots: {
        '': 'Centered content, e.g. a progress indicator (MUI: children)';
    };
}

export type Package = [BackdropInfo];
