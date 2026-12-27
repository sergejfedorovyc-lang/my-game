/* ============================================================
   Правила древа эволюции: что у героя выращено, что можно купить,
   сколько это даёт в бою и что из этого видно на 3D-модели.

   Запись в сохранении: S.evo[герой]={p:'dragon',s:'ab',b:['a4b1----','--------'],free:1}
   p — направление (раз выбрано, значит мутация I уже есть),
   s — выбор на развилках II–IV,
   b — части тела: на ступень два знака, сторона и уровень (1–9, A = 10),
   free — первый сброс ещё бесплатный.
   ============================================================ */
import { LENGTH, TICK } from '../battle/pace.js';
import { S } from '../core/save.js';
import { T } from '../core/i18n.js';
import { BODY, BODY_GATE, BODY_MAX, PATH_COST, PATH_GATE, RESET_REFUND, RESET_REFUND_AD, SWITCH_COST, TREES, bodyCost } from '../data/evolution.js';
import { levelEff, mergeEff } from './effects.js';
import { allBits, cheapest, geneEffects, geneLook, takeBits } from './genome.js';
import { currentStats, partPrice } from './rules.js';

export const hasTree=i=>!!TREES[i];
export const evoOf=i=>S.evo[i];
const lvOf=c=>c==='-'||!c?0:parseInt(c,16)||0;
export function readBody(e,pi){
 const str=e.b[pi]||'';
 return BODY[pi].tiers.map((_,t)=>{const side=str[t*2],lv=lvOf(str[t*2+1]);return side==='a'||side==='b'?{side,k:side==='a'?0:1,lv:Math.max(1,lv)}:null});
}
export function writeBody(e,pi,arr){
 e.b[pi]=arr.map(x=>x?x.side+Math.min(BODY_MAX,x.lv).toString(16):'--').join('');
}
export const pathOf=(i,e=evoOf(i))=>TREES[i]?.paths.find(p=>p.id===e.p)||null;
/* выращенные мутации направления */
export function pathNodes(i,e=evoOf(i)){
 const p=pathOf(i,e);if(!p)return[];
 const out=[p.steps[0][0]];
 for(let k=0;k<e.s.length&&k<3;k++)out.push(p.steps[k+1][e.s[k]==='b'?1:0]);
 return out;
}
export const evoSteps=(i,e=evoOf(i))=>e.p?1+e.s.length:0;

/* ---------- числа для боя ---------- */
export { levelEff, mergeEff };
export function evoEffects(i,e=evoOf(i)){
 if(!TREES[i]||!e)return{};
 const list=pathNodes(i,e).map(n=>n.eff);
 const fin=pathNodes(i,e)[3];if(fin?.ult)list.push({ultFx:fin.ult.fx});
 BODY.forEach((_,pi)=>readBody(e,pi).forEach((x,t)=>{if(x)list.push(levelEff(BODY[pi].tiers[t][x.k].eff,x.lv))}));
 return mergeEff(list);
}
/* имя ульты после финальной мутации */
export const evoUlt=(i,e=evoOf(i))=>TREES[i]&&e?pathNodes(i,e)[3]?.ult||null:null;
/* характеристики героя с учётом древа; уклонение не растёт выше EVA_MAX, иначе героя нельзя было бы задеть */
export const EVA_MAX=60;
export function applyEvoStats(h,E){
 const o={...h};
 o.hp=Math.round(h.hp*(1+(E.hp||0)));o.atk=Math.round(h.atk*(1+(E.atk||0)));o.arm=h.arm+(E.arm||0);
 o.spd=+(h.spd*(1+(E.spd||0))).toFixed(3);o.eva=Math.min(EVA_MAX,h.eva+(E.eva||0));o.crit=h.crit+(E.crit||0);
 return o;
}
/* ---------- вид на модели: 'dragon.I,dragon.IIa,h1a@3' (после @ размер детали 1–4) ---------- */
export const visualStage=lv=>lv>=10?4:lv>=7?3:lv>=4?2:1;
export function evoLook(i,e=evoOf(i)){
 if(!TREES[i]||!e)return'';
 const out=pathNodes(i,e).map(n=>e.p+'.'+n.id);
 BODY.forEach((_,pi)=>readBody(e,pi).forEach((x,t)=>{if(x)out.push(BODY[pi].tiers[t][x.k].id+'@'+visualStage(x.lv))}));
 return out.join(',');
}
export const blankEvo=()=>({p:'',s:'',b:BODY.map(p=>'--'.repeat(p.tiers.length)),free:1});

/* ---------- покупки ----------
   ref: 'dragon.IIa' для направления, 'h1a' для части тела */
export function findNode(i,ref){
 if(ref.includes('.')){
  const [pid,nid]=ref.split('.'),p=TREES[i]?.paths.find(x=>x.id===pid);if(!p)return null;
  const step=p.steps.findIndex(s=>s.some(n=>n.id===nid));if(step<0)return null;
  const k=p.steps[step].findIndex(n=>n.id===nid);
  return{kind:'path',path:p,step,k,node:p.steps[step][k],other:p.steps[step][1-k]||null};
 }
 for(let pi=0;pi<BODY.length;pi++)for(let t=0;t<BODY[pi].tiers.length;t++){
  const k=BODY[pi].tiers[t].findIndex(n=>n.id===ref);
  if(k>=0)return{kind:'body',pi,part:BODY[pi],step:t,k,node:BODY[pi].tiers[t][k],other:BODY[pi].tiers[t][1-k]};
 }
 return null;
}
/* состояние: owned (есть), open (можно брать), other (выбрано другое), locked (сначала прошлая ступень) */
export function nodeState(i,ref,e=evoOf(i)){
 const f=findNode(i,ref);if(!f)return{st:'locked'};
 if(f.kind==='path'){
  const steps=evoSteps(i,e);
  if(e.p&&e.p!==f.path.id)return{st:'other',f};
  if(f.step<steps)return{st:f.step===0||(e.s[f.step-1]==='b'?1:0)===f.k?'owned':'other',f,lv:0};
  const gate=PATH_GATE[f.step];
  if(f.step>steps)return{st:'locked',f,gate};
  return{st:'open',f,gate,gated:S.native[i]<gate,cost:PATH_COST[f.step]};
 }
 const cur=readBody(e,f.pi),x=cur[f.step],gate=BODY_GATE[f.step];
 if(x)return x.k===f.k
  ?{st:'owned',f,lv:x.lv,cost:x.lv<BODY_MAX?bodyCost(f.step,x.lv+1):null}
  :{st:'other',f,lv:x.lv,swap:swapCost(f.step,x.lv)};
 if(f.step>0&&!cur[f.step-1])return{st:'locked',f,gate};
 return{st:'open',f,gate,gated:S.native[i]<gate,cost:bodyCost(f.step,1)};
}
export function swapCost(t,lv){
 let g=0,d=0;for(let l=1;l<=lv;l++){const c=bodyCost(t,l);g+=c.gold;d+=c.dna}
 return{gold:Math.round(g*SWITCH_COST/10)*10,dna:Math.round(d*SWITCH_COST/5)*5,tr:0};
}
/* чем платим за ступени II–IV: любые части соперников (сначала обычные), а если их мало — сыворотки не из слотов */
export function trophiesFor(n){
 const b=cheapest(n);
 return b.concat(S.inventory.filter(p=>!S.slots.includes(p.id)).sort((a,b)=>partPrice(a)-partPrice(b)).slice(0,n-b.length));
}
/* сколько всего есть */
export const trophyStock=()=>allBits()+S.inventory.filter(p=>!S.slots.includes(p.id)).length;
export function missing(cost){
 return{gold:Math.max(0,cost.gold-S.gold),dna:Math.max(0,cost.dna-S.dna),tr:Math.max(0,(cost.tr||0)-trophiesFor(cost.tr||0).length)};
}
export const canPay=cost=>{const m=missing(cost);return !m.gold&&!m.dna&&!m.tr};
function pay(cost,takeItem){
 S.gold-=cost.gold;S.dna-=cost.dna;
 for(const p of trophiesFor(cost.tr||0))p.r?takeBits([p]):takeItem(p.id);
}
/* вырастить мутацию или поднять её уровень; true — получилось */
export function growNode(i,ref,takeItem){
 const s=nodeState(i,ref),e=evoOf(i),f=s.f;
 if(!f||(s.st!=='open'&&!(s.st==='owned'&&s.cost))||s.gated||!canPay(s.cost))return false;
 pay(s.cost,takeItem);
 grow(i,f,e);
 return true;
}
export function grow(i,f,e){
 if(f.kind==='path'){if(f.step===0){e.p=f.path.id;e.s=''}else e.s+=f.k?'b':'a';return}
 const a=readBody(e,f.pi),x=a[f.step];
 a[f.step]=x?{...x,lv:Math.min(BODY_MAX,x.lv+1)}:{side:f.k?'b':'a',k:f.k,lv:1};
 writeBody(e,f.pi,a);
}
/* сменить сторону развилки у части тела: уровень остаётся */
export function swapNode(i,ref){
 const s=nodeState(i,ref);if(s.st!=='other'||!s.swap||!canPay(s.swap))return false;
 pay(s.swap);
 const e=evoOf(i),a=readBody(e,s.f.pi);
 a[s.f.step]={side:s.f.k?'b':'a',k:s.f.k,lv:a[s.f.step].lv};
 writeBody(e,s.f.pi,a);
 return true;
}
/* сколько вложено и сколько вернёт полный сброс */
export function spentOn(i,e=evoOf(i)){
 const o={gold:0,dna:0,tr:0};
 for(let k=0;k<evoSteps(i,e);k++){o.gold+=PATH_COST[k].gold;o.dna+=PATH_COST[k].dna;o.tr+=PATH_COST[k].tr}
 BODY.forEach((_,pi)=>readBody(e,pi).forEach((x,t)=>{if(x)for(let l=1;l<=x.lv;l++){const c=bodyCost(t,l);o.gold+=c.gold;o.dna+=c.dna}}));
 return o;
}
export function resetRefund(i,ad=false){
 const e=evoOf(i),s=spentOn(i,e),k=e.free?1:(ad||S.premium)?RESET_REFUND_AD:RESET_REFUND;
 return{gold:Math.round(s.gold*k),dna:Math.round(s.dna*k),k,free:!!e.free};
}
export function resetEvo(i,ad=false){
 const r=resetRefund(i,ad);
 S.gold+=r.gold;S.dna+=r.dna;
 S.evo[i]={...blankEvo(),free:0};
 return r;
}
/* сколько мутаций выращено всего */
export const evoCount=(i,e=evoOf(i))=>evoSteps(i,e)+BODY.reduce((n,_,pi)=>n+readBody(e,pi).filter(Boolean).length,0);

/* ---------- подписи эффектов ---------- */
const nf=(v,d=1)=>{const s=(+(+v).toFixed(d)).toString();return S.lang==='en'?s:s.replace('.',',')};
const pc=(v,d=1)=>nf(v*100,d)+'%';
export const EFF_TEXT={
 atk:v=>T(`урон +${pc(v)}`,`шкода +${pc(v)}`,`damage +${pc(v)}`),
 hp:v=>T(`здоровье +${pc(v)}`,`здоровʼя +${pc(v)}`,`health +${pc(v)}`),
 arm:v=>T(`броня +${nf(v)}`,`броня +${nf(v)}`,`armor +${nf(v)}`),
 spd:v=>T(`скорость +${pc(v)}`,`швидкість +${pc(v)}`,`speed +${pc(v)}`),
 eva:v=>T(`уклонение +${nf(v)}%`,`ухилення +${nf(v)}%`,`evasion +${nf(v)}%`),
 crit:v=>T(`шанс крита +${nf(v)}%`,`шанс крита +${nf(v)}%`,`crit chance +${nf(v)}%`),
 critDmg:v=>T(`крит сильнее на ${pc(v)}`,`крит сильніший на ${pc(v)}`,`crits ${pc(v)} stronger`),
 burn:v=>T(`поджигает: ${pc(v.p,0)} урона в секунду, ${v.t} с`,`підпалює: ${pc(v.p,0)} шкоди за секунду, ${v.t} с`,`burns: ${pc(v.p,0)} damage per second for ${v.t}s`),
 poison:v=>T(`отравляет: ${pc(v.p,0)} урона в секунду, ${v.t} с`,`отруює: ${pc(v.p,0)} шкоди за секунду, ${v.t} с`,`poisons: ${pc(v.p,0)} damage per second for ${v.t}s`),
 bleed:v=>T(`кровотечение: ${pc(v.p,0)} урона в секунду, ${v.t} с`,`кровотеча: ${pc(v.p,0)} шкоди за секунду, ${v.t} с`,`bleeding: ${pc(v.p,0)} damage per second for ${v.t}s`),
 stunHit:v=>T(`${pc(v.c,0)} ударов оглушают на ${nf(v.t)} с`,`${pc(v.c,0)} ударів оглушують на ${nf(v.t)} с`,`${pc(v.c,0)} of hits stun for ${nf(v.t)}s`),
 slowHit:v=>T(`${pc(v.c,0)} ударов замедляют на ${nf(v.t)} с`,`${pc(v.c,0)} ударів сповільнюють на ${nf(v.t)} с`,`${pc(v.c,0)} of hits slow for ${nf(v.t)}s`),
 life:v=>T(`лечит на ${pc(v)} нанесённого урона`,`лікує на ${pc(v)} завданої шкоди`,`heals ${pc(v)} of damage dealt`),
 regen:v=>T(`лечит около ${pc(v*TICK*60)} здоровья за минуту боя`,`лікує близько ${pc(v*TICK*60)} здоровʼя за хвилину бою`,`heals about ${pc(v*TICK*60)} health per minute of battle`),
 reflect:v=>T(`возвращает ${pc(v)} полученного урона`,`повертає ${pc(v)} отриманої шкоди`,`returns ${pc(v)} of damage taken`),
 taken:v=>T(`получает на ${pc(v)} меньше урона`,`отримує на ${pc(v)} менше шкоди`,`takes ${pc(v)} less damage`),
 first:v=>T(`первый удар боя сильнее на ${pc(v,0)}`,`перший удар бою сильніший на ${pc(v,0)}`,`first strike of the fight ${pc(v,0)} stronger`),
 low:v=>T(`урон +${pc(v)}, когда здоровья меньше 35%`,`шкода +${pc(v)}, коли здоровʼя менше 35%`,`damage +${pc(v)} below 35% health`),
 exec:v=>T(`урон +${pc(v)} по врагу ниже 30% здоровья`,`шкода +${pc(v)} по ворогу нижче 30% здоровʼя`,`damage +${pc(v)} to enemies below 30% health`),
 pen:v=>T(`пробивает ${pc(v)} брони`,`пробиває ${pc(v)} броні`,`ignores ${pc(v)} of armor`),
 echo:v=>T(`каждый ${v.n}-й удар повторяется на ${pc(v.m,0)}`,`кожен ${v.n}-й удар повторюється на ${pc(v.m,0)}`,`every ${v.n}th hit repeats at ${pc(v.m,0)}`),
 counter:v=>T(`${pc(v.c,0)} шанс ответить ударом на ${pc(v.m,0)}`,`${pc(v.c,0)} шанс відповісти ударом на ${pc(v.m,0)}`,`${pc(v.c,0)} chance to strike back at ${pc(v.m,0)}`),
 barrier0:v=>T(`щит на ${pc(v)} здоровья в начале боя`,`щит на ${pc(v)} здоровʼя на початку бою`,`shield worth ${pc(v)} health at the start`),
 barrier:v=>T(`каждые ${v.t} с щит примерно на ${pc(v.v*TICK,1)} здоровья`,`кожні ${v.t} с щит приблизно на ${pc(v.v*TICK,1)} здоровʼя`,`every ${v.t}s a shield worth about ${pc(v.v*TICK,1)} health`),
 sting:v=>T(`каждые ${v.t} с сам бьёт на ${pc(v.m,0)} урона`,`кожні ${v.t} с сам бʼє на ${pc(v.m,0)} шкоди`,`every ${v.t}s stings for ${pc(v.m,0)} damage`),
 revive:v=>T(`раз за бой встаёт с ${pc(v,0)} здоровья`,`раз за бій встає з ${pc(v,0)} здоровʼя`,`once a fight revives with ${pc(v,0)} health`),
 ult:v=>T(`ульта сильнее на ${pc(v)}`,`ульта сильніша на ${pc(v)}`,`ultimate ${pc(v)} stronger`),
 adr:v=>T(`ульта копится быстрее на ${pc(v)}`,`ульта накопичується швидше на ${pc(v)}`,`ultimate charges ${pc(v)} faster`),
 parry:v=>T(`парирование сильнее на ${pc(v)}`,`парирування сильніше на ${pc(v)}`,`parry ${pc(v)} stronger`),
 parryWin:v=>T(`на парирование на ${pc(v,0)} больше времени`,`на парирування на ${pc(v,0)} більше часу`,`${pc(v,0)} more time to parry`),
 combo:v=>T(`длинная серия ударов сильнее ещё на ${pc(v,0)}`,`довга серія ударів сильніша ще на ${pc(v,0)}`,`long combos up to ${pc(v,0)} stronger`),
 ccRes:v=>T(`оглушение и замедление короче на ${pc(v,0)}`,`оглушення й сповільнення коротші на ${pc(v,0)}`,`stuns and slows ${pc(v,0)} shorter`),
 dotRes:v=>T(`яд, огонь и кровь слабее на ${pc(v,0)}`,`отрута, вогонь і кров слабші на ${pc(v,0)}`,`venom, fire and bleeding ${pc(v,0)} weaker`),
 healParry:v=>T(`парирование и блок лечат ${pc(v/LENGTH)} здоровья`,`парирування й блок лікують ${pc(v/LENGTH)} здоровʼя`,`parry and block heal ${pc(v/LENGTH)} health`),
 adrSteal:v=>T(`каждый удар крадёт ${nf(v/LENGTH)}% ульты`,`кожен удар краде ${nf(v/LENGTH)}% ульти`,`every hit steals ${nf(v/LENGTH)}% of the ultimate`),
 reviveUp:v=>T(`своё воскрешение возвращает на ${pc(v,0)} больше здоровья`,`власне воскресіння повертає на ${pc(v,0)} більше здоровʼя`,`own revival returns ${pc(v,0)} more health`),
 gold:v=>T(`золото за победу +${pc(v,0)}`,`золото за перемогу +${pc(v,0)}`,`gold per win +${pc(v,0)}`),
 loot:v=>T(`шанс добычи +${pc(v,0)}`,`шанс здобичі +${pc(v,0)}`,`loot chance +${pc(v,0)}`),
 antiheal:v=>T(`враг лечится на ${pc(v,0)} слабее`,`ворог лікується на ${pc(v,0)} слабше`,`enemy heals ${pc(v,0)} less`)
};
export const effLines=eff=>Object.entries(eff).filter(([k])=>EFF_TEXT[k]).flatMap(([k,v])=>[].concat(v).map(x=>EFF_TEXT[k](x)));
/* характеристики героя на экране: уровень, звёзды и древо вместе */
export const heroStats=(i,lv)=>applyEvoStats(currentStats(i,lv),heroEffects(i));
/* древо мутаций и древо генома вместе */
export const heroEffects=i=>mergeEff([evoEffects(i),geneEffects(i)]);
export const fullLook=(i,evo=evoLook(i),gen=geneLook(i))=>[evo,gen].filter(Boolean).join(',');
/* имя героя: с направлением «Дракогусь», с финальной формой «Гусь-Феникс» */
export function evoName(i,e=evoOf(i)){
 const p=e&&pathOf(i,e);if(!p)return null;
 return T(...(pathNodes(i,e)[3]?.n||p.n));
}
/* имя бойца по его виду: «Дракогусь», а с финальной мутацией «Гусь-Феникс» */
export function lookName(i,look){
 const refs=(look||'').split(',').filter(x=>x.includes('.'));if(!TREES[i]||!refs.length)return null;
 const [pid,nid]=refs[refs.length-1].split('.'),p=TREES[i].paths.find(x=>x.id===pid),fin=p?.steps[3].find(n=>n.id===nid);
 return p?T(...(fin?.n||p.n)):null;
}
