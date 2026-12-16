// One registration point. Additional packs supply authored cells, not render loops.
import {createWorldLife} from './runtime.js';
import {harborScenes} from './harbor-scenes.js';
import {oceanScenes} from './ocean-scenes.js';
import {landScenes} from './land-scenes.js';
import {industryScenes} from './industry-scenes.js';
import {skyScenes} from './sky-scenes.js';
import {routeLinkScenes} from './route-links.js';
import {makeKingdomScenes} from '../living-kingdom-detail.js';

export function createLife(parent,surface,options){
 return createWorldLife(parent,surface,[...harborScenes,...oceanScenes,...landScenes,...industryScenes,...skyScenes,...routeLinkScenes(options.rails),...makeKingdomScenes(surface)],options);
}
