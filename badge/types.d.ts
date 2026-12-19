import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-badge>: MUI's Badge.  Property names match the MUI
 * props; attributes are the kebab-case form.  The children are what the
 * badge sits on.
 *
 * Dashed attributes (badge-content, show-zero, anchor-origin) are read when
 * the element upgrades; change them later through the properties.
 */
export interface EndUserProps {
    /** The text in the badge.  Hidden when empty (unless dot), and when 0 (unless showZero). */
    badgeContent?: string | number;
    /** A number over max shows as max+. @default 99 */
    max: number;
    /** Show the badge when badgeContent is 0. @default false */
    showZero: boolean;
    /** Hide the badge (it scales out). @default false */
    invisible: boolean;
    /** dot: an 8px dot with no content. @default 'standard' */
    variant: 'standard' | 'dot';
    /** default has no background, as in MUI. @default 'default' */
    color: 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
    /** circular moves the badge in to 14% from the corner, for round children. @default 'rectangular' */
    overlap: 'rectangular' | 'circular';
    /** MUI: anchorOrigin={{ vertical, horizontal }}.  Here one string, vertical first. @default 'top right' */
    anchorOrigin: 'top right' | 'top left' | 'bottom right' | 'bottom left';
}

export interface AllProps extends EndUserProps {
    clone: Element | DocumentFragment | ShadowRoot;
    /** Shows badgeContent. */
    contentEl: HTMLSpanElement;
    /** Shows max, before the template's "+". */
    maxEl: HTMLSpanElement;
    /** Hidden <input type=number>: its :out-of-range compares badgeContent with max. */
    countEl: HTMLInputElement;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class BadgeInfo implements SimpleWCInfo {
    src: './badge/root.html';
    tagName: 'tm-badge';
    props: EndUserProps;
    cssParts?: {
        badge: 'The badge (MUI: MuiBadge-badge)';
    };
    slots: {
        '': 'What the badge sits on, e.g. an icon (MUI: children)';
    };
}

export type Package = [BadgeInfo];
