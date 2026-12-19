import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-card>: MUI's Card, with CardHeader, CardMedia,
 * CardContent and CardActions as slots.  Property names match the MUI props;
 * attributes are the kebab-case form.
 */
export interface EndUserProps {
    /** Elevation 8 instead of 1. */
    raised: boolean;
    /** @default 'elevation' (MUI's Paper variant) */
    variant: 'elevation' | 'outlined';
    /** No rounded corners. */
    square: boolean;
    /** No gap between the actions (MUI: CardActions disableSpacing). */
    disableSpacing: boolean;
}

export interface AllProps extends EndUserProps {
    clone: Element | DocumentFragment | ShadowRoot;
    /** The card itself; slotchange from any slot bubbles to it. */
    rootEl: HTMLDivElement;
    avatarSlot: HTMLSlotElement;
    titleSlot: HTMLSlotElement;
    subheaderSlot: HTMLSlotElement;
    headerActionSlot: HTMLSlotElement;
    mediaSlot: HTMLSlotElement;
    /** The default slot. */
    contentSlot: HTMLSlotElement;
    actionsSlot: HTMLSlotElement;
    /** The last slotchange, from any slot. */
    slotchangeEvent: Event;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class CardInfo implements SimpleWCInfo {
    src: './card/root.html';
    tagName: 'tm-card';
    props: EndUserProps;
    cssParts?: {
        root: 'The card (MUI: MuiCard-root)';
        header: 'MUI: MuiCardHeader-root';
        avatar: 'Wrapper of the avatar slot (MUI: MuiCardHeader-avatar)';
        headerContent: 'Wrapper of the title and subheader slots, part header-content (MUI: MuiCardHeader-content)';
        headerAction: 'Wrapper of the header-action slot, part header-action (MUI: MuiCardHeader-action)';
        media: 'Wrapper of the media slot';
        content: 'Wrapper of the default slot (MUI: MuiCardContent-root)';
        actions: 'Wrapper of the actions slot (MUI: MuiCardActions-root)';
    };
    slots: {
        avatar: 'MUI: CardHeader avatar';
        title: 'Typography h5, or body2 with an avatar (MUI: CardHeader title)';
        subheader: 'Secondary text under the title (MUI: CardHeader subheader)';
        'header-action': 'Top right of the header, e.g. a tm-icon-button (MUI: CardHeader action)';
        media: 'An <img>, <video>, or an element with a background image; set its height (MUI: CardMedia)';
        '': 'The content, padded.  Put text in an element (MUI: CardContent)';
        actions: 'Buttons at the bottom (MUI: CardActions)';
    };
}

export type Package = [CardInfo];
