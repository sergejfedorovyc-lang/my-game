import { haptic, sound } from '../audio/audio.js';
import { T } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { S, save } from '../core/save.js';
import { fmt } from '../core/utils.js';
import { inPlay } from '../data/cast.js';
import { Y } from '../data/colors.js';
import { HEROES, nameOf, passive } from '../data/heroes.js';
import { DNA_COST, NATIVE_COST, PART_LVL_COST, PART_MAX_LEVEL } from '../data/parts.js';
import { addEnergy, removeItem } from './progress.js';
import { available, energyBought, energyPrice, getItem, hasSlot, leagueName } from './rules.js';
import { btn, error, modal, toast } from '../ui/dom.js';
import { floatDelta, snapshotResources, updateHeader } from '../ui/header.js';
import { commit, itemCard, stats, updateView } from '../ui/views.js';

export function chestHas(id){return S.chest.queue.includes(id)}
export function chestAdd(id){
 if(!chestHas(id))S.chest.queue.push(id);
}
export function chestRemove(id){
 S.chest.queue=S.chest.queue.filter(x=>x!==id);
}
/* все сыворотки одним списком. mode — номер слота, если выбираем сыворотку в него */
export function inventoryModal(mode=null){
 const pick=Number.isInteger(mode),list=[...S.inventory].sort((a,b)=>S.slots.includes(b.id)-S.slots.includes(a.id));
 const row=p=>{
  const at=S.slots.indexOf(p.id),top=p.lvl>=PART_MAX_LEVEL;
  const wear=k=>btn(at===k?T('В бою','У бою','Equipped'):hasSlot(1)?T(`В слот ${k+1}`,`У слот ${k+1}`,`To slot ${k+1}`):T('Взять в бой','Взяти в бій','Take to fight'),'equip',k+':'+p.id,'grow '+(at===k?'ghost':'cyanbtn'),p.q<=0||at===k);
  return itemCard(p,`<div class="row">${pick?wear(mode):wear(0)+(hasSlot(1)?wear(1):'')}</div>
  ${pick?'':`<div class="mt-2">${btn(top?T('Улучшено до предела','Покращено до межі','Fully upgraded'):`${T('Улучшить','Покращити','Upgrade')} ${icon('gold',16,Y)} ${PART_LVL_COST[p.lvl||0]}`,'partUp',p.id,'ghost full',top)}</div>`}`)};
 modal(pick?T('Выбери сыворотку','Вибери сироватку','Pick a serum'):T('Сыворотки','Сироватки','Serums'),`
 ${list.length?list.map(row).join(''):`<div class="card small muted">${T('Пока пусто. Сыворотку варят из части зверя на экране «Геном» или покупают на рынке.','Поки порожньо. Сироватку варять із частини звіра на екрані «Геном» або купують на ринку.','Nothing yet. Brew a serum from an animal part on the Genome screen or buy one on the market.')}</div>`}
 ${pick&&S.slots[mode]?`<div class="mt-3">${btn(T('Освободить слот','Звільнити слот','Empty the slot'),'unequip',mode,'ghost full')}</div>`:''}`);
}
export function heroSelect(i){
 if(!inPlay(i))return;
 if(available(i)){
  S.selected=i;
  commit();
 }else{
  const h=HEROES[i];
  modal(nameOf(i),`
  <div class="card">
  <canvas data-hero="${i}" style="display:block;width:132px;height:132px;margin:0 auto 12px;border-radius:26px;background:#3a5558"></canvas>
  <p class="small mb-3">${passive(i)}</p>
  ${stats(i)}</div>
  <p class="small muted text-center my-3">${T(`Сам откроется в лиге «${leagueName(h.league)}»`,`Сам відкриється в лізі «${leagueName(h.league)}»`,`Unlocks by itself in the ${leagueName(h.league)} league`)}</p>
  ${btn(`${T('Открыть сейчас','Відкрити зараз','Unlock now')} ${icon('gold',17,Y)} ${fmt(h.cost)}`,'unlock',i,'full greenbtn')}`);
 }
}
export function upgrade(){
 const i=S.selected,n=S.native[i];
 if(n>=5)return;
 if(S.gold<NATIVE_COST[n]||S.dna<DNA_COST[n]){
  const parts=[];
  if(S.gold<NATIVE_COST[n])parts.push(T(`не хватает ${fmt(NATIVE_COST[n]-S.gold)} золота`,`не вистачає ${fmt(NATIVE_COST[n]-S.gold)} золота`,`missing ${fmt(NATIVE_COST[n]-S.gold)} gold`));
  if(S.dna<DNA_COST[n])parts.push(T(`не хватает ${fmt(DNA_COST[n]-S.dna)} ДНК`,`не вистачає ${fmt(DNA_COST[n]-S.dna)} ДНК`,`missing ${fmt(DNA_COST[n]-S.dna)} DNA`));
  return error(T('Улучшение: ','Покращення: ','Upgrade: ')+parts.join(', '));
 }
 const before=snapshotResources();
 S.gold-=NATIVE_COST[n];S.dna-=DNA_COST[n];S.native[i]++;
 haptic('success');sound(850,.2);
 toast(T('Уровень героя вырос','Рівень героя зріс','Hero level up'));
 save();updateView();updateHeader();
 floatDelta(before,'#ffb379');
}
export function buyConsumable(i){
 const price=[energyPrice(),450,220][i];
 if(S.gold<price){
  const need=fmt(price-S.gold);
  return error(T(`Не хватает ${need} золота`,`Не вистачає ${need} золота`,`Missing ${need} gold`));
 }
 if(i===2){
  if(!S.inventory.length)return error(T('Нет сывороток','Немає сироваток','No serums'));
  modal(T('Ремнабор','Ремкомплект','Repair kit'),S.inventory.map(p=>
   itemCard(p,btn(''+T('Ещё 2 раза','Ще 2 рази','2 more uses')+' '+icon('gold',16,Y)+' 220','repair',p.id,'greenbtn full'))
  ).join(''));
  return;
 }
 if(i===1&&S.boost)return error(T('Стабилизатор уже активен','Стабілізатор уже активний','Stabilizer already active'));
 const before=snapshotResources();
 S.gold-=price;
 if(i===0){addEnergy(5);energyBought()}
 else S.boost=15;
 toast(T('Покупка выполнена','Покупку здійснено','Purchased'));
 haptic('success');save();updateView();updateHeader();
 floatDelta(before,'#ffb379');
}
