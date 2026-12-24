import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-circular-progress>: MUI's CircularProgress.  Property
 * names match the MUI props; attributes are the kebab-case form
 * (disableShrink -> disable-shrink).
 *
 * The host is the progressbar, as MUI's root is: name it with aria-label or
 * aria-labelledby on the host.
 */
export interface EndUserProps {
    /** determinate shows value; indeterminate spins. @default 'indeterminate' */
    variant: 'determinate' | 'indeterminate';
    /** For determinate. @default min */
    value: number;
    /** @default 0 */
    min: number;
    /** @default 100 */
    max: number;
    /** A number is px; a string is any CSS length ("3rem"). @default 40 */
    size: number | string;
    /** The circle's stroke width, in MUI's 44-unit box. @default 3.6 */
    thickness: number;
    /** @default 'primary' */
    color: 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' | 'inherit';
    /** Indeterminate without the shrinking arc, which costs less to animate. @default false */
    disableShrink: boolean;
    /** Shows the full circle behind, at low opacity. @default false */
    enableTrackSlot: boolean;
}

export interface AllProps extends EndUserProps {}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class CircularProgressInfo implements SimpleWCInfo {
    src: './circular-progress/root.html';
    tagName: 'tm-circular-progress';
    props: EndUserProps;
    cssParts?: {
        root: 'The span that rotates (MUI: MuiCircularProgress-root, inside the host)';
        svg: 'The svg (MUI: MuiCircularProgress-svg)';
        circle: 'The arc (MUI: MuiCircularProgress-circle)';
        track: 'The full circle behind it (MUI: MuiCircularProgress-track)';
    };
}

export type Package = [CircularProgressInfo];
