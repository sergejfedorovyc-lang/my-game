import { capsule, drawPortraits, stage3D, stageCtx } from './art/capsule.js';
import { drawArena, drawCapsule, use3D } from './render3d/scenes.js';
import { loadAssets } from './render3d/models.js';
import { skinOf } from './game/rules.js';
import { acResume, audioSuspend, audioUnlocked } from './audio/audio.js';
import { arenaDraw } from './battle/arena.js';
import { battleHUD, updateBattle } from './battle/engine.js';
import { S, S_LOADED, cloudPull, enableCloud, loadSave, save, setS } from './core/save.js';
import { initTelegram, syncBackButton } from './core/telegram.js';
import { initEvents } from './events.js';
import { $ } from './core/utils.js';
import { adTick } from './game/ads.js';
import { auctionTick, energyText, recoverEnergy, refreshDay } from './game/progress.js';
import { overlayOpen } from './ui/dom.js';
import { updateHeader } from './ui/header.js';
import { battle, marketTab, page } from './ui/state.js';
import { render, timerText, updateView } from './ui/views.js';

/* ============================================================
   GENESIS // BIO ARENA — точка входа.
   Порядок запуска: Telegram → сохранение → события → игровой цикл.
   ============================================================ */
initTelegram();
loadSave();
refreshDay();recoverEnergy();auctionTick();save();
setInterval(adTick,250);
initEvents();

let last=performance.now();
let portraitTime=0,hudTime=0,hidden=false;
function frame(now){
 const dt=Math.min(.05,(now-last)/1000);
 last=now;
 const t=now/1000;

 if(!hidden){
  if(battle){
   const paused=overlayOpen&&!battle.ended;
   if(!paused&&!battle.ended){
    updateBattle(dt);
    if(battle?.af&&!battle.ended)updateBattle(dt);   /* auto-battle ×2 */
   }
   if(battle?.ctx){
    if(battle.gl)drawArena(battle,t,S.skin);
    arenaDraw(battle.ctx,t);
    if(!paused&&now-hudTime>110){
     battleHUD();hudTime=now;
    }
   }
  }else{
   if(stageCtx&&page===0&&!overlayOpen){
    const i=S.selected;
    if(stage3D)drawCapsule(i,t,S.graft[i]?.donor??-1,skinOf(i),S.native[i]||0,S.ascend[i]||0);
    else capsule(stageCtx,i,t,S.graft[i]?.donor??-1);
   }
   if(now-portraitTime>120){
    drawPortraits(t);portraitTime=now;
   }
  }
 }
 syncBackButton(!!battle||overlayOpen||page!==0);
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
 const eEl=$('hdrEnergy');
 if(eEl&&!battle)eEl.textContent=energyText();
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
requestAnimationFrame(frame);
/* гусь из Blender подгружается в фоне; когда готов — перерисовываем экран */
if(use3D())loadAssets().then(ok=>{if(ok&&!battle&&!overlayOpen)render(true)});
