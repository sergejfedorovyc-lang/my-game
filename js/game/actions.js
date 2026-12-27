import { haptic, sound } from '../audio/audio.js';
import { T } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { S, save } from '../core/save.js';
import { fmt } from '../core/utils.js';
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
export function inventoryModal(mode=null){
 const inChest=S.inventory.filter(p=>chestHas(p.id));
 const bag=S.inventory.filter(p=>!chestHas(p.id));
 const slotMode=Number.isInteger(mode);
 if(slotMode)bag.unshift(...inChest);   /* slot picker lists everything, chest first */
 const rowFor=(p)=>slotMode
  ? btn(T('В слот','У слот','Equip'),'equip',mode+':'+p.id,'greenbtn full',p.q<=0)
  : `<div class="row">
     ${btn(T('Слот 1','Слот 1','Slot 1'),'equip','0:'+p.id,'grow',p.q<=0)}
     ${hasSlot(1)?btn(T('Слот 2','Слот 2','Slot 2'),'equip','1:'+p.id,'grow',p.q<=0):''}
    </div>`;
 const renderIt=(p,fromChest)=>itemCard(p,`
  ${fromChest?`<div class="mb-2">${btn(T('Вынуть из сундука','Вийняти зі скрині','Take out'),'chestOut',p.id,'ghost full')}</div>`:''}
  ${rowFor(p)}
  <div class="row mt-2">
   ${btn(p.lvl>=PART_MAX_LEVEL?`${T('Улучшить','Покращити','Upgrade')} MAX`:`${T('Улучшить','Покращити','Upgrade')} <span class="cost">${icon('gold',13,Y)} ${PART_LVL_COST[p.lvl||0]}</span>`,'partUp',p.id,'grow cyanbtn nowrap',p.lvl>=PART_MAX_LEVEL)}
   ${btn(T('В сундук','У скриню','To chest'),'chestIn',p.id,'grow ghost',fromChest)}
  </div>`);
 modal(slotMode?T('Выбери сыворотку','Вибери сироватку','Pick a serum'):T('Сундук','Скриня','Chest'),`
 ${!slotMode?`<p class="note mb-3">${T('Сыворотки с аукциона попадают в сундук. Вместимость: ','Сироватки з аукціону потрапляють у скриню. Місткість: ','Serums from the auction go to your chest. Capacity: ')}${inChest.length}/${S.chest.cap}</p>`:''}
 ${!slotMode&&inChest.length?`<div class="label mb-2">${T('В сундуке','У скрині','In chest')} · ${inChest.length}</div>
  <div class="stack">${inChest.map(p=>renderIt(p,true)).join('')}</div>`:''}
 ${!slotMode?`<div class="label mt-4 mb-2">${T('Сумка','Сумка','Bag')} · ${bag.length}</div>`:''}
 ${bag.length?`<div class="stack">${bag.map(p=>renderIt(p,false)).join('')}</div>`:
  `<div class="card small muted">${T('Сварите сыворотку из части зверя на экране «Геном» или купите на аукционе.','Зваріть сироватку з частини звіра на екрані «Геном» або купіть на аукціоні.','Brew a serum from an animal part on the Genome screen or buy one at auction.')}</div>`}
 ${slotMode?`<div class="mt-3">${btn(T('Очистить слот','Очистити слот','Clear slot'),'unequip',mode,'ghost full')}</div>`:''}`);
}
export function heroSelect(i){
 if(available(i)){
  S.selected=i;
  commit();
 }else{
  const h=HEROES[i];
  modal(nameOf(i),`
  <div class="card">
  <p class="small mb-3">${passive(i)}</p>
  ${stats(i)}
  <p class="small muted my-3">${T('Открывается в лиге','Відкривається в лізі','Unlocks in league')}: ${leagueName(h.league)}</p>
  ${btn(`${T('Открыть за','Відкрити за','Unlock for')} ${icon('gold',16,Y)} ${h.cost}`,'unlock',i,'full greenbtn')}
  </div>`);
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
   itemCard(p,btn('+2 · '+icon('gold',14,Y)+' 220','repair',p.id,'greenbtn full'))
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
