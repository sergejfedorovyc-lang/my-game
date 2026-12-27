/* ============================================================
   3D не показалось: что сказать игроку и как попробовать снова.
   Строка стоит на главном экране и в бою вместо «Загружаю модель», в ней причина словами и код для снимка экрана.
   Полная сводка — «Профиль», «Настройки», «Проверить 3D».
   ============================================================ */
import { T } from '../core/i18n.js';
import { trouble } from './glb.js';
import { ASSETS, HERO_GLB, ensureAsset, heroFile } from './models.js';
import { evoAsset, evoFile, evoReady } from './evo3d.js';
import { geneAsset, geneReady, hasGenes, onlyEvo } from './gene3d.js';

const WORDS={
 B:()=>T('браузер не пустил файл модели','браузер не пустив файл моделі','the browser blocked the model file'),
 I:()=>T('телефон не в сети','телефон не в мережі','the phone is offline'),
 S:()=>T('связь оборвалась','звʼязок обірвався','the connection dropped'),
 T:()=>T('интернет слишком медленный','інтернет надто повільний','the internet is too slow'),
 H:n=>T(`сайт ответил ошибкой ${n}`,`сайт відповів помилкою ${n}`,`the site answered with error ${n}`),
 D:()=>T('файл пришёл повреждённым','файл прийшов пошкодженим','the file arrived damaged'),
 G:()=>T('браузер не включил 3D-графику','браузер не увімкнув 3D-графіку','the browser did not turn on 3D graphics')
};
export const reason=c=>WORDS[c[0]]?.(c.slice(1))||c;
/* файлы, без которых герой неполный */
function files(id,look=''){
 const k=HERO_GLB[id],l=[];
 if(!ASSETS[k])l.push(heroFile(id));
 if(onlyEvo(look)&&!evoReady(k))l.push(evoFile(k));
 if(hasGenes(look)&&!geneReady())l.push('models/genes.glb');
 return l;
}
/* null — всё в порядке или ещё грузится; иначе строка для экрана */
export function why(id,look=''){
 for(const f of files(id,look)){const q=trouble[f];if(!q)continue;
  if(q.again)return T('Пробую ещё раз…','Пробую ще раз…','Trying again…');
  return T(`3D не загрузилось: ${reason(q.c)}`,`3D не завантажилося: ${reason(q.c)}`,`3D did not load: ${reason(q.c)}`)+'. '+T('Нажми, чтобы попробовать снова','Натисни, щоб спробувати знову','Tap to try again')+'. '+T('Код','Код','Code')+' '+q.c+', '+f.replace(/^models\/|\.glb$/g,'');
 }
 return null;
}
/* сама игра просит недостающее ещё раз: сначала через 5 секунд, потом всё реже, до 30 */
let asked=0;
export function ask3D(id,look,t){
 const l=files(id,look);if(!l.length)return;
 const n=Math.max(0,...l.map(f=>trouble[f]?.n||0));if(Math.abs(t-asked)<Math.min(30,5+5*n))return;
 asked=t;load(id,look);
}
export function retry3D(id,look=''){
 for(const f of files(id,look))if(trouble[f])trouble[f].again=true;
 load(id,look);
}
function load(id,look){
 const k=HERO_GLB[id];ensureAsset(k,true);if(onlyEvo(look))evoAsset(k);if(hasGenes(look))geneAsset();
}
/* сводка для окна «Проверить 3D» */
export function report3D(gl){
 const all=['goose','capy','owl','wolverine','raccoon','badger','opossum','hamster'],ok=all.filter(k=>ASSETS[k]).length,bad=Object.entries(trouble);
 let card='—',max=0;try{const e=gl?.getExtension('WEBGL_debug_renderer_info');card=gl?gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER):'—';max=gl?gl.getParameter(gl.MAX_TEXTURE_SIZE):0}catch{}
 return [
  [T('3D-графика','3D-графіка','3D graphics'),gl?T('работает','працює','works'):reason('G')],
  [T('Видеокарта','Відеокарта','Graphics chip'),card+(max?', '+max:'')],
  [T('Модели','Моделі','Models'),T(`загружено ${ok} из 8, остальные придут, когда понадобятся`,`завантажено ${ok} із 8, решта прийде, коли знадобиться`,`${ok} of 8 loaded, the rest come when needed`)],
  ...bad.map(([f,q])=>[f.replace('models/',''),`${reason(q.c)}. ${q.c}, ${q.m}, ×${q.n}`]),
  [T('Сайт','Сайт','Site'),location.hostname],
  [T('Браузер','Браузер','Browser'),navigator.userAgent]
 ];
}
