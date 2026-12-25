import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-linear-progress>: MUI's LinearProgress.  Property
 * names match the MUI props; attributes are the kebab-case form
 * (valueBuffer -> value-buffer).
 *
 * The host is the progressbar, as MUI's root is: name it with aria-label or
 * aria-labelledby on the host.
 */
export interface EndUserProps {
    /** @default 'indeterminate' */
    variant: 'determinate' | 'indeterminate' | 'buffer' | 'query';
    /** For determinate and buffer. @default min */
    value: number;
    /** For buffer: how far the buffer has got. @default min */
    valueBuffer: number;
    /** @default 0 */
    min: number;
    /** @default 100 */
    max: number;
    /** @default 'primary' */
    color: 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' | 'inherit';
}

export interface AllProps extends EndUserProps {}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class LinearProgressInfo implements SimpleWCInfo {
    src: './linear-progress/root.html';
    tagName: 'tm-linear-progress';
    props: EndUserProps;
    cssParts?: {
        bar: 'Both bars (MUI: MuiLinearProgress-bar)';
        bar1: 'The value bar (MUI: MuiLinearProgress-bar1)';
        bar2: 'The second indeterminate bar, or the buffer bar (MUI: MuiLinearProgress-bar2)';
        dashed: 'The dashes past the buffer (MUI: MuiLinearProgress-dashed)';
    };
}

export type Package = [LinearProgressInfo];
