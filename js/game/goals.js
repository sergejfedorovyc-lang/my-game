/* ============================================================
   Ближайшая цель игрока и постепенное открытие разделов.
   Цель одна и всегда с картинкой: игрок видит, кем станет зверь и сколько до этого осталось.
   Разделы открываются по числу боёв: новичок сначала дерётся, потом выбирает мутацию,
   и только потом видит рынок, геном и рейтинг. У тех, кто уже играл, открыто всё.
   ============================================================ */
import { LAB, S } from '../core/save.js';
import { T } from '../core/i18n.js';
import { fmt } from '../core/utils.js';
import { BODY, BODY_GATE, PATH_COST, PATH_GATE, TREES, bodyCost } from '../data/evolution.js';
import { inPlay } from '../data/cast.js';
import { HEROES, short } from '../data/heroes.js';
import { DNA_COST, NATIVE_COST } from '../data/parts.js';
import { evoOf, evoSteps, pathOf, readBody, trophyStock } from './evo.js';
import { allBits, geneCount } from './genome.js';
import { LEAGUES, available, league, leagueName } from './rules.js';

/* сколько боёв нужно, чтобы открылся раздел */
export const GATES={evo:1,kit:2,market:3,tasks:3,rank:5};
export const fights=()=>S.wins+S.losses;
export const isOpen=k=>LAB||fights()>=(GATES[k]??0);
export const genomeOpen=()=>LAB||S.wins>=4||allBits()>0||S.gen.some((_,i)=>geneCount(i)>0);
/* в первых боях на экране только самое нужное: атака, отбить, уклон, ульта */
export const fullPad=()=>LAB||fights()>=2;
export function gateText(k){
 const n=Math.max(1,(GATES[k]??0)-fights());
 return T(`Откроется через ${n} ${n===1?'бой':n<5?'боя':'боёв'}`,`Відкриється через ${n} ${n===1?'бій':n<5?'бої':'боїв'}`,`Opens after ${n} more fight${n===1?'':'s'}`);
}

const ROMAN=['I','II','III','IV'];
/* чего не хватает больше всего и на сколько процентов цель готова */
function towards(c){
 const tr=trophyStock(),o=[];
 if(c.gold>S.gold)o.push([S.gold/c.gold,T(`ещё ${fmt(c.gold-S.gold)} золота`,`ще ${fmt(c.gold-S.gold)} золота`,`${fmt(c.gold-S.gold)} more gold`)]);
 if(c.dna>S.dna)o.push([S.dna/c.dna,T(`ещё ${fmt(c.dna-S.dna)} ДНК`,`ще ${fmt(c.dna-S.dna)} ДНК`,`${fmt(c.dna-S.dna)} more DNA`)]);
 if((c.tr||0)>tr)o.push([tr/c.tr,T(`ещё частей зверей: ${c.tr-tr}`,`ще частин звірів: ${c.tr-tr}`,`${c.tr-tr} more animal parts`)]);
 const parts=[[Math.min(1,S.gold/(c.gold||1)),1],[Math.min(1,S.dna/(c.dna||1)),1]];if(c.tr)parts.push([Math.min(1,tr/c.tr),1]);
 return{k:Math.min(...parts.map(x=>x[0])),text:o.slice(0,2).map(x=>x[1]).join(', '),ready:!o.length};
}
function levelGoal(i){
 const n=S.native[i],t=towards({gold:NATIVE_COST[n],dna:DNA_COST[n]});
 return{hero:i,title:T(`${short(i)}: уровень ${n+1}`,`${short(i)}: рівень ${n+1}`,`${short(i)}: level ${n+1}`),...t,
  text:t.ready?T('Можно поднять уровень','Можна підняти рівень','Level up now'):t.text,a:'evoTab',v:2};
}
/* {ref|hero|gem — картинка, title, text, k: 0..1, ready, a, v} */
export function nextGoal(i=S.selected){
 if(!fights()&&!LAB){const p=TREES[i].paths[0];return{ref:p.id+'.'+p.steps[3][0].id,hero:i,title:T('Начни с первого боя','Почни з першого бою','Start with a fight'),text:T('Потом выберешь, кем станет твой зверь','Потім вибереш, ким стане твій звір','Then choose what your animal becomes'),k:0,ready:false,a:'fight',v:''}}
 const c=isOpen('tasks')?S.contracts.findIndex(x=>!x.claimed&&x.done>=x.need):-1;
 if(c>=0)return{gem:true,title:T('Задание выполнено','Завдання виконано','Task complete'),text:T(`Забери алмазы: ${S.contracts[c].reward}`,`Забери діаманти: ${S.contracts[c].reward}`,`Take your diamonds: ${S.contracts[c].reward}`),k:1,ready:true,a:'tasks',v:''};
 const e=evoOf(i),steps=evoSteps(i,e),lv=S.native[i];
 if(steps<4){
  if(lv<PATH_GATE[steps]&&lv<5)return levelGoal(i);
  const p=pathOf(i,e)||TREES[i].paths[0],t=towards(PATH_COST[steps]);
  const title=!steps?T('Первая мутация','Перша мутація','First mutation'):steps===3?T('Финальная форма','Фінальна форма','Final form'):T(`Мутация ${ROMAN[steps]}`,`Мутація ${ROMAN[steps]}`,`Mutation ${ROMAN[steps]}`);
  return{ref:p.id+'.'+p.steps[steps||3][0].id,hero:i,title,...t,text:t.ready?(steps?T('Можно вырастить','Можна виростити','Ready to grow'):T('Выбери, кем стать','Обери, ким стати','Choose what to become')):t.text,a:'evoOpen',v:''};
 }
 for(let pi=0;pi<BODY.length;pi++){
  const k=readBody(e,pi).findIndex(x=>!x);if(k<0)continue;
  if(lv<BODY_GATE[k])return levelGoal(i);
  const n=BODY[pi].tiers[k][0],t=towards(bodyCost(k,1));
  return{ref:n.id,hero:i,title:`${T(...BODY[pi].n)}: ${T(...n.n).toLowerCase()}`,...t,text:t.ready?T('Можно вырастить','Можна виростити','Ready to grow'):t.text,a:'evoBody',v:pi};
 }
 if(lv<5)return levelGoal(i);
 const l=league();if(l>=LEAGUES.length-1)return null;
 const from=LEAGUES[l].mmr,to=LEAGUES[l+1].mmr,nh=HEROES.findIndex((h,j)=>inPlay(j)&&h.league===l+1&&!available(j));
 return{hero:nh>=0?nh:i,title:T(`Лига «${leagueName(l+1)}»`,`Ліга «${leagueName(l+1)}»`,`${leagueName(l+1)} league`),text:T(`ещё ${to-S.mmr[0]} рейтинга`,`ще ${to-S.mmr[0]} рейтингу`,`${to-S.mmr[0]} more rating`),k:(S.mmr[0]-from)/(to-from),ready:false,a:'page',v:3};
}
