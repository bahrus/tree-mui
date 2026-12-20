import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-breadcrumbs>: MUI's Breadcrumbs.  Property names
 * match the MUI props; attributes are the kebab-case form.  The children are
 * the breadcrumbs: links, and the current page last, with aria-current=page.
 *
 * The separator is CSS: --tm-breadcrumbs-separator (a string or url()), in a
 * box --tm-breadcrumbs-separator-width wide (0.5em).
 *
 * Dashed attributes are read at upgrade; change them later through the
 * properties.
 */
export interface EndUserProps {
    /** Names the nav landmark.  MUI's demos: "breadcrumb". */
    'aria-label'?: string;
    /** More children than this collapse to first, "…", last. @default 8 */
    maxItems: number;
    /** Shown before the "…" when collapsed, 0 to 3. @default 1 */
    itemsBeforeCollapse: 0 | 1 | 2 | 3;
    /** Shown after the "…" when collapsed, 0 to 3. @default 1 */
    itemsAfterCollapse: 0 | 1 | 2 | 3;
    /** The "…" button's name. @default 'Show path' */
    expandText: string;
}

export interface AllProps extends EndUserProps {
    clone: Element | DocumentFragment | ShadowRoot;
    /** Named by aria-label; marked expanded by the "…" button. */
    navEl: HTMLElement;
    /** The one slot, for all the breadcrumbs. */
    itemsSlot: HTMLSlotElement;
    /** Hidden <input type=number>: the child count, max maxItems; :out-of-range collapses. */
    countEl: HTMLInputElement;
    /** The "…" button (MUI: BreadcrumbCollapsed). */
    collapsedBtn: HTMLButtonElement;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class BreadcrumbsInfo implements SimpleWCInfo {
    src: './breadcrumbs/root.html';
    tagName: 'tm-breadcrumbs';
    props: EndUserProps;
    cssParts?: {
        root: 'The <nav> (MUI: MuiBreadcrumbs-root and -ol)';
        collapsed: 'The "…" button (MUI: BreadcrumbCollapsed)';
    };
    slots: {
        '': 'The breadcrumbs: links, then the current page with aria-current=page (MUI: children)';
    };
}

export type Package = [BreadcrumbsInfo];
