import { mountCapsule, onGL, portrait, use3D } from '../render3d/scenes.js';
import { heroReady } from '../render3d/models.js';
import { reason } from '../render3d/why.js';
import { T } from '../core/i18n.js';
import { FRAME, HERO_KEYS, keepPic, ownPic, pic } from './pics.js';
import { fighter } from './animals.js';
import { ellipse, glow } from './primitives.js';
import { buildArenaBg, paintPlace } from '../battle/arena.js';
import { S } from '../core/save.js';
import { $ } from '../core/utils.js';
import { inPlay } from '../data/cast.js';
import { G } from '../data/colors.js';
import { HEROES } from '../data/heroes.js';
import { league, skinOf } from '../game/rules.js';
import { fullLook } from '../game/evo.js';
import { overlayOpen } from '../ui/dom.js';
import { battle } from '../ui/state.js';

/* главный экран без видеокарты: то же место лиги рисунком и готовая картинка героя */
export function buildCapsuleBg(n){
 const layer=document.createElement('canvas');layer.width=720;layer.height=580;
 const c=layer.getContext('2d');c.scale(2,2);paintPlace(c,360,290,150,n);
 ellipse(c,180,236,104,24,'#2b5a66');ellipse(c,180,229,104,24,'#7fb0b8');ellipse(c,180,228,92,20,'#dfe9e4');
 return layer;
}
export function capsule(c,id,t){
 const n=league();if(bgOf!==n){bgOf=n;capsuleBg=buildCapsuleBg(n)}
 c.clearRect(0,0,360,290);c.drawImage(capsuleBg,0,0,360,290);
 const im=pic(id,true),F=FRAME[HERO_KEYS[id]],y=Math.sin(t*1.9)*1.2;
 ellipse(c,180,229,56,11,'#14232444');
 if(im){const q=F.side*92;c.drawImage(im,180-q*F.at[0],230-q*(1-F.at[1])+y,q,q)}
 else fighter(c,id,180,228+y,.9,t,{skin:skinOf(id),focus:Math.sin(t*.6)*.6});
}
let bgOf=-1;
export function makeCanvas(canvas,w,h){
 if(!canvas)return null;
 const dpr=Math.min(2,window.devicePixelRatio||1);
 canvas.width=Math.round(w*dpr);
 canvas.height=Math.round(h*dpr);
 const c=canvas.getContext('2d');
 c.setTransform(dpr,0,0,dpr,0,0);
 return c;
}
export let stageCtx=null,portraitContexts=[],portraitRO=null;
export let capsuleBg=null,arenaBg=null;
export let stage3D=false;
/* 3D-графики нет: говорим один раз за запуск, почему герой плоский, и даём попробовать снова */
let told=false;
function flatNote(stage){
 if(told||/[?&]gfx=2d\b/.test(location.search)||stage.querySelector('.load-hint'))return;
 try{if(sessionStorage.getItem('genesis_flat')==='1'){told=true;return}}catch{}
 const h=document.createElement('button');h.className='spin-hint load-hint load-fail';h.dataset.a='retry3d';h.dataset.v='gl';
 h.textContent=T('Герой плоский: ','Герой плаский: ','Flat hero: ')+reason('G')+'. '+T('Попробовать снова (код G)','Спробувати знову (код G)','Try again (code G)');stage.appendChild(h);
}
export function mountArt(){
 stageCtx=makeCanvas($('capsuleCanvas'),360,290);
 const stage=$('stage')||$('evoStage');
 stage3D=!!stage&&mountCapsule(stage);
 if(stage&&!stage3D)flatNote(stage);
 try{localStorage.setItem('genesis_hero',HERO_KEYS[S.selected])}catch{}      /* заставка в index.html сразу покажет этого героя */
 portraitContexts=[];
 portraitRO?.disconnect();
 const els=document.querySelectorAll('canvas[data-hero]');
 els.forEach(el=>{
  const id=Number(el.dataset.hero);
  const c=makeCanvas(el,80,75);
  portraitContexts.push({c,id,el,visible:true,plain:el.dataset.plain!==undefined});
 });
 if(typeof IntersectionObserver==='function'){
  portraitRO=new IntersectionObserver(entries=>{
   for(const e of entries){
    const p=portraitContexts.find(x=>x.el===e.target);
    if(p)p.visible=e.isIntersecting;
   }
  },{root:null,rootMargin:'40px'});
  els.forEach(el=>portraitRO.observe(el));
 }else portraitContexts.forEach(p=>p.visible=true);
 drawPortraits(performance.now()/1000);
 /* лаборатория: 3D-превью героя на следующем уровне */
 const gp=$('gearPreview');
 if(gp){
  const id=+gp.dataset.id,lvl=+gp.dataset.lvl;
  const img=portrait(id,skinOf(id),-1,lvl,S.ascend[id]||0,320,240,fullLook(id));
  if(img){gp.width=320;gp.height=240;gp.getContext('2d').drawImage(img,0,0)}
  else if(!use3D())gp.closest('.gear-view')?.remove();
  /* модель ещё грузится: снимем, когда придёт (раньше превью в этом случае пропадало) */
  else{const again=()=>{if(!gp.isConnected)return;if(heroReady(id,fullLook(id)))mountGear();else setTimeout(again,400)};const mountGear=()=>{const im=portrait(id,skinOf(id),-1,lvl,S.ascend[id]||0,320,240,fullLook(id));if(im){gp.width=320;gp.height=240;gp.getContext('2d').drawImage(im,0,0)}};setTimeout(again,400)}
 }
}
/* Ряд героев: обычный герой — готовая картинка из img/heroes, изменённый (броня, звёзды, скин, мутации, гены) — снимок
   игры, он хранится до следующего запуска. Сама модель ради портрета не скачивается: раньше ряд тянул по 2–3 МБ на зверя,
   а до этого показывал грубую заготовку. Холст перерисовываем, только когда картинка сменилась. */
const lookOf=id=>{const a=[skinOf(id),S.native[id]||0,S.ascend[id]||0,fullLook(id)];return a.some(Boolean)?a.join('|'):''};
export function drawPortraits(t){
 if(document.hidden||overlayOpen||battle)return;
 let shot=false;
 /* когда главное уже загружено, понемногу берём большие картинки открытых героев (по 40 КБ): выбрал другого — он виден сразу */
 if(t-born>5&&more<HEROES.length&&heroReady(S.selected)){if(inPlay(more)&&S.unlocked.includes(more))pic(more,true);more++}
 for(const p of portraitContexts){
  const {c,id,visible,plain}=p;
  if(visible===false)continue;
  const key=plain?'':lookOf(id);let im=key?ownPic(id,key):pic(id);
  if(key&&!im&&!shot&&t-born>2.5&&use3D()&&heroReady(id,fullLook(id))){
   shot=true;im=portrait(id,skinOf(id),-1,S.native[id]||0,S.ascend[id]||0,192,192,fullLook(id));if(im)keepPic(id,key,im);
  }
  im=im||pic(id);
  if(!im||p.im===im)continue;
  p.im=im;c.clearRect(0,0,80,75);
  glow(c,40,39,45,'#8fb3ad');
  c.drawImage(im,0,0,80,80);
 }
}
const born=performance.now()/1000;let more=0;
/* видеокарта пропала или вернулась, пока открыта капсула */
onGL(ok=>{
 if(battle)return;const stage=$('stage')||$('evoStage'),flat=$('capsuleCanvas');if(!stage||!flat)return;
 if(ok)stage3D=mountCapsule(stage);else{stage3D=false;flat.style.display=''}
});
let arenaOf=-1;
export function getArenaBg(){
 const n=battle?.rank??league();if(!arenaBg||arenaOf!==n){arenaOf=n;arenaBg=buildArenaBg()}
 return arenaBg;
}
export const setPortraitContexts=v=>(portraitContexts=v);
export const setStageCtx=v=>(stageCtx=v);
