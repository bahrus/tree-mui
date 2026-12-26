//@ts-check

import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';

/** @import { ElMakerConfig } from '../types/el-maker/types' */

/**
 * MUI's ListSubheader is all CSS here, keyed off the host's attributes
 * (color, inset, disable-gutters, disable-sticky): see root.html.  So the
 * element only needs its template.
 * @type {ElMakerConfig<any>}
 */
const features = {
    assignFeatures: {
        templateMaker: {},
    }
};

export function render() {
    return JSON.stringify(features, null, 4);
}

const __filename = fileURLToPath(import.meta.url);
writeFileSync(__filename.replace(/\.mjs$/, '.json'), render(), 'utf8');
