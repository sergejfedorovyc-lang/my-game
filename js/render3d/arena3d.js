/* ============================================================
   Объёмный бой: круглая арена со всех сторон, камера за плечом
   игрока, опасные зоны на полу, следы ударов.
   Где стоят бойцы, решает js/battle/space.js, здесь только картинка.
   Поверх WebGL лежит 2D-холст: на нём числа урона и предупреждения.
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';
import { fighter } from '../art/animals.js';
import { makeCanvas } from '../art/capsule.js';
import { S } from '../core/save.js';
import { clamp } from '../core/utils.js';
import { C, G, R, Y } from '../data/colors.js';
import { RING, wrapAng, yawOf } from '../battle/space.js';
import { battle } from '../ui/state.js';
import { league } from '../game/rules.js';
import { keepMoves } from './moves.js';
import { buildPlace, dropPlace, lightPlace, stirPlace } from './places.js';
import { overlayOpen } from '../ui/dom.js';
import { animateHero, assetKey, buildHero, clearDebris, damageHero, disposeHero, updateDebris } from './models.js';
import { due, settle } from './quality.js';
import { ask3D, why } from './why.js';
import { FX_BURST, adapt, footShadow, getRenderer, glOn, onGL, pin, readyHero, rehearse, sizeTo, use3D, useEnv } from './scenes.js';

const TAU=Math.PI*2,SIZE=.88,TILT=.72;      /* TILT: камера сбоку от линии боя, чтобы свой герой не закрывал врага */
const a3={scene:null,cam:new THREE.PerspectiveCamera(50,.6,.1,40),holders:{},models:{},keys:{},next:{},prev:{},ready:{},drawn:true,W:360,H:640,yaw:0,look:new THREE.Vector3(),init:false,cine:0,end:0};
const v1=new THREE.Vector3(),v2=new THREE.Vector3(),m4=new THREE.Matrix4(),qq=new THREE.Quaternion(),vs=new THREE.Vector3(),col=new THREE.Color();

/* ---------- арена ----------
   Вокруг бойцов место текущей лиги (places.js): ферма, лес, каньон и так далее */
function setPlace(){
 const n=battle?.rank??league();if(a3.place?.userData.n===n)return;
 dropPlace(a3.place);a3.place=buildPlace(n,{r0:RING+.95});a3.scene.add(a3.place);lightPlace(a3.scene,a3.place,a3.key,a3.sky,11,27);
}
/* граница круга: полоса мела на земле */
function chalk(s){
 const c=document.createElement('canvas');c.width=512;c.height=32;const x=c.getContext('2d');let sd=9;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
 x.fillStyle='#fff';x.fillRect(0,7,512,18);x.globalCompositeOperation='destination-out';for(let i=0;i<150;i++){x.globalAlpha=.12+rnd()*.3;x.beginPath();x.ellipse(rnd()*512,6+rnd()*20,4+rnd()*16,1.5+rnd()*3.5,0,0,TAU);x.fill()}
 const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;
 const n=96,r0=RING+.36,r1=RING+.62,P=[],U=[],I=[];for(let i=0;i<=n;i++){const a=i*TAU/n,q=Math.cos(a),z=Math.sin(a);P.push(q*r0,0,z*r0,q*r1,0,z*r1);U.push(i/8,0,i/8,1);if(i<n)I.push(i*2,i*2+2,i*2+1,i*2+1,i*2+2,i*2+3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
 const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,color:0xf6f3e6,transparent:true,opacity:.62,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));m.position.y=.008;s.add(m);
}
/* Арена собирается по шагам: в спокойной капсуле — понемногу между кадрами (prepareArena), а если бой начался раньше — сразу целиком */
let plan=null;
function build(){if(!plan)plan=steps();while(!plan.next().done);plan=null}
function* steps(){
 const s=new THREE.Scene();
 s.add(a3.sky=new THREE.HemisphereLight(0xdfeaf1,0x6f6545,1));
 const key=a3.key=new THREE.DirectionalLight(0xfff7ee,2.35);key.position.set(2.5,7,3.5);
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);
 Object.assign(key.shadow.camera,{left:-3.4,right:3.4,top:3.4,bottom:-3.4,near:.5,far:16});key.shadow.bias=-.0005;key.shadow.normalBias=.018;key.shadow.radius=2.5;
 s.add(key,key.target);
 /* тёплые огни позади бойцов ходят вместе с камерой: обводят силуэт, а шкура остаётся в своём цвете */
 a3.rimA=new THREE.PointLight(0xfff0d0,4,7,1.6);a3.rimB=new THREE.PointLight(0xffd9b0,3.5,7,1.6);s.add(a3.rimA,a3.rimB);
 a3.scene=s;setPlace();a3.scene=null;yield;
 chalk(s);
 a3.blobs=[footShadow(1.15),footShadow(1.15)];for(const m of a3.blobs){m.position.y=.012;s.add(m)}
 yield;
 useEnv(s);s.environmentIntensity=.8;yield;
 buildZones(s);buildSwipes(s);buildSparks(s);
 a3.scene=s;
}

/* ---------- опасная зона: контур и заливка, которая дорастает к моменту удара ---------- */
const flat=(color,opacity)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});
const zones={};
function buildZones(s){
 const mk=(name,area,edge)=>{
  const g=new THREE.Group();g.visible=false;
  const base=new THREE.Mesh(area,flat(0xe0301f,.3)),fill=new THREE.Mesh(area,flat(0xe0301f,.5)),line=new THREE.Mesh(edge,flat(0xffb199,.95));
  for(const m of [base,fill,line]){m.renderOrder=1;g.add(m)}
  g.position.y=.03;s.add(g);zones[name]={g,fill,base,line};
 };
 const down=geo=>geo.rotateX(-Math.PI/2);
 const L=4.4,W=1.2;
 const strip=down(new THREE.PlaneGeometry(L,W)).translate(L/2,0,0);
 const e=new THREE.Shape([[0,-W/2],[L,-W/2],[L,W/2],[0,W/2]].map(p=>new THREE.Vector2(...p)));e.holes.push(new THREE.Path([[.05,-W/2+.05],[L-.05,-W/2+.05],[L-.05,W/2-.05],[.05,W/2-.05]].map(p=>new THREE.Vector2(...p))));
 mk('strip',strip,down(new THREE.ShapeGeometry(e)));
 mk('disc',down(new THREE.CircleGeometry(1.12,40)),down(new THREE.RingGeometry(1.06,1.12,48)));
 const H=.62,arc=new THREE.Shape();arc.moveTo(0,0);arc.absarc(0,0,4.6,-H,H,false);arc.lineTo(0,0);
 const ring=new THREE.Shape();ring.absarc(0,0,4.6,-H,H,false);ring.absarc(0,0,4.52,H,-H,true);
 mk('cone',down(new THREE.ShapeGeometry(arc,24)),down(new THREE.ShapeGeometry(ring,24)));
}
function drawZone(b,t){
 for(const k in zones)zones[k].g.visible=false;
 const z=b.space.zone;if(!z)return;
 const o=zones[z.kind],k=z.fire?1:clamp(1-b.telegraph/z.total,0,1),hot=z.locked||z.fire;
 o.g.visible=true;
 if(z.kind==='disc')o.g.position.set(z.x,.03,z.z);else o.g.position.set(z.ox,.03,z.oz);
 o.g.rotation.y=z.yaw;
 if(z.kind==='strip')o.fill.scale.set(Math.max(.01,k),1,1);else o.fill.scale.setScalar(Math.max(.01,k));
 /* красная — ещё следит за игроком, жёлтая — замерла, пора уходить */
 const blink=.5+.5*Math.sin(t*26);
 o.line.material.color.set(hot?0xffe27a:0xff8a72);o.fill.material.color.set(hot?0xf2c14e:0xe0301f);
 o.fill.material.opacity=hot?.42+.2*blink:.36;
}
/* ---------- след удара: светящаяся дуга ---------- */
const swipes=[];
function buildSwipes(s){
 const geo=new THREE.RingGeometry(.78,1.16,28,1,-1,2),p=geo.attributes.position,c=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){const a=(Math.atan2(p.getY(i),p.getX(i))+1)/2,r=Math.hypot(p.getX(i),p.getY(i));const k=Math.max(0,a)*(r>1?1:.05);c[i*3]=c[i*3+1]=c[i*3+2]=k}
 geo.rotateX(-Math.PI/2);
 geo.setAttribute('color',new THREE.BufferAttribute(c,3));
 for(let i=0;i<4;i++){const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));m.visible=false;s.add(m);swipes.push({m,life:0})}
}
let swipeN=0;
function swipe(f,color,big){
 const q=swipes[swipeN++%swipes.length],k=swipeN%2?1:-1;
 q.life=.2;q.k=k;q.m.material.color.set(color);
 q.m.position.set(f.px,.8+f.py,f.pz);
 q.m.rotation.order='YXZ';q.m.rotation.set(k*.5,f.yaw,0);q.yaw=f.yaw;
 q.m.scale.set(big?1.3:1,1,(big?1.3:1)*k);        /* отрицательный масштаб — взмах в другую сторону */
}
/* ---------- искры, пыль и снаряды одним набором ---------- */
const NS=96,sparks=[];let sparkMesh=null,sparkN=0;
function buildSparks(s){
 sparkMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,depthWrite:false,toneMapped:false}),NS);
 sparkMesh.frustumCulled=false;sparkMesh.renderOrder=3;
 for(let i=0;i<NS;i++){sparks.push({life:0});sparkMesh.setMatrixAt(i,m4.makeScale(0,0,0));sparkMesh.setColorAt(i,col.set(0xffffff))}
 s.add(sparkMesh);
}
function burst(x,y,z,dx,dz,n,color,dust=false){
 for(let k=0;k<n;k++){
  const i=sparkN++%NS,d=sparks[i],a=(Math.random()-.5)*(dust?5:1.7),c=Math.cos(a),s=Math.sin(a),sp=dust?.5+Math.random()*.9:1.8+Math.random()*2.8;
  d.x=x;d.y=y;d.z=z;d.vx=(dx*c-dz*s)*sp;d.vz=(dx*s+dz*c)*sp;d.vy=dust?.25+Math.random()*.5:Math.random()*3;
  d.life=d.max=dust?.55:.34+Math.random()*.2;d.size=dust?.016+Math.random()*.022:.018+Math.random()*.022;d.dust=dust;
  sparkMesh.setColorAt(i,col.set(color));
 }
 sparkMesh.instanceColor.needsUpdate=true;
}
function stepSparks(dt){
 for(let i=0;i<NS;i++){
  const d=sparks[i];if(d.life<=0){if(!d.off){d.off=true;sparkMesh.setMatrixAt(i,m4.makeScale(0,0,0))}continue}
  d.off=false;d.life-=dt;d.vy-=(d.dust?1.2:9)*dt;d.x+=d.vx*dt;d.y=Math.max(.02,d.y+d.vy*dt);d.z+=d.vz*dt;if(d.dust){d.vx*=.94;d.vz*=.94}
  const k=Math.max(0,d.life/d.max);sparkMesh.setMatrixAt(i,m4.compose(v1.set(d.x,d.y,d.z),qq.identity(),vs.setScalar(d.dust?d.size*(1.8-k):d.size*(.4+k))));
 }
 sparkMesh.instanceMatrix.needsUpdate=true;
}

/* ---------- монтаж ---------- */
let ro=null;
export function mountArena3D(wrap,overlay){
 const place=()=>{
  const r=wrap.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height);
  a3.W=360;a3.H=Math.round(360*h/w);
  if(battle)battle.ctx=makeCanvas(overlay,a3.W,a3.H);
  frameCam(w,h);
  if(a3.gl)sizeTo(getRenderer().domElement,w,h);
 };
 Object.assign(a3,{gl:false,init:false,zoom:1,prev:{},cine:0,end:0,lastT:0});
 const r=use3D()?getRenderer():null;
 if(r){
  if(!a3.scene)build();
  setPlace();a3.gl=true;clearDebris(a3.scene);freeHeroes(true);
  for(const d of sparks)d.life=0;for(const q of swipes){q.life=0;q.m.visible=false}
  r.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;border-radius:0;pointer-events:none';
  wrap.insertBefore(r.domElement,overlay);
 }
 place();
 ro?.disconnect();
 if(typeof ResizeObserver==='function'){ro=new ResizeObserver(place);ro.observe(wrap)}
 return a3.gl;
}
const drop=q=>{if(q){a3.scene.remove(q.h);disposeHero(q.m)}};
function freeHeroes(keep){
 for(const k of Object.keys(a3.models)){a3.scene.remove(a3.holders[k]);disposeHero(a3.models[k]);delete a3.models[k];delete a3.holders[k]}
 for(const k in a3.next)drop(a3.next[k]);a3.next={};a3.keys={};
 if(!keep){for(const k in a3.ready)drop(a3.ready[k]);a3.ready={}}
}
export function unmountArena3D(){ro?.disconnect();ro=null;if(a3.scene){clearDebris(a3.scene);freeHeroes()}}
/* боец в сцене: держатель (место и наклон) и сама модель; пока шейдеры собираются, он невидим */
const keyOf=(f,skins)=>f.id+'|'+f.donor+'|'+(skins[f.id]||0)+'|'+(f.lvl||0)+'|'+(f.star||0)+'|'+(f.mut||0)+'|'+(f.look||'')+'|'+assetKey(f.id,f.look);
function make(f,skins,card=false){
 const h=new THREE.Group(),m=buildHero(f.id,{skin:f.player?(skins[f.id]||0):0,donor:f.donor,lvl:f.lvl||0,star:f.star||0,mut:f.mut||0,look:f.look||'',card});
 m.scale.setScalar(SIZE);h.rotation.order='YXZ';h.add(m);h.visible=false;a3.scene.add(h);
 const q={h,m,ok:!!m.userData.rig.card};
 if(!q.ok)readyHero(m,a3.scene,a3.cam).then(()=>{q.ok=true});
 return q;
}
function put(slot,q){
 const was=a3.models[slot];if(was){a3.scene.remove(a3.holders[slot]);keepMoves(was,q.m);disposeHero(was)}
 q.h.visible=true;a3.models[slot]=q.m;a3.holders[slot]=q.h;settle();
}
/* Заранее, пока игрок смотрит на капсулу: собрать арену, шейдеры и обоих бойцов. Тогда бой открывается без рывка. */
let preparing=false;
onGL(ok=>{if(ok)a3.warm=a3.tried=false});
const breath=()=>new Promise(r=>setTimeout(r,30));
export async function prepareArena(p,e,skins,free){
 if(preparing||!glOn()||battle)return;preparing=true;
 try{
  while(!a3.scene){if(!free())return;if(!plan)plan=steps();if(plan.next().done)plan=null;await breath()}
  if(a3.place.userData.n!==league()){setPlace();a3.warm=a3.tried=false}
  if(!a3.warm){a3.warm=true;await readyHero(a3.scene,a3.scene,a3.cam);a3.scene.userData.gone=false}
  for(const [slot,f] of [['p',p],['e',e]]){
   const key=keyOf(f,skins),q=a3.ready[slot];if(q?.key===key)continue;
   if(!free()||battle)return;
   if(q){drop(q);delete a3.ready[slot]}
   const n=make(f,skins);n.key=key;a3.ready[slot]=n;while(!n.ok&&!battle)await breath();
  }
  if(!battle&&free()&&!a3.tried){
   a3.tried=true;const hs=Object.values(a3.ready).map(q=>q.h);for(const h of hs)h.visible=true;
   a3.cam.position.set(4,3,4);a3.cam.lookAt(0,.6,0);rehearse(a3.scene,a3.cam,a3.key,1);for(const h of hs)h.visible=false;
  }
 }catch{}finally{preparing=false}
}
/* кнопки закрывают низ экрана, поэтому бойцов держим выше середины */
function frameCam(w,h){
 const c=a3.cam;c.aspect=w/h;c.fov=w/h<.8?50:42;
 c.setViewOffset(w,h,0,Math.round(h*(w/h<.8?.085:.05)),w,h);
 c.updateProjectionMatrix();
}

/* ---------- камера ---------- */
function moveCamera(b,dt,t){
 const c=a3.cam,p=b.p,e=b.e,gx=e.px-p.px,gz=e.pz-p.pz,l=Math.hypot(gx,gz)||1,want=yawOf(gx/l,gz/l);
 if(!a3.init){a3.init=true;a3.yaw=want;a3.px=p.px;a3.pz=p.pz;a3.ex=e.px;a3.ez=e.pz;a3.side=1}
 const k=x=>1-Math.exp(-dt*x);
 a3.yaw+=wrapAng(want-a3.yaw)*k(6.5);
 a3.px+=(p.px-a3.px)*k(9);a3.pz+=(p.pz-a3.pz)*k(9);a3.ex+=(e.px-a3.ex)*k(7);a3.ez+=(e.pz-a3.ez)*k(7);
 if(b.space.ult){b.space.ult=0;a3.cine=1.05}
 a3.cine=Math.max(0,a3.cine-dt);
 const over=b.ended||b.p.hp<=0||b.e.hp<=0;a3.end=over?Math.min(1,a3.end+dt*1.3):0;
 /* ульта и конец боя: камера облетает бойцов сбоку */
 const cine=Math.max(Math.sin(clamp(a3.cine/1.05,0,1)*Math.PI),a3.end),ang=a3.yaw+TILT+.34*clamp(2.3-Math.hypot(a3.ex-a3.px,a3.ez-a3.pz),0,1.2)/1.2+cine*(.75+(a3.end?a3.end*.25*Math.sin(t*.5):0));
 const fx=Math.cos(ang),fz=-Math.sin(ang),sx=-fz,sz=fx;
 const near=clamp(l,1,4),z=a3.zoom||(a3.zoom=1),dist=(4.3+(near-1)*.2)*z-cine*.2,up=(3+(near-1)*.1)*z-cine*1.5;
 const win=a3.end&&(e.hp<=0?p:e),ax=win?win.px:a3.px+(a3.ex-a3.px)*cine*.5,az=win?win.pz:a3.pz+(a3.ez-a3.pz)*cine*.5;
 const bx=a3.px+(ax-a3.px)*cine,bz=a3.pz+(az-a3.pz)*cine;
 c.position.set(bx-fx*dist,up,bz-fz*dist);
 {const q=Math.hypot(c.position.x,c.position.z);if(q>9){c.position.x*=9/q;c.position.z*=9/q}}      /* не заходить за колбы */
 const m=.5;
 v1.set(a3.px+(a3.ex-a3.px)*m,.78+cine*.1,a3.pz+(a3.ez-a3.pz)*m);
 if(win)v1.lerp(v2.set(win.px,.85,win.pz),a3.end);
 if(b.shake){c.position.x+=(Math.random()-.5)*b.shake*.011;c.position.y+=(Math.random()-.5)*b.shake*.011}
 c.lookAt(v1);c.updateMatrixWorld();
 /* оба бойца должны помещаться по ширине: иначе камера плавно отъезжает */
 let far=0;for(const f of [p,e]){v2.set(f.px,.8,f.pz).project(c);far=Math.max(far,Math.abs(v2.x))}
 a3.zoom+=(clamp(z*(.35+.65*far/.56),1,1.75)-z)*k(far>.62?5:1.6);
 if(a3.gl){
  a3.rimA.position.set(a3.px+fx*1.5-sx*2.4,1.9,a3.pz+fz*1.5-sz*2.4);
  a3.rimB.position.set(a3.ex+fx*2+sx*1.8,1.9,a3.ez+fz*2+sz*1.8);
  const mx=(p.px+e.px)/2,mz=(p.pz+e.pz)/2;
  a3.key.target.position.set(mx,0,mz);a3.key.position.set(mx-fx*2.2+sx*2.6,6.6,mz-fz*2.2+sz*2.6);
 }
}
/* точка арены → место на 2D-холсте; z — глубина, по ней размер запасной картинки */
function spot(x,y,z){v2.set(x,y,z);const d=v2.distanceTo(a3.cam.position);v2.project(a3.cam);return {x:(v2.x*.5+.5)*a3.W,y:(-v2.y*.5+.5)*a3.H,d,ok:v2.z<1}}

/* ---------- кадр ---------- */
const shields={};
function shieldFor(k){
 if(!shields[k]){shields[k]=new THREE.Mesh(new THREE.SphereGeometry(1,28,20),new THREE.MeshBasicMaterial({color:0x8cc6ec,transparent:true,opacity:.18,depthWrite:false,blending:THREE.AdditiveBlending}));a3.scene.add(shields[k])}
 return shields[k];
}
/* на месте бойца картинка: просим файл ещё раз и пишем, почему его нет */
let toldAt=0;
function tellWhy(b,t){
 if(Math.abs(t-toldAt)<.5)return;toldAt=t;const el=document.getElementById('why3');if(!el)return;let bad=null;
 for(const [k,f] of [['p',b.p],['e',b.e]])if(a3.models[k]?.userData.rig.card){ask3D(f.id,f.look,t);bad=bad||why(f.id,f.look)}
 if(el.hidden!==!bad)el.hidden=!bad;if(bad&&el.textContent!==bad)el.textContent=bad;
}
export function drawArena3D(b,t,skins){
 const fps=b.ended||overlayOpen?30:60;a3.drawn=due(1,fps);if(!a3.drawn)return;                 /* экраны на 120 Гц и окно поверх боя: лишних кадров не рисуем */
 const dt=a3.lastT?Math.min(.05,Math.max(0,t-a3.lastT)):0;a3.lastT=t;
 moveCamera(b,dt,t);
 const r=a3.gl&&glOn()?getRenderer():null;
 if(!r||!r.domElement.isConnected){b.gl=false;b.space.hits.length=0;return}
 for(const [slot,f,o] of [['p',b.p,b.e],['e',b.e,b.p]]){
  const key=keyOf(f,skins);
  if(a3.keys[slot]!==key){
   a3.keys[slot]=key;drop(a3.next[slot]);delete a3.next[slot];
   const q=a3.ready[slot]?.key===key?a3.ready[slot]:null;if(a3.ready[slot]&&!q)drop(a3.ready[slot]);delete a3.ready[slot];
   a3.next[slot]=q||make(f,skins);
  }
  const nx=a3.next[slot];
  if(nx?.ok){if(nx.m.userData.rig.card&&a3.models[slot]?.userData.rig.card&&a3.models[slot].userData.rig.id===f.id)drop(nx);else put(slot,nx);delete a3.next[slot]}
  else if(nx&&!a3.models[slot])put(slot,make(f,skins,true));      /* файл или шейдеры ещё в пути: на месте бойца его картинка */
  const m=a3.models[slot],h=a3.holders[slot],pv=a3.prev[slot]||(a3.prev[slot]={lx:0,lz:0,act:0});
  const c=Math.cos(f.yaw),s=-Math.sin(f.yaw),fwd=f.mvx*c+f.mvz*s,side=-f.mvx*s+f.mvz*c,speed=Math.hypot(f.mvx,f.mvz);
  /* корпус наклоняется туда, куда боец бежит */
  const kk=1-Math.exp(-dt*12);pv.lx+=(clamp(side*.055,-.34,.34)-pv.lx)*kk;pv.lz+=(clamp(-fwd*.03,-.22,.2)-pv.lz)*kk;
  const act=(f.action||0)/.24;pv.out=b.ended?(pv.out||0)+dt:0;                  /* бой кончился: вспышка удара гаснет, а не застывает */
  h.position.set(f.px+c*Math.sin(act*Math.PI)*.1,f.py,f.pz+s*Math.sin(act*Math.PI)*.1);
  h.rotation.set(f.hp>0?pv.lx:0,f.yaw,f.hp>0?pv.lz:0);
  if(m.userData.rig.card){const e=a3.cam.matrixWorld.elements;m.userData.rig.flip=c*e[0]+s*e[2]<0}
  const heavy=f===b.e&&b.telegraph>0?clamp(1-b.telegraph/(b.space.zone?.total||.82),.05,1):f.rush?.arc?.8:0;
  animateHero(m,{t:t+f.id*.5,heavy,roll:!!f.roll?.dodge,won:f.hp>0&&o.hp<=0,intro:b.time<1.15&&speed<.3&&act<=0&&!heavy,flip:false,action:act,wind:f.pre>0?f.pre:0,hit:(f.hit||0)/.24*.36*Math.max(0,1-(pv.out||0)*3),
   dead:f.hp<=0,stun:f.stun,power:f.mutated>0||(f.charged&&f.player),vel:b.hitstop>0||b.ended?0:Math.min(90,speed*32),adr:f.adr,echo:f.fx?.includes('echo'),ultFx:f.fx?.some(x=>x.startsWith('ult')),bar:f.bar>=1});
  m.rotation.y=0;
  /* искры мутаций */
  for(const [ch,cl] of [['burn',0xff7a22],['ePo',0x7dff3a],['eBl',0xf0644b]])if(f[ch]>0&&Math.random()<dt*9)burst(f.px+(Math.random()-.5)*.6,.4+Math.random()*.8,f.pz+(Math.random()-.5)*.6,c,s,1,cl);
  for(const e of f.fx||[]){const q=FX_BURST[e],u=e.startsWith('ult');if(q)burst(f.px+(u?c*.7:0),u?1.3:.9,f.pz+(u?s*.7:0),c,s,q[0],q[1])}
  if(f.fx)f.fx.length=0;
  if(act>pv.act+.4&&act>.8){swipe(f,f.player?0xbfffd0:0xffc2a0,(f.adr||0)<1)}
  pv.act=act;
  if(speed>3.4&&f.py<.1&&Math.random()<dt*26)burst(f.px,.05,f.pz,-c,-s,1,a3.place.userData.p.earth[2],true);
  const g=Math.hypot(o.px-f.px,o.pz-f.pz)||1;
  damageHero(m,Math.max(0,f.hp)/(f.max||1),a3.scene,(f.px-o.px)/g>0?1:-1);
  const sh=shieldFor(slot),hard=f.guard>0||f.inv>0||f.shield>0||f.mirror>0,on=(hard||f.bar>=1)&&f.hp>0;
  sh.visible=on;
  if(on){
   sh.position.set(f.px,.82+f.py,f.pz);sh.scale.set(.92,1.02,.92);
   sh.material.color.set(!hard?0xcdbb8a:f.mirror>0?0xe8f0f4:0x4fc6ea);
   sh.material.opacity=!hard?.07+.08*Math.min(1,f.bar/(f.max*.08)):f.player?.13:.2;      /* свой щит бледнее: он ближе к камере */
  }
 }
 for(const h of b.space.hits){const f=h.f,o=f===b.p?b.e:b.p,g=Math.hypot(f.px-o.px,f.pz-o.pz)||1,dx=(f.px-o.px)/g,dz=(f.pz-o.pz)/g;burst(f.px-dx*.4,.8+f.py,f.pz-dz*.4,dx,dz,h.heavy?24:13,h.heavy?0xffe0a0:0xffc27a)}
 b.space.hits.length=0;tellWhy(b,t);
 for(const s of b.space.shots){const k=s.t/.16;burst(s.f.px+(s.d.px-s.f.px)*k,.9+Math.sin(k*Math.PI)*.25,s.f.pz+(s.d.pz-s.f.pz)*k,0,0,1,0xffd27a)}
 for(const q of swipes){if(q.life<=0){q.m.visible=false;continue}q.life-=dt;q.m.visible=true;const k=1-q.life/.2;q.m.rotation.y=q.yaw+q.k*(k*1.5-.95);q.m.material.opacity=Math.sin(Math.min(1,k*1.1)*Math.PI)*.75}
 drawZone(b,t);
 a3.key.intensity=a3.key.userData.base+(b.flash||0)*3;a3.rimB.intensity=3.5+(b.telegraph>0?14*(.5+.5*Math.sin(t*20)):0);
 stirPlace(a3.place,t,dt);
 updateDebris(dt,0);stepSparks(dt);
 a3.blobs.forEach((m,i)=>{const f=i?b.e:b.p,k=1/(1+f.py*1.6);m.position.set(f.px,.012,f.pz);m.rotation.z=f.yaw;m.scale.set(1.9*k,1.15*k,1);m.material.opacity=.7*k});
 adapt(r,1,a3.key,fps);r.render(a3.scene,a3.cam);pin();
}

/* ---------- 2D-слой: числа, предупреждения ---------- */
export function overlay3D(c,t){
 const b=battle;if(!b||!a3.drawn)return;
 const W=a3.W,H=a3.H;c.clearRect(0,0,W,H);c.textAlign='center';
 if(!b.gl)flatView(c,b,t);
 const head=f=>spot(f.px,2.05+f.py,f.pz);                  /* враг в замахе встаёт на задние лапы: знак держим над ним */
 if(b.telegraph>0){
  const q=head(b.e),z=b.space.zone,hot=z?.locked;
  const g=c.createRadialGradient(W/2,H*.42,W*.45,W/2,H*.42,H*.62);g.addColorStop(0,'#f0644b00');g.addColorStop(1,hot?'#ffb03a55':'#f0644b55');c.fillStyle=g;c.fillRect(0,0,W,H);
  if(q.ok){
   c.save();c.translate(q.x,clamp(q.y-14,96,H*.6));c.rotate(Math.sin(t*19)*.08);const s=hot?1.18:1;c.scale(s,s);
   c.beginPath();c.moveTo(0,-24);c.lineTo(21,13);c.lineTo(-21,13);c.closePath();c.fillStyle=hot?'#7a4a00':'#5a0f1a';c.strokeStyle=hot?Y:R;c.lineWidth=2.5;c.lineJoin='round';c.fill();c.stroke();
   c.fillStyle='#fff';c.font='800 27px SofiaX,sans-serif';c.fillText('!',0,8);c.restore();
  }
 }
 if(b.perfectFlash>0){const k=b.perfectFlash,q=spot(b.p.px,.9,b.p.pz);c.save();c.globalAlpha=clamp(k,0,1)*.6;c.strokeStyle='#fff';c.lineWidth=3*k;c.beginPath();c.arc(q.x,q.y,50+(1-k)*110,0,TAU);c.stroke();c.strokeStyle=C;c.lineWidth=2*k;c.beginPath();c.arc(q.x,q.y,26+(1-k)*70,0,TAU);c.stroke();c.restore()}
 const rows=[];
 for(const a of [...b.texts].reverse()){
  const f=a.f||b.p,q=spot(f.px,1.35+f.py,f.pz);if(!q.ok)continue;
  c.globalAlpha=clamp(a.life*2,0,1);
  c.font=`800 ${Math.round(22*(a.size||1))}px SofiaX,"Arial Narrow",sans-serif`;
  const w=c.measureText(a.text).width/2+6,x=clamp(q.x+(a.ox||0)*1.6,w,W-w);
  let y=clamp(q.y-(116-a.y)*1.25,112,H-250);const hit=o=>Math.abs(o.x-x)<o.w+w&&Math.abs(o.y-y)<19;
  for(let n=0;n<6;n++){const o=rows.find(hit);if(!o)break;y=o.y-19}       /* надписи не ложатся друг на друга */
  rows.push({x,y,w});
  c.lineWidth=4;c.lineJoin='round';c.strokeStyle='#142324';c.strokeText(a.text,x,y);c.fillStyle=a.color;c.fillText(a.text,x,y);
 }
 c.globalAlpha=1;
 if(b.slow>0){c.strokeStyle='#6fb7e9';c.globalAlpha=Math.min(.5,b.slow*1.4);c.lineWidth=10;c.strokeRect(0,0,W,H);c.globalAlpha=1}
 if(b.flash>0){c.fillStyle=`rgba(255,223,211,${b.flash*.32})`;c.fillRect(0,0,W,H)}
}
/* запасной вид без WebGL (или если видеокарта отвалилась посреди боя): те же места, но плоские бойцы */
function flatView(c,b,t){
 const W=a3.W,H=a3.H,g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#a9cbd6');g.addColorStop(.24,'#e8e6c8');g.addColorStop(.25,'#8aa35a');g.addColorStop(1,'#6f8a45');c.fillStyle=g;c.fillRect(0,0,W,H);
 const path=(pts,fill,stroke)=>{c.beginPath();let n=0;for(const p of pts){const q=spot(p[0],0,p[1]);if(!q.ok)continue;n++?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y)}c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}};
 const circ=(x,z,r,n=40)=>Array.from({length:n},(_,i)=>[x+Math.cos(i*TAU/n)*r,z+Math.sin(i*TAU/n)*r]);
 path(circ(0,0,RING+.4),'#a5835a','#f2f0dc');path(circ(0,0,2),null,'#f2f0dc66');
 const z=b.space.zone;
 if(z){const cs=Math.cos(z.yaw),sn=-Math.sin(z.yaw),at=(l,s)=>[z.ox+cs*l-sn*s,z.oz+sn*l+cs*s],f=z.locked?'#ffa02c66':'#ff4a2c55',s=z.locked?'#ffe27a':'#ff8a72';
  if(z.kind==='disc')path(circ(z.x,z.z,z.r),f,s);else if(z.kind==='strip')path([at(0,-z.half),at(z.len,-z.half),at(z.len,z.half),at(0,z.half)],f,s);
  else path([[z.ox,z.oz],...Array.from({length:13},(_,i)=>{const a=-z.half+i*z.half/6;return at(Math.cos(a)*z.len,Math.sin(a)*z.len)})],f,s)}
 for(const f of [b.p,b.e].sort((a,q)=>spot(q.px,0,q.pz).d-spot(a.px,0,a.pz).d)){
  const o=spot(f.px,f.py,f.pz),k=3.4/o.d*(a3.H/640);path(circ(f.px,f.pz,.45,20),'#0008');
  const act=(f.action||0)/.24;
  fighter(c,f.id,o.x,o.y-4,.62*k,t+f.id*.5,{flip:spot(f.px+Math.cos(f.yaw),0,f.pz-Math.sin(f.yaw)).x<o.x,donor:f.donor,power:f.mutated>0,hit:(f.hit||0)/.24,action:act,dead:f.hp<=0,focus:0,wind:f.pre>0?f.pre:0,vel:0,skin:f.player?S.skin[f.id]||0:0});
  if(f.guard>0||f.inv>0||f.shield>0||f.mirror>0){c.strokeStyle=C+'99';c.lineWidth=2;c.beginPath();c.ellipse(o.x,o.y-50*k,46*k,60*k,0,0,TAU);c.stroke()}
 }
}
export const cam3D=a3;
