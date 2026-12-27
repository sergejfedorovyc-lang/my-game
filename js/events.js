import { SFX, haptic, musicStart, musicStop, sound, unlockAudio } from './audio/audio.js';
import { attackHeld, combatAttack, combatBlock, combatDodge, combatJump, combatMutate, combatParry, combatSlots, combatUltimate, startFight } from './battle/engine.js';
import { applyDoubleReward, endBattle, leaveBattle } from './battle/result.js';
import { T } from './core/i18n.js';
import { icon } from './core/icons.js';
import { LAB, S, parseSave, prevSave, save, setS } from './core/save.js';
import { TG, fullScreen, tgAtLeast, uid, username } from './core/telegram.js';
import { shape } from './core/shape.js';
import { turnSeen } from './ui/turnhint.js';
import { $, clamp, dayKey, fmt, unique, DEBUG } from './core/utils.js';
import { PLAY } from './data/cast.js';
import { C, G, Y } from './data/colors.js';
import { HEROES } from './data/heroes.js';
import { ASCEND_COST, ASCEND_DNA, MAX_CHARGES, MAX_LIST_FACTOR, MIN_LIST_FACTOR, PART_LVL_COST, PART_MAX_LEVEL } from './data/parts.js';
import { RUNE_BY_ID, SKIN_NAMES, SKIN_PRICE } from './data/runes.js';
import { buyConsumable, chestAdd, chestRemove, heroSelect, inventoryModal, upgrade } from './game/actions.js';
import { showAd } from './game/ads.js';
import { DAILY, addEnergy, bidLot, dailyModal, dailyReady, listModal, removeItem, updateSellHint } from './game/progress.js';
import { available, getItem, hasSlot, maxLeague, partMaxCharges, partPrice, skinOwned } from './game/rules.js';
import { btn, closeModal, error, modal, overlayOpen, toast } from './ui/dom.js';
import { floatDelta, snapshotResources, updateHeader } from './ui/header.js';
import { adRunning, battle, page, setEvoSheet, setEvoTab, setGeneDonor, setEvoWay, setMarketTab, setPage, setRankTab } from './ui/state.js';
import { GFX } from './render3d/quality.js';
import { retry3D } from './render3d/why.js';
import { geneSerum, geneSwap, geneTry, geneUp, geneWear, labGenes, labLoot, openGene, zoneModal } from './ui/genome.js';
import { evoGrow, evoSwap, labBody, labClear, labForm, labLeague, mountTreeStage, openNode, resetDo, resetModal } from './ui/tree.js';
import { ascendView, check3D, commit, exportModal, heroInfo, importModal, kitModal, render, runesView, skinsView, tasksModal, updateView } from './ui/views.js';
import { gateText, genomeOpen, isOpen } from './game/goals.js';
import { fullLook } from './game/evo.js';

/* ---------- shared action handler ---------- */
export let actionBusy=false;
export const NO_TAP_FEEDBACK=new Set(['attack','parry','mutate','combatSlot','jump','block','dodge','autofight','ultimate']);
export const FROZEN_ALLOWED=new Set(['double','finish','close','toggle']);
export async function handleAction(action,v){
 const n=Number(v);
 if(!NO_TAP_FEEDBACK.has(action)){
  haptic('light');sound(430,.035);
 }
 if(battle?.ended&&!FROZEN_ALLOWED.has(action))return;

 switch(action){
  case 'close':closeModal();break;

  case 'page':
   if(battle)return;
   if([1,2,3].includes(n)&&!isOpen(['','evo','market','rank'][n])&&!(n===1&&genomeOpen()))return toast(gateText(['','evo','market','rank'][n]));
   setPage(clamp(n,0,4));closeModal();setEvoWay(null);render(true);break;

  case 'heroStep':{                    /* стрелки на главном: следующий из открытых зверей */
   let i=S.selected;for(let k=0;k<HEROES.length;k++){i=(i+n+HEROES.length)%HEROES.length;if(available(i))break}
   if(i!==S.selected)heroSelect(i);break;
  }
  case 'heroInfo':heroInfo(clamp(n,0,HEROES.length-1));break;
  case 'tasks':tasksModal();break;
  case 'kit':kitModal();break;

  case 'selectHero':setEvoWay(null);heroSelect(n);break;

  case 'unlock':{
   if(!available(n)){
    if(S.gold<HEROES[n].cost){
     const need=fmt(HEROES[n].cost-S.gold);
     return error(T(`Не хватает ${need} золота`,`Не вистачає ${need} золота`,`Missing ${need} gold`));
    }
    S.gold-=HEROES[n].cost;
    if(!S.unlocked.includes(n))S.unlocked.push(n);
    save();updateHeader();
   }
   closeModal();heroSelect(n);break;
  }

  case 'slot':
   if(!hasSlot(n)){
    modal(T('Второй слот','Другий слот','Second slot'),`
    <p class="small muted mb-4">${T('Откроется навсегда за 20 алмазов. С премиумом он уже открыт.',
    'Відкриється назавжди за 20 діамантів. З преміумом він уже відкритий.',
    'Opens for good for 20 diamonds. Premium already includes it.')}</p>
    ${btn(`${icon('gem',16)} 20`,'unlockSlot','','cyanbtn full')}
    <div class="mt-2">${btn(T('Включить пробный премиум','Увімкнути пробний преміум','Turn on trial premium'),'premium','','ghost full')}</div>`);
   }else inventoryModal(n);
   break;

  case 'unlockSlot':{
   if(S.second)return closeModal();
   if(S.gems<20){
    const need=fmt(20-S.gems);
    return error(T(`Не хватает ${need} алмазов`,`Не вистачає ${need} діамантів`,`Missing ${need} gems`));
   }
   S.gems-=20;S.second=true;closeModal();updateHeader();commit();break;
  }

  case 'inventory':inventoryModal();break;
  case 'chest':inventoryModal();break;

  case 'chestIn':{
   const p=getItem(v);if(!p)return;
   if(S.chest.queue.length>=S.chest.cap)return error(T('Сундук переполнен','Скриня переповнена','Chest is full'));
   chestAdd(p.id);haptic('light');SFX.ui(false);save();updateView();updateHeader();
   inventoryModal();break;
  }
  case 'chestOut':{
   chestRemove(v);haptic('light');SFX.ui(false);save();updateView();updateHeader();
   inventoryModal();break;
  }
  case 'partUp':{
   const p=getItem(v);if(!p)return;
   if((p.lvl||0)>=PART_MAX_LEVEL)return error(T('Максимальный уровень','Максимальний рівень','Max level'));
   const cost=PART_LVL_COST[p.lvl||0];
   if(S.gold<cost){
    const need=fmt(cost-S.gold);
    return error(T(`Не хватает ${need} золота`,`Не вистачає ${need} золота`,`Missing ${need} gold`));
   }
   const before=snapshotResources();
   S.gold-=cost;
   p.lvl=(p.lvl||0)+1;
   p.q=Math.min(MAX_CHARGES,p.q+Math.round(partMaxCharges(p)*.35));
   SFX.levelUp();haptic('success');
   save();inventoryModal();updateHeader();floatDelta(before,'#ffb379');
   break;
  }

  case 'unequip':
   S.slots[clamp(n,0,1)]=null;closeModal();save();updateView();updateHeader();break;

  case 'equip':{
   const [slot,id]=String(v).split(':');
   const p=getItem(id);
   if(!p)return error(T('Сыворотка не найдена','Сироватку не знайдено','Serum not found'));
   if(p.q<=0)return error(T('Заряды кончились, нужен ремнабор','Заряди скінчилися, потрібен ремкомплект','No charges left, buy a repair kit'));
   if(!hasSlot(+slot))return error(T('Слот закрыт','Слот закрито','Slot locked'));
   S.slots=S.slots.map(x=>x===id?null:x);
   S.slots[+slot]=id;chestRemove(id);closeModal();haptic('success');SFX.success();
   save();updateView();updateHeader();break;
  }

  /* ---------- древо эволюции ---------- */
  case 'evoOpen':closeModal();setEvoWay(null);setEvoTab(0);setPage(1);render(true);break;
  case 'evoBody':closeModal();setEvoWay(3+clamp(n,0,1));setEvoTab(0);setPage(1);render(true);break;
  case 'evoWay':setEvoWay(clamp(n,0,4));updateView();break;
  case 'evoTab':
   if(n===1&&!genomeOpen())return toast(T('Геном откроется, когда подберёшь первую часть зверя','Геном відкриється, коли підбереш першу частину звіра','The genome opens when you pick up your first animal part'));
   closeModal();setEvoTab(clamp(n,0,2));if(page!==1)setPage(1);render(true);break;
  case 'evoNode':openNode(v);break;
  case 'evoGrow':if(evoGrow(v)){save();updateView();updateHeader();openNode(v)}break;
  case 'evoSwap':if(evoSwap(v)){save();updateView();updateHeader();openNode(v)}break;
  case 'evoReset':resetModal();break;
  case 'evoResetDo':
   if(v==='ad')showAd(()=>{resetDo(true);commit()},true);
   else{resetDo(false);commit()}
   break;
  case 'labForm':case 'labBody':case 'labClear':case 'labLeague':
   if(!LAB)return;
   ({labForm,labBody,labClear,labLeague})[action](action==='labLeague'?n:v);commit();break;

  /* ---------- геном ---------- */
  case 'gene':openGene(v);break;
  case 'geneZone':zoneModal(v);break;
  case 'geneDonor':setGeneDonor(S.aim=clamp(n,0,HEROES.length-1));save();updateView();mountTreeStage();break;
  case 'geneTry':{const p=geneTry(v);updateHeader();if(await p){save();updateView();updateHeader()}}break;
  case 'geneUp':if(geneUp(v)){save();updateView();updateHeader();openGene(v)}break;
  case 'geneWear':{const [r,back]=v.split(':');if(geneWear(r)){save();updateView();back?zoneModal(r[2]):openGene(r)}break}
  case 'geneSwap':if(geneSwap(v)){save();updateView();openGene(v)}break;
  case 'geneSerum':if(geneSerum(v)){save();updateView();updateHeader();openGene(v)}break;
  case 'labGenes':case 'labLoot':
   if(!LAB)return;
   if(action==='labLoot'){labLoot();save();updateView()}else{labGenes(v);commit()}break;

  case 'native':upgrade();break;

  case 'ascend':{
   const i=+v||0;S.selected=clamp(i,0,HEROES.length-1);
   modal(T('Звёзды героя','Зірки героя','Hero stars'),ascendView(S.selected));
   break;
  }
  case 'ascendDo':{
   const i=+v||S.selected,star=S.ascend[i]||0;
   if(star>=3)return error(T('Максимум звёзд','Максимум зірок','Max stars'));
   const [cost,dna]=[ASCEND_COST[star],ASCEND_DNA[star]];
   if(S.gold<cost||S.dna<dna){
    const need=[];
    if(S.gold<cost)need.push(fmt(cost-S.gold)+' '+T('золота','золота','gold'));
    if(S.dna<dna)need.push(fmt(dna-S.dna)+' '+T('ДНК','ДНК','DNA'));
    return error(T('Не хватает: ','Не вистачає: ','Missing: ')+need.join(', '));
   }
   const before=snapshotResources();
   S.gold-=cost;S.dna-=dna;S.ascend[i]=star+1;
   SFX.ascend();haptic('success');
   toast(T('Открыта звезда!','Відкрито зірку!','Star unlocked!'));
   save();updateView();updateHeader();floatDelta(before,'#ffd76a');
   modal(T('Звёзды героя','Зірки героя','Hero stars'),ascendView(i));
   break;
  }
  case 'skins':{
   const i=+v||0;S.selected=clamp(i,0,HEROES.length-1);
   modal(T('Окрас','Забарвлення','Colours'),skinsView(S.selected));
   break;
  }
  case 'skinSet':{
   const [i,k]=String(v).split(':').map(Number);
   if(k>0&&!skinOwned(i,k))return;
   S.skin[i]=k;SFX.ui(false);save();updateView();
   modal(T('Окрас','Забарвлення','Colours'),skinsView(i));break;
  }
  case 'skinBuy':{
   const [i,k]=String(v).split(':').map(Number);
   if(!(k>0&&k<SKIN_NAMES.length)||skinOwned(i,k))return;
   if(S.gems<SKIN_PRICE){
    return error(T(`Не хватает ${SKIN_PRICE-S.gems} алмазов`,`Не вистачає ${SKIN_PRICE-S.gems} алмазів`,`Missing ${SKIN_PRICE-S.gems} gems`));
   }
   const before=snapshotResources();
   S.gems-=SKIN_PRICE;S.skinOwned[i]|=1<<k;S.skin[i]=k;
   SFX.success();haptic('success');
   toast(T('Окрас открыт','Забарвлення відкрито','Colour unlocked'));
   save();updateView();updateHeader();floatDelta(before);
   modal(T('Окрас','Забарвлення','Colours'),skinsView(i));
   break;
  }
  case 'runes':{
   modal(T('Руны','Руни','Runes'),runesView());
   break;
  }
  case 'runeBuy':{
   const r=RUNE_BY_ID[v];if(!r||S.runeOwned.includes(r.id))return;
   if(S.gold<r.price){
    return error(T(`Не хватает ${fmt(r.price-S.gold)} золота`,`Не вистачає ${fmt(r.price-S.gold)} золота`,`Missing ${fmt(r.price-S.gold)} gold`));
   }
   const before=snapshotResources();
   S.gold-=r.price;
   S.runeOwned.push(r.id);            /* bought runes stay yours even when taken off */
   const free=S.runes.indexOf(null);
   if(free>=0)S.runes[free]=r.id;
   SFX.success();haptic('success');
   save();updateView();updateHeader();floatDelta(before);
   modal(T('Руны','Руни','Runes'),runesView());
   break;
  }
  case 'runeToggle':{
   if(!v||!RUNE_BY_ID[v]||!S.runeOwned.includes(v))return;
   if(S.runes.includes(v))S.runes=S.runes.map(x=>x===v?null:x);
   else{
    const free=S.runes.indexOf(null);
    if(free<0)return error(T('Нет свободного слота руны','Немає вільного слоту руни','No free rune slot'));
    S.runes[free]=v;
   }
   SFX.ui(false);save();updateView();
   modal(T('Руны','Руни','Runes'),runesView());
   break;
  }
  case 'runeSlot':{
   const k=+v;
   if(S.runes[k]){S.runes[k]=null;save();updateView();modal(T('Руны','Руни','Runes'),runesView())}
   break;
  }

  case 'daily':dailyModal();break;

  case 'claimDaily':{
   if(!dailyReady())return;
   const [key,value]=DAILY[S.daily%7];
   const before=snapshotResources();
   if(key==='energy')addEnergy(value);else S[key]+=value;
   S.lastDaily=dayKey();S.daily=(S.daily+1)%7;
   haptic('success');save();updateView();updateHeader();
   floatDelta(before,key==='gems'?C:key==='dna'?G:Y);
   dailyModal();break;
  }

  case 'marketTab':setMarketTab(n?1:0);updateView();break;
  case 'buy':buyConsumable(n);break;

  case 'repair':{
   const p=getItem(v);
   if(!p)return error(T('Сыворотка не найдена','Сироватку не знайдено','Serum not found'));
   if(S.gold<220){
    const need=fmt(220-S.gold);
    return error(T(`Не хватает ${need} золота`,`Не вистачає ${need} золота`,`Missing ${need} gold`));
   }
   const before=snapshotResources();
   S.gold-=220;p.q=Math.min(MAX_CHARGES,p.q+2);closeModal();
   toast('+2 '+T('заряда','заряди','charges'));
   save();updateView();updateHeader();floatDelta(before,'#ffb379');break;
  }

  case 'list':listModal();break;

  case 'listConfirm':{
   const p=getItem($('sellItem')?.value);
   if(!p)return error(T('Сыворотка не найдена','Сироватку не знайдено','Serum not found'));
   const currency='gold';
   const start=Number($('sellBid')?.value),buy=Number($('sellBuy')?.value);
   if(!Number.isSafeInteger(start)||!Number.isSafeInteger(buy)||start<1||buy<=start){
    return error(T('Некорректная цена','Некоректна ціна','Invalid price'));
   }
   const est=currency==='gold'?partPrice(p):Math.max(2,Math.ceil(partPrice(p)/130));
   const lo=Math.max(1,Math.floor(est*MIN_LIST_FACTOR));
   const hi=Math.max(lo+1,Math.ceil(est*MAX_LIST_FACTOR));
   if(buy>hi||start<lo){
    return error(T(`Цена вне диапазона ${fmt(lo)}–${fmt(hi)}`,`Ціна поза діапазоном ${fmt(lo)}–${fmt(hi)}`,`Price out of range ${fmt(lo)}–${fmt(hi)}`));
   }
   removeItem(p.id);
   S.lots.unshift({id:unique(),item:p,currency,bid:start,buy,
    own:true,mine:false,hasBid:false,seller:username,
    end:Date.now()+300000,next:Date.now()+15000});
   closeModal();haptic('success');save();updateView();updateHeader();break;
  }

  case 'bid':bidLot(v);break;
  case 'buyout':bidLot(v,true);break;

  case 'rankTab':setRankTab(clamp(n,0,1));updateView();break;
  case 'testMmr':{                     /* developer-only (?debug=1): +150 MMR to check leagues and unlocks */
   if(!DEBUG)return;
   S.mmr[0]+=150;
   for(const i of PLAY){
    if(HEROES[i].league<=maxLeague()&&!S.unlocked.includes(i))S.unlocked.push(i);
   }
   toast('+150 MMR');haptic('success');save();render();break;
  }

  case 'bounty':{
   const contract=S.contracts[n];
   if(!contract||contract.claimed||contract.done<contract.need)return;
   contract.claimed=true;S.gems+=contract.reward;
   haptic('success');SFX.success();commit();tasksModal();break;
  }

  case 'toggle':
   if(['sound','vibration','music','autofight'].includes(v)){
    S[v]=!S[v];save();
    if(v==='music'){S.music?musicStart():musicStop()}
    if(v==='sound'&&S.sound)SFX.ui(false);
    updateView();
   }
   break;

  case 'copy':
   await copyText(String(uid));
   toast(T('ID скопирован','ID скопійовано','ID copied'));
   break;

  case 'copyExport':{
   const code=$('exportCode')?.value||'';
   await copyText(code);
   toast(T('Код скопирован','Код скопійовано','Code copied'));
   break;
  }

  case 'export':exportModal();break;
  case 'importTab':importModal();break;

  case 'importConfirm':{
   const parsed=parseSave($('importCode')?.value);
   if(!parsed)return error(T('Не удалось прочитать код','Не вдалося прочитати код','Could not read the code'));
   setS(parsed);
   save();closeModal();render(true);
   haptic('success');
   toast(T('Прогресс загружен','Прогрес завантажено','Progress loaded'));
   break;
  }

  case 'restorePrev':{
   const old=prevSave();if(!old)return;
   setS(old);save();closeModal();render(true);haptic('success');
   toast(T('Прежний прогресс возвращён','Попередній прогрес повернено','Previous progress restored'));
   break;
  }

  case 'premium':
   S.premium=!S.premium;            /* demo toggle; Premium opens slot 2 while active (see hasSlot) */
   closeModal();haptic('success');save();render();break;

  case 'gotoShop':
   closeModal();setMarketTab(0);setPage(2);render(true);break;   /* сюда ведёт окно «Нет энергии», поэтому рынок открыт и новичку */

  case 'fight':startFight();break;

  case 'attack':v==='hold'?attackHeld():combatAttack();break;
  case 'parry':combatParry();break;
  case 'jump':combatJump();break;
  case 'block':combatBlock();break;
  case 'dodge':combatDodge();break;
  case 'screen':shape.set(n?'tall':'wide');fullScreen(!n&&shape.phone());turnSeen();if(battle&&overlayOpen)closeModal();else if(!battle)updateView();break;
  case 'turnSeen':turnSeen();break;
  case 'fullscreen':fullScreen(!TG?.isFullscreen);break;
  case 'fightView':S.fight3d=!n;save();updateView();break;
  case 'retry3d':
   if(v==='gl'){try{sessionStorage.setItem('genesis_flat','1')}catch{}location.reload();break}
   if(battle)for(const f of [battle.p,battle.e])retry3D(f.id,f.look);else retry3D(S.selected,fullLook(S.selected));break;
  case 'check3d':check3D();break;
  case 'gfx':S.gfx=GFX[n]||'auto';save();updateView();break;
  case 'autofight':{
   if(!battle)break;
   battle.af=!battle.af;
   S.autofight=battle.af;save();
   toast(battle.af?T('Авто-бой включён','Авто-бій увімкнено','Auto-battle on')
    :T('Авто-бой выключен','Авто-бій вимкнено','Auto-battle off'));
   const k3=document.querySelector('.k3.autofight');
   if(k3){k3.classList.toggle('active',battle.af);k3.querySelector('svg').outerHTML=icon(battle.af?'pause':'play',18)}
   const btnEl=document.querySelector('.combat-btn.auto');
   if(btnEl){
    btnEl.classList.toggle('active',battle.af);
    btnEl.innerHTML=`${icon(battle.af?'pause':'sword',27)}<span>${T('Авто','Авто','Auto')}</span>`;
   }
   break;
  }
  case 'mutate':combatMutate();break;
  case 'ultimate':combatUltimate();break;

  case 'combatSlot':
   if(battle&&hasSlot(n)){battle.slot=n;combatSlots()}
   break;

  case 'retreat':
   if(battle&&!battle.ended){
    modal(T('Пауза','Пауза','Paused'),`
    ${btn(T('Продолжить бой','Продовжити бій','Keep fighting'),'close','','greenbtn full')}
    ${shape.phone()||shape.mode==='tall'?`<div class="mt-3">${btn(shape.mode==='tall'?T('Играть лёжа, 16:9','Грати лежачи, 16:9','Play sideways, 16:9'):T('Играть стоя','Грати стоячи','Play upright'),'screen',shape.mode==='tall'?0:1,'ghost full')}</div>`:''}
    <div class="mt-3">${btn(T('Сдаться, это поражение','Здатися, це поразка','Surrender, this is a defeat'),'surrender','','ghost full')}</div>`);
   }
   break;

  case 'surrender':closeModal();endBattle(false);break;

  case 'double':{
   if(!battle?.award?.win||battle.award.doubled)return;
   const key=v==='dna'?'dna':'gold';
   if(S.premium)applyDoubleReward(key);else showAd(()=>applyDoubleReward(key),true);
   break;
  }

  case 'finish':
   leaveBattle();
   if(v==='hunt')await handleAction('fight','');
   else if(/^g\d[a-z]$/.test(v)){setEvoTab(1);setPage(1);render(true);openGene(v)}
   else if(/^[a-zA-Z]+:/.test(v)){const [a,x]=v.split(':');await handleAction(a,x)}      /* цель на экране итога */
   break;
 }
}
export async function copyText(text){
 try{
  await navigator.clipboard.writeText(text);
 }catch{
  const a=document.createElement('textarea');
  a.value=text;a.setAttribute('readonly','');
  a.style.position='fixed';a.style.opacity='0';
  document.body.append(a);a.select();
  try{document.execCommand('copy')}catch{}
  a.remove();
 }
}

/* Wire global listeners once at boot */
export function initEvents(){
document.addEventListener('pointerdown',unlockAudio,{once:true,passive:true});
document.addEventListener('keydown',unlockAudio,{once:true});
document.addEventListener('click',async event=>{
 const el=event.target.closest('[data-a]');
 if(!el||el.disabled||adRunning||actionBusy)return;
 actionBusy=true;
 try{
  await handleAction(el.dataset.a,el.dataset.v||'');
 }catch(err){
  console.error(err);
  toast(T('Что-то пошло не так','Щось пішло не так','Something went wrong'));
 }finally{
  actionBusy=false;
 }
});
/* кнопки объёмного боя срабатывают от касания, даже когда другой палец держит стик */
document.addEventListener('combat-tap',e=>{if(!adRunning&&!overlayOpen)handleAction(e.detail.a,e.detail.v)});
document.addEventListener('change',e=>{
 const el=e.target;
 switch(el.id){
  case 'language':
   S.lang=el.value||'ru';save();render(true);break;
  case 'sellItem':
  case 'sellCurrency':
   updateSellHint();break;
 }
});
document.addEventListener('keydown',e=>{
 if(!battle||battle.ended||overlayOpen)return;
 if(e.repeat)return;
 if(e.code==='Space'){e.preventDefault();combatAttack()}
 if(e.code==='KeyQ')combatParry();
 if(e.code==='KeyE')combatMutate();
 if(e.code==='KeyR')combatUltimate();
 if(e.code==='KeyW'){e.preventDefault();combatJump()}
 if(e.code==='KeyF')combatBlock();
 if(e.code==='KeyA')handleAction('autofight','');
 if(e.code==='ShiftLeft')combatDodge();
 arrow(e.code,1);
});
document.addEventListener('keyup',e=>arrow(e.code,0));
/* на компьютере вместо стика стрелки */
function arrow(code,v){
 const s=battle?.space?.stick;if(!s)return;
 if(code==='ArrowUp')s.y=v;if(code==='ArrowDown')s.y=-v;if(code==='ArrowRight')s.x=v;if(code==='ArrowLeft')s.x=-v;
}
try{
 if(tgAtLeast('6.1')){
 TG?.BackButton?.onClick(()=>{
  if(adRunning)return;
  if(battle?.ended){leaveBattle();return}
  if(overlayOpen){closeModal();return}
  if(battle){
   const btn=document.querySelector('[data-a="retreat"]');
   if(btn&&!actionBusy){actionBusy=true;Promise.resolve(handleAction('retreat','')).finally(()=>actionBusy=false)}
   return;
  }
  if(page!==0){setPage(0);render(true)}
 });
 }
}catch{}
}
