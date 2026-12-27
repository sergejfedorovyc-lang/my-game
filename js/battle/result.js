import { unmountArena } from '../render3d/scenes.js';
import { unmountArena3D } from '../render3d/arena3d.js';
import { SFX, haptic, sound, musicMenu } from '../audio/audio.js';
import { hudCache } from './engine.js';
import { victory } from './voice.js';
import { T } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { S, save } from '../core/save.js';
import { $, clamp, fmt } from '../core/utils.js';
import { PLAY } from '../data/cast.js';
import { G, Y } from '../data/colors.js';
import { HEROES, LEAGUE_COLORS } from '../data/heroes.js';
import { fights, genomeOpen, nextGoal } from '../game/goals.js';
import { placeName, riskName } from '../render3d/places.js';
import { addBit, lootChance, rollLoot } from '../game/genome.js';
import { FORM_MAX, formOf } from '../game/hunt.js';
import { warmFoe } from '../render3d/warm.js';
import { LEAGUES, LOSS_DNA, league, leagueName, maxLeague } from '../game/rules.js';
import { btn, closeModal, modal } from '../ui/dom.js';
import { leagueK, snapshotResources, updateHeader } from '../ui/header.js';
import { battle, setBattle, setPage } from '../ui/state.js';
import { bitCard } from '../ui/genome.js';
import { commit, goalView } from '../ui/views.js';

/* ------------------ END BATTLE / REWARDS ------------------ */
/* игру закрыли посреди боя: энергия уже потрачена, а бой считается проигранным, как и кнопка «Сдаться».
   Вызывается при запуске игры и перед новым боем. Возвращает, сколько рейтинга снято, или null */
export function settleFight(){
 const f=S.fight;if(!f)return null;
 S.fight=null;if(battle&&!battle.ended)return null;
 const loss=Math.min(S.mmr[0],LEAGUES[clamp(Math.floor(Number(f.r))||0,0,LEAGUES.length-1)].loss);
 S.mmr[0]-=loss;S.losses++;S.form=Math.min(FORM_MAX,formOf()+1);
 save();updateHeader();
 return loss;
}
export function computeAward(win){
 const b=battle,rank=b.rank;
 const L=LEAGUES[rank],mods=b.allies[0]?.mods;
 const delta=win?30:-L.loss;
 /* руна «Купюра вора» (+20% золота) и её синергия (+10% трофея) считаются здесь */
 const award={win,gold:0,dna:win?0:LOSS_DNA,loot:[],delta,doubled:false,
  goldBase:Math.round(L.gold*b.goldBonus*(mods?.gold||1)),
  dnaBase:L.dna};
 if(!win)return award;
 award.gold=award.goldBase;award.dna=award.dnaBase;
 const extra=(mods?.drop||0)+(b.allies[0]?.E?.loot||0);award.chance=lootChance(rank,extra);
 for(const k of b.kills){
  const bit=rollLoot(k.id,rank,k.mut,extra);
  if(bit)award.loot.push(bit);
 }
 return award;
}
export function endBattle(win){
 const b=battle;if(!b||b.ended)return;
 b.ended=true;b.telegraph=0;if(b.space)b.space.zone=null;
 const award=computeAward(win);award.from=S.mmr[0];award.league=league();
 const before=snapshotResources();
 S.fight=null;
 S.form=win?Math.max(0,formOf()-1):Math.min(FORM_MAX,formOf()+1);
 S.mmr[b.mode]=Math.max(0,S.mmr[b.mode]+award.delta);
 S.gold+=award.gold;S.dna+=award.dna;
 for(const x of award.loot)addBit(x.r,x.mutant);
 if(win){
  S.wins++;
  for(const k of b.kills){
   for(const contract of S.contracts){
    if(contract.hero===k.id&&!contract.claimed){
     contract.done=Math.min(contract.need,contract.done+1);
    }
   }
  }
  S.tutorialDone=true;
  haptic('success');sound(950,.38);
 }else{
  S.losses++;haptic('error');sound(110,.5,'triangle');
 }
 for(const i of PLAY){
  if(HEROES[i].league<=maxLeague()&&!S.unlocked.includes(i))S.unlocked.push(i);
 }
 b.award=award;
 b.awardPulse=win?1:0;
 b.awardBefore=before;
 save();updateHeader();
 warmFoe();
 showResult();
}
export function showResult(){
 const a=battle.award;
 if(a.win&&!battle.cutShown){
  battle.cutShown=true;
  const draw=showResult;           /* same function redrawn after the finisher card */
  cutIn();
  const later=()=>{if(battle&&battle.award===a)draw()};
  if(!victory(later))setTimeout(later,1050);          /* гусь сначала танцует, окно откроет касание или конец круга */
  return;
 }
 document.querySelector('.battle-screen')?.classList.add('over');      /* бой кончился: кнопки и полосы уходят, виден победитель */
 const up=(a.league??0)<league()&&a.win,down=(a.league??0)>league(),l=league(),goal=nextGoal();
 modal('',`
 <h1 class="res-t">${a.win?T('Победа','Перемога','Victory'):T('Поражение','Поразка','Defeat')}</h1>
 <div class="res-row">
  ${a.win?`<span>${icon('gold',26,Y)} <span id="resGold">${fmt(a.gold)}</span></span>`:''}
  <span>${icon('dna',26,G)} <span id="resDna">${fmt(a.dna)}</span></span></div>
 <div class="res-l"><b style="color:${LEAGUE_COLORS[l]}">${leagueName(l)}</b><span class="bar"><i id="resBar" style="width:${leagueK(Math.max(LEAGUES[l].mmr,Math.min(a.from??S.mmr[0],l<LEAGUES.length-1?LEAGUES[l+1].mmr-1:1e9)))}%;background:${LEAGUE_COLORS[l]}"></i></span><b class="${a.delta<0?'red':''}">${a.delta>0?'+':a.delta<0?'−':''}${Math.abs(a.delta)}</b></div>
 ${up?`<div class="card row"><img src="img/places/${l}.webp" alt="" width="84" height="63" style="border-radius:12px"><div class="grow"><b class="text-lg">${T(`Новая лига: ${leagueName(l)}`,`Нова ліга: ${leagueName(l)}`,`New league: ${leagueName(l)}`)}</b><p class="tiny">${T(`Теперь бои идут здесь: ${placeName(l)}. Осторожно, ${riskName(l)}. Золота за победу ${LEAGUES[l].gold}.`,`Тепер бої тут: ${placeName(l)}. Обережно, ${riskName(l)}. Золота за перемогу ${LEAGUES[l].gold}.`,`You now fight at the ${placeName(l)}. Watch out, ${riskName(l)}. ${LEAGUES[l].gold} gold per win.`)}</p></div></div>`:''}
 ${down?`<p class="small red">${T(`Лига понизилась: ${leagueName(l)}`,`Ліга знизилася: ${leagueName(l)}`,`League dropped to ${leagueName(l)}`)}</p>`:''}
 ${a.loot.map(x=>bitCard(x.r,x.mutant)).join('')}
 ${a.win?'':lossTip()}
 ${a.win&&!a.loot.length&&genomeOpen()?`<p class="tiny" style="color:var(--soft)">${dryNote(a.chance)}</p>`:''}
 ${goal?goalView(goal).replace('data-a="'+goal.a+'"','data-a="finish"').replace('data-v="'+goal.v+'"',`data-v="${goal.a}:${goal.v}"`):''}
 <div class="res-btns">${btn(T('Домой','Додому','Home'),'finish','','ghost')}
 <button class="fight-btn" data-a="finish" data-v="hunt">${T('Ещё бой','Ще бій','Next fight')}<span class="en"><span>${S.energy} ${icon('energy',16)}</span></span></button></div>
 ${a.win?(a.doubled?`<p class="twice">${a.doubledKey==='dna'?T('ДНК удвоена','ДНК подвоєно','DNA doubled'):T('Золото удвоено','Золото подвоєно','Gold doubled')}</p>`
  :fights()>1?`<div class="twice">${S.premium?T('Удвоить','Подвоїти','Double'):T('Удвоить за рекламу:','Подвоїти за рекламу:','Double with an ad:')} ${btn(`${icon('gold',16,Y)} ${T('золото','золото','gold')}`,'double','gold','quiet')}${btn(`${icon('dna',16,G)} ${T('ДНК','ДНК','DNA')}`,'double','dna','quiet')}</div>`:''):''}`,false,'result');
 requestAnimationFrame(()=>requestAnimationFrame(()=>{const m=$('resBar');if(m)m.style.width=leagueK()+'%'}));
 if(a.win)countResult();
}
/* почему проиграл: сколько не хватило и что сделать иначе */
function lossTip(){
 const b=battle,st=b.st||{heavy:0,saved:0},left=clamp(Math.round(Math.max(0,b.e.hp)/b.e.max*100),1,100),miss=Math.max(0,st.heavy-st.saved);
 const line=T(`У врага осталось ${left}% здоровья`,`У ворога лишилося ${left}% здоровʼя`,`The foe had ${left}% health left`)+'.'+(st.heavy?T(` Сильных ударов отбито: ${st.saved} из ${st.heavy}.`,` Сильних ударів відбито: ${st.saved} із ${st.heavy}.`,` Heavy strikes stopped: ${st.saved} of ${st.heavy}.`):'');
 const tip=miss>=2&&miss>=st.heavy/2?b.space?T('Когда на земле красное, жми «Отбить» или прячься за камень: враг врежется и застынет.','Коли на землі червоне, тисни «Відбити» або ховайся за камінь: ворог вріжеться й завмре.','When the ground turns red, press Parry or hide behind a rock: the foe crashes and freezes.'):T('Когда на полу красное, жми «Отбить»: это спасает больше всего.','Коли на підлозі червоне, тисни «Відбити»: це рятує найбільше.','When the floor turns red, press Parry: it saves you the most.'):
  formOf()>=2?T('Следующий соперник будет чуть слабее. Самое время вырастить уровень или мутацию.','Наступний суперник буде трохи слабший. Саме час виростити рівень або мутацію.','The next foe will be a bit weaker. A good time to grow a level or a mutation.'):
  T('Блок держит один обычный удар, а серия без пауз бьёт всё сильнее.','Блок тримає один звичайний удар, а серія без пауз бʼє дедалі сильніше.','Block stops one normal hit, and a combo without pauses keeps getting stronger.');
 return `<div class="card small"><b>${line}</b><p class="muted mt-1">${tip}</p></div>`;
}
const dryNote=c=>T(`Части зверя не выпало. Шанс за победу ${Math.round(c*100)}%.`,`Частини звіра не випало. Шанс за перемогу ${Math.round(c*100)}%.`,`No animal part. The chance per win is ${Math.round(c*100)}%.`);
/* 0.7 s slow-motion finisher card */
export function cutIn(){
 const old=document.querySelector('.cutin');
 if(old)old.remove();
 const el=document.createElement('div');
 el.className='cutin';
 el.innerHTML=`<b>${T('Победа!','Перемога!','Victory!')}</b>`;
 document.body.appendChild(el);
 SFX.win();
 setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),240)},900);
}
export function applyDoubleReward(key='gold'){
 if(!battle?.award?.win||battle.award.doubled)return;
 const a=battle.award;
 a.doubled=true;a.rewardedBonus=true;a.doubledKey=key==='dna'?'dna':'gold';
 if(key==='dna'){S.dna+=a.dnaBase;a.dna+=a.dnaBase}
 else{S.gold+=a.goldBase;a.gold+=a.goldBase}
 closeModal();
 haptic('success');sound(1100,.2);
 save();updateHeader();
 showResult();
}
export function countResult(){
 const a=battle?.award;if(!a)return;
 const el=$('resGold'),ed=$('resDna');
 if(!el||!ed)return;
 const gold=a.gold,dna=a.dna;
 if(a.doubled){el.textContent=fmt(gold);ed.textContent=fmt(dna);return}
 const t0=performance.now(),dur=650;
 const step=()=>{
  if(!battle||battle.award!==a)return;
  const k=clamp((performance.now()-t0)/dur,0,1);
  const e=1-Math.pow(1-k,3);
  el.textContent=fmt(Math.round(gold*e));
  ed.textContent=fmt(Math.round(dna*e));
  if(k<1)requestAnimationFrame(step);
 };
 requestAnimationFrame(step);
}
export function leaveBattle(){
 setBattle(null);hudCache.clear();closeModal();unmountArena();unmountArena3D();
 musicMenu();
 $('header').style.display='';$('footer').style.display='';
 $('main').style.padding='';
 $('main').classList.remove('battle-mode');document.body.dataset.page=0;
 setPage(0);commit(true);
}
