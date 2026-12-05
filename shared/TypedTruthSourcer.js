// @ts-check
import { TruthSourcer } from 'el-maker/truth-sourcer/TruthSourcer.js';

/**
 * TruthSourcer infers an attribute's type from the property's current value.
 * When the element upgrades, attributeChangedCallback runs before the
 * property has a value, so a boolean attribute such as `multiline` or
 * `required` arrives as the string "" (falsy), and the withAttrs parse then
 * skips it because the property is already set.
 *
 * This subclass is given the boolean attribute names up front
 * (customData.booleanAttributes) and coerces them by presence, as HTML does.
 * Remove it once truth-sourcer learns the types itself.
 */
export default class TypedTruthSourcer extends TruthSourcer {
    /** @type {Set<string>} */
    #booleans;

    /**
     * @param {HTMLElement} hostElement
     * @param {any} ctx
     * @param {any} [initVals]
     */
    constructor(hostElement, ctx, initVals) {
        super(hostElement, ctx, initVals);
        this.#booleans = new Set(ctx?.injection?.customData?.booleanAttributes ?? []);
        this.#hostRef = new WeakRef(hostElement);
    }

    /** @type {WeakRef<HTMLElement> | undefined} */
    #hostRef;

    /**
     * @param {string} name
     * @param {string | null} oldValue
     * @param {string | null} newValue
     */
    attributeChangedCallback(name, oldValue, newValue) {
        const host = /** @type {any} */ (this.#hostRef?.deref());
        if (host && this.#booleans.has(name) && typeof host[name] !== 'boolean') {
            // Seed the type; the base class then keeps it in sync.
            host[name] = newValue !== null;
            return;
        }
        super.attributeChangedCallback(name, oldValue, newValue);
    }
}
