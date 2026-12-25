import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-image-list-item-bar>: MUI's ImageListItemBar.
 * Property names match the MUI props; attributes are the kebab-case form
 * (actionPosition -> action-position).  MUI's title, subtitle and actionIcon
 * props are slots.
 */
export interface EndUserProps {
    /** Over the image at the bottom or top, or under it. @default 'bottom' */
    position: 'bottom' | 'top' | 'below';
    /** Which side the action icon goes. @default 'right' */
    actionPosition: 'left' | 'right';
}

export interface AllProps extends EndUserProps {
    clone: Element | DocumentFragment | ShadowRoot;
    titleWrapEl: HTMLDivElement;
    subtitleSlot: HTMLSlotElement;
    actionIconSlot: HTMLSlotElement;
    slotchangeEvent: Event;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class ImageListItemBarInfo implements SimpleWCInfo {
    src: './image-list-item-bar/root.html';
    tagName: 'tm-image-list-item-bar';
    props: EndUserProps;
    cssParts?: {
        titleWrap: 'Wrapper of the title and subtitle, part title-wrap (MUI: MuiImageListItemBar-titleWrap)';
        title: 'MUI: MuiImageListItemBar-title';
        subtitle: 'MUI: MuiImageListItemBar-subtitle';
        actionIcon: 'Wrapper of the action-icon slot, part action-icon (MUI: MuiImageListItemBar-actionIcon)';
    };
    slots: {
        title: 'MUI: title';
        subtitle: 'MUI: subtitle';
        'action-icon': 'A tm-icon-button, say (MUI: actionIcon)';
    };
}

export type Package = [ImageListItemBarInfo];
