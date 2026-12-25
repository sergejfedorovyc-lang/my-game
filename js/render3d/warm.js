/* Модель следующего соперника качаем заранее, пока игрок в капсуле или смотрит итог боя */
import { foeOf, nextFoe } from '../game/hunt.js';
import { use3D } from './scenes.js';
import { HERO_GLB, ensureAsset } from './models.js';
import { evoAsset } from './evo3d.js';
import { geneAsset, hasGenes, onlyEvo } from './gene3d.js';

export function warmFoe(){
 if(!use3D())return;
 const h=nextFoe(),look=foeOf(h).look,k=HERO_GLB[h.id];
 ensureAsset(k).then(()=>{if(onlyEvo(look))evoAsset(k);if(hasGenes(look))geneAsset()});
}
