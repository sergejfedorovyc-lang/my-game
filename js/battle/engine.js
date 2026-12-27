import { mountArena } from '../render3d/scenes.js';
import { mountArena3D } from '../render3d/arena3d.js';
import { makeCanvas, portraitRO, setPortraitContexts, setStageCtx } from '../art/capsule.js';

import { SFX, haptic, sound, musicBattle } from '../audio/audio.js';
import { endBattle, settleFight } from './result.js';
import { T } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { S, save } from '../core/save.js';
import { $, clamp, pick, rand } from '../core/utils.js';
import { C, G, R, Y } from '../data/colors.js';
import { inPlay } from '../data/cast.js';
import { HEROES, rivals, short } from '../data/heroes.js';
import { DROP, PARTS } from '../data/parts.js';
import { RUNE_BY_ID } from '../data/runes.js';
import { showAd } from '../game/ads.js';
import { recoverEnergy, refreshDay, spendEnergy } from '../game/progress.js';
import { applyEvoStats, evoUlt, fullLook, heroEffects, lookName } from '../game/evo.js';
import { kinship, lookHybrid, mutationsIn, runeSets } from '../game/genome.js';
import { nextFoe, seedRnd } from '../game/hunt.js';
import { botEvo } from '../game/bots.js';
import { currentStats, getItem, hasSlot, league, mutationCount, partEffectMult, partName } from '../game/rules.js';
import { btn, modal, toast } from '../ui/dom.js';
import { updateHeader } from '../ui/header.js';
import { battle, setBattle } from '../ui/state.js';
import { DODGE_CD, LEAP, REACH, above, behind, chase, dodgeRoll, engage, hop, hopBack, inReach, inZone, leapAway, leads, leapsAside, makeSpace, moveFighter, openZone, releaseZone, sees, shove, stepSpace, thumb, thumbTo, toward } from './space.js';
import { breakAway, choose, stung, uneasy } from './brain.js';
import { MIGHT, hitToy, sendBack, toyNear } from './wild.js';
import { BULK, EDGE, FOE, LIMIT, MINUTE, OVERTIME, PAIR, ROAM, SERUM_CD, SIDE, over } from './pace.js';
import { fight3D, pad3D, bindPad } from '../ui/pad3d.js';

export function startFight(){
 if(battle&&!battle.ended)return;                    /* второй бой поверх идущего не начинается */
 const lost=settleFight();
 if(lost!==null)toast(T('Прошлый бой прерван и засчитан как поражение','Попередній бій перервано й зараховано як поразку','The last fight was interrupted and counts as a defeat')+(lost?T(`, −${lost} рейтинга`,`, −${lost} рейтингу`,`, −${lost} rating`):''));
 refreshDay();recoverEnergy();updateHeader();
 if(S.energy<=0){
  modal(T('Нет энергии','Немає енергії','No energy'),`
  <p class="small muted mb-3">${T('Восстановление: 1 энергия за 15 минут.','Відновлення: 1 енергія за 15 хвилин.','Recover 1 energy every 15 minutes.')}</p>
  ${btn(T('Открыть магазин','Відкрити магазин','Open shop'),'gotoShop','','greenbtn full')}`);
  return;
 }
 const cap=league()>=2?2:1;
 /* новичка рекламой не встречаем: первые десять боёв без паузы */
 if(!S.premium&&S.ads<cap&&S.energy>1&&S.wins+S.losses>=10){
  S.ads++;save();
  showAd(beginBattle);
 }else{
  /* consume energy inside the battle starter so the ad path can reuse it */
  if(!spendEnergy())return;
  beginBattle(true);
 }
}
/* ---------- passive runes → combat modifiers ---------- */
export function neutralMods(){
 return {dmg:1,taken:1,evade:0,cdr:1,bleed:1,gold:1,rage:0,rageAt:.3,poison:1,windup:0,
  regen:0,reflect:0,drop:0,firstCrit:false,chain:false,adr:0,critAdr:0,
  poisonPlus:0,poisonNoHeal:false,overtime:1,syn:{}};
}
export function buildMods(runes,sets=runeSets(runes)){
 const m=neutralMods();
 const ids=(runes||[]).filter(id=>RUNE_BY_ID[id]);
 for(const id of ids){
  switch(id){
   case 'blood':m.dmg*=1.06;m.enemyHealCut=.9;break;
   case 'ice':m.taken*=.92;break;
   case 'wind':m.evade+=8;m.cdr*=1.06;break;
   case 'iron':m.bleed*=1.16;break;
   case 'luck':m.gold*=1.2;break;
   case 'rage':m.rage=.45;break;
   case 'plague':m.poison*=1.18;break;
   case 'core':m.windup=.25;break;
   case 'dawn':m.adr=.15;break;
  }
 }
 for(const syn of sets){
  m.syn[syn.bonus]=true;
  if(syn.bonus==='blood')m.bleed*=1.25;
  if(syn.bonus==='ice')m.reflect=Math.max(m.reflect,.1);
  if(syn.bonus==='wind')m.firstCrit=true;
  if(syn.bonus==='iron')m.regen+=.003;
  if(syn.bonus==='luck')m.drop+=.03;
  if(syn.bonus==='rage')m.rageAt=.45;
  if(syn.bonus==='plague'){m.poisonPlus+=2;m.poisonNoHeal=true}
  if(syn.bonus==='core')m.chain=true;
  if(syn.bonus==='dawn')m.critAdr=3;
 }
 return m;
}
export function playerMods(){return buildMods(S.runes)}
/* evo: {E:эффекты древа, look:вид мутаций, ult:имя ульты}; у игрока берётся из сохранения.
   Сила соперника приходит в E.hp и E.atk: см. js/game/bots.js */
export function combatant(id,player,level=0,evo=null){
 const star=player?(S.ascend[id]||0):0;
 const E=evo?.E||(player?heroEffects(id):{});
 const raw=applyEvoStats(player?currentStats(id,undefined,star):{...HEROES[id]},E);
 const aff=evo?evo.aff||{}:player?kinship(id):{},kin=Object.entries(aff).sort((a,b)=>b[1]-a[1])[0];
 const mods=player?playerMods():neutralMods();
 return {
  id,player,...raw,max:raw.hp,
  twin:!player&&id===S.selected,tint:player?S.skin[id]||0:id===S.selected&&!S.skin[id]?1:0,   /* соперник той же породы другого окраса, чтобы не спутать */
  donor:kin?+kin[0]:-1,aff,   /* aff — родство с другими зверями: доля их врождённой силы */
  lvl:player?(S.native[id]||0):level,star:player?star:0,
  mut:player?mutationCount():0,   /* видимые мутации на модели (второй хвост у енота) */
  x:player?77:283,home:player?77:283,vx:0,
  cd:0,stun:0,inv:0,immortal:0,slow:0,speed:0,skin:0,shield:0,
  evasion:0,regen:0,bleed:0,poison:0,suppress:0,
  hit:0,action:0,mutated:0,guard:0,pre:0,
  once:false,stealCD:0,attacks:0,hits:0,
  burst:[],bleedPower:0,poisonPower:0,
  mods,windupT:0,charged:false,firstStrike:true,
  adr:0,combo:0,comboT:0,defCD:0,
  move:0,power:1,eva:raw.eva+(mods.evade||0),
  /* древо эволюции: E — эффекты, bar — костяной щит, burn/ePo/eBl — огонь, яд и кровь от мутаций */
  E,look:evo?evo.look||'':player?fullLook(id):'',ult:evo?evo.ult||null:player?evoUlt(id):null,
  bar:raw.hp*(E.barrier0||0),barT:E.barrier?E.barrier.t*.5:0,stingT:E.sting?E.sting.t*.6:0,
  burn:0,burnP:0,ePo:0,ePoP:0,eBl:0,eBlP:0,ccT:0,eHits:0,risen:false,firstE:!!E.first,fx:[]
 };
}
export function affinity(f,id){
 if(f.id===id)return 1;
 return f.aff?.[id]||0;
}
export function effectiveSpeed(f){
 const cdr=f.mods?.cdr||1;
 return f.spd*(f.speed>0?1.15:1)*(f.slow>0?.68:1)*cdr;
}
export function beginBattle(paid=false){
 if(!paid&&!spendEnergy())return;
 const rank=league(),playerIds=[S.selected];        /* only 1v1 duels for now; 3v3 was removed in v3.2 */
 const foe=nextFoe();
 /* пробная ссылка: ?vs=N в адресе — соперником всегда выходит герой N (чтобы сразу увидеть новую модель) */
 const vsRaw=typeof location!=='undefined'?new URLSearchParams(location.search).get('vs'):null,vs=vsRaw==null||vsRaw===''?NaN:Number(vsRaw);
 const foeId=Number.isInteger(vs)&&inPlay(vs)?vs:foe.id;
 const allies=playerIds.map(i=>combatant(i,true));
 const enemies=[combatant(foeId,false,Math.min(5,league(foe.mmr)+foe.seed%2),botEvo(foeId,foe.mmr,seedRnd(foe.seed)))];
 S.hunt=null;                                       /* после боя подойдёт новый соперник */
 S.fight={r:rank};                                  /* пока запись есть, бой не окончен: закрытая игра = поражение (settleFight) */
 setBattle({
  allies,enemies,pi:0,ei:0,p:allies[0],e:enemies[0],
  time:0,ai:1.4,telegraph:0,strong:false,
  parryCD:0,mutCD:0,slot:0,shake:0,flash:0,
  particles:[],texts:[],kills:[],log:'',
  rank,mode:0,ended:false,transition:0,
  goldBonus:(playerIds.includes(4)?1.2:1)*(1+(allies[0].E.gold||0)),
  award:null,af:S.autofight,afT:0,
  st:{heavy:0,saved:0}                              /* сильные удары врага: сколько было и сколько отбито */
 });
 if(!getItem(S.slots[0])&&hasSlot(1))battle.slot=1;
 battle.showHint=!S.tutorialDone;
 battle.hintTimer=0;
 musicBattle();
 save();updateHeader();
 setStageCtx(null);setPortraitContexts([]);
 portraitRO?.disconnect();
 $('header').style.display='none';$('footer').style.display='none';
 $('main').style.padding='0';
 $('main').classList.add('battle-mode');document.body.dataset.page='fight';

 const v3=fight3D();
 if(v3){
  makeSpace(battle,foe.seed);battle.easy=S.wins+S.losses<2;
  if(!S.tips3d&&S.autofight)S.autofight=battle.af=false;     /* первый объёмный бой игрок ведёт сам, чтобы попробовать управление */
 }
 setPace(battle);
 $('main').innerHTML=v3?pad3D():`
 <div class="battle-screen">
 <div class="between">
 ${btn(icon('back',17),'retreat','','ghost')}
 <div class="text-center">
 <h2 id="battleClock" class="text-xl">00:00</h2>
 </div><span style="width:46px"></span></div>
 <div class="grid grid-cols-2 gap-4 mt-2">
 <div><b id="pName" class="small"></b>
 <div class="hp"><i class="ghost" id="pGhost"></i><i id="pHealth"></i></div>
 <div class="between tiny"><span id="pHP"></span><span id="pCount" class="green"></span></div></div>
 <div class="text-right"><b id="eName" class="small"></b>
 <div class="hp enemy"><i class="ghost" id="eGhost"></i><i id="eHealth"></i></div>
 <div class="between tiny"><span id="eCount" class="red"></span><span id="eHP"></span></div></div>
 </div>
 <div class="arena-wrap" id="arenaWrap">
  <canvas id="arena"></canvas>
  <div class="buffbars"><div class="buffbar" id="pBuffs"></div><div class="buffbar right" id="eBuffs"></div></div>
  <div class="buff-banner" id="buffBanner"></div>
 </div>
 <div id="battleLog" class="card small logline"></div>
 <div class="battle-slots row" id="combatSlots"></div>
 <div class="controls v3">
 ${combatButton('attack','sword',T('Атака','Атака','Attack'))}
 ${combatButton('jump','arrow',T('Прыжок','Стрибок','Leap'))}
 ${combatButton('block','shield',T('Блок','Блок','Block'))}
 ${combatButton('parry','shield',T('Отбить','Відбити','Parry'),'<div class="pring" id="parryRing"></div>')}
 </div>
 <div class="controls v3 duo">
  ${combatButton('mutate','flask',T('Мутация','Мутація','Mutation'))}
  ${combatButton('ultimate','bolt',ultName(battle.p))}
  ${combatButton('autofight',S.autofight?'pause':'sword',T('Авто-бой','Авто-бій','Auto-battle'),'','auto')}
 </div>
 </div>`;
 if(v3){battle.gl=mountArena3D($('arenaWrap'),$('arena'));bindPad()}
 else{
  battle.ctx=makeCanvas($('arena'),360,285);
  battle.gl=mountArena($('arenaWrap'),$('arena'));
 }
 battle.log=T('Бой начался','Бій почався','Fight!');
 combatSlots();
 battleHUD(true);
 haptic('heavy');sound(120,.25,'triangle');
}
/* ---------- ульта: копится от нанесённого и полученного урона ---------- */
export const ULTS=[
 {n:['Гусиный шторм','Гусячий шторм','Goose Storm']},
 {n:['Дзен капибары','Дзен капібари','Capy Zen']},
 {n:['Ночной пикирующий','Нічний пікірувальний','Night Dive']},
 {n:['Ярость росомахи','Лють росомахи','Wolverine Fury']},
 {n:['Ловкие лапы','Спритні лапи','Sticky Paws']},
 {n:['Каменная шкура','Кам\'яна шкура','Stone Hide']},
 {n:['Ложная смерть','Удавана смерть','Play Dead']},
 {n:['Щёчный залп','Щічний залп','Cheek Barrage']},
 {n:['Удар на рассвете','Удар на світанку','Dawn Strike']}
];
export const ultName=f=>T(...(f.ult?.n||ULTS[f.id].n));
export function gainAdr(f,v){
 if(!f||f.hp<=0)return;
 const was=f.adr;v*=1+(f.E?.adr||0)+(f.mods?.adr||0);
 f.adr=Math.min(100,f.adr+v);
 if(f.player&&was<100&&f.adr>=100){floating(f,T('УЛЬТА!','УЛЬТА!','ULT!'),Y,1.4);haptic('light')}
}
/* во сколько раз этот бой длиннее прежних: на столько слабее удары (js/battle/pace.js) */
export function setPace(b){
 const rank=clamp(b.rank|0,0,6),h=HEROES[b.p.id],edge=b.space?(EDGE[b.p.id]||1)/(EDGE[b.e.id]||1):1;
 b.len=b.space?MINUTE[rank]*(BULK[0][b.p.id]||1)*(BULK[1][b.e.id]||1)*(PAIR[b.p.id+'-'+b.e.id]||1)*(h&&!b.p.paced?over(b.p.atk*b.p.spd/(h.atk*h.spd),rank):1):SIDE;for(const f of [b.p,b.e])if(f&&!f.paced){f.paced=true;f.atk*=(f===b.p?edge:1/edge)/b.len}
}
const long=()=>battle?.len||1;
/* ---------- только на поле ---------- */
const b3=()=>!!battle?.space;
/* отлетел от сильного удара и врезался в укрытие: ещё немного урона и короткое оглушение */
const slam=(d,a)=>wall=>{
 if(wall.edge||wall.crate||wall.ball||d.hp<=0)return;
 hurt(d,a.atk*.5);cc(d,'stun',d.player?.35:.6);battle.space.fx.push({k:'slam',x:d.px,z:d.pz});battle.shake=Math.max(battle.shake,7);
 floating(d,T('ОБ УКРЫТИЕ!','ОБ УКРИТТЯ!','SLAMMED!'),Y,1.15);SFX.hit(true);
};
/* Передышка: трижды за бой раненый зверь рявкает и отбрасывает врага. Бойцы разлетаются, и бой начинается заново в другом месте поля */
export const BREAKS=[.75,.5,.25],ROAR=30;            /* рёв заодно заряжает ульту: у того, кому достаётся, есть шанс отыграться */
function breather(d,a){
 const b=battle;if(!b3()||d.hp<=0||a.hp<=0||(d.brk||0)>=BREAKS.length||d.hp/d.max>=BREAKS[d.brk||0])return;
 while((d.brk||0)<BREAKS.length&&d.hp/d.max<BREAKS[d.brk||0])d.brk=(d.brk||0)+1;
 const g=toward(d,a);a.rush=null;a.chase=null;a.py=0;a.burst=[];hop(a,g,3.4,.42,{arc:.9});
 d.stun=0;d.inv=Math.max(d.inv,.6);gainAdr(d,ROAR);if(a.player)a.comboT=Math.max(a.comboT,3.2);
 if(b.telegraph>0){b.telegraph=0;b.ultE=false}
 b.ai=Math.max(b.ai,1.5);const e=b.e;e.windE=0;if(d===e)breakAway(e,b.p);
 b.space.fx.push({k:'roar',x:d.px,z:d.pz});b.shake=Math.max(b.shake,6);b.hitstop=Math.max(b.hitstop||0,.06);
 floating(d,T('РЁВ!','РИК!','ROAR!'),Y,1.6);SFX.overtime();haptic('heavy');
 b.log=d===e?T('Враг вырвался! Беги за ним или лечись','Ворог вирвався! Біжи за ним або лікуйся','The foe broke free! Chase it or heal up'):T('Ты вырвался: есть время отойти','Ти вирвався: є час відійти','You broke free: time to regroup');
}
function useUltimate(a,d){
 a.adr=0;
 const id=a.id;
 if(b3())shove(d,a,1.7,slam(d,a));
 if(id===1){heal(a,a.max*.2);a.regen=4}
 if(id===5)a.skin=4;
 if(id===6){a.inv=1.6;heal(a,a.max*.1)}
 /* финальная мутация древа меняет ульту: U — чем именно, um — насколько сильнее */
 const U=a.E?.ultFx,um=1+(a.E?.ult||0);
 if(U)a.fx.push(U);
 if(id===7){queueBurst(a,d,6,.55*um,.9);if(!U)return}
 if(U==='ult_hits')queueBurst(a,d,6,.65*um,.5);
 else{
  dash(a,d);const hp0=d.hp;
  strike(a,d,2.4*um*(U==='ult_exec'?1+(1-d.hp/d.max):1),{sure:true,sureCrit:id===2||id===8||U==='ult_crit',pierce:U==='ult_pierce'?1:0});
  if(U==='ult_leech')heal(a,Math.max(0,hp0-d.hp)*.12);
 }
 if(U==='ult_burn')dot(d,'burn',a,.6,5);
 if(U==='ult_burnheal'){dot(d,'burn',a,.35,4);heal(a,a.max*.05)}
 if(U==='ult_poison')dot(d,'ePo',a,.5,6);
 if(U==='ult_bleed')dot(d,'eBl',a,.6,5);
 if(U==='ult_barrier')a.bar=Math.max(a.bar,a.max*.08);
 if(U==='ult_heal')heal(a,a.max*.08);
 if(U==='ult_vanish')a.inv=Math.max(a.inv,1.6);
 if(U==='ult_stun'){d.ccT=0;cc(d,'stun',1.3)}
 if(U==='ult_slow')cc(d,'slow',4);
 if(U==='ult_steal'){d.adr*=.5;steal(a,d)}
 a.adr=0;                                   /* удар ульты сам себя не заряжает */
 if(id===0)stunned(d,1.2);
 if(id===3){d.bleed=5;d.bleedPower=Math.max(d.bleedPower,a.atk*.2)}
 if(id===4)steal(a,d);
 if(id===8){a.evasion=Math.max(a.evasion,5);floating(d,T('ОСЛЕПЛЁН!','ЗАСЛІПЛЕНО!','BLINDED!'),Y,1.2)}      /* солнце в глаза: враг чаще промахивается */
}
export function combatUltimate(){
 const b=battle;if(!b||b.ended||b.transition)return;
 const p=b.p,e=b.e;
 if(p.stun>0||p.hp<=0)return;
 if(p.adr<100)return toast(T('Ульта копится от ударов и полученного урона','Ульта накопичується від ударів і отриманої шкоди','Ultimate charges as you hit and get hit'));
 b.log=ultName(p)+'!';
 floating(p,ultName(p).toUpperCase(),Y,1.6);
 b.flash=Math.max(b.flash||0,.2);b.shake=Math.max(b.shake||0,6);b.hitstop=Math.max(b.hitstop||0,.1);
 SFX.perfect();haptic('heavy');
 if(b.space){
  /* враг за укрытием или далеко — ульта перелетает через всё поле */
  const l=toward(p,e).l;p.adr=0;b.space.ult=1;p.inv=Math.max(p.inv,.35);engage(p,e,()=>useUltimate(p,e),l>5||!sees(p,e,.35)?{arc:clamp(l*.28,1.4,3)}:{speed:13});
 }else useUltimate(p,e);
}
export function combatButton(action,ic,label,extra='',cls=''){
 return `<button data-a="${action}" class="combat-btn ${action} ${cls}">
 ${icon(ic,27)}<span>${label}</span><div class="cd" id="cd-${action}"></div>${extra}</button>`;
}
export function combatSlots(){
 const b=battle;if(!b||!$('combatSlots'))return;
 $('combatSlots').innerHTML=[0,1].filter(hasSlot).map(i=>{
  const p=getItem(S.slots[i]);
  return btn(p?`${T(...PARTS[p.type].n)} · ${p.q}`:
  T('Нет сыворотки','Немає сироватки','No serum'),'combatSlot',i,
  'grow '+(b.slot===i?'active':''),!p||!p.q);
 }).join('');
}
export const hudCache=new Map();
export function setText(id,value){
 if(hudCache.get(id)===value)return;
 hudCache.set(id,value);
 const el=$(id);if(el)el.textContent=value;
}
export function setWidth(id,percent){
 const el=$(id);if(!el)return;
 const key=Math.round(percent*10);
 if(hudCache.get(id+'_w')===key)return;
 hudCache.set(id+'_w',key);
 el.style.width=key/10+'%';
}
export const BATTLE_STATUS=[
 ['bleed',['Кровь','Кров','Bleed'],'#ff8a72'],['poison',['Яд','Отрута','Venom'],'#a8d86a'],['stun',['Оглушён','Оглушено','Stunned'],Y],
 ['regen',['Лечение','Лікування','Healing'],G],['skin',['Броня','Броня','Armor'],'#8cc6ec'],['evasion',['Уклонение','Ухилення','Evasion'],Y],
 ['inv',['Неуязвим','Невразливий','Immune'],'#8cc6ec'],['speed',['Быстрее','Швидше','Faster'],Y],['slow',['Медленнее','Повільніше','Slower'],'#8cc6ec'],
 ['suppress',['Лечится слабее','Лікується слабше','Heals less'],'#ff8a72'],['guard',['Блок','Блок','Guard'],'#8cc6ec'],['mutated',['Мутация','Мутація','Mutation'],G],
 ['burn',['Огонь','Вогонь','Fire'],'#ff9d5c'],['ePo',['Яд','Отрута','Venom'],'#a8d86a'],['eBl',['Кровь','Кров','Bleed'],'#ff8a72']
];
export function statusChips(f){
 let out='';
 for(const [k,label,color] of BATTLE_STATUS){
  if(f[k]>=.05)out+=`<span class="buff" style="color:${color}">${T(...label)} ${Math.ceil(f[k])}</span>`;
 }
 if(f.bar>=1)out+=`<span class="buff" style="color:#e6dcc2">${T('Щит','Щит','Shield')} ${Math.round(f.bar)}</span>`;
 return out;
}
export function battleHUD(force=false){
 const b=battle;if(!b||!$('pHealth'))return;
 const p=b.p,e=b.e;
 setText('pName',lookName(p.id,p.look)||lookHybrid(p.id,p.look)||short(p.id));
 setText('eName',lookName(e.id,e.look)||lookHybrid(e.id,e.look)||(e.twin?T(...rivals[e.id]):short(e.id)));
 const pPct=clamp(p.hp/p.max*100,0,100);
 const ePct=clamp(e.hp/e.max*100,0,100);
 /* ghost bar: lags behind real HP */
 if(force||b.ghostP===undefined){b.ghostP=pPct;b.ghostE=ePct}
 if(pPct>b.ghostP)b.ghostP=pPct;
 if(ePct>b.ghostE)b.ghostE=ePct;
 b.ghostP=Math.max(pPct,b.ghostP-(b.ghostP-pPct)*.05-0.02);
 b.ghostE=Math.max(ePct,b.ghostE-(b.ghostE-ePct)*.05-0.02);
 setWidth('pGhost',b.ghostP);
 setWidth('eGhost',b.ghostE);
 setWidth('pHealth',pPct);
 setWidth('eHealth',ePct);
 setText('pHP',Math.ceil(Math.max(0,p.hp))+' / '+p.max);
 setText('eHP',Math.ceil(Math.max(0,e.hp))+' / '+e.max);
 setText('pCount',Math.min(b.pi+1,b.allies.length)+'/'+b.allies.length);
 setText('eCount',Math.min(b.ei+1,b.enemies.length)+'/'+b.enemies.length);
 const seconds=Math.floor(b.time);
 setText('battleClock',String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'));
 const logEl=$('battleLog');
 if(logEl){
  const logText=b.telegraph>0&&b.space?
   T('Сильный удар: отбей или отойди!','Сильний удар: відбий або відійди!','Heavy strike: parry or step away!'):b.telegraph>0?
   T('Сильный удар: отбей!','Сильний удар: відбий!','Heavy strike: parry!'):b.log;
  if(logEl.textContent!==logText){
   logEl.textContent=logText;
   logEl.classList.remove('shake');void logEl.offsetWidth;logEl.classList.add('shake');
  }
  logEl.style.color=b.telegraph>0?'#ffb09c':'#f2f5ee';
 }
 const cds=[
  ['attack',clamp(p.cd*effectiveSpeed(p)/.78,0,1)],
  ['parry',clamp(b.parryCD/(b.parryMax||PARRY_CD),0,1)],
  ['mutate',clamp(b.mutCD/SERUM_CD,0,1)],
  ['jump',clamp(p.cd*effectiveSpeed(p)/JUMP_CD,0,1)],
  ['block',clamp((b.blockCD||0)/BLOCK_CD,0,1)],
  ['dodge',clamp((b.dodgeCD||0)/DODGE_CD,0,1)],
  ['ultimate',clamp(1-p.adr/100,0,1)]
 ];
 for(const [key,value] of cds){
  const cd=$('cd-'+key);
  if(cd)cd.style.height=Math.round(value*100)+'%';
  const btn=document.querySelector('.combat-btn.'+key);
  if(!btn)continue;
  const ready=value<=0;
  const prev=hudCache.get('ready_'+key);
  if(ready&&prev===false){btn.classList.remove('ready');void btn.offsetWidth;btn.classList.add('ready')}
  btn.classList.toggle('dim',!ready);
  hudCache.set('ready_'+key,ready);
 }
 const ring=$('parryRing');
 if(ring)ring.style.height=(b.telegraph>0?Math.round(clamp(b.telegraph/.82,0,1)*100):0)+'%';
 const parryBtn=document.querySelector('.combat-btn.parry');
 if(parryBtn){
  const hint=!!(b.telegraph>0&&b.showHint);
  if(parryBtn.classList.contains('hint')!==hint)parryBtn.classList.toggle('hint',hint);
  const perfect=!!(b.telegraph>0&&b.telegraph<=.16*(1+(p.E?.parryWin||0)));
  if(parryBtn.classList.contains('perfect')!==perfect)parryBtn.classList.toggle('perfect',perfect);
 }
 const pB=$('pBuffs'),eB=$('eBuffs');
 if(pB&&eB){
  const pSig=statusChips(p),eSig=statusChips(e),sig=pSig+'|'+eSig;
  if(hudCache.get('buffSig')!==sig){
   hudCache.set('buffSig',sig);
   pB.innerHTML=pSig;eB.innerHTML=eSig;
  }
 }
}
export function showBuffBanner(text,color=G){
 const el=$('buffBanner');if(!el)return;
 el.textContent=text;el.style.color=color;
 el.classList.add('show');
 clearTimeout(showBuffBanner.timer);
 showBuffBanner.timer=setTimeout(()=>el.classList.remove('show'),780);
}
export function floating(f,text,color,size=1){
 const ox=rand(-12,12);
 battle.texts.push({f,ox,x:f.x+ox,y:116+rand(-12,9),text,color,life:.9,size});
}
export function impact(f,heavy=false){
 const b=battle;
 f.hit=.24;f.vx+=(f.player?-1:1)*(heavy?220:120);
 b.shake=heavy?7:3;b.flash=heavy?.16:.07;
 if(b.space){b.space.hits.push({f,heavy});haptic(heavy?'heavy':'light');return}   /* искры рисует 3D-сцена */
 b.spikes=b.spikes||[];
 b.spikes.push({x:f.x,y:rand(120,150),life:.22,max:.22,heavy});
 for(let i=0;i<(heavy?19:9);i++){
  b.particles.push({
   x:f.x,y:rand(127,180),vx:rand(-120,120),vy:rand(-130,20),
   life:rand(.15,.5),color:pick([R,'#ffb379','#ffe7ce'])
  });
 }
 haptic(heavy?'heavy':'light');
}
export function heal(f,n){
 if(f.hp<=0)return;
 let cut=f.suppress>0?.15:1;
 if(f.mods?.healCut)cut=Math.min(cut,f.mods.healCut);
 if(f.eHealCut)cut*=1-f.eHealCut;
 const value=n*cut;
 f.hp=Math.min(f.max,f.hp+value);
}
/* оглушить и замедлить из любого источника: «короче на N%» (ccRes) действует на все */
export function stunned(f,t){f.stun=Math.max(f.stun,t*(1-(f.E?.ccRes||0)))}
export function slowed(f,t){f.slow=Math.max(f.slow,t*(1-(f.E?.ccRes||0)))}
/* замах врага сорван, вместе с приготовленной ультой */
function breakWind(){battle.telegraph=0;battle.ultE=false}
export function steal(a,d){
 const active=['speed','skin','evasion','regen','inv'].find(k=>d[k]>0);
 if(active){a[active]=Math.max(a[active],d[active]);d[active]=0}
 const q=Math.min(8/long(),d.adr);d.adr-=q;a.adr=Math.min(100,a.adr+q);      /* и немного ульты */
 slowed(d,2.5);
 d.cd+=.65;
 if(d.player)battle.mutCD+=.6;
 else battle.ai+=.55;
 a.speed=Math.max(a.speed,2.5);
}
export function resolveFatal(f,other){
 if(f.hp>0)return false;
 if(f.immortal>0){f.hp=1;return false}
 if(f.E?.revive&&!f.risen){
  f.risen=true;f.hp=f.max*f.E.revive;f.inv=Math.max(f.inv,.8);
  f.burn=f.ePo=f.eBl=f.bleed=f.poison=0;f.fx.push('revive');
  floating(f,T('ИЗ ОГНЯ!','З ВОГНЮ!','FROM THE FLAMES!'),Y,1.5);battle.flash=Math.max(battle.flash||0,.25);
  return false;
 }
 /* ярость и воскрешение срабатывают каждое по разу: ген медоеда не отнимает у опоссума его вторую жизнь */
 const badger=affinity(f,5),opossum=affinity(f,6);
 if(badger&&!f.raged){
  f.raged=true;f.hp=1;
  f.immortal=5.5*badger;
  f.inv=Math.max(f.inv,f.immortal);
  floating(f,T('ЯРОСТЬ','ЛЮТЬ','RAGE'),Y);
  return false;
 }
 if(opossum&&!f.once){
  f.once=true;f.hp=f.max*(.35*opossum+(f.E?.reviveUp||0));
  other.poison=5;other.poisonPower=f.atk*.23*(f.mods?.poison||1);
  f.inv=.8;
  floating(f,T('ВОЗРОЖДЕНИЕ','ВОСКРЕСІННЯ','REVIVE'),G);
  return false;
 }
 return true;
}
/* больше этой доли ударов не увернуться никакими мутациями, генами и сыворотками */
export const MAX_EVADE=.65;
export function strike(a,d,mult=1,opts={}){
 const b=battle;
 if(!b||a.hp<=0||d.hp<=0)return;
 const am=a.mods||neutralMods(), dm=d.mods||neutralMods();
 if(b.space&&d.dodge>0){dodged(d);return}
 if(d.E?.counter&&d.stun<=0&&Math.random()<d.E.counter.c&&a.inv<=0)hurt(a,d.atk*d.E.counter.m*(1-Math.min(.72,a.arm/100)));
 if(d.inv>0||d.guard>0||d.shield>0){
  if(d.shield>0){d.shield=0;if(d.E?.healParry)heal(d,d.max*d.E.healParry/long())}
  floating(d,T('БЛОК','БЛОК','BLOCK'),C);
  SFX.ui(true);
  return;
 }
 /* mirror gene: absorb and reflect the next strike */
 if(d.mirror>0&&!opts.noMirror){
  d.mirror=0;
  const back=Math.max(1,Math.round(a.atk*mult*.6));
  a.hp-=back;
  floating(d,T('ОТРАЖЕНО','ВІДБИТО','REFLECTED'),C,1.3);
  floating(a,'−'+back,C,1.15);
  impact(a,true);
  SFX.parry();haptic('parry');
  resolveFatal(a,d);
  return;
 }
 const evade=Math.min(MAX_EVADE,d.eva/100+(d.evasion>0?.25:0)+
 (a.id===0?(affinity(d,2)+affinity(d,8))*.15:0));
 if(!opts.sure&&Math.random()<evade){
  if(b.space&&!d.rush){dodgeRoll(d,a,Math.random()<.5?1:-1,-.3);d.dodge=0}
  else d.vx+=(d.player?-1:1)*95;
  floating(d,T('УВОРОТ','УХИЛ','DODGE'),C);
  SFX.whoosh(d.player?1:-1);
  return;
 }
 let damage=a.atk*mult*rand(.9,1.11)*am.dmg*dm.taken;
 /* rune "core": charged wind-up every 5s */
 if(a.charged){damage*=1+am.windup;a.charged=false;floating(a,T('ЗАРЯД','ЗАРЯД','CHARGED'),Y,1.25)}
 if(a.might>0)damage*=MIGHT;
 if(b.space&&above(a,d)){damage*=HIGHER;if(!opts.noCrit&&Math.random()<.5)floating(a,T('СВЕРХУ','ЗГОРИ','FROM ABOVE'),Y,1)}
 /* rage rune + berserker passive */
 let rageBonus=am.rage||0;
 if(a.hp/a.max<(am.rageAt||.3))damage*=1+rageBonus;
 const AE=a.E||{},DE=d.E||{};
 if(a.firstE&&AE.first){damage*=1+AE.first;a.firstE=false}
 if(a.hp/a.max<.35)damage*=1+(AE.low||0);
 if(d.hp/d.max<.3)damage*=1+(AE.exec||0);
 let crit=!opts.noCrit&&Math.random()<a.crit/100;
 if(am.firstCrit&&a.firstStrike){crit=true;a.firstStrike=false}
 if(a.sureN>0&&!opts.noCrit){crit=true;a.sureN--}      /* сыворотка «Петушиная шпора» */
 if(opts.sureCrit)crit=true;
 if(crit)damage*=1.75+affinity(a,2)*.28+affinity(a,8)*.18+(AE.critDmg||0);
 if((a.id===2||a.id===8)&&d.id===0&&crit)damage*=1.7;
 damage*=1+(1-a.hp/a.max)*affinity(a,5)*.5;
 /* plague synergy: poison ignores healing */
 if(am.poisonNoHeal&&(d.poison>0||d.ePo>0))d.suppress=Math.max(d.suppress,1.5);
 const armor=(d.arm/100+affinity(d,1)*(d.id===1?0:.13))*(1-Math.min(1,(AE.pen||0)+(opts.pierce||0)));
 damage*=1-Math.min(.72,armor);
 if(d.skin>0)damage*=.7;
 if(a.id===0&&d.id===1)damage*=1.32;
 if(a.id===1&&d.id===2)damage*=1.08;
 if(a.id===1&&d.id===8)damage*=1.22;
 damage*=1-(DE.taken||0);
 const back=b.space&&a.player&&behind(a,d);if(back)damage*=BACKSTAB;
 if(a.counter>0){a.counter=0;damage*=COUNTER;floating(a,T('КОНТРУДАР','КОНТРУДАР','COUNTER'),Y,1.25);if(!opts.noCrit)b.hitstop=Math.max(b.hitstop||0,.09)}
 damage=Math.max(1,Math.round(damage));
 {const ab=Math.min(d.bar,damage);d.bar-=ab;d.hp-=damage-ab}      /* сначала тратится костяной щит */
 a.hits=(a.hits||0)+1;
 gainAdr(a,damage/d.max*55);gainAdr(d,damage/d.max*80);
 if(d.player){d.combo=0;d.comboT=0}
 impact(d,crit||mult>1.45);
 if(crit)SFX.crit();else SFX.hit(mult>1.45);
 floating(d,(crit?T('КРИТ ','КРИТ ','CRIT '):'')+'−'+damage,crit?Y:'#ff6f7e',crit?1.3:1);
 if(back&&!opts.noCrit)floating(a,T('СО СПИНЫ','ЗІ СПИНИ','BACKSTAB'),Y,1.1);
 if(crit){haptic('crit');if(am.critAdr)gainAdr(a,am.critAdr)}

 /* blood rune: every hit cuts the target's healing by 10% for the rest of the fight */
 if(am.enemyHealCut<1){
  d.mods=d.mods||neutralMods();
  d.mods.healCut=Math.min(d.mods.healCut??1,am.enemyHealCut);
 }
 if(affinity(a,0)){
  d.bleed=3.5;d.bleedPower=a.atk*.14*affinity(a,0)*am.bleed;
  d.suppress=4;
  if(d.id===1)d.regen=0;
 }
 if(affinity(a,3)){
  d.bleed=Math.max(d.bleed,3);
  d.bleedPower=Math.max(d.bleedPower,a.atk*.16*affinity(a,3)*am.bleed);
 }
 evoHit(a,d,damage);
 let reflect=(DE.reflect||0)+affinity(d,1)*(a.id===2||a.id===8?.2:.12)+(d.skin>0?.15:0)+dm.reflect;
 if(reflect&&a.inv<=0){
  const value=Math.round(damage*reflect);
  a.hp-=value;floating(a,'−'+value,C);
 }
 if(affinity(a,4)&&a.stealCD<=0){
  steal(a,d);a.stealCD=5/affinity(a,4);
 }
 /* core synergy: every 3rd hit echoes */
 if(am.chain&&(a.hits||0)%3===0&&d.hp>0){
  const echo=Math.max(1,Math.round(damage*.45));
  d.hp-=echo;
  floating(d,'−'+echo,C,.9);
 }
 if(opts.push&&d.hp>0)shove(d,a,opts.push,slam(d,a));
 resolveFatal(d,a);resolveFatal(a,d);
 breather(d,a);
}
/* ---------- эффекты мутаций древа ---------- */
/* оглушение от мутаций не чаще раза в 3 с, чтобы врага нельзя было держать без хода */
export function cc(f,kind,t){
 t*=1-(f.E?.ccRes||0);
 if(kind==='stun'){
  if(f.ccT>0)return;
  f.stun=Math.max(f.stun,t);f.ccT=3;
  if(!f.player)breakWind();
 }else f.slow=Math.max(f.slow,t);
}
/* ch: burn, ePo или eBl; p — доля атаки в секунду, t — сколько секунд */
export function dot(d,ch,a,p,t){
 const k=(1-(d.E?.dotRes||0))*(ch==='eBl'?a.mods?.bleed||1:ch==='ePo'?a.mods?.poison||1:1);
 if(ch==='ePo')t+=a.mods?.poisonPlus||0;
 d[ch+'P']=Math.max(d[ch]>0?d[ch+'P']:0,a.atk*p*k);
 d[ch]=Math.max(d[ch],t);
}
export function hurt(d,v){
 if(d.inv>0)return;
 const ab=Math.min(d.bar,v);d.bar-=ab;d.hp-=v-ab;
}
export function evoHit(a,d,damage){
 const A=a.E;if(!A)return;
 if(A.burn)dot(d,'burn',a,A.burn.p,A.burn.t);
 if(A.poison)dot(d,'ePo',a,A.poison.p,A.poison.t);
 if(A.bleed)dot(d,'eBl',a,A.bleed.p,A.bleed.t);
 if(A.stunHit&&Math.random()<A.stunHit.c)cc(d,'stun',A.stunHit.t);
 if(A.slowHit&&Math.random()<A.slowHit.c)cc(d,'slow',A.slowHit.t);
 if(A.life)heal(a,damage*A.life);
 if(A.antiheal)d.eHealCut=A.antiheal;
 if(A.adrSteal){const q=A.adrSteal/long();d.adr=Math.max(0,d.adr-q);a.adr=Math.min(100,a.adr+q)}
 a.eHits=(a.eHits||0)+1;
 for(const e of A.echo||[])if(a.eHits%e.n===0){
  const v=Math.max(1,Math.round(damage*e.m));
  hurt(d,v);a.fx.push('echo');floating(d,'−'+v,'#8fe35a',.95);
 }
}
export function queueBurst(a,d,count,mult,stun=0){
 for(let i=0;i<count;i++){
  a.burst.push({delay:i*.105,target:d,mult,last:i===count-1,stun});
 }
}
export function dash(a,d){
 if(battle.space){a.action=.24;return}      /* в объёме боец уже добежал сам: см. engage */
 a.x=clamp(d.x+(a.player?-63:63),38,322);
 a.action=.24;
 a.vx=(a.player?1:-1)*55;
}
/* нажатие чуть раньше времени не пропадает: удар или прыжок сработает сам, как только герой будет готов */
const EARLY=.3;
function early(p,f,win=EARLY,self=battle.af){
 const b=battle,left=Math.max(p.cd,p.stun);
 if(p.hp<=0||left<=0)return false;
 if(left<=win&&!self)b.next={f,t:win+.05};
 return true;
}
/* удар «сам»: авто-бой или палец, который держит «Атаку». Он не отменяет уклонение и не тянет героя к врагу, когда палец ведёт прочь */
function holdBack(p,e){
 const b=battle;if(!b.space)return false;
 if(b.hush>0||p.roll?.dodge)return true;
 const k=thumbTo(p,e);return k!==null&&k<.35&&(b.time-(b.dodgedAt??-9)<1.3||toward(p,e).l>REACH+.35);      /* уклонился и всё ещё ведёт прочь: ждёт, даже если враг рядом */
}
export const attackHeld=()=>{const b=battle;if(b&&!b.ended&&!b.transition&&!b.next&&!holdBack(b.p,b.e))combatAttack()};
export function combatAttack(charge=0){
 const b=battle;if(!b||b.ended||b.transition)return;
 const p=b.p,e=b.e;
 if(p.roll?.dodge&&p.hp>0){b.next={f:()=>combatAttack(charge),t:.4};return}      /* сначала уклонение до конца, потом удар */
 if(p.hp<=0||early(p,combatAttack))return;
 if(b.space&&!p.rush&&!inReach(p,e)){
  /* врага не достать: ударить по ящику или камню рядом, а если их нет — бежать к врагу и ударить, добежав */
  const c=toyNear(p,e);
  if(c){p.cd=.42;p.action=.24;p.yaw=Math.atan2(-(c.z-p.pz),c.x-p.px);hitToy(p,e,c);b.log=c.crate?T('Ящик разбит','Ящик розбито','Crate smashed'):T('Лови!','Лови!','Catch!');return}
  chase(p,()=>combatAttack(charge));return;
 }
 const mult=1.12*(1+charge);
 p.pre=.25;
 setTimeout(()=>{if(battle&&battle.p===p)p.pre=0},260);
 p.cd=(.78*(1+charge*.35))/effectiveSpeed(p);
 /* серия: удары с паузой меньше 1.8 с усиливают друг друга, пропущенный удар сбрасывает */
 p.combo=p.comboT>0?p.combo+1:1;p.comboT=1.8;
 const comboBonus=1+Math.min(.35+(p.E?.combo||0),(p.combo-1)*.07);
 SFX.whoosh(1);
 engage(p,e,ok=>{
 if(!ok){floating(p,T('ДАЛЕКО','ДАЛЕКО','TOO FAR'),C);return}
 dash(p,e);p.attacks++;
 if(p.combo>=3)floating(p,'×'+p.combo+' +'+Math.round((comboBonus-1)*100)+'%',G,1.3);
 /* враг иногда закрывается: чаще против длинной серии и тяжёлого удара */
 if(e.defCD<=0&&e.stun<=0&&b.telegraph<=0&&e.hp>0&&Math.random()<.1+Math.min(4,p.combo-1)*.05+(charge>0?.15:0)){
  e.guard=Math.max(e.guard,.3);e.defCD=3.4;
 }
 if(charge>0)floating(p,T('УСИЛЕННЫЙ','ПІДСИЛЕНИЙ','HEAVY'),Y,1.3);
 if(p.attacks%3===0&&Math.random()<affinity(p,7)){
  queueBurst(p,e,3+Math.floor(Math.random()*3),.48,.4);
  b.log=T('Серия ударов!','Серія ударів!','Burst combo!');
 }else{
  strike(p,e,mult*comboBonus,charge>0?{push:.9}:{});
  b.log=charge>0?T('Тяжёлый удар','Важкий удар','Heavy strike'):T('Рывок и удар','Ривок та удар','Dash strike');
  spurs(p,e);
 }
 if(b.space)stung(e,p);
 b.hitstop=Math.max(b.hitstop||0,charge>0?.06:.03);
 });
}
/* шпоры петуха: каждый третий удар он добивает второй лапой и ранит до крови. С генами петуха то же, но слабее */
function spurs(a,d){
 const k=affinity(a,8);if(!k||a.attacks%3||d.hp<=0)return;
 queueBurst(a,d,1,.42*k);dot(d,'eBl',a,.16*k,3);a.spur=.3;
 floating(a,T('ШПОРЫ','ШПОРИ','SPURS'),Y,1.05);
}
/* прыжок: сильнее обычного удара и перелетает опасную зону, зато реже и без серии */
export const JUMP_CD=1.15;
export function combatJump(){
 const b=battle;if(!b||b.ended||b.transition)return;
 const p=b.p,e=b.e;
 if(p.hp<=0||early(p,combatJump,b.space?b.af?.85:.65:EARLY,!b.space&&b.af))return;
 const far=b.space&&toward(p,e).l>LEAP;
 p.cd=JUMP_CD/effectiveSpeed(p);
 p.guard=Math.max(p.guard,.25);
 if(!b.space)p.x=clamp(p.x+46,38,322);
 SFX.whoosh(1);haptic('light');
 if(far||b.space&&leapsAside(p,e)){b.log=T('Прыжок','Стрибок','Leap');b.hush=Math.max(b.hush,.55);leapAway(p,e);return}       /* далеко или палец ведёт в сторону: просто перелететь, хоть через камень */
 b.log=T('Прыжок-удар','Стрибок-удар','Leap strike');
 engage(p,e,()=>{
  if(b.space)p.action=.24;
  strike(p,e,1.35,{sure:false,push:.8});
  b.hitstop=Math.max(b.hitstop||0,.04);
 },{arc:1.15,jump:true});
}
/* ---------- только в объёмном бою ---------- */
export const BACKSTAB=1.25;
/* удар с холма вниз */
export const HIGHER=1.12;
/* первый удар после того, как враг промахнулся сильной атакой */
export const COUNTER=1.7;
/* удар прошёл мимо в самый момент уклонения: короткое замедление и немного ульты */
function dodged(d){
 floating(d,T('УВОРОТ','УХИЛ','DODGE'),C,1.2);
 SFX.whoosh(d.player?1:-1);
 if(d.player&&!d.saved){d.saved=true;battle.slow=.4;gainAdr(d,8);haptic('light')}
}
export function combatDodge(x,y){
 const b=battle;if(!b?.space||b.ended||b.transition)return;
 const p=b.p;if(p.hp<=0)return;
 if((x||y)&&leads(p,b.e,x,y)>.35)return;            /* быстрый взмах в сторону врага — это шаг к нему, а не уклонение */
 if(b.dodgeCD>0||p.stun>0){                       /* нажал чуть раньше времени: уклонится, как только сможет */
  if(Math.max(b.dodgeCD,p.stun)<=.35)b.wantDodge={x,y,t:.4};return;
 }
 b.dodgeCD=DODGE_CD;b.dodgedAt=b.time;b.wantDodge=null;
 b.next=null;b.hush=.75;                          /* удар, нажатый до уклонения, больше не бросает героя на врага */
 const s=thumb();
 dodgeRoll(p,b.e,x??s?.x??0,y??s?.y??0,x!==undefined||s===b.space.stick);
 SFX.whoosh(-1);haptic('light');
 b.log=T('Уклонение','Ухиляння','Dodge');
}
export const BLOCK_CD=2.6;
export function combatBlock(){
 const b=battle;if(!b||b.ended||b.transition)return;
 const p=b.p;
 if(p.stun>0||p.hp<=0||b.blockCD>0)return;
 b.blockCD=BLOCK_CD;
 p.guard=Math.max(p.guard,.5);
 p.shield=1;
 p.cd=Math.max(p.cd,.35);                          /* закрывшись, сразу не ударить */
 SFX.ui(false);haptic('light');
 b.log=T('Блок','Блок','Block');
}
/* отбить можно только сильный удар; нажатие впустую — отскок и долгая перезарядка, чтобы не жать кнопку наугад */
export const PARRY_CD=1.45,PARRY_MISS=3;
export function combatParry(){
 const b=battle;if(!b||b.ended||b.transition)return;
 const p=b.p,e=b.e;
 if(b.parryCD>0||p.stun>0||p.hp<=0)return;
 b.parryCD=b.parryMax=b.telegraph>0?PARRY_CD:PARRY_MISS;
 if(b.telegraph>0){
  const perfect=b.telegraph<=.16*(1+(p.E?.parryWin||0));
  b.telegraph=0;b.ai=1.5;b.st.saved++;
  const brokeUlt=!!b.ultE;b.ultE=false;
  p.guard=.55;e.stun=perfect?1.05:.8;
  const hit=(perfect?3.1:2.15)*(1+(p.E?.parry||0)),how={sure:true,sureCrit:perfect,push:1.5},zone=b.space?.zone;
  if(b.space&&(zone?.kind==='shot'||toward(p,e).l>6.2||!sees(p,e,.35))){if(sees(p,e,.16))sendBack(p,e,hit*.8,how)}      /* издалека: бросок летит обратно, за укрытием просто сорван замах */
  else engage(p,e,()=>{
   dash(p,e);
   strike(p,e,hit,how);
  },{speed:18});
  if(p.E?.healParry)heal(p,p.max*p.E.healParry/long());
  if(brokeUlt){e.adr=0;floating(e,T('УЛЬТА СОРВАНА','УЛЬТУ ЗІРВАНО','ULT BROKEN'),C,1.3)}
  b.log=perfect?T('Идеально отбил!','Ідеально відбив!','Perfect parry!')
   :T('Парирование!','Парирування!','Parry!');
  floating(p,perfect?T('ИДЕАЛЬНО!','ІДЕАЛЬНО!','PERFECT!'):T('ОТБИЛ!','ВІДБИВ!','PARRY!'),perfect?Y:C,perfect?2:1.6);
  if(perfect){
   b.flash=Math.max(b.flash||0,.22);
   b.hitstop=.13;b.shake=Math.max(b.shake||0,6);
   b.perfectFlash=1;gainAdr(p,25);
   SFX.perfect();haptic('parry');
  }else{
   b.flash=Math.max(b.flash||0,.16);
   b.hitstop=.11;b.shake=Math.max(b.shake||0,5);
   SFX.parry();haptic('parry');
  }
  if(p.showHint)p.showHint=false;
 }else{
  if(b.space)hopBack(p,e,1.1);else{p.x=Math.max(30,p.x-50);p.vx=-95}
  SFX.whoosh(-1);
  b.log=T('Отскок','Відскок','Retreat');
 }
}
export function mutationEffect(type,p,e,scale=1){
 const b=battle;
 const pm=p.mods||neutralMods();
 switch(type){
  case 0:p.speed=14*scale;break;
  case 1:p.skin=13*scale;break;
  case 2:p.evasion=13*scale;p.guard=.5;if(b.space)hopBack(p,e,1.6);else p.x=35;break;
  case 3:
   breakWind();stunned(e,2*scale);b.ai=2.35;e.vx=200;
   floating(e,T('СТРАХ','СТРАХ','FEAR'),R);break;
  case 4:p.regen=5*scale;break;
  case 5:
   engage(p,e,()=>{dash(p,e);queueBurst(p,e,3,1.05*scale*long())});
   e.bleed=8;e.bleedPower=p.atk*.26*scale*pm.bleed;break;
  case 6:p.inv=3.5*scale;break;
  case 7:engage(p,e,()=>{dash(p,e);queueBurst(p,e,5,.73*scale*long(),1.25)});break;
  case 8:steal(p,e);break;
  case 9:
   e.poison=9*scale+pm.poisonPlus;e.poisonPower=p.atk*.32*scale*pm.poison;
   heal(p,p.max*.1*scale);break;
  /* --- new mutations --- */
  case 10: /* living shell: barrier + knockback */
   p.shield=Math.max(p.shield,1.5);p.skin=Math.max(p.skin,1.5*scale);
   e.vx=(e.player?-1:1)*260;e.cd+=.6;
   floating(p,T('БАРЬЕР','БАРʼЄР','BARRIER'),C,1.3);break;
  case 11: /* mirror gene: reflect next strike */
   p.mirror=5*scale;floating(p,T('ЗЕРКАЛО','ДЗЕРКАЛО','MIRROR'),C,1.3);break;
  case 12: /* discharger: AoE stun */
   for(const t of [e,...b.enemies.filter(x=>x!==e)]){
    if(!t||t.hp<=0)continue;
    stunned(t,.9*scale);
    const dmg=Math.max(1,Math.round(p.atk*.4*long()*scale));t.hp-=dmg;floating(t,'−'+dmg,C);
   }
   breakWind();b.ai=2.1;
   b.flash=Math.max(b.flash||0,.2);
   for(let i=0;i<22;i++)b.particles.push({x:e.x,y:rand(110,170),vx:rand(-190,190),vy:rand(-160,40),life:rand(.2,.5),color:pick([C,'#9df6ff','#ffffff'])});
   break;
  case 13: /* parasite: drain hp + poison */
   {const drain=Math.max(1,Math.round(e.max*.08*scale));
    e.hp-=drain;heal(p,drain);
    e.poison=Math.max(e.poison,6*scale+pm.poisonPlus);
    e.poisonPower=Math.max(e.poisonPower,p.atk*.2*scale*pm.poison);
    floating(e,'−'+drain,'#a3ff44',1.2);floating(p,'+'+drain,G,1.1);}
   break;
  case 14: /* frost gland: slow + cd reset */
   slowed(e,6*scale);
   e.cd+=.9;b.ai+=.4;
   e.skin=0;
   floating(e,T('МОРОЗ','МОРОЗ','FROST'),C,1.2);break;
  case 15: /* overclock: reset own cooldowns + speed */
   p.cd=0;b.parryCD=b.blockCD=b.dodgeCD=0;
   p.speed=Math.max(p.speed,8*scale);
   floating(p,T('ПЕРЕГРУЗКА','ПЕРЕВАНТАЖЕННЯ','OVERCLOCK'),Y,1.3);break;
  case 16: /* rooster spur: next strikes always crit */
   p.sureN=Math.round(3*scale);floating(p,T('ТОЧНО В ЦЕЛЬ','ТОЧНО В ЦІЛЬ','DEAD ON'),Y,1.2);break;
  case 17: /* scarlet comb: might */
   p.might=Math.max(p.might||0,9*scale);floating(p,T('СИЛА!','СИЛА!','MIGHT!'),Y,1.25);break;
  case 18: /* golden grain: ultimate charge and a little health */
   p.adr=Math.min(100,p.adr+30*scale);heal(p,p.max*.05*scale);floating(p,T('ЗОЛОТОЕ ЗЕРНО','ЗОЛОТЕ ЗЕРНО','GOLDEN GRAIN'),Y,1.2);break;
 }
}
export function combatMutate(){
 const b=battle;if(!b||b.ended||b.transition||b.mutCD>0||b.p.stun>0)return;
 const p=getItem(S.slots[b.slot]);
 if(!p||p.q<=0||!hasSlot(b.slot)){
  return toast(T('Сыворотка пустая, нужен ремнабор','Сироватка порожня, потрібен ремкомплект','The serum is empty, use a repair kit'));
 }
 const before=p.q;
 p.q--;
 const scale=partEffectMult(p)*(p.hybrid>=0?1.25:1);
 mutationEffect(p.type,b.p,b.e,scale);
 if(p.hybrid>=0){
  mutationEffect(DROP[p.hybrid][0],b.p,b.e,partEffectMult(p));
 }
 b.p.mutated=2.6;
 b.mutCD=SERUM_CD;
 b.log=partName(p);
 showBuffBanner(T(...PARTS[p.type].n)+(p.lvl?` +${p.lvl}`:''),p.hybrid>=0?C:G);
 floating(b.p,T('МУТАЦИЯ','МУТАЦІЯ','MUTATION'),G,1.35);
 b.hitstop=.06;
 SFX.mutation();haptic('mutate');
 save();combatSlots();
}
export function updateFighter(f,other,dt){
 const timers=['cd','stun','inv','immortal','slow','speed','skin','shield','evasion','mirror',
 'regen','bleed','poison','suppress','hit','action','mutated','guard','stealCD','comboT','defCD','counter'];
 for(const k of timers)f[k]=Math.max(0,(f[k]||0)-dt);
 if(f.comboT<=0)f.combo=0;
 f.spur=Math.max(0,(f.spur||0)-dt);if(!battle.space&&f.might>0)f.might-=dt;
 /* rune: charged wind-up every 5s */
 if(f.player&&f.mods?.windup>0){
  f.windupT=(f.windupT||0)+dt;
  if(f.windupT>=5){f.windupT=0;f.charged=true;floating(f,T('ЗАРЯД','ЗАРЯД','CHARGED'),Y,1.05)}
 }
 if(f.inv<=0){
  const k=1-(f.E?.dotRes||0);
  if(f.bleed>0)f.hp-=f.bleedPower*dt*k;
  if(f.poison>0)f.hp-=f.poisonPower*dt*k;
 }
 if(f.inv<=0)for(const ch of ['burn','ePo','eBl'])if(f[ch]>0){
  hurt(f,f[ch+'P']*dt);
  f[ch]-=dt;if(f[ch]<=0){f[ch]=0;f[ch+'P']=0}
 }
 f.ccT=Math.max(0,f.ccT-dt);
 const tick=dt/(long()*(battle.space?ROAM:1));            /* лечение и щиты «в секунду» растянуты вместе с боем */
 if(f.E?.regen)heal(f,f.max*f.E.regen*tick);
 if(f.E?.barrier){f.barT-=dt;if(f.barT<=0){f.barT=f.E.barrier.t;f.bar=Math.max(f.bar,f.max*f.E.barrier.v*tick/dt);f.fx.push('barrier')}}
 if(f.E?.sting&&f.hp>0){
  f.stingT-=dt;
  if(f.stingT<=0){f.stingT=f.E.sting.t;hurt(other,f.atk*f.E.sting.m*(1-Math.min(.72,other.arm/100))*(1-(other.E?.taken||0)));f.fx.push('sting');resolveFatal(other,f)}
 }
 if(f.regen>0)heal(f,f.max*.04*dt);
 if(f.mods?.regen)heal(f,f.max*f.mods.regen*tick);
 if(affinity(f,3))heal(f,(f.max-f.hp)*.042*affinity(f,3)*tick);
 if(affinity(f,1))heal(f,f.max*.009*affinity(f,1)*tick);
 if(battle.space)moveFighter(f,other,dt);
 else{
  if(f.action<=0)f.x+=(f.home-f.x)*Math.min(1,dt*3.1);
  f.x=clamp(f.x+f.vx*dt,28,332);
 }
 f.vx*=Math.exp(-dt*9);
 for(const hit of [...f.burst]){
  hit.delay-=dt;
  if(hit.delay<=0){
   f.burst.splice(f.burst.indexOf(hit),1);
   if(hit.target===other&&f.hp>0&&other.hp>0){
    const far=battle.space&&toward(f,other).l>REACH+.35;
    if(far)battle.space.shots.push({f,d:other,t:0});
    if(!far||toward(f,other).l<6.5&&sees(f,other)){          /* залп издалека: укрытие закрывает */
     strike(f,other,hit.mult,{noCrit:true});
     if(hit.last&&hit.stun)stunned(other,hit.stun);
    }
   }
  }
 }
 resolveFatal(f,other);
}
const WIND=.32;                                        /* замах обычного удара: успеть закрыться блоком или уйти */
function foeStrike(e,p){
 SFX.whoosh(-1);
 engage(e,p,ok=>{
  if(!ok)return;
  dash(e,p);
  if(e.attacks%2===0&&Math.random()<affinity(e,7)){
   queueBurst(e,p,3+Math.floor(Math.random()*3),.47,.4);
  }else{strike(e,p,1.02);spurs(e,p)}
 },{speed:9,max:.5});
 battle.log=T('Враг атакует','Ворог атакує','Enemy attacks');
}
/* игрок вышел из-под сильного удара: враг ненадолго открыт */
function foeMissed(e,p,t,wall=null){
 const b=battle;b.st.saved++;
 if(wall&&!wall.edge){                                      /* разогнался и врезался в укрытие: открыт дольше всего */
  t=1.9;b.space.fx.push({k:'slam',x:e.px,z:e.pz});b.shake=Math.max(b.shake,9);hurt(e,e.max*.02);SFX.hit(true);
  floating(e,T('ВРЕЗАЛСЯ!','ВРІЗАВСЯ!','CRASHED!'),Y,1.6);gainAdr(p,10);
  b.log=T('Враг врезался! Бей, пока он оглушён','Ворог врізався! Бий, поки він оглушений','The foe crashed! Strike while it is stunned');
  e.stun=Math.max(e.stun,t);b.ai=Math.max(b.ai,1.2);p.counter=t+.4;b.slow=.35;haptic('heavy');return;
 }
 e.stun=Math.max(e.stun,t);b.ai=Math.max(b.ai,1.2);p.counter=t+.3;
 floating(e,T('ПРОМАХ!','ПРОМАХ!','MISSED!'),C,1.4);gainAdr(p,8);
 b.slow=.35;haptic('light');SFX.whoosh(1);
 b.log=T('Ушёл от удара! Бей, пока враг открыт','Ухилився! Бий, поки ворог відкритий','Dodged! Strike while the foe is open');
}
export const AUTO_SEE=.55;
/* первые победы: у новичка больше времени на сильный удар */
const slowFoe=()=>S.wins<5?1.35:S.wins<12?1.15:1;
export function updateBattle(dt){
 const b=battle;if(!b||b.ended)return;
 if(b.slow>0){b.slow-=dt;dt*=.4}           /* замедление после уклонения в последний миг */
 if(b.hitstop>0){
  b.hitstop=Math.max(0,b.hitstop-dt);
  b.shake=Math.max(0,b.shake-dt*38);
  b.flash=Math.max(0,b.flash-dt);
  for(const a of b.particles){a.x+=a.vx*dt*.25;a.y+=a.vy*dt*.25;a.vy+=250*dt*.25;a.life-=dt*.25}
  b.particles=b.particles.filter(a=>a.life>0);
  return;
 }
 b.time+=dt;
 const p=b.p,e=b.e;
 /* --- autofight: simple but smart bot (attack / parry / leap / block) --- */
 if(b.af&&!b.ended&&!b.transition){
  b.afT-=dt;
  if(b.afT<=0){
   b.afT=.12;
   /* замечает сильный удар не всегда и не сразу, как живой игрок: сам играющий может больше, чем авто-бой */
   if(b.telegraph>0){
    if(!b.afSee)b.afSee={go:Math.random()<(b.space?FOE.auto:AUTO_SEE),t:rand(.3,.5)};
    b.afSee.t-=.12;
   }else if(!b.space?.zone)b.afSee=null;
   const see=b.afSee?.go&&b.afSee.t<=0;
   const led=b.space&&thumbTo(p,e)!==null;                       /* палец на стике: ногами правит игрок, авто-бой только бьёт */
   if(b.space&&!led&&uneasy(p)&&p.stun<=0){if(b.dodgeCD<=0&&Math.random()<.3)combatDodge(0,0)}
   else if(b.telegraph>0&&see&&b.parryCD<=0&&p.stun<=0)combatParry();
   else if(!led&&see&&b.space?.zone?.locked&&b.dodgeCD<=0&&inZone(b.space.zone,p))combatDodge(0,0);
   else if(b.space&&b.next||holdBack(p,e)){/* уклонился или уходит: на врага не бросается */}
   else if(b.space&&p.mood?.item&&p.adr<100&&toward(p,e).l>2.2){/* бежит за находкой */}
   else if(p.cd<=0&&p.stun<=0){
    if(b.mutCD<=0&&p.hp/p.max<.45&&S.slots.some((id,i)=>hasSlot(i)&&getItem(id)?.q>0)){b.slot=S.slots.findIndex((id,i)=>hasSlot(i)&&getItem(id)?.q>0);combatMutate()}
    else if(p.adr>=100&&(!b.space||toward(p,e).l<6))combatUltimate();
    else if(e.stun>0)combatAttack(.6);
    else combatAttack(0);
   }
  }
 }
 b.shake=Math.max(0,b.shake-dt*38);
 b.flash=Math.max(0,b.flash-dt);
 b.perfectFlash=Math.max(0,(b.perfectFlash||0)-dt*3.4);
 b.parryCD=Math.max(0,b.parryCD-dt);
 b.blockCD=Math.max(0,(b.blockCD||0)-dt);
 b.mutCD=Math.max(0,b.mutCD-dt);
 for(const a of b.particles){
  a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=250*dt;a.life-=dt;
 }
 b.particles=b.particles.filter(a=>a.life>0);
 for(const a of b.texts){a.y-=42*dt;a.life-=dt}
 b.texts=b.texts.filter(a=>a.life>0);
 if(b.spikes){
  for(const sp of b.spikes)sp.life-=dt;
  b.spikes=b.spikes.filter(sp=>sp.life>0);
 }
 if(b.transition>0){
  b.transition=Math.max(0,b.transition-dt);
  return;
 }
 updateFighter(p,e,dt);updateFighter(e,p,dt);
 if(b.space)stepSpace(dt);
 if(b.wantDodge){const w=b.wantDodge;if((w.t-=dt)<=0)b.wantDodge=null;else if(b.dodgeCD<=0&&p.stun<=0)combatDodge(w.x,w.y)}
 if(b.next){
  if(!p.roll?.dodge)b.next.t-=dt;
  if(p.cd<=0&&p.stun<=0&&!p.roll?.dodge){const f=b.next.f;b.next=null;f()}else if(b.next.t<=0)b.next=null;
 }

 if(p.hp<=0||e.hp<=0){
  if(e.hp<=0){
   b.kills.push({id:e.id,mut:mutationsIn(e.look)});
   b.ei++;
  }
  if(p.hp<=0)b.pi++;
  if(b.pi>=b.allies.length||b.ei>=b.enemies.length){
   endBattle(b.ei>=b.enemies.length&&b.pi<b.allies.length);
   return;
  }
  b.p=b.allies[b.pi];b.e=b.enemies[b.ei];
  b.p.burst=[];b.e.burst=[];
  b.p.x=77;b.e.x=283;if(b.space)makeSpace(b);
  b.ghostP=b.ghostE=100;b.ghostP=100;b.ghostE=100;
  hudCache.clear();
  b.ai=1.3;b.telegraph=0;b.transition=.75;
  b.log=T('Следующий боец','Наступний боєць','Next fighter');
  return;
 }

 if(e.stun<=0&&!e.rush){
  if(e.windE>0){                               /* короткий замах перед обычным ударом: видно, что враг идёт */
   e.windE-=dt;b.ai-=dt;e.pre=clamp(e.windE/WIND,0,1);
   if(e.windE<=0){e.pre=0;foeStrike(e,p)}
  }else if(b.telegraph>0){
   b.telegraph-=dt;
   e.pre=clamp(b.telegraph/.82,0,1);
   if(b.telegraph<=0){
    e.pre=0;
    if(b.ultE){
     b.ultE=false;
     b.log=T('Ульта врага: ','Ульта ворога: ','Enemy ultimate: ')+ultName(e);
     b.shake=Math.max(b.shake||0,6);
     if(b.space)releaseZone(e,p,()=>useUltimate(e,p),()=>{e.adr=0;foeMissed(e,p,1.35)});
     else useUltimate(e,p);
    }else{
     const shot=b.space?.zone?.kind==='shot',land=()=>{dash(e,p);strike(e,p,!b.space?2.05:shot?FOE.shot:FOE.heavy,{push:shot?.7:1.4});b.log=T('Сильная атака врага','Сильна атака ворога','Heavy enemy attack')};
     if(b.space)releaseZone(e,p,land,wall=>{if(shot){b.st.saved++;gainAdr(p,5)}else foeMissed(e,p,1.1,wall)});else land();
    }
    b.ai=1.5/effectiveSpeed(e);
   }
  }else{
   b.ai-=dt;
   const way=b.ai<=0?b.space?choose(e,p):e.adr>=100?'cone':(e.attacks+1)%3===0||Math.random()<.23?'disc':'hit':null;
   if(way==='')b.ai=.12;                       /* далеко или за укрытием: подходит, а не бьёт в пустоту */
   else if(way){
    e.attacks++;
    if(way==='cone'){
     /* ульта врага всегда с предупреждением: её можно сорвать парированием */
     b.ultE=true;b.st.heavy++;b.telegraph=1.0*slowFoe()*(1+(p.E?.parryWin||0));
     if(b.space)openZone(e,p,'cone');
     floating(e,T('УЛЬТА!','УЛЬТА!','ULT!'),R,1.4);
     SFX.telegraph();haptic('warning');
    }else if(way!=='hit'){
     b.st.heavy++;b.telegraph=.82*slowFoe()*(1+(p.E?.parryWin||0));
     if(b.space)openZone(e,p,way);
     SFX.telegraph();
     haptic('warning');
    }else{
     if(b.space)e.windE=WIND;else foeStrike(e,p);
     b.ai=1.13/effectiveSpeed(e);
    }
   }
  }
 }
 const limit=LIMIT+(b.overtime?OVERTIME:0);
 if(b.time>=limit){
  if(!b.overtime){
   b.overtime=true;
   b.ai=Math.max(b.ai,.4);
   for(const f of [...b.allies,...b.enemies]){
    const ot=f.mods?.overtime||1;
    f.atk=Math.round(f.atk*1.25*ot);
    f.spd=+(f.spd*1.15).toFixed(2);
   }
   b.log=T('Время вышло: урон растёт','Час вийшов: шкода зростає','Time is up: damage rises');
   showBuffBanner(T('УРОН РАСТЁТ','ШКОДА ЗРОСТАЄ','DAMAGE RISES'),R);
   SFX.overtime();haptic('warning');
   return;
  }
  const allies=b.allies.reduce((a,f)=>a+Math.max(0,f.hp)/f.max,0);
  const enemies=b.enemies.reduce((a,f)=>a+Math.max(0,f.hp)/f.max,0);
  endBattle(allies>enemies);
 }
}
