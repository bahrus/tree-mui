import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-button-group>: MUI's ButtonGroup.  Property names
 * match the MUI props; attributes are the kebab-case form.  The children are
 * tm-buttons.
 *
 * The group passes variant and fullWidth to its buttons always; color and
 * size once set; disabled and disableRipple once true (and off again when the
 * group turns them off).  Unlike MUI, where a button's own props win, the
 * group's win once it sets them.
 *
 * Each button gets --tm-grouped (h-first, h-middle, h-last, v-…, single),
 * which tm-button's style queries use for MUI's grouped styles.
 */
export interface EndUserProps {
    /** Names the group.  MUI's demos: "Basic button group". */
    'aria-label'?: string;
    /** @default 'outlined' */
    variant: 'text' | 'outlined' | 'contained';
    color?: 'inherit' | 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning';
    size?: 'small' | 'medium' | 'large';
    /** @default 'horizontal' */
    orientation: 'horizontal' | 'vertical';
    disabled?: boolean;
    /** No shadow on a contained group. */
    disableElevation: boolean;
    disableRipple?: boolean;
    /** The group fills its container; the buttons share the width. */
    fullWidth: boolean;
}

export interface AllProps extends EndUserProps {
    clone: Element | DocumentFragment | ShadowRoot;
    /** The role=group element, named by aria-label. */
    rootEl: HTMLDivElement;
    itemsSlot: HTMLSlotElement;
    /** The slotted elements, refreshed on slotchange. */
    buttons: Element[];
    /** disabled was passed to the buttons, so turning it off passes false. */
    disabledPassed: boolean;
    disableRipplePassed: boolean;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class ButtonGroupInfo implements SimpleWCInfo {
    src: './button-group/root.html';
    tagName: 'tm-button-group';
    props: EndUserProps;
    cssParts?: {
        root: 'The role=group element (MUI: MuiButtonGroup-root)';
    };
    slots: {
        '': 'The tm-buttons (MUI: children)';
    };
}

export type Package = [ButtonGroupInfo];
