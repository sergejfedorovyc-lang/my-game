import { capsule, drawPortraits, stage3D, stageCtx } from './art/capsule.js';
import { drawArena, drawCapsule, use3D } from './render3d/scenes.js';
import { drawArena3D, overlay3D } from './render3d/arena3d.js';
import { loadAssets } from './render3d/models.js';
import { warmFoe } from './render3d/warm.js';
import { skinOf, mutationCount } from './game/rules.js';
import { acResume, audioSuspend, audioUnlocked } from './audio/audio.js';
import { arenaDraw } from './battle/arena.js';
import { battleHUD, updateBattle } from './battle/engine.js';
import { settleFight } from './battle/result.js';
import { voiceFrame } from './battle/voice.js';
import { T } from './core/i18n.js';
import { PLAY, inPlay } from './data/cast.js';
import { S, S_LOADED, TEST_MODE, cloudPull, enableCloud, loadSave, save, setS } from './core/save.js';
import { guardExit, initTelegram, syncBackButton } from './core/telegram.js';
import { initEvents } from './events.js';
import { $ } from './core/utils.js';
import { adTick } from './game/ads.js';
import { auctionTick, recoverEnergy, refreshDay } from './game/progress.js';
import { overlayOpen, toast } from './ui/dom.js';
import { energyTick, updateHeader } from './ui/header.js';
import { battle, evoSheet, evoTab, marketTab, page } from './ui/state.js';
import { labStart, mountTreeStage, sheetLook } from './ui/tree.js';
import { fullLook, hasTree } from './game/evo.js';
import { geneSheetLook } from './ui/genome.js';
import { render, timerText, updateView } from './ui/views.js';
import { turnHint } from './ui/turnhint.js';

/* ============================================================
   GENESIS // BIO ARENA — точка входа.
   Порядок запуска: Telegram → сохранение → события → игровой цикл.
   ============================================================ */
initTelegram();
loadSave();
/* пробная ссылка: ?hero=N выбирает героя N (и открывает его), чтобы попробовать любую новую модель */
{const hq=new URLSearchParams(location.search).get('hero'),hn=hq==null||hq===''?NaN:Number(hq);
 if(Number.isInteger(hn)&&inPlay(hn)){S.selected=hn;if(!S.unlocked.includes(hn))S.unlocked.push(hn)}
 /* ?all=1 — открыть всех героев, которые сейчас в игре */
 if(new URLSearchParams(location.search).get('all')==='1')for(const i of PLAY)if(!S.unlocked.includes(i))S.unlocked.push(i)}
labStart();
if(TEST_MODE){const b=document.createElement('div');b.textContent='Пробный режим · прогресс не сохраняется';
 b.style.cssText='position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:50;padding:3px 10px;border-radius:10px;background:#142324e0;color:#c3d1cb;font:600 13px/1.4 SofiaS,sans-serif;pointer-events:none';
 document.body.appendChild(b)}
const lostFight=settleFight();                    /* игру закрыли посреди боя */
refreshDay();recoverEnergy();auctionTick();save();
setInterval(adTick,250);
initEvents();
/* телефон повернули: экран перекладывается, бой идёт дальше */
window.addEventListener('shape',()=>{turnHint();if(!battle&&window.__booted)render()});
/* окно мутации закрылось: 3D-холст возвращается на экран древа */
document.addEventListener('evo-sheet-closed',()=>{if(page===1&&evoTab<2&&!battle)mountTreeStage()});

let last=performance.now();
let portraitTime=0,hudTime=0,hidden=false;
function frame(now){
 const dt=Math.min(.05,(now-last)/1000);
 last=now;
 const t=now/1000;

 if(!hidden){
  voiceFrame(now,overlayOpen);
  if(battle){
   const paused=overlayOpen&&!battle.ended;
   if(!paused&&!battle.ended){
    updateBattle(dt);
    if(battle?.af&&!battle.ended)updateBattle(dt);   /* auto-battle ×2 */
   }
   if(battle?.ctx){
    if(battle.space){drawArena3D(battle,t,S.skin);overlay3D(battle.ctx,t)}
    else{if(battle.gl)drawArena(battle,t,S.skin);arenaDraw(battle.ctx,t)}
    if(!paused&&now-hudTime>110){
     battleHUD();hudTime=now;
    }
   }
  }else{
   /* 3D-герой живёт на главном экране, на экране древа и в окне мутации */
   const tree=page===1&&(evoTab===1||!evoTab&&hasTree(S.selected))||!!evoSheet;
   if(stageCtx&&(tree?!overlayOpen||evoSheet:page===0&&!overlayOpen)){
    const i=S.selected;
    if(stage3D)drawCapsule(i,t,-1,skinOf(i),S.native[i]||0,S.ascend[i]||0,mutationCount(),(tree&&(geneSheetLook()||sheetLook()))||fullLook(i));
    else capsule(stageCtx,i,t,-1);
   }
   if(now-portraitTime>120){
    drawPortraits(t);portraitTime=now;
   }
  }
 }
 syncBackButton(!!battle||overlayOpen||page!==0);guardExit(!!battle&&!battle.ended);
 requestAnimationFrame(frame);
}
/* ---------- one-second tick: throttled to 1 pass per 2.5s ---------- */
let lastSlowTick=0,lastTickAt=0;
refreshDay();
recoverEnergy();
auctionTick();
save();
setInterval(()=>{
 if(hidden)return;
 const now=Date.now();
 if(now-lastTickAt<450)return;
 lastTickAt=now;
 if(now-lastSlowTick<2500){ /* fast pass: only timers/energy label */ }
 else{
  lastSlowTick=now;
  const oldEnergy=S.energy,oldDay=S.day;
  refreshDay();recoverEnergy();
  const changed=(battle||overlayOpen)?false:auctionTick();
  if(!battle){
   if(oldEnergy!==S.energy||oldDay!==S.day)updateHeader();
   if(changed&&page===2&&marketTab===1&&!overlayOpen){
    updateView();
   }
  }
 }
 if(!battle)energyTick();
 document.querySelectorAll('[data-timer]').forEach(el=>{
  el.textContent=timerText(Number(el.dataset.timer));
 });
},500);
document.addEventListener('visibilitychange',()=>{
 hidden=document.hidden;
 last=performance.now();
 if(hidden){
  save();
  audioSuspend();
 }else{
  refreshDay();recoverEnergy();auctionTick();
  if(audioUnlocked&&S.music)acResume();
  if(!battle)updateView();
  adTick();
 }
});
window.addEventListener('pagehide',()=>{save();audioSuspend()});
/* ---------- cloud restore on first launch ---------- */
(async function(){
 try{
  if(S_LOADED)return;
  const cloud=await cloudPull();
  if(cloud){
   setS(cloud);
   save();
   refreshDay();recoverEnergy();auctionTick();
   render(true);
  }
 }catch{}
 finally{enableCloud()}
})();
render(true);
if(lostFight!==null)toast(T('Прошлый бой прерван и засчитан как поражение','Попередній бій перервано й зараховано як поразку','The last fight was interrupted and counts as a defeat')+(lostFight?T(`, −${lostFight} рейтинга`,`, −${lostFight} рейтингу`,`, −${lostFight} rating`):''));
requestAnimationFrame(frame);
window.__booted=true;document.getElementById('bootHint')?.remove();   /* медленный интернет: игра всё же загрузилась, подсказку убираем */
turnHint();
/* гусь из Blender подгружается в фоне; когда готов — перерисовываем экран */
if(use3D())loadAssets([S.selected]).then(()=>{if(!battle)warmFoe()});
