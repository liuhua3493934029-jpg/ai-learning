// One registration point. Additional packs supply authored cells, not render loops.
import {createWorldLife} from './runtime.js';
import {harborScenes} from './harbor-scenes.js';
import {oceanScenes} from './ocean-scenes.js';
import {landScenes} from './land-scenes.js';
import {industryScenes} from './industry-scenes.js';
import {skyScenes} from './sky-scenes.js';
import {routeLinkScenes} from './route-links.js';
import {makeKingdomScenes} from '../living-kingdom-detail.js';
import {makeTeaScenes} from './social-tea.js';
import {makePlazaScenes} from './social-plaza.js';
import {makeKingdomSocialScenes} from './social-kingdom.js';
import {makeHarborSocialScenes} from './social-harbor.js';
import {makeSnowSocialScenes} from './social-snow.js';
import {makeSkySocialScenes} from './social-sky.js';

export function createLife(parent,surface,options){
 // Zero excludes all social cells entirely, including staging capacity.
 const config={...options,surface};
 const social=options.socialCount?[...makeTeaScenes(config),...makePlazaScenes(config)]:[];
 if(options.socialCount&&options.socialWave>=2)social.push(...makeKingdomSocialScenes(config),...makeHarborSocialScenes(config));
 if(options.socialCount&&options.socialWave===3)social.push(...makeSnowSocialScenes(config),...makeSkySocialScenes(config));
 return createWorldLife(parent,surface,[...harborScenes,...oceanScenes,...landScenes,...industryScenes,...skyScenes,...routeLinkScenes(options.rails),...makeKingdomScenes(surface),...social],options);
}
