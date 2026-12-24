import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-chip>: MUI's Chip.  Property names match the MUI
 * props; attributes are the kebab-case form (deleteLabel -> delete-label).
 * MUI's onClick and onDelete become the `clickable` and `deletable`
 * attributes, with the click and `delete` events.
 */
export interface EndUserProps {
    /** The label text.  The children work too; this wins when both are there. */
    label: string;
    /** @default 'filled' */
    variant: 'filled' | 'outlined';
    /** @default 'default' */
    color: 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
    /** @default 'medium' */
    size: 'small' | 'medium';
    /** The chip is a button (MUI: clickable, or onClick). */
    clickable: boolean;
    /** Shows the delete button, and Backspace or Delete fire `delete` (MUI: onDelete). */
    deletable: boolean;
    /** The delete button's name is this, then the label.  @default 'Delete' */
    deleteLabel: string;
    disabled: boolean;
    /** The chip is a link (MUI: component="a" href=…). */
    href: string;
    target: string;
    rel: string;
    /** Forwarded to the button or link. */
    'aria-label': string;
}

export interface AllProps extends EndUserProps {
    /** When delete was last asked for (the event's timeStamp): fires `delete`. */
    deleteRequestedAt: number;
    clone: Element | DocumentFragment | ShadowRoot;
    rootEl: HTMLSpanElement;
    /** Avatar, icon and label: moved to the container that matches. */
    contentEl: HTMLSpanElement;
    staticEl: HTMLSpanElement;
    buttonEl: HTMLButtonElement;
    linkEl: HTMLAnchorElement;
    labelTextEl: HTMLSpanElement;
    deleteWordEl: HTMLSpanElement;
    deleteEl: HTMLButtonElement;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class ChipInfo implements SimpleWCInfo {
    src: './chip/root.html';
    tagName: 'tm-chip';
    props: EndUserProps;
    cssParts?: {
        root: 'The chip (MUI: MuiChip-root)';
        main: 'The span, button or link holding the content';
        label: 'The label (MUI: MuiChip-label)';
        delete: 'The delete button (MUI: MuiChip-deleteIcon)';
    };
    slots: {
        '': 'The label content (MUI: label)';
        avatar: 'An avatar before the label (MUI: avatar)';
        icon: 'An icon before the label (MUI: icon)';
        'delete-icon': 'Replaces the delete icon (MUI: deleteIcon)';
    };
}

export type Package = [ChipInfo];
