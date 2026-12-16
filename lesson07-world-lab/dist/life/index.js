// One registration point. Additional packs supply authored cells, not render loops.
import {createWorldLife} from './runtime.js';
import {harborScenes} from './harbor-scenes.js';
import {landScenes} from './land-scenes.js';
import {industryScenes} from './industry-scenes.js';
import {makeKingdomScenes} from '../living-kingdom-detail.js';

export function createLife(parent,surface,options){
 return createWorldLife(parent,surface,[...harborScenes,...landScenes,...industryScenes,...makeKingdomScenes(surface)],options);
}
