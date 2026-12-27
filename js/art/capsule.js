import { mountCapsule, onGL, portrait, use3D } from '../render3d/scenes.js';
import { heroReady } from '../render3d/models.js';
import { HERO_KEYS, keepPic, ownPic, pic } from './pics.js';
import { fighter } from './animals.js';
import { TAU, curve, ellipse, glow, gradient, metal, radial, seeded, shape } from './primitives.js';
import { buildArenaBg } from '../battle/arena.js';
import { S } from '../core/save.js';
import { $ } from '../core/utils.js';
import { G } from '../data/colors.js';
import { HEROES } from '../data/heroes.js';
import { skinOf } from '../game/rules.js';
import { fullLook } from '../game/evo.js';
import { overlayOpen } from '../ui/dom.js';
import { battle } from '../ui/state.js';

/* ------------------ CRYO CAPSULE ------------------ */
export const bubbles=Array.from({length:34},(_,j)=>{
 const n=seeded(1000+j);
 return {x:78+n()*204,y:n()*240,r:.8+n()*3.2,v:9+n()*19,p:n()*TAU};
});
export const CAPSULE_TANK='M76 46C80 19 125 12 180 12C242 12 282 24 286 48L291 213C288 247 237 263 180 263C115 263 69 247 68 213Z';
/* Static scenery — rendered once to an offscreen canvas and blitted every frame */
export function buildCapsuleBg(){
 const layer=document.createElement('canvas');
 layer.width=360;layer.height=290;
 const c=layer.getContext('2d');

 c.fillStyle=gradient(c,0,0,0,290,['#090d12','#0d191a','#07100e','#080c10']);
 c.fillRect(0,0,360,290);
 glow(c,180,127,158,'#1eac62');

 for(let i=0;i<18;i++){
  const x=i*22;
  curve(c,[x,0,x-9,84,x+12,174,x,290],'#587b7930',.5);
 }
 for(let j=0;j<10;j++){
  curve(c,[0,j*32,80,j*32+2,230,j*32+2,360,j*32],'#65858b1c',.6);
 }

 for(let side of [-1,1]){
  c.save();c.translate(180,0);c.scale(side,1);
  for(let k=0;k<3;k++){
   curve(c,[92+k*8,13,153+k*5,45,109+k*11,180,155+k*3,272],
   '#070a0e',9);
   curve(c,[92+k*8,13,153+k*5,45,109+k*11,180,155+k*3,272],
   '#28323a',5);
   curve(c,[92+k*8,13,153+k*5,45,109+k*11,180,155+k*3,272],
   k===1?'#45e36a66':'#5a6c7266',.8);
  }
  shape(c,'M98 26L121 34L136 65L130 224L111 252L96 230L104 193L104 65Z',
  metal(c,93,32,44,207),'#55666a',1);
  shape(c,'M111 54L125 67L120 216L111 229L108 212Z','#061112','#122a2a',1.4);
  const liquid=gradient(c,0,63,0,224,['#123926','#45e36a','#0a9c55','#133928']);
  shape(c,'M115 67L120 72L117 209L113 218Z',liquid);
  for(let k=0;k<9;k++){
   curve(c,[107,74+k*15,112,75+k*15,119,76+k*15,124,75+k*15],'#607782',.8);
  }
  glow(c,117,130,17,G);
  c.restore();
 }

 shape(c,CAPSULE_TANK,gradient(c,68,0,290,0,[
 [0,'#1e5d4a'],[.09,'#174c40'],[.2,'#0a2b26'],
 [.45,'#0b211d'],[.7,'#102e26'],[.91,'#0b4633'],[1,'#315c51']
 ]),'#61c99b77',1.3);

 c.save();c.clip(new Path2D(CAPSULE_TANK));
 glow(c,180,121,145,'#2bd664');
 ellipse(c,180,223,106,23,'#020908b0');
 ellipse(c,180,224,95,16,
 radial(c,180,224,98,['#45e36a38','#2a9e5b26','#001a14']));
 c.beginPath();c.ellipse(180,224,90,15,0,0,TAU);
 c.strokeStyle='#45e36a77';c.lineWidth=1.1;c.stroke();
 c.restore();

 for(let bottom of [false,true]){
  c.save();
  if(bottom){c.translate(0,274);c.scale(1,-1)}
  shape(c,'M65 33Q73 5 180 5Q283 5 295 33L287 48Q271 28 180 28Q86 28 73 48Z',
  metal(c,72,5,210,43),'#54666d',1.1);
  shape(c,'M77 29Q117 13 180 14Q244 13 283 29L278 37Q226 22 180 23Q129 23 82 37Z',
  '#101e24','#35454a',1);
  curve(c,[93,28,140,13,220,13,267,28],G,1.7);
  for(let j=0;j<9;j++){
   const x=102+j*19.5;
   const y=19+Math.abs(j-4)*1.4;
   c.fillStyle=j%2?'#87b6a8':'#34494b';
   c.fillRect(x,y,8,2);
  }
  c.restore();
 }

 for(let j=0;j<5;j++){
  c.fillStyle=j<3?G:'#293832';
  c.fillRect(19,80+j*9,8,2);
  c.fillRect(334,80+j*9,8,2);
 }
 c.fillStyle='#89aa9d';c.font='7px monospace';
 c.fillText('O₂ 98%',12,140);c.fillText('−84°C',326,140);
 c.fillText('RX-7',15,152);c.fillText('3.8 BAR',323,152);
 return layer;
}
export function capsule(c,id,t,donor=-1){
 c.clearRect(0,0,360,290);
 c.drawImage(getCapsuleBg(),0,0);

 c.save();c.clip(new Path2D(CAPSULE_TANK));

 for(let j=0;j<bubbles.length;j++){
  const b=bubbles[j],y=242-((b.y+t*b.v)%232);
  const x=b.x+Math.sin(t*1.4+b.p)*4;
  const r=b.r*(1+Math.sin(t*2+b.p)*.18);
  c.beginPath();c.arc(x,y,r,0,TAU);
  c.strokeStyle='#9affbd55';c.lineWidth=.65;c.stroke();
  ellipse(c,x-r*.3,y-r*.35,r*.25,r*.2,'#deffef99');
 }

 fighter(c,id,180,232+Math.sin(t*1.9)*1.2,1.005,t,{donor,skin:skinOf(id),focus:Math.sin(t*.6)*.6});

 const scan=42+(Math.sin(t*1.22)*.5+.5)*175;
 c.fillStyle=gradient(c,0,scan-29,0,scan+5,
 ['#45e36a00','#45e36a11','#45e36a44','#45e36a00']);
 c.fillRect(62,scan-29,238,34);
 c.fillStyle='#66ff60aa';c.fillRect(66,scan,226,1.2);
 glow(c,180,scan,32,G);

 c.fillStyle='#95ffc309';
 for(let j=0;j<50;j++){
  c.fillRect(60,j*5,240,.7);
 }

 shape(c,'M84 43Q95 22 129 21Q93 80 97 214L82 231Q69 167 84 43Z',
 gradient(c,76,0,124,0,['#b4f9dc04','#c7fff328','#ffffff03']));
 shape(c,'M241 24Q278 27 281 56L284 195Q275 150 267 76Q262 38 241 24Z',
 gradient(c,240,10,282,200,['#eaffff55','#a8ffdf13','#ffffff02']));
 curve(c,[84,59,76,100,76,188,86,214],'#d6ffed55',1.1);
 curve(c,[278,55,285,99,282,172,279,203],'#d6ffed44',.8);
 c.restore();
}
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
export function mountArt(){
 stageCtx=makeCanvas($('capsuleCanvas'),360,290);
 const stage=$('stage')||$('evoStage');
 stage3D=!!stage&&mountCapsule(stage);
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
 if(t-born>5&&more<HEROES.length&&heroReady(S.selected)){if(S.unlocked.includes(more))pic(more,true);more++}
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
  glow(c,40,39,45,HEROES[id].color);
  c.drawImage(im,0,0,80,80);
 }
}
const born=performance.now()/1000;let more=0;
/* видеокарта пропала или вернулась, пока открыта капсула */
onGL(ok=>{
 if(battle)return;const stage=$('stage')||$('evoStage'),flat=$('capsuleCanvas');if(!stage||!flat)return;
 if(ok)stage3D=mountCapsule(stage);else{stage3D=false;flat.style.display=''}
});
export function getCapsuleBg(){
 if(!capsuleBg)capsuleBg=buildCapsuleBg();
 return capsuleBg;
}
export function getArenaBg(){
 if(!arenaBg)arenaBg=buildArenaBg();
 return arenaBg;
}
export const setPortraitContexts=v=>(portraitContexts=v);
export const setStageCtx=v=>(stageCtx=v);
