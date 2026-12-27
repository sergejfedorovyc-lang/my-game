import { unmountArena } from '../render3d/scenes.js';
import { unmountArena3D } from '../render3d/arena3d.js';
import { SFX, haptic, sound, musicMenu } from '../audio/audio.js';
import { hudCache } from './engine.js';
import { T } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { S, save } from '../core/save.js';
import { $, clamp, fmt } from '../core/utils.js';
import { R, Y } from '../data/colors.js';
import { LOOT_PITY } from '../data/genes.js';
import { HEROES } from '../data/heroes.js';
import { addBit, rollLoot } from '../game/genome.js';
import { FORM_MAX, formOf } from '../game/hunt.js';
import { warmFoe } from '../render3d/warm.js';
import { LEAGUES, LOSS_DNA, league, leagueName, maxLeague } from '../game/rules.js';
import { btn, closeModal, modal } from '../ui/dom.js';
import { snapshotResources, updateHeader } from '../ui/header.js';
import { battle, setBattle, setPage } from '../ui/state.js';
import { bitCard } from '../ui/genome.js';
import { commit } from '../ui/views.js';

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
 for(const k of b.kills){
  const bit=rollLoot(k.id,rank,k.mut,(mods?.drop||0)+(b.allies[0]?.E?.loot||0));
  if(bit)award.loot.push(bit);
 }
 return award;
}
export function endBattle(win){
 const b=battle;if(!b||b.ended)return;
 b.ended=true;
 const award=computeAward(win);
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
 for(let i=0;i<HEROES.length;i++){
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
  cutIn(a);
  setTimeout(()=>{if(battle&&battle.award===a)draw()},1050);
  return;
 }
 const bonusNote=a.rewardedBonus?(a.doubledKey==='dna'?T('×2 ДНК уже начислено','×2 ДНК вже нараховано','×2 DNA applied'):T('×2 золота уже начислено','×2 золота вже нараховано','×2 gold applied')):
  (a.win&&!S.premium?T('Удвоить можно что-то одно, за рекламу','Подвоїти можна щось одне, за рекламу','Double one of them by watching an ad'):'');
 modal(a.win?T('ПОБЕДА','ПЕРЕМОГА','VICTORY'):
 T('ПОРАЖЕНИЕ','ПОРАЗКА','DEFEAT'),`
 <div class="card text-center">
 ${icon(a.win?'trophy':'shield',50,a.win?Y:R)}
 <h1 class="text-3xl mt-2 ${a.win?'green':'red'}">${a.delta>0?'+':''}${a.delta} MMR</h1>
 <p class="small muted my-2">${leagueName(league())} · ${S.mmr[0]} MMR</p>
 ${a.win?`<div class="row justify-center text-xl my-3">
 <b class="gold">${icon('gold',21)} +<span class="counter" id="resGold" data-v="${a.goldBase}">${fmt(a.gold)}</span></b>
 <b class="green">${icon('dna',21)} +<span class="counter" id="resDna" data-v="${a.dnaBase}">${fmt(a.dna)}</span></b></div>`:
 `<p class="green text-xl my-3">${icon('dna',21)} +${a.dna} <span class="small muted">${T('ДНК за бой','ДНК за бій','DNA for the fight')}</span></p>`}
 </div>
 ${a.loot.map(x=>bitCard(x.r,x.mutant)).join('')}
 ${a.win?'':lossTip()}
 ${a.win&&!a.loot.length?`<p class="small muted text-center my-3">${dryNote()}</p>`:''}
 ${a.win&&!a.doubled?`<div class="row my-3">
 ${btn(`×2 ${T('золото','золото','gold')} ${icon('gold',15,Y)}`,'double','gold','cyanbtn grow')}
 ${btn(`×2 ${T('ДНК','ДНК','DNA')} ${icon('dna',15,'#45e36a')}`,'double','dna','cyanbtn grow')}</div>`:''}
 ${bonusNote?`<p class="note text-center mb-3">${bonusNote}</p>`:''}
 <div class="row mt-3">${btn(T('В капсулу','До капсули','Capsule'),'finish','','ghost grow')}
 ${btn(`${icon('sword',16)} ${T('Следующий','Наступний','Next foe')}`,'finish','hunt','greenbtn grow')}</div>
 <div class="between mt-3" style="padding:0 4px">
  <span class="small muted">${T('Авто-бой ×2 (быстрее)','Авто-бій ×2 (швидше)','Auto-battle ×2 (faster)')}</span>
  <button class="toggle ${S.autofight?'on':''}" role="switch" aria-checked="${S.autofight}"
   data-a="toggle" data-v="autofight"><i></i></button>
 </div>`,false);
 if(a.win)countResult();
}
/* почему проиграл: сколько не хватило и что сделать иначе */
function lossTip(){
 const b=battle,st=b.st||{heavy:0,saved:0},left=clamp(Math.round(Math.max(0,b.e.hp)/b.e.max*100),1,100),miss=Math.max(0,st.heavy-st.saved);
 const line=T(`У врага осталось ${left}% здоровья`,`У ворога лишилося ${left}% здоровʼя`,`The foe had ${left}% health left`)+(st.heavy?T(` · отбито сильных ударов: ${st.saved} из ${st.heavy}`,` · відбито сильних ударів: ${st.saved} із ${st.heavy}`,` · heavy strikes stopped: ${st.saved} of ${st.heavy}`):'');
 const tip=miss>=2&&miss>=st.heavy/2?T('Когда на полу красное, жми «Отбить» или уходи в сторону: это спасает больше всего.','Коли на підлозі червоне, тисни «Відбити» або відходь убік: це рятує найбільше.','When the floor turns red, press Parry or step aside: it saves you the most.'):
  formOf()>=2?T('Следующий соперник будет чуть слабее. Самое время вырастить уровень или мутацию.','Наступний суперник буде трохи слабший. Саме час виростити рівень або мутацію.','The next foe will be a bit weaker. A good time to grow a level or a mutation.'):
  T('Блок держит один обычный удар, а серия без пауз бьёт всё сильнее.','Блок тримає один звичайний удар, а серія без пауз бʼє дедалі сильніше.','Block stops one normal hit, and a combo without pauses keeps getting stronger.');
 return `<div class="card small my-3"><b>${line}</b><p class="muted mt-1">${tip}</p></div>`;
}
const dryNote=()=>S.dry>=LOOT_PITY?T('Добыча не выпала. Со следующей победы выпадет точно','Здобич не випала. З наступної перемоги випаде точно','No loot. The next win is guaranteed to drop')
 :T(`Добыча не выпала. Без неё не бывает больше ${LOOT_PITY} побед подряд`,`Здобич не випала. Без неї не буває більше ${LOOT_PITY} перемог поспіль`,`No loot. Never more than ${LOOT_PITY} dry wins in a row`);
/* 0.7 s slow-motion finisher card */
export function cutIn(a){
 const old=document.querySelector('.cutin');
 if(old)old.remove();
 const el=document.createElement('div');
 el.className='cutin';
 el.innerHTML=`<div class="cutin-card">
  <span class="cutin-tag">GENESIS // BIO ARENA</span>
  <b>${T('ФИНИШ','ФІНІШ','FINISH')}</b>
  <span class="cutin-mmr">+${a.delta} MMR</span>
 </div>`;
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
 $('main').classList.remove('battle-mode');
 setPage(0);commit(true);
}
