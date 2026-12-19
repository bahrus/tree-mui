import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-avatar>: MUI's Avatar.  Property names match the MUI
 * props; attributes are the lowercase form.  The host is the box: size and
 * color it with page CSS (MUI: sx).
 */
export interface EndUserProps {
    /** The image.  If it fails: the children, the first letter of alt, or a person icon. */
    src?: string;
    srcSet?: string;
    sizes?: string;
    /** The image's alt text, and the letter shown if it fails. */
    alt?: string;
    /** @default 'circular' */
    variant: 'circular' | 'rounded' | 'square';
}

export interface AllProps extends EndUserProps {
    clone: Element | DocumentFragment | ShadowRoot;
    /** Marked failed and no-children for the CSS. */
    rootEl: HTMLDivElement;
    imgEl: HTMLImageElement;
    /** The first letter of alt. */
    letterEl: HTMLSpanElement;
    /** The default slot. */
    childrenSlot: HTMLSlotElement;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class AvatarInfo implements SimpleWCInfo {
    src: './avatar/root.html';
    tagName: 'tm-avatar';
    props: EndUserProps;
    cssParts?: {
        root: 'display: contents wrapper (MUI: MuiAvatar-root is the host here)';
        img: 'The <img> (MUI: MuiAvatar-img)';
        letter: 'The first letter of alt, shown when the image fails';
        fallback: 'The person icon (MUI: MuiAvatar-fallback)';
    };
    slots: {
        '': 'Letters or an icon, shown without an image or when it fails (MUI: children)';
    };
}

export type Package = [AvatarInfo];
