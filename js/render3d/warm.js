/* Готовим следующий бой заранее, пока игрок в капсуле или смотрит итог: сначала файлы соперника,
   потом, когда капсула спокойна, арену, шейдеры и обоих бойцов. Бой открывается сразу и без рывка. */
import { S } from '../core/save.js';
import { combatant } from '../battle/engine.js';
import { league } from '../game/rules.js';
import { overlayOpen } from '../ui/dom.js';
import { battle, page } from '../ui/state.js';
import { foeOf, nextFoe } from '../game/hunt.js';
import { calm, use3D } from './scenes.js';
import { HERO_GLB, ensureAsset, heroReady } from './models.js';
import { evoAsset } from './evo3d.js';
import { geneAsset, hasGenes, onlyEvo } from './gene3d.js';
import { prepareArena } from './arena3d.js';

const files=(id,look)=>ensureAsset(HERO_GLB[id]).then(ok=>ok&&Promise.all([onlyEvo(look)?evoAsset(HERO_GLB[id]):0,hasGenes(look)?geneAsset():0]));
export function warmFoe(){
 if(!use3D())return;
 const h=nextFoe();files(h.id,foeOf(h).look);
 calm.keep=calm.fn=ready;                             /* капсула сама позовёт, когда успокоится; после смены героя — снова */
}
async function ready(){
 if(!use3D()||battle||S.fight3d===false)return;
 const h=nextFoe(),look=foeOf(h).look,me=S.selected;await files(h.id,look);
 const free=()=>!battle&&!overlayOpen&&page===0&&!document.hidden&&S.selected===me;
 if(!heroReady(h.id,look)||!free()){calm.fn=ready;return}
 /* бойцы те же, что соберёт beginBattle; если что-то разошлось, бой просто соберёт их сам */
 await prepareArena(combatant(me,true),combatant(h.id,false,Math.min(5,league()+h.seed%2),foeOf(h)),S.skin,free,h.seed);
}
