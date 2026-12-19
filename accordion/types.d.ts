import {SimpleWCInfo} from '../types/wc-info/SimpleWCInfo';

/**
 * The public API of <tm-accordion>: MUI's Accordion, with its AccordionSummary,
 * AccordionDetails and AccordionActions as slots.  Property names match the
 * MUI Accordion props; attributes are the kebab-case form.
 */
export interface EndUserProps {
    /**
     * Shows the details.  Toggled by the summary.  As an attribute in the
     * markup, it's also MUI's defaultExpanded.
     */
    expanded: boolean;
    /** The summary can't be clicked or focused. */
    disabled: boolean;
    /** No margin around it and no taller summary when expanded. */
    disableGutters: boolean;
    /** No rounded corners. */
    square: boolean;
    /** @default 'elevation' (MUI's Paper variant) */
    variant: 'elevation' | 'outlined';
}

export interface AllProps extends EndUserProps {
    clone: Element | DocumentFragment | ShadowRoot;
    /** The native <details> that opens and closes. */
    detailsEl: HTMLDetailsElement;
    /** Its <summary>. */
    summaryEl: HTMLElement;
    /** The last toggle event of the <details>. */
    toggleEvent: ToggleEvent;
    /** The actions bar, hidden while empty. */
    actionsEl: HTMLDivElement;
    actionsSlot: HTMLSlotElement;
    /** Elements in the actions slot. */
    actions: Element[];
}

export type AP = AllProps;

export type PAP = Partial<AP>;

export interface RunTimeProps extends AllProps, Omit<HTMLElement, keyof AllProps> {}

export interface Actions {}

export abstract class AccordionInfo implements SimpleWCInfo {
    src: './accordion/root.html';
    tagName: 'tm-accordion';
    props: EndUserProps;
    cssParts?: {
        root: 'The native <details> that opens and closes; ::part(root)::details-content is the part that collapses (MUI: MuiCollapse-root)';
        summary: 'The native <summary> (MUI: MuiAccordionSummary-root)';
        heading: 'The <h3> inside the summary, around the summary slot (MUI: MuiAccordion-heading)';
        content: 'The same <h3> (MUI: MuiAccordionSummary-content)';
        expandIcon: 'Wrapper of the expand-icon slot (MUI: MuiAccordionSummary-expandIconWrapper)';
        details: 'Wrapper of the default slot (MUI: MuiAccordionDetails-root)';
        actions: 'Wrapper of the actions slot (MUI: MuiAccordionActions-root)';
    };
    slots: {
        summary: 'The summary text (MUI: AccordionSummary children)';
        'expand-icon': 'Turned upside down when expanded. MUI: AccordionSummary expandIcon';
        '': 'The details (MUI: AccordionDetails children)';
        actions: 'Buttons at the bottom right (MUI: AccordionActions children)';
    };
}

export type Package = [AccordionInfo];
