import { seeded } from '../art/primitives.js';
import { SFX, haptic } from '../audio/audio.js';
import { T } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { S, save, saveSoon } from '../core/save.js';
import { $, clamp, dayKey, esc, fmt, pick, rand, unique } from '../core/utils.js';
import { PLAY, inPlay } from '../data/cast.js';
import { C, G, Y } from '../data/colors.js';
import { ENERGY_CAP, ENERGY_STEP, MAX_LIST_FACTOR, MIN_LIST_FACTOR, PARTS } from '../data/parts.js';
import { chestAdd } from './actions.js';
import { getItem, newPart, partName, partPrice } from './rules.js';
import { btn, error, modal, toast } from '../ui/dom.js';
import { updateHeader } from '../ui/header.js';
import { updateView } from '../ui/views.js';

/* новый день по часам телефона: контракты и счётчик рекламы с нуля. Награда за вход здесь не трогается:
   она доступна раз в календарный день, см. dailyReady */
export function refreshDay(){
 const today=dayKey();
 if(S.day!==today){S.day=today;S.ads=0;S.contracts=[]}
 if(S.lastDaily>dayKey(Date.now()+7*864e5))S.lastDaily=today;      /* часы телефона стояли сильно вперёд */
 if(S.contracts.length!==3){
  let pool=[];
  const rng=seeded(Number(today.replaceAll('-','')));
  S.contracts=Array.from({length:3},(_,i)=>{
   if(!pool.length)pool=[...PLAY];
   return{hero:pool.splice(Math.floor(rng()*pool.length),1)[0],need:i+1,done:0,reward:i+2,claimed:false};
  });
 }
 /* зверя из задания спрятали: задание остаётся, но на того, кто в игре; сделанное и награда не пропадают */
 S.contracts.forEach((c,i)=>{if(!inPlay(c.hero))c.hero=PLAY.find(h=>!S.contracts.some(q=>q.hero===h))??PLAY[i%PLAY.length]});
}
export function energyProgressNow(){
 S.energyProgress=clamp(S.energyProgress,0,1);
 if(S.energy>=ENERGY_CAP){S.energyProgress=1;S.energyTime=Date.now();return S.energyProgress}
 return clamp(S.energyProgress+(Date.now()-S.energyTime)/ENERGY_STEP,0,1);
}
export function energySync(){
 if(S.energy>=ENERGY_CAP){S.energyProgress=1;S.energyTime=Date.now();return false}
 let prog=clamp(S.energyProgress,0,1)+(Date.now()-S.energyTime)/ENERGY_STEP;
 S.energyTime=Date.now();
 if(prog>=1){
  const gain=Math.floor(prog);
  S.energy=Math.min(ENERGY_CAP,S.energy+gain);
  prog-=gain;
  S.energyProgress=S.energy>=ENERGY_CAP?1:clamp(prog,0,1);
  return true;
 }
 S.energyProgress=clamp(prog,0,1);
 return false;
}
export function recoverEnergy(){
 if(!energySync())return;
 save();
}
export function addEnergy(n){
 if(S.energy<ENERGY_CAP){
  const prog=energyProgressNow();
  S.energyProgress=prog;S.energyTime=Date.now();
 }
 S.energy+=n;
}
export function spendEnergy(){
 if(S.energy<=0)return false;
 if(S.energy>=ENERGY_CAP)S.energyProgress=0;
 else S.energyProgress=energyProgressNow();
 S.energy--;
 S.energyTime=Date.now();
 return true;
}
export const energyText=()=>S.energy+'/'+ENERGY_CAP;
/* сколько ждать следующую единицу: «12:07», а с полным запасом пусто */
export function energyLeft(){
 if(S.energy>=ENERGY_CAP)return'';
 const left=Math.max(0,ENERGY_STEP*(1-energyProgressNow()));
 return `${String(Math.floor(left/60000)).padStart(2,'0')}:${String(Math.floor(left/1000)%60).padStart(2,'0')}`;
}
/* награду дают раз в календарный день; часы, переведённые назад, второй раз её не откроют */
export const dailyReady=()=>!S.lastDaily||dayKey()>S.lastDaily;
export const DAILY=[
 ['gold',200],['dna',100],['gems',2],['gold',500],
 ['energy',3],['dna',300],['gems',7]
];
export function dailyModal(){
 const claimed=!dailyReady();
 const current=claimed?(S.daily+6)%7:S.daily%7;
 modal(T('Награда дня','Нагорода дня','Daily reward'),
 `<div class="calendar">${DAILY.map(([k,v],i)=>`
 <div class="day ${i===current?'today':''} ${i<current||(claimed&&i===current)?'claimed':''}">
 <span>${T('День','День','Day')} ${i+1}</span>
 ${icon(k==='gems'?'gem':k,23,k==='gold'?Y:k==='gems'?C:k==='energy'?'#ff9a2e':G)}
 <b>+${v}</b></div>`).join('')}</div>
 <div class="mt-4">${btn(claimed?T('Награда получена','Нагороду отримано','Claimed'):
 T('Забрать','Забрати','Claim'),'claimDaily','','greenbtn full',claimed)}</div>
 <p class="tiny muted mt-3">${T('Новая награда в полночь','Нова нагорода опівночі','New reward at midnight')}</p>`);
}
export const BOT_NAMES=['Helix_09','CRYO_X','Morfine','BioWolf','Nyx_42','NOVA','Kobalt','Berserk','Syn_404','Axiom','FrostLab','Virus_7'];
export function logMessage(text){
 S.messages.push(text);
 if(S.messages.length>6)S.messages=S.messages.slice(-6);
}
export function generateLot(){
 const type=pick(PARTS.flatMap((p,k)=>inPlay(p.donor)?[k]:[]));
 let hybrid=-1;
 if(Math.random()<.2){
  hybrid=pick(PLAY.filter(d=>d!==PARTS[type].donor));
 }
 const item=newPart(type,hybrid);
 const currency=Math.random()<.75?'gold':'gems';
 const base=currency==='gold'?partPrice(item):Math.max(2,Math.ceil(partPrice(item)/130));
 const bid=Math.max(1,Math.round(base*rand(.55,.8)));
 return {
  id:unique(),item,currency,bid,
  buy:Math.max(bid+1,Math.ceil(base*rand(1.1,1.55))),
  seller:pick(BOT_NAMES),own:false,mine:false,
  end:Date.now()+rand(45,260)*1000,
  next:Date.now()+rand(12,42)*1000
 };
}
export function auctionTick(){
 const now=Date.now();
 let changed=false;
 /* чужие лоты со зверями, которых сейчас нет в игре, уходят с торгов; свои и те, где игрок ведёт, доживают */
 const shown=l=>l.own||l.mine||inPlay(PARTS[l.item.type].donor)&&(l.item.hybrid<0||inPlay(l.item.hybrid));
 if(!S.lots.every(shown)){S.lots=S.lots.filter(shown);changed=true}
 for(const l of [...S.lots]){
  /* часы телефона ушли назад: лот живёт минуты, а не недели */
  if(l.end-now>301e3)l.end=now+rand(45,260)*1000;
  if(l.next-now>61e3)l.next=now+rand(12,42)*1000;
  if(now>=l.end){
   if(l.own){
    if(l.hasBid){
     S[l.currency]+=l.bid;
     logMessage(`+${l.bid} ${l.currency==='gold'?'G':'D'} · ${partName(l.item)}`);
     toast(T('Лот продан','Лот продано','Lot sold'));
    }else{storeTrophy(l.item);logMessage(T('Лот не продан','Лот не продано','Lot unsold')+' · '+partName(l.item))}
   }else if(l.mine){
    storeTrophy(l.item);
    logMessage(partName(l.item));
   }
   S.lots=S.lots.filter(x=>x.id!==l.id);
   changed=true;continue;
  }
  if(now>=l.next){
   l.next=now+rand(15,40)*1000;
   if(Math.random()<.42&&l.bid+1<l.buy){
    if(l.mine){S[l.currency]+=l.bid;l.mine=false}
    l.bid=Math.min(l.buy-1,l.bid+Math.max(1,Math.round(l.bid*.07)));
    l.hasBid=true;
   }
   if(l.own&&Math.random()<.08){
    S[l.currency]+=l.buy;
    logMessage(`+${l.buy} · ${partName(l.item)}`);
    toast(T('Лот выкуплен','Лот викуплено','Lot bought out'));
    S.lots=S.lots.filter(x=>x.id!==l.id);
   }
   changed=true;
  }
 }
 while(S.lots.filter(x=>!x.own).length<6){
  S.lots.push(generateLot());changed=true;
 }
 if(changed)saveSoon();
 return changed;
}
export function bidLot(id,buyout=false){
 auctionTick();
 const l=S.lots.find(x=>x.id===id);
 if(!l||l.own)return;
 if(l.mine&&!buyout)return error(T('Вы уже лидируете в этом лоте','Ви вже лідируєте в цьому лоті','You are already leading this lot'));
 const next=buyout?l.buy:Math.min(l.buy,l.bid+Math.max(1,Math.ceil(l.bid*.05)));
 const cost=next-(l.mine?l.bid:0);
 if(S[l.currency]<cost){
  const need=fmt(cost-S[l.currency]);
  return error(T(`Не хватает ${need} ${l.currency==='gold'?'золота':'алмазов'}`,
   `Не вистачає ${need} ${l.currency==='gold'?'золота':'алмазів'}`,
   `Missing ${need} ${l.currency}`));
 }
 S[l.currency]-=cost;
 if(next>=l.buy){
  S.lots=S.lots.filter(x=>x.id!==id);
  const stored=storeTrophy(l.item);
  toast(stored?T('Трофей в сундуке','Трофей у скрині','Trophy stored in chest')
   :T('Трофей получен (сундук полон)','Трофей отримано (скриня повна)','Trophy acquired (chest full)'));
  SFX.openChest();
 }else{
  l.bid=next;l.mine=true;l.hasBid=true;
  toast(T('Ставка принята','Ставку прийнято','Bid placed'));
 }
 haptic('success');save();updateView();updateHeader();
}
export function removeItem(id){
 S.inventory=S.inventory.filter(x=>x.id!==id);
 S.slots=S.slots.map(x=>x===id?null:x);
 S.chest.queue=S.chest.queue.filter(x=>x!==id);
}
/* every trophy won/bought goes to the chest; if the chest is full it lands in the bag */
export function storeTrophy(part){
 S.inventory.push(part);
 if(S.chest.queue.length<S.chest.cap){chestAdd(part.id);return true}
 return false;
}
export function listModal(){
 if(!S.inventory.length)return error(T('Нет сывороток','Немає сироваток','No serums'));
 modal(T('Продать сыворотку','Продати сироватку','Sell a serum'),`
 <div class="stack">
 <select id="sellItem">${S.inventory.map(p=>`<option value="${esc(p.id)}">${partName(p)} · ${p.q}</option>`).join('')}</select>
 <select id="sellCurrency" hidden><option value="gold">${T('Золото','Золото','Gold')}</option></select>
 <label class="small">${T('Стартовая ставка','Стартова ставка','Starting bid')}
 <input id="sellBid" type="number" inputmode="numeric" pattern="[0-9]*" min="1" value="100"></label>
 <label class="small">${T('Мгновенный выкуп','Миттєвий викуп','Buyout')}
 <input id="sellBuy" type="number" inputmode="numeric" pattern="[0-9]*" min="2" value="250"></label>
 <div id="sellHint" class="small gold"></div>
 <div class="note">${T('Допустимый диапазон: 30–60% оценки.','Допустимий діапазон: 30–60% оцінки.','Allowed range: 30–60% of estimate.')}</div>
 ${btn(T('Выставить на 5 минут','Виставити на 5 хвилин','List for 5 minutes'),'listConfirm','','greenbtn full')}
 </div>`);
 updateSellHint();
}
export function updateSellHint(){
 const p=getItem($('sellItem')?.value);if(!p)return;
 const cur=$('sellCurrency')?.value==='gems'?'gems':'gold';
 const v=cur==='gold'?partPrice(p):Math.max(2,Math.ceil(partPrice(p)/130));
 const lo=Math.max(1,Math.floor(v*MIN_LIST_FACTOR));
 const hi=Math.max(lo+1,Math.ceil(v*MAX_LIST_FACTOR));
 const hint=$('sellHint');
 if(hint){
  hint.textContent=T(`Оценка: ${v} · ставка ${lo}–${hi-1} · выкуп до ${hi}`,
   `Оцінка: ${v} · ставка ${lo}–${hi-1} · викуп до ${hi}`,
   `Estimate: ${v} · bid ${lo}–${hi-1} · buyout up to ${hi}`);
 }
 const bid=$('sellBid'),buy=$('sellBuy');
 if(bid)bid.value=clamp(Math.floor(v*.45),lo,hi-1);
 if(buy)buy.value=hi;
}
