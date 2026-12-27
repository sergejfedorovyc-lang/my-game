/* ============================================================
   Сила и мутации соперников.
   Соперник растёт вместе с рейтингом игрока (FOE_LADDER): k — во сколько
   раз он сильнее обычного героя; здоровье растёт как k^1.4, атака как k^0.6,
   поэтому бои становятся длиннее, а не заканчиваются с одного удара.
   С лиги «Золото» соперники выходят с настоящими ветками своих древ,
   и их видно на модели.
   ============================================================ */
import { PLAY } from '../data/cast.js';
import { BODY, TREES, foeK } from '../data/evolution.js';
import { ZONES, geneF } from '../data/genes.js';
import { evoEffects, evoLook, evoSteps, evoUlt, readBody, writeBody } from './evo.js';
import { mergeEff } from './effects.js';
import { active, blankGen, geneEffects, geneLook, kinship, ref, setLv, wear } from './genome.js';
import { league } from './rules.js';
import { S } from '../core/save.js';

/* насколько герой как соперник сильнее среднего при одинаковых числах (посчитано боями) */
export const FOE_HERO=[1.04,1.22,1.08,.93,.91,.85,.86,.87,1.08];
/* сколько ступеней направления и частей тела у соперника по лигам */
const STEPS=[0,0,2,3,4,4,4],TIERS=[0,0,1,2,3,4,4],LVL=[1,1,2,4,6,8,10];
/* во сколько мутации усиливают соперника (логарифм): на столько же убавляем его числа */
const PATH_K=[.08,.10,.12,.25],BODY_K=[.045,.05,.06,.085];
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
 const g=blankGen(),others=PLAY.filter(d=>d!==id),take=a=>a.splice(Math.floor(rnd()*a.length),1)[0];
 const d0=take(others),ds=[d0,others.length?take(others):d0],zs=ZONES.slice();let power=0;
 for(let k=0;k<GENES[rank];k++){
  /* глаза и лапы — редкость: только у тех, у кого генов уже много */
  const pool=zs.filter(z=>z.tier<2||GENES[rank]>=6),z=pool[Math.floor(rnd()*pool.length)];zs.splice(zs.indexOf(z),1);
  const r=ref(ds[rnd()<.65?0:1],z.id);setLv(g,r,GENE_LVL[rank]);wear(g,r);power+=GENE_K[z.tier]*geneF(GENE_LVL[rank]);
 }
 /* врождённая сила зверя-донора: сколько она добавляет, посчитано боями */
 for(const v of Object.values(kinship(id,g)))power+=.04+.12*v;
 return{g,power};
}
/* во сколько раз развитый герой игрока сильнее такого же без улучшений: уровень, звёзды, древо и геном по той же мерке, что у соперников */
export function heroK(i){
 const lv=S.native[i]||0,st=S.ascend[i]||0,e=S.evo[i];
 let l=.5*Math.log((1+.09*lv)*(1+.085*lv)*(1+.18*st)**2);
 for(let k=0;k<evoSteps(i,e);k++)l+=PATH_K[k];
 BODY.forEach((_,pi)=>readBody(e,pi).forEach((x,t)=>{if(x)l+=BODY_K[t]*(.5+.05*x.lv)}));
 for(const x of active(i))l+=GENE_K[ZONES[x.zi].tier]*geneF(x.lv);
 for(const v of Object.values(kinship(i)))l+=.04+.12*v;
 return Math.exp(l);
}
export function botEvo(id,mmr,rnd=Math.random){
 const rank=league(mmr);
 let k=foeK(mmr)/FOE_HERO[id],E={},look='',ult=null;
 if(rank>=2){
  const r=randomEvo(id,rank,rnd);
  E=evoEffects(id,r.e);look=evoLook(id,r.e);ult=evoUlt(id,r.e);
  k/=Math.exp(r.power);                 /* мутации уже дают силу, числа берём чуть меньше */
 }
 const gn=randomGen(id,rank,rnd);
 if(gn.power){E=mergeEff([E,geneEffects(id,gn.g)]);look=[look,geneLook(id,gn.g)].filter(Boolean).join(',');k/=Math.exp(gn.power)}
 return{k,look,ult,aff:kinship(id,gn.g),E:{...E,hp:(1+(E.hp||0))*Math.pow(k,1.4)-1,atk:(1+(E.atk||0))*Math.pow(k,.6)-1}};
}
