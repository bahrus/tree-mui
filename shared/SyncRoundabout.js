// @ts-check
import { RoundaboutFeature } from 'roundabout-lib/roundaboutFeature.js';
import { assignGingerly } from 'assign-gingerly/assignGingerly.js';

/**
 * RoundaboutFeature applies `defaultPropVals` and the values parsed from
 * attributes (withAttrs) fire-and-forget, after an `import()`.  So a property
 * set right after the element is defined (by soak-up during SSR hydration, or
 * by a framework) is overwritten a moment later: `label` went back to "" and
 * `value` to null.
 *
 * This subclass takes both out of what it hands the base class, and applies
 * them itself, synchronously, while the element upgrades.  Anything set after
 * `customElements.whenDefined()` then wins, as it should.
 *
 * Remove it once roundabout applies them synchronously itself.
 */
export default class SyncRoundabout extends RoundaboutFeature {
    /**
     * assignFeatures only calls an `onAssigned` the spawn class defines itself
     * (Object.hasOwn), so the inherited one must be redeclared.
     * @param {any} ctr
     * @param {any} featureConfig
     * @param {string} key
     */
    static async onAssigned(ctr, featureConfig, key) {
        await super.onAssigned(ctr, featureConfig);
    }

    /**
     * @param {HTMLElement} hostElement
     * @param {any} ctx
     * @param {any} [initVals]
     */
    constructor(hostElement, ctx, initVals) {
        const { defaultPropVals, initialPropVals, ...raConfig } = ctx.injection.customData.raConfig;
        super(hostElement, {
            ...ctx,
            injection: {
                ...ctx.injection,
                customData: { ...ctx.injection.customData, raConfig },
            },
        }, undefined);
        const vals = { ...(initialPropVals || defaultPropVals), ...initVals };
        if (Object.keys(vals).length > 0) {
            assignGingerly(hostElement, vals, raConfig.assignOptions);
        }
    }
}
