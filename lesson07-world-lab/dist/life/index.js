// One registration point. Additional packs supply authored cells, not render loops.
import {createWorldLife} from './runtime.js';
import {harborScenes} from './harbor-scenes.js';

export function createLife(parent,surface,options){
 return createWorldLife(parent,surface,[...harborScenes],options);
}
