/* ============================================================
   Сила и мутации соперников.
   Соперник растёт вместе с рейтингом игрока (FOE_LADDER): k — во сколько
   раз он сильнее обычного героя; здоровье растёт как k^1.4, атака как k^0.6,
   поэтому бои становятся длиннее, а не заканчиваются с одного удара.
   С лиги «Золото» у соперников появляются мутации. Гусь выходит с настоящими
   ветками древа, и их видно на модели; остальным пока даём небольшой общий набор.
   ============================================================ */
import { BODY, TREES, foeK } from '../data/evolution.js';
import { ZONES, geneF } from '../data/genes.js';
import { evoEffects, evoLook, evoUlt, writeBody } from './evo.js';
import { mergeEff } from './effects.js';
import { blankGen, geneEffects, geneLook, kinship, ref, setLv, wear } from './genome.js';
import { league } from './rules.js';

/* насколько герой как соперник сильнее среднего при одинаковых числах (посчитано боями) */
export const FOE_HERO=[1.15,1.35,.94,1.28,.79,1.1,.93,.75];
/* у остальных героев древа ещё нет: дальше этого рейтинга их соперники не крепчают, иначе упрутся в стену */
export const NO_TREE_CAP=900;
export const FOE_EVO={poison:{p:.08,t:4},stunHit:{c:.05,t:.6},slowHit:{c:.08,t:1.5},regen:.003,crit:4,eva:2};
/* сколько ступеней направления и частей тела у соперника-гуся по лигам */
const STEPS=[0,0,2,3,4,4,4],TIERS=[0,0,1,2,3,4,4],LVL=[1,1,2,4,6,8,10];
const PATH_K=[.04,.05,.055,.1],BODY_K=[.02,.024,.028,.034];
export function randomEvo(id,rank,rnd=Math.random){
 const ab=()=>rnd()<.5?'a':'b',tree=TREES[id],e={p:'',s:'',b:[],free:1};
 let power=0;
 if(STEPS[rank]){
  e.p=tree.paths[Math.floor(rnd()*tree.paths.length)].id;
  for(let k=1;k<STEPS[rank];k++)e.s+=ab();
  for(let k=0;k<STEPS[rank];k++)power+=PATH_K[k];
 }
 BODY.forEach((p,pi)=>writeBody(e,pi,p.tiers.map((_,t)=>{
  if(t>=TIERS[rank])return null;
  power+=BODY_K[t]*(.5+.05*LVL[rank]);
  return{side:ab(),lv:LVL[rank]};
 })));
 return{e,power};
}
/* чужие гены соперника по лигам: сколько и какого уровня; два зверя-донора, чтобы складывалось родство */
const GENES=[0,0,1,2,4,6,8],GENE_LVL=[1,1,1,2,3,4,5],GENE_K=[.03,.04,.058,.078];
export function randomGen(id,rank,rnd=Math.random){
 const g=blankGen(),others=[0,1,2,3,4,5,6,7].filter(d=>d!==id),take=a=>a.splice(Math.floor(rnd()*a.length),1)[0];
 const ds=[take(others),take(others)],zs=ZONES.slice();let power=0;
 for(let k=0;k<GENES[rank];k++){
  /* глаза и лапы — редкость: только у тех, у кого генов уже много */
  const pool=zs.filter(z=>z.tier<2||GENES[rank]>=6),z=pool[Math.floor(rnd()*pool.length)];zs.splice(zs.indexOf(z),1);
  const r=ref(ds[rnd()<.65?0:1],z.id);setLv(g,r,GENE_LVL[rank]);wear(g,r);power+=GENE_K[z.tier]*geneF(GENE_LVL[rank]);
 }
 /* врождённая сила зверя-донора: сколько она добавляет, посчитано боями */
 for(const v of Object.values(kinship(id,g)))power+=.04+.12*v;
 return{g,power};
}
export function botEvo(id,mmr,rnd=Math.random){
 const rank=league(mmr);
 let k=foeK(mmr)/FOE_HERO[id],E={},look='',ult=null;
 if(rank>=2){
  if(TREES[id]){
   const r=randomEvo(id,rank,rnd);
   E=evoEffects(id,r.e);look=evoLook(id,r.e);ult=evoUlt(id,r.e);
   k/=Math.exp(r.power);                 /* мутации уже дают силу, числа берём чуть меньше */
  }else E={...FOE_EVO};
 }
 const gn=randomGen(id,rank,rnd);
 if(gn.power){E=mergeEff([E,geneEffects(id,gn.g)]);look=[look,geneLook(id,gn.g)].filter(Boolean).join(',');k/=Math.exp(gn.power)}
 return{k,look,ult,aff:kinship(id,gn.g),E:{...E,hp:(1+(E.hp||0))*Math.pow(k,1.4)-1,atk:(1+(E.atk||0))*Math.pow(k,.6)-1}};
}
