// @ts-check
import { FaceUp } from 'el-maker/face-up/FaceUp.js';

/**
 * face-up for an element whose value comes from a native <input>, <textarea>
 * or <select> in its shadow root.  It fills gaps in face-up and roundabout
 * that every such element in this suite would otherwise hit:
 *
 * 1. `value` is updated synchronously.  Roundabout's event compacts run after
 *    an `await`, so `host.value` lagged one keystroke behind in the host's own
 *    `input` listeners (React-style `onChange` handlers).  A capture listener
 *    on the host runs before them.
 * 2. `change` reaches the host.  The native `change` event is not composed, so
 *    it stops at the shadow root; it is re-dispatched from the host.
 * 3. Form reset puts back the default value.  face-up clears its own copy of
 *    the form value, but not the host's `value`, so the text stayed on screen
 *    while the form submitted nothing.  The default is the `value` attribute
 *    at construction (truth-sourcer later reflects typing into that attribute,
 *    so it can't be read again at reset time).
 * 4. A restored value (back/forward navigation) is copied onto the host.
 * 5. The disabled state, including from an ancestor <fieldset>, is exposed as
 *    `host.formDisabled`, for the element's merges to forward to the native
 *    control (face-up tracks it only internally).
 *
 * Remove the parts that face-up / roundabout take over.
 */
export default class NativeControlFaceUp extends FaceUp {
    /**
     * assignFeatures only calls an `onAssigned` the spawn class defines itself
     * (Object.hasOwn), so the inherited one, which sets `formAssociated`, must
     * be redeclared.
     * @param {typeof HTMLElement} ctr
     * @param {any} featureConfig
     * @param {string} key
     */
    static async onAssigned(ctr, featureConfig, key) {
        await super.onAssigned(ctr, featureConfig, key);
    }

    /** @type {WeakRef<HTMLElement>} */
    #hostRef;

    /** @type {string | null} null (no value attribute) leaves the field out of the form data, as at load */
    #defaultValue;

    /** @type {AbortController | undefined} */
    #ac;

    /**
     * @param {HTMLElement} hostElement
     * @param {any} ctx
     * @param {any} [initVals]
     */
    constructor(hostElement, ctx, initVals) {
        super(hostElement, ctx, initVals);
        this.#hostRef = new WeakRef(hostElement);
        this.#defaultValue = hostElement.getAttribute('value');
    }

    connectedCallback() {
        const host = this.#hostRef.deref();
        if (!host) return;
        this.#ac?.abort();
        this.#ac = new AbortController();
        const { signal } = this.#ac;
        host.addEventListener('input', e => {
            const source = /** @type {any} */ (e.composedPath()[0]);
            if (source !== host && source?.getRootNode() === host.shadowRoot && 'value' in source) {
                /** @type {any} */ (host).value = source.value;
            }
        }, { capture: true, signal });
        // The shadow root may be attached later in this same connect (by
        // templateMaker), so wait a microtask before listening on it.
        queueMicrotask(() => {
            host.shadowRoot?.addEventListener('change', e => {
                if (e.composed) return;
                host.dispatchEvent(new Event('change', { bubbles: true }));
            }, { signal });
        });
    }

    disconnectedCallback() {
        this.#ac?.abort();
    }

    formResetCallback() {
        super.formResetCallback();
        const host = /** @type {any} */ (this.#hostRef.deref());
        if (host) host.value = this.#defaultValue;
    }

    /**
     * @param {string | File | FormData | null} state
     * @param {'restore' | 'autocomplete'} mode
     */
    formStateRestoreCallback(state, mode) {
        super.formStateRestoreCallback(state, mode);
        const host = /** @type {any} */ (this.#hostRef.deref());
        if (host && typeof state === 'string') host.value = state;
    }

    /**
     * @param {boolean} isDisabled
     */
    formDisabledCallback(isDisabled) {
        super.formDisabledCallback(isDisabled);
        const host = /** @type {any} */ (this.#hostRef.deref());
        if (host) host.formDisabled = isDisabled;
    }
}
