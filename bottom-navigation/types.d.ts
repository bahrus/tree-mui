import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/** One BottomNavigationAction. */
export interface Action {
    /** Picks this action.  Also the slot name for its icon: <svg slot=value>. */
    value: string;
    label: string;
}

/**
 * The public API of <tm-bottom-navigation>: MUI's BottomNavigation, with its
 * BottomNavigationActions built from `actions`.  Property names match the
 * MUI props; attributes are the kebab-case form.  Each action's icon is the
 * child with slot set to its value.
 *
 * A pick sets value and fires change at the host (MUI: onChange).  Setting
 * value in code doesn't fire it.
 */
export interface EndUserProps {
    /** JSON in the attribute: actions='[{"value":"recents","label":"Recents"}]'. @default [] */
    actions: Action[];
    /** The picked action's value.  None picked when unset. */
    value?: string;
    /** Show every label.  Without it, only the picked action's label shows. @default false */
    showLabels: boolean;
}

export interface AllProps extends EndUserProps {
    clone: Element | DocumentFragment | ShadowRoot;
    /** Holds the actions; its change and slotchange events drive the config. */
    formEl: HTMLFormElement;
    actionTemplate: HTMLTemplateElement;
    /** The radios, live: form.elements.namedItem('nav'). */
    radioList: RadioNodeList;
    /** Counts the user's picks; change fires when it changes. */
    pickCount: number;
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class BottomNavigationInfo implements SimpleWCInfo {
    src: './bottom-navigation/root.html';
    tagName: 'tm-bottom-navigation';
    props: EndUserProps;
    cssParts?: {
        action: 'Each action: a label around its radio (MUI: MuiBottomNavigationAction-root)';
        label: "An action's label (MUI: MuiBottomNavigationAction-label)";
    };
    slots: {
        '[value]': "An action's icon: slot set to the action's value (MUI: icon)";
    };
}

export type Package = [BottomNavigationInfo];
