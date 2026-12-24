import { haptic, sound } from '../audio/audio.js';
import { T } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { S, save } from '../core/save.js';
import { $, fmt } from '../core/utils.js';
import { G, R, Y } from '../data/colors.js';
import { HEROES, nameOf, passive, short } from '../data/heroes.js';
import { DNA_COST, NATIVE_COST, PARTS, PART_LVL_COST, PART_MAX_LEVEL, SYN_CHANCE, SYN_COST } from '../data/parts.js';
import { addEnergy, removeItem } from './progress.js';
import { available, getItem, hasSlot, leagueName } from './rules.js';
import { btn, error, modal, toast } from '../ui/dom.js';
import { floatDelta, snapshotResources, updateHeader } from '../ui/header.js';
import { donor, setDonor } from '../ui/state.js';
import { commit, heroRoster, itemCard, stats, updateView } from '../ui/views.js';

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
 modal(slotMode?T('Выбери мутацию','Вибери мутацію','Pick a mutation'):T('Сундук','Скриня','Chest'),`
 ${!slotMode?`<p class="note mb-3">${T('Трофеи из аукциона и боя попадают в сундук. Вместимость: ','Трофеї з аукціону й бою потрапляють у скриню. Місткість: ','Auction and battle trophies go to your chest. Capacity: ')}${inChest.length}/${S.chest.cap}</p>`:''}
 ${!slotMode&&inChest.length?`<div class="label mb-2">${T('В сундуке','У скрині','In chest')} · ${inChest.length}</div>
  <div class="stack">${inChest.map(p=>renderIt(p,true)).join('')}</div>`:''}
 ${!slotMode?`<div class="label mt-4 mb-2">${T('Сумка','Сумка','Bag')} · ${bag.length}</div>`:''}
 ${bag.length?`<div class="stack">${bag.map(p=>renderIt(p,false)).join('')}</div>`:
  `<div class="card small muted">${T('Побеждайте противников или покупайте трофеи на аукционе.','Перемагайте противників або купуйте трофеї на аукціоні.','Defeat enemies or purchase trophies at auction.')}</div>`}
 ${slotMode?`<div class="mt-3">${btn(T('Очистить слот','Очистити слот','Clear slot'),'unequip',mode,'ghost full')}</div>`:''}`);
}
export function heroSelect(i){
 if(available(i)){
  S.selected=i;
  if(S.mode&&!S.team.includes(i))S.team[0]=i;
  if(S.mode){
   S.team=[i,...S.team.filter(x=>x!==i)].slice(0,3);
  }
  setDonor(S.graft[i].donor>=0?S.graft[i].donor:(i===3?1:3));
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
export function teamModal(){
 modal(T('Состав стаи','Склад зграї','Pack lineup'),`
 <div class="stack">${S.team.map((id,i)=>`
 <label class="small">${T('Боец','Боєць','Fighter')} ${i+1}
 <select id="team${i}" class="mt-1">
 ${HEROES.map((h,j)=>available(j)?`<option value="${j}" ${id===j?'selected':''}>${nameOf(j)}</option>`:'').join('')}
 </select></label>`).join('')}
 ${btn(T('Сохранить','Зберегти','Save'),'teamSave','','greenbtn full')}</div>`);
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
 toast(T('Геном улучшен','Геном покращено','Genome upgraded'));
 save();updateView();updateHeader();
 floatDelta(before,'#ffb379');
}
export function synthesis(){
 const i=S.selected,g=S.graft[i];
 if(g.level>=4||donor===i)return;
 const catEl=$('catalyst');
 const p=catEl?getItem(catEl.value):null;
 if(!p||PARTS[p.type].donor!==donor||!p.q){
  return error(T('Нет катализатора','Немає каталізатора','Catalyst required'));
 }
 const price=SYN_COST[g.level];
 if(S.gems<price){
  const need=fmt(price-S.gems);
  return error(T(`Не хватает ${need} алмазов`,`Не вистачає ${need} діамантів`,`Missing ${need} gems`));
 }
 const chance=Math.min(100,SYN_CHANCE[g.level]+g.pity+S.boost);
 S.gems-=price;
 removeItem(p.id);
 S.boost=0;
 const ok=Math.random()*100<chance;
 if(ok){
  g.donor=donor;g.level++;g.pity=0;
  haptic('success');sound(990,.32);
 }else{
  g.pity=Math.min(100,g.pity+20);haptic('error');sound(130,.35,'triangle');
 }
 commit();
 modal(ok?T('Слияние успешно','Злиття успішне','Fusion successful'):
 T('Слияние не удалось','Злиття не вдалося','Fusion failed'),`
 <div class="card text-center">
 ${icon('dna',55,ok?G:R)}
 <h3 class="text-xl mt-3">${short(i)} + ${short(donor)}</h3>
 <p class="small my-3 ${ok?'green':'red'}">${ok?
 `${T('Гибридный геном','Гібридний геном','Hybrid genome')} LV.${g.level}`:
 T('Катализатор сгорел. Стабилизация +20%.','Каталізатор згорів. Стабілізація +20%.','Catalyst consumed. Stabilization +20%.')}</p>
 ${ok?`<div class="mt-2">${heroRoster()}</div>`:''}
 ${btn('OK','close','','full greenbtn')}</div>`);
}
export function buyConsumable(i){
 const price=[150,450,220][i];
 if(S.gold<price){
  const need=fmt(price-S.gold);
  return error(T(`Не хватает ${need} золота`,`Не вистачає ${need} золота`,`Missing ${need} gold`));
 }
 if(i===2){
  if(!S.inventory.length)return error(T('Нет мутаций','Немає мутацій','No mutations'));
  modal(T('Ремнабор','Ремкомплект','Repair kit'),S.inventory.map(p=>
   itemCard(p,btn('+2 · '+icon('gold',14,Y)+' 220','repair',p.id,'greenbtn full'))
  ).join(''));
  return;
 }
 if(i===1&&S.boost)return error(T('Стабилизатор уже активен','Стабілізатор уже активний','Stabilizer already active'));
 const before=snapshotResources();
 S.gold-=price;
 if(i===0)addEnergy(5);
 else S.boost=15;
 toast(T('Покупка выполнена','Покупку здійснено','Purchased'));
 haptic('success');save();updateView();updateHeader();
 floatDelta(before,'#ffb379');
}
