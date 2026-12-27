/* ============================================================
   Объёмный бой: большое поле (его собирает field3d.js), камера за плечом
   игрока, опасные зоны на земле, следы ударов.
   Где стоят бойцы, решает js/battle/space.js, здесь только картинка.
   Поверх WebGL лежит 2D-холст: на нём числа урона и предупреждения.
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';
import { fighter } from '../art/animals.js';
import { makeCanvas } from '../art/capsule.js';
import { S } from '../core/save.js';
import { clamp } from '../core/utils.js';
import { C, G, R, Y } from '../data/colors.js';
import { rect } from '../core/shape.js';
import { wrapAng, yawOf } from '../battle/space.js';
import { RING, field, poolAt } from '../battle/field.js';
import { battle } from '../ui/state.js';
import { league } from '../game/rules.js';
import { keepMoves } from './moves.js';
import { HOLE, SUN, buildField, chalkGeo, drapeZone, dropField, FIND_COLOR, groundAt, lightField, slope, stirField, zoneMesh } from './field3d.js';
import { overlayOpen } from '../ui/dom.js';
import { animateHero, assetKey, buildHero, clearDebris, damageHero, disposeHero, updateDebris } from './models.js';
import { due, settle } from './quality.js';
import { dancing, stage, stageCam } from '../battle/voice.js';
import { ask3D, why } from './why.js';
import { FX_BURST, adapt, footShadow, getRenderer, glOn, onGL, pin, readyHero, rehearse, sizeTo, use3D, useEnv } from './scenes.js';

const TAU=Math.PI*2,SIZE=.88;
/* два кадра одной камеры: стоя и лёжа. tilt — насколько она сбоку от линии боя, чтобы свой герой не закрывал врага (вплотную и издалека);
   dist и up — как далеко и высоко (вплотную + прибавка издалека); left, right, top, low — где на экране должны помещаться оба бойца;
   side — сдвиг картинки влево, чтобы бойцы не заходили под кнопки правой руки */
const TALL={fov:50,shift:.085,tilt:[.66,.13],dist:[5,3.4],up:[3.55,3.7],left:.62,right:.62,top:.66,low:.44,side:0},
 WIDE={fov:40,shift:-.045,tilt:[.8,.36],dist:[6.3,3.2],up:[3.9,3.3],left:.74,right:.34,top:.6,low:.72,side:.085},SQUARE={...TALL,fov:42,shift:.05};
const a3={scene:null,cam:new THREE.PerspectiveCamera(50,.6,.15,90),holders:{},models:{},keys:{},next:{},prev:{},ready:{},drawn:true,W:360,H:640,yaw:0,look:new THREE.Vector3(),init:false,cine:0,end:0};
const BLOB_E=new THREE.Euler(),v1=new THREE.Vector3(),v2=new THREE.Vector3(),m4=new THREE.Matrix4(),qq=new THREE.Quaternion(),vs=new THREE.Vector3(),col=new THREE.Color();

/* ---------- поле ----------
   Вокруг бойцов место текущей лиги: ферма, лес, каньон и так далее; раскладка берётся из боя */
function setPlace(F=battle?.space?.F||a3.want||field(battle?.rank??league(),0)){
 a3.F=F;if(a3.place?.userData.key===F.key)return;
 if(a3.line){a3.scene.remove(a3.line);a3.line.geometry.dispose()}
 dropField(a3.place);a3.place=buildField(F);a3.F=F;a3.scene.add(a3.place);lightField(a3.scene,a3.place,a3.key,a3.sky);
 a3.line=new THREE.Mesh(chalkGeo(F),a3.lineMat||(a3.lineMat=chalkMat()));a3.scene.add(a3.line);
}
const gy=(x,z)=>groundAt(a3.F,x,z);
/* граница круга: полоса мела на земле */
function chalkMat(){
 const c=document.createElement('canvas');c.width=512;c.height=32;const x=c.getContext('2d');let sd=9;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
 x.fillStyle='#fff';x.fillRect(0,7,512,18);x.globalCompositeOperation='destination-out';for(let i=0;i<150;i++){x.globalAlpha=.12+rnd()*.3;x.beginPath();x.ellipse(rnd()*512,6+rnd()*20,4+rnd()*16,1.5+rnd()*3.5,0,0,TAU);x.fill()}
 const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;
 return new THREE.MeshBasicMaterial({map:t,color:0xf6f3e6,transparent:true,opacity:.62,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
}
/* Арена собирается по шагам: в спокойной капсуле — понемногу между кадрами (prepareArena), а если бой начался раньше — сразу целиком */
let plan=null;
function build(){if(!plan)plan=steps();while(!plan.next().done);plan=null}
function* steps(){
 const s=new THREE.Scene();
 s.add(a3.sky=new THREE.HemisphereLight(0xdfeaf1,0x6f6545,1));
 const key=a3.key=new THREE.DirectionalLight(0xfff7ee,2.35);key.position.set(2.5,7,3.5);
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);
 Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.5,far:30});key.shadow.bias=-.0005;key.shadow.normalBias=.018;key.shadow.radius=2.5;
 s.add(key,key.target);
 /* мягкий свет от камеры: солнце стоит на месте, а бойца видно с любой стороны */
 a3.fill=new THREE.DirectionalLight(0xfff4e2,.85);s.add(a3.fill,a3.fill.target);
 /* тёплые огни позади бойцов ходят вместе с камерой: обводят силуэт, а шкура остаётся в своём цвете */
 a3.rimA=new THREE.PointLight(0xfff0d0,4,7,1.6);a3.rimB=new THREE.PointLight(0xffd9b0,3.5,7,1.6);s.add(a3.rimA,a3.rimB);
 a3.scene=s;setPlace();a3.scene=null;yield;
 a3.blobs=[footShadow(1.15),footShadow(1.15)];for(const m of a3.blobs){m.position.y=.012;s.add(m)}
 yield;
 useEnv(s);s.environmentIntensity=.8;yield;
 a3.zone=zoneMesh();s.add(a3.zone);buildSwipes(s);buildSparks(s);
 a3.scene=s;drawWaves(0);
}

/* ---------- опасная зона: красная ещё следит за игроком, жёлтая замерла, пора уходить ---------- */
function drawZone(b,t){
 const z=b.space.zone;if(!z){a3.zone.visible=false;return}
 drapeZone(a3.zone,a3.F,z,z.fire?1:clamp(1-b.telegraph/z.total,0,1),z.locked||z.fire,t);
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
 q.m.position.set(f.px,.8+f.py+gy(f.px,f.pz),f.pz);
 q.m.rotation.order='YXZ';q.m.rotation.set(k*.5,f.yaw,0);q.yaw=f.yaw;
 q.m.scale.set(big?1.3:1,1,(big?1.3:1)*k);        /* отрицательный масштаб — взмах в другую сторону */
}
/* ---------- искры, пыль и снаряды одним набором ---------- */
const NS=150,sparks=[];let sparkMesh=null,sparkN=0;
function buildSparks(s){
 sparkMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,depthWrite:false,toneMapped:false}),NS);
 sparkMesh.frustumCulled=false;sparkMesh.renderOrder=3;
 for(let i=0;i<NS;i++){sparks.push({life:0});sparkMesh.setMatrixAt(i,m4.makeScale(0,0,0));sparkMesh.setColorAt(i,col.set(0xffffff))}
 s.add(sparkMesh);
}
function burst(x,y,z,dx,dz,n,color,dust=false){
 for(let k=0;k<n;k++){
  const i=sparkN++%NS,d=sparks[i],a=(Math.random()-.5)*(dust?5:1.7),c=Math.cos(a),s=Math.sin(a),sp=dust?.5+Math.random()*.9:1.8+Math.random()*2.8;
  d.x=x;d.y=y+gy(x,z);d.z=z;d.g=gy(x,z);d.vx=(dx*c-dz*s)*sp;d.vz=(dx*s+dz*c)*sp;d.vy=dust?.25+Math.random()*.5:Math.random()*3;
  d.life=d.max=dust?.55:.34+Math.random()*.2;d.size=dust?.016+Math.random()*.022:.018+Math.random()*.022;d.dust=dust;
  sparkMesh.setColorAt(i,col.set(color));
 }
 sparkMesh.instanceColor.needsUpdate=true;
}
function stepSparks(dt){
 for(let i=0;i<NS;i++){
  const d=sparks[i];if(d.life<=0){if(!d.off){d.off=true;sparkMesh.setMatrixAt(i,m4.makeScale(0,0,0))}continue}
  d.off=false;d.life-=dt;d.vy-=(d.dust?1.2:9)*dt;d.x+=d.vx*dt;d.y=Math.max(d.g+.02,d.y+d.vy*dt);d.z+=d.vz*dt;if(d.dust){d.vx*=.94;d.vz*=.94}
  const k=Math.max(0,d.life/d.max);sparkMesh.setMatrixAt(i,m4.compose(v1.set(d.x,d.y,d.z),qq.identity(),vs.setScalar(d.dust?d.size*(1.8-k):d.size*(.4+k))));
 }
 sparkMesh.instanceMatrix.needsUpdate=true;
}

/* ---------- монтаж ---------- */
let ro=null;
export function mountArena3D(wrap,overlay){
 const place=()=>{
  const r=rect(wrap),w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height)),wide=w>=h*1.2;
  /* 2D-слой: стоя ширина 360 единиц, лёжа высота 390, чтобы надписи были одного размера с кнопками */
  /* веер кнопок справа занимает около 285 точек: чем уже экран, тем левее держим бойцов */
  if(wide){WIDE.side=clamp(72/w,.05,.13);WIDE.right=clamp(1-2*(h>=620?330:285)/w,0,.6)}
  a3.view=wide?WIDE:w/h<.8?TALL:SQUARE;a3.W=wide?Math.round(390*w/h):360;a3.H=wide?390:Math.round(360*h/w);a3.top=wide?98:112;a3.low=a3.H-(wide?64:250);
  if(battle)battle.ctx=makeCanvas(overlay,a3.W,a3.H);
  frameCam(w,h);a3.cw=w;a3.ch=h;
  if(a3.gl)sizeTo(getRenderer().domElement,w,h);
 };
 Object.assign(a3,{gl:false,init:false,zoom:1,prev:{},cine:0,end:0,lastT:0,F:battle?.space?.F||a3.F});
 const r=use3D()?getRenderer():null;
 if(r){
  if(!a3.scene)build();
  setPlace();a3.gl=true;clearDebris(a3.scene);freeHeroes(true);a3.waves.length=0;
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
const skinFor=(f,skins)=>f.player?skins[f.id]||0:f.tint||0;
const keyOf=(f,skins)=>f.id+'|'+f.donor+'|'+skinFor(f,skins)+'|'+(f.lvl||0)+'|'+(f.star||0)+'|'+(f.mut||0)+'|'+(f.look||'')+'|'+assetKey(f.id,f.look);
function make(f,skins,card=false){
 const h=new THREE.Group(),m=buildHero(f.id,{skin:skinFor(f,skins),donor:f.donor,lvl:f.lvl||0,star:f.star||0,mut:f.mut||0,look:f.look||'',card});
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
export async function prepareArena(p,e,skins,free,seed=0){
 if(preparing||!glOn()||battle)return;preparing=true;a3.want=field(league(),seed);
 try{
  while(!a3.scene){if(!free())return;if(!plan)plan=steps();if(plan.next().done)plan=null;await breath()}
  if(a3.place.userData.key!==a3.want.key){setPlace();a3.warm=a3.tried=false;await breath()}
  if(!a3.warm){a3.warm=true;await readyHero(a3.scene,a3.scene,a3.cam);a3.scene.userData.gone=false}
  for(const [slot,f] of [['p',p],['e',e]]){
   const key=keyOf(f,skins),q=a3.ready[slot];if(q?.key===key)continue;
   if(!free()||battle)return;
   if(q){drop(q);delete a3.ready[slot]}
   const n=make(f,skins);n.key=key;a3.ready[slot]=n;while(!n.ok&&!battle)await breath();
  }
  if(!battle&&free()&&!a3.tried){
   a3.tried=true;const hs=Object.values(a3.ready).map(q=>q.h);for(const h of hs)h.visible=true;
   a3.cam.position.set(9,6,9);a3.cam.lookAt(0,.6,0);rehearse(a3.scene,a3.cam,a3.key,1);for(const h of hs)h.visible=false;
  }
 }catch{}finally{preparing=false}
}
/* стоя кнопки закрывают низ экрана, поэтому бойцов держим выше середины; лёжа итог боя стоит справа, и победитель уходит влево */
function frameCam(w,h,side=(a3.view||TALL).side){
 const c=a3.cam,v=a3.view||TALL;c.aspect=w/h;c.fov=v.fov;a3.side=side;
 c.setViewOffset(w,h,Math.round(w*side),Math.round(h*v.shift),w,h);
 c.updateProjectionMatrix();
}

/* ---------- камера ----------
   Вплотную стоит низко и сбоку, видно каждое перо. Чем дальше враг, тем выше и дальше камера: в кадре оба бойца и дорога
   между ними. Направление на врага меняется плавно, поэтому стик не «едет» под пальцем */
function moveCamera(b,dt,t){
 const c=a3.cam,p=b.p,e=b.e,gx=e.px-p.px,gz=e.pz-p.pz,l=Math.hypot(gx,gz)||1,want=yawOf(gx/l,gz/l);
 if(!a3.init){a3.init=true;a3.yaw=want;a3.px=p.px;a3.pz=p.pz;a3.ex=e.px;a3.ez=e.pz;a3.sep=l;a3.zoom=1;a3.py=gy(p.px,p.pz);a3.start=t}
 const k=x=>1-Math.exp(-dt*x);
 /* камера доворачивается за врагом, но не быстрее 2.6 рад/с: иначе «вверх» на стике уезжал бы из-под пальца */
 a3.yaw+=clamp(wrapAng(want-a3.yaw)*k(l<1.2?3:l>5?4:6),-2.6*dt,2.6*dt);a3.sep+=(l-a3.sep)*k(3.2);
 a3.px+=(p.px-a3.px)*k(9);a3.pz+=(p.pz-a3.pz)*k(9);a3.ex+=(e.px-a3.ex)*k(6);a3.ez+=(e.pz-a3.ez)*k(6);a3.py+=(gy(p.px,p.pz)-a3.py)*k(4);
 if(b.space.ult){b.space.ult=0;a3.cine=1.05}
 a3.cine=Math.max(0,a3.cine-dt);
 const over=b.ended||b.p.hp<=0||b.e.hp<=0;a3.end=over?Math.min(1,a3.end+dt*1.3):0;
 /* первый миг боя: поле видно сверху, потом камера опускается к герою; ульта и конец боя: облёт сбоку */
 const intro=clamp(1-(t-a3.start)/1.5,0,1)**2,cine=Math.max(Math.sin(clamp(a3.cine/1.05,0,1)*Math.PI),a3.end),far=clamp((a3.sep-2.2)/6.5,0,1);
 const V=a3.view,ang=a3.yaw+(V.tilt[0]+(V.tilt[1]-V.tilt[0])*Math.min(1,far*1.7))+cine*(.7+(a3.end?a3.end*.25*Math.sin(t*.5):0))+intro*.5;
 const fx=Math.cos(ang),fz=-Math.sin(ang),sx=-fz,sz=fx;
 const z=a3.zoom,dist=(V.dist[0]+far*V.dist[1]+intro*4.5)*z-cine*(.9+far),up=(V.up[0]+far*V.up[1]+intro*6)*z-cine*(1.7+far);
 if(V===WIDE&&Math.abs(V.side+a3.end*.1-a3.side)>.002)frameCam(a3.cw,a3.ch,V.side+a3.end*.1);
 const m=.5-.14*far,win=a3.end&&(e.hp<=0?p:e),bx=win?a3.px+(win.px-a3.px)*a3.end:a3.px+(a3.ex-a3.px)*m*.35,bz=win?a3.pz+(win.pz-a3.pz)*a3.end:a3.pz+(a3.ez-a3.pz)*m*.35;
 c.position.set(bx-fx*dist,0,bz-fz*dist);
 c.position.y=Math.max(a3.py+up,gy(c.position.x,c.position.z)+1.3);
 v1.set(a3.px+(a3.ex-a3.px)*m,a3.py+.72-far*.3,a3.pz+(a3.ez-a3.pz)*m);
 if(win)v1.lerp(v2.set(win.px,gy(win.px,win.pz)+.85,win.pz),a3.end);
 if(b.shake){c.position.x+=(Math.random()-.5)*b.shake*.012;c.position.y+=(Math.random()-.5)*b.shake*.012}
 c.lookAt(v1);c.updateMatrixWorld();
 /* оба бойца должны помещаться между полосой сверху и кнопками снизу: иначе камера отъезжает */
 let out=0;for(const f of [p,e]){const y=gy(f.px,f.pz);v2.set(f.px,y+.8,f.pz).project(c);out=Math.max(out,v2.x/V.right,-v2.x/V.left);v2.set(f.px,y+1.9,f.pz).project(c);out=Math.max(out,v2.y/V.top);v2.set(f.px,y,f.pz).project(c);out=Math.max(out,-v2.y/V.low)}
 a3.zoom+=(clamp(z*(.4+.6*out),1,1.6)-z)*k(out>1.08?4:1.3);
 b.space.cam=ang;                                     /* «вверх» на стике — вглубь экрана */
 if(a3.gl){
  a3.rimA.position.set(a3.px+fx*1.5-sx*2.4,a3.py+1.9,a3.pz+fz*1.5-sz*2.4);
  a3.rimB.position.set(a3.ex+fx*2+sx*1.8,gy(e.px,e.pz)+1.9,a3.ez+fz*2+sz*1.8);
  a3.fill.target.position.set(a3.px,a3.py,a3.pz);a3.fill.position.set(a3.px-fx*3+sx*1.6,a3.py+3.2,a3.pz-fz*3+sz*1.6);
  /* солнце стоит на месте; карта тени растёт, когда бойцы далеко друг от друга */
  const s=Math.ceil(clamp(l/2+2.4,4,7.5)*2)/2,q=a3.key.shadow.camera,cx=(p.px+e.px)/2,cz=(p.pz+e.pz)/2,far2=l>10.2,tx=far2?p.px:cx,tz=far2?p.pz:cz;
  if(q.right!==s){q.left=q.bottom=-s;q.right=q.top=s;q.updateProjectionMatrix()}
  a3.key.target.position.set(tx,a3.py,tz);a3.key.position.set(tx+SUN.x*13,a3.py+SUN.y*13,tz+SUN.z*13);
 }
}
/* окошки в препятствиях: место обоих бойцов на экране */
function openHoles(b,r){
 const s=r.getPixelRatio(),W=a3.cw*s,H=a3.ch*s;
 [b.p,b.e].forEach((f,i)=>{
  const u=HOLE.uHole.value[i],y=gy(f.px,f.pz)+f.py;v2.set(f.px,y+.85,f.pz);const z=v2.distanceTo(a3.cam.position);v1.copy(v2).applyMatrix4(a3.cam.matrixWorldInverse);v2.project(a3.cam);
  const k=H/(2*Math.tan(a3.cam.fov*Math.PI/360))/z;u.set((v2.x*.5+.5)*W,(v2.y*.5+.5)*H,-v1.z-(i?1.1:.75),Math.max(1,k*(i?1.05:1.5)));
 });
}
/* точка арены → место на 2D-холсте; z — глубина, по ней размер запасной картинки */
function spot(x,y,z){v2.set(x,y+gy(x,z),z);const d=v2.distanceTo(a3.cam.position);v2.project(a3.cam);return {x:(v2.x*.5+.5)*a3.W,y:(-v2.y*.5+.5)*a3.H,d,ok:v2.z<1}}

/* палец ткнул в экран: какая это точка поля; рядом с врагом — сам враг */
export function pointAt(px,py){
 const b=battle;if(!b?.space||!a3.F)return null;
 const box=document.getElementById('arena'),el=box&&rect(box);if(!el?.width)return null;
 const x=(px-el.left)/el.width*a3.W,y=(py-el.top)/el.height*a3.H,q=spot(b.e.px,.85+b.e.py,b.e.pz),k=a3.H/(2*Math.tan(a3.cam.fov*Math.PI/360))/q.d;
 if(q.ok&&Math.abs(x-q.x)<Math.max(26,.75*k)&&Math.abs(y-q.y)<Math.max(34,1.15*k))return{foe:true};
 v1.set(x/a3.W*2-1,1-y/a3.H*2,.5).unproject(a3.cam).sub(a3.cam.position).normalize();
 const o=a3.cam.position;let was=0;
 for(let l=.5;l<40;l+=.35){const X=o.x+v1.x*l,Y=o.y+v1.y*l,Z=o.z+v1.z*l;if(Y<=gy(X,Z)){const m=(was+l)/2;return{x:o.x+v1.x*m,z:o.z+v1.z*m}}was=l}
 return null;
}

/* ---------- кадр ---------- */
/* ударная волна: рёв, удар о камень, взрыв ящика */
a3.waves=[];
function wave(x,z,color,r=2.6,life=.45){a3.waves.push({x,z,r,life,max:life,color})}
function drawWaves(dt){
 if(!a3.waveM){const g=new THREE.RingGeometry(.86,1,44).rotateX(-Math.PI/2);a3.waveM=Array.from({length:4},()=>{const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-9}));m.renderOrder=2;a3.scene.add(m);return m})}
 a3.waves=a3.waves.filter(w=>(w.life-=dt)>0).slice(-4);
 a3.waveM.forEach((m,i)=>{const w=a3.waves[i];m.visible=!!w;if(!w)return;const k=1-w.life/w.max;m.position.set(w.x,gy(w.x,w.z)+.1,w.z);m.quaternion.setFromUnitVectors(UPV,slope(a3.F,w.x,w.z,v1));m.scale.setScalar(.3+w.r*(1-(1-k)**2));m.material.color.set(w.color);m.material.opacity=(1-k)*.85});
}
const UPV=new THREE.Vector3(0,1,0);
/* что случилось на поле: искры, щепки, волны */
function drawEvents(sp){
 const E=a3.place.userData.p.earth[2];
 for(const q of sp.fx){
  const {k,x,z}=q,dir=Math.random()*TAU,c=Math.cos(dir),s=Math.sin(dir);
  if(k==='crate'){for(let i=0;i<3;i++)burst(x,.3+i*.15,z,Math.cos(dir+i*2),Math.sin(dir+i*2),6,i%2?0xc89a64:0x8d6038);burst(x,.1,z,c,s,6,E,true)}
  else if(k==='shard'){burst(x,.5,z,c,s,8,E);burst(x,.5,z,-c,-s,6,0xe9e4d4)}
  else if(k==='slam'){wave(x,z,0xffe27a,2,.35);burst(x,.8,z,c,s,14,0xffe0a0);burst(x,.1,z,-c,-s,10,E,true)}
  else if(k==='roar'){wave(x,z,0xfff0d0,4.2,.5);wave(x,z,0xffc27a,3,.62);burst(x,.1,z,c,s,14,E,true);burst(x,.1,z,-c,-s,14,E,true)}
  else if(k==='rocks'){wave(x,z,0xffe0b0,1.9,.35);for(let i=0;i<3;i++)burst(x,.2,z,Math.cos(dir+i*2),Math.sin(dir+i*2),7,E);burst(x,.1,z,c,s,10,E,true)}
  else if(k==='gas'){wave(x,z,0xc9e86a,1.7,.6);for(let i=0;i<4;i++)burst(x+(Math.random()-.5),.1+i*.3,z+(Math.random()-.5),c,s,6,i%2?0xb8dc5a:0x8fae42,true)}
  else if(k==='take'){wave(x,z,FIND_COLOR[q.kind],1.7,.4);burst(x,.8,z,c,s,10,FIND_COLOR[q.kind]);burst(x,.8,z,-c,-s,10,FIND_COLOR[q.kind])}
  else if(k==='drop')wave(x,z,FIND_COLOR[q.kind],1.3,.4);
  else if(k==='hot'){burst(x,.1,z,c,s,8,0xff8a2a);burst(x,.1,z,-c,-s,8,0xffd25a)}
  else if(k==='boing'){wave(x,z,0xffffff,1.6,.3);burst(x,.1,z,c,s,8,E,true)}
  else if(k==='back')burst(x,.1,z,c,s,6,E,true);
 }
 sp.fx.length=0;
}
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
 const fps=b.ended&&!dancing()||overlayOpen?30:60;a3.drawn=due(1,fps);if(!a3.drawn)return;                 /* экраны на 120 Гц и окно поверх боя: лишних кадров не рисуем */
 const dt=a3.lastT?Math.min(.05,Math.max(0,t-a3.lastT)):0;a3.lastT=t;
 moveCamera(b,dt,t);stageCam(a3,dt);
 const r=a3.gl&&glOn()?getRenderer():null;
 if(!r||!r.domElement.isConnected){b.gl=false;b.space.hits.length=0;b.space.fx.length=0;return}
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
  /* стоит на рельефе и чуть наклоняется вдоль склона */
  const base=gy(f.px,f.pz);if(pv.h===undefined)pv.h=base;pv.h+=(base-pv.h)*(1-Math.exp(-dt*18));slope(a3.F,f.px,f.pz,v1);const up=Math.atan2(v1.x*c+v1.z*s,v1.y),ls=Math.atan2(-v1.x*s+v1.z*c,v1.y);pv.sz=(pv.sz||0)+(clamp(-up,-.4,.4)*.75-(pv.sz||0))*kk;pv.sx=(pv.sx||0)+(clamp(ls,-.4,.4)*.75-(pv.sx||0))*kk;
  h.position.set(f.px+c*Math.sin(act*Math.PI)*.1,pv.h+f.py,f.pz+s*Math.sin(act*Math.PI)*.1);
  h.rotation.set((f.hp>0?pv.lx:0)+pv.sx,f.yaw,(f.hp>0?pv.lz:0)+pv.sz);
  if(m.userData.rig.card){const e=a3.cam.matrixWorld.elements;m.userData.rig.flip=c*e[0]+s*e[2]<0}
  const heavy=f===b.e&&b.telegraph>0?clamp(1-b.telegraph/(b.space.zone?.total||.82),.05,1):f.rush?.arc||f.roll?.arc?.8:0;
  animateHero(m,{t:t+f.id*.5,heavy,roll:!!f.roll?.dodge,won:f.hp>0&&o.hp<=0,intro:b.time<1.15&&speed<.3&&act<=0&&!heavy,flip:false,action:act,wind:f.pre>0?f.pre:0,hit:(f.hit||0)/.24*.36*Math.max(0,1-(pv.out||0)*3),
   dead:f.hp<=0,stun:f.stun,power:f.mutated>0||f.might>0||(f.charged&&f.player),vel:b.hitstop>0||b.ended?0:Math.min(90,speed*32),adr:f.adr,spur:f.spur>0,echo:f.fx?.includes('echo'),ultFx:f.fx?.some(x=>x.startsWith('ult')),bar:f.bar>=1,ground:gy,slip:f.py<.1&&poolAt(a3.F,f.px,f.pz)==='ice',...stage(f)});
  m.rotation.y=0;
  /* искры мутаций */
  for(const [ch,cl] of [['burn',0xff7a22],['ePo',0x7dff3a],['eBl',0xf0644b]])if(f[ch]>0&&Math.random()<dt*9)burst(f.px+(Math.random()-.5)*.6,.4+Math.random()*.8,f.pz+(Math.random()-.5)*.6,c,s,1,cl);
  for(const e of f.fx||[]){const q=FX_BURST[e],u=e.startsWith('ult');if(q)burst(f.px+(u?c*.7:0),u?1.3:.9,f.pz+(u?s*.7:0),c,s,q[0],q[1])}
  if(f.fx)f.fx.length=0;
  if(act>pv.act+.4&&act>.8){swipe(f,f.player?0xbfffd0:0xffc2a0,(f.adr||0)<1)}
  pv.act=act;
  if(speed>3.4&&f.py<.1&&Math.random()<dt*26)burst(f.px,.05,f.pz,-c,-s,1,a3.place.userData.p.earth[2],true);
  if(f.might>0&&Math.random()<dt*14)burst(f.px+(Math.random()-.5)*.7,.3+Math.random(),f.pz+(Math.random()-.5)*.7,0,0,1,0xffb45a);
  const g=Math.hypot(o.px-f.px,o.pz-f.pz)||1;
  damageHero(m,Math.max(0,f.hp)/(f.max||1),a3.scene,(f.px-o.px)/g>0?1:-1);
  const sh=shieldFor(slot),hard=f.guard>0||f.inv>0||f.shield>0||f.mirror>0,on=(hard||f.bar>=1)&&f.hp>0;
  sh.visible=on;
  if(on){
   sh.position.set(f.px,.82+f.py+pv.h,f.pz);sh.scale.set(.92,1.02,.92);
   sh.material.color.set(!hard?0xcdbb8a:f.mirror>0?0xe8f0f4:0x4fc6ea);
   sh.material.opacity=!hard?.07+.08*Math.min(1,f.bar/(f.max*.08)):f.player?.13:.2;      /* свой щит бледнее: он ближе к камере */
  }
 }
 for(const h of b.space.hits){const f=h.f,o=f===b.p?b.e:b.p,g=Math.hypot(f.px-o.px,f.pz-o.pz)||1,dx=(f.px-o.px)/g,dz=(f.pz-o.pz)/g;burst(f.px-dx*.4,.8+f.py,f.pz-dz*.4,dx,dz,h.heavy?24:13,h.heavy?0xffe0a0:0xffc27a)}
 b.space.hits.length=0;tellWhy(b,t);
 for(const s of b.space.shots){const k=s.t/.16;burst(s.f.px+(s.d.px-s.f.px)*k,.9+Math.sin(k*Math.PI)*.25,s.f.pz+(s.d.pz-s.f.pz)*k,0,0,1,0xffd27a)}
 for(const q of swipes){if(q.life<=0){q.m.visible=false;continue}q.life-=dt;q.m.visible=true;const k=1-q.life/.2;q.m.rotation.y=q.yaw+q.k*(k*1.5-.95);q.m.material.opacity=Math.sin(Math.min(1,k*1.1)*Math.PI)*.75}
 for(const q of b.space.fly)if(Math.random()<dt*40)burst(q.x,.7,q.z,-q.ux,-q.uz,1,a3.place.userData.p.earth[2],true);
 drawZone(b,t);drawEvents(b.space);drawWaves(dt);stirField(a3.place,b.space,b.p,t,b.hitstop>0?0:dt);
 a3.key.intensity=a3.key.userData.base+(b.flash||0)*3;a3.rimB.intensity=3.5+(b.telegraph>0?14*(.5+.5*Math.sin(t*20)):0);
 updateDebris(dt,gy);stepSparks(dt);
 a3.blobs.forEach((m,i)=>{const f=i?b.e:b.p,k=1/(1+f.py*1.6);m.position.set(f.px,gy(f.px,f.pz)+.03,f.pz);m.quaternion.setFromUnitVectors(UPV,slope(a3.F,f.px,f.pz,v1)).multiply(qq.setFromEuler(BLOB_E.set(-Math.PI/2,0,f.yaw)));m.scale.set(1.9*k,1.15*k,1);m.material.opacity=.7*k});
 adapt(r,1,a3.key,fps);openHoles(b,r);r.render(a3.scene,a3.cam);pin();
}

/* ---------- 2D-слой: числа, предупреждения ---------- */
export function overlay3D(c,t){
 const b=battle;if(!b||!a3.drawn)return;
 const W=a3.W,H=a3.H;c.clearRect(0,0,W,H);c.textAlign='center';
 if(!b.gl)flatView(c,b,t);
 const rows=[];                                              /* занятые места: надписи и знаки не ложатся друг на друга */
 const head=f=>spot(f.px,2.05+f.py,f.pz);                  /* враг в замахе встаёт на задние лапы: знак держим над ним */
 if(b.telegraph>0&&!b.ended){
  const q=head(b.e),z=b.space.zone,hot=z?.locked;
  /* свечение только по краям экрана, какой бы формы он ни был: сами бойцы не перекрашиваются */
  const g=c.createRadialGradient(0,0,.98,0,0,1.42);g.addColorStop(0,hot?'#ffb03a00':'#f0644b00');g.addColorStop(1,hot?'#ffb03a90':'#f0644b90');c.save();c.translate(W/2,H/2);c.scale(W/2,H/2);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  if(q.ok){
   const s=hot?1.18:1,y=clamp(q.y-14,a3.top-16,H*.6);rows.push({x:q.x,y:y+14*s,w:22*s,h:40*s});
   c.save();c.translate(q.x,y);c.rotate(Math.sin(t*19)*.08);c.scale(s,s);
   c.beginPath();c.moveTo(0,-24);c.lineTo(21,13);c.lineTo(-21,13);c.closePath();c.fillStyle=hot?'#7a4a00':'#5a0f1a';c.strokeStyle=hot?Y:R;c.lineWidth=2.5;c.lineJoin='round';c.fill();c.stroke();
   c.fillStyle='#fff';c.font='800 27px SofiaX,sans-serif';c.fillText('!',0,8);c.restore();
  }
 }
 if(b.perfectFlash>0){const k=b.perfectFlash,q=spot(b.p.px,.9,b.p.pz);c.save();c.globalAlpha=clamp(k,0,1)*.6;c.strokeStyle='#fff';c.lineWidth=3*k;c.beginPath();c.arc(q.x,q.y,50+(1-k)*110,0,TAU);c.stroke();c.strokeStyle=C;c.lineWidth=2*k;c.beginPath();c.arc(q.x,q.y,26+(1-k)*70,0,TAU);c.stroke();c.restore()}
 goalMark(c,b,t);if(!b.ended)edgeMarks(c,b,t);
 for(const a of [...b.texts].reverse()){
  const f=a.f||b.p,q=spot(f.px,1.35+f.py,f.pz);if(!q.ok)continue;
  c.globalAlpha=clamp(a.life*2,0,1);
  const h=Math.round(22*(a.size||1));c.font=`800 ${h}px SofiaX,"Arial Narrow",sans-serif`;
  const w=c.measureText(a.text).width/2+6,x=clamp(q.x+(a.ox||0)*1.6,w,W-w);
  let y=clamp(q.y-(116-a.y)*1.25,a3.top+(h-22)*.7,a3.low);const hit=o=>Math.abs(o.x-x)<o.w+w&&y>o.y-o.h*.78-3&&y-h*.78-3<o.y;
  let o;for(let n=0;n<8&&(o=rows.find(hit));n++)y=o.y-o.h*.78-4;            /* новая надпись на своём месте, старые выше */
  if(y<a3.top-8)continue;rows.push({x,y,w,h});
  c.lineWidth=4;c.lineJoin='round';c.strokeStyle='#142324';c.strokeText(a.text,x,y);c.fillStyle=a.color;c.fillText(a.text,x,y);
 }
 c.globalAlpha=1;
 if(b.slow>0){c.strokeStyle='#6fb7e9';c.globalAlpha=Math.min(.5,b.slow*1.4);c.lineWidth=10;c.strokeRect(0,0,W,H);c.globalAlpha=1}
 if(b.flash>0){c.fillStyle=`rgba(255,223,211,${b.flash*.32})`;c.fillRect(0,0,W,H)}
}
/* куда ткнул палец: кольцо на земле */
function goalMark(c,b,t){
 const g=b.space.goal;if(!g)return;const q=spot(g.x,.03,g.z);if(!q.ok)return;const k=a3.H/(2*Math.tan(a3.cam.fov*Math.PI/360))/q.d,r=k*(.34+.06*Math.sin(t*9));
 c.save();c.globalAlpha=.9;c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.ellipse(q.x,q.y,r,r*.5,0,0,TAU);c.stroke();c.fillStyle='#fff';c.beginPath();c.ellipse(q.x,q.y,3,2,0,0,TAU);c.fill();c.restore();
}
/* находка или враг за краем экрана: метка на краю со стрелкой в его сторону */
const MARK={heal:['#5fe08a','M-2 -7h4v5h5v4h-5v5h-4v-5h-5v-4h5z'],ult:['#ffd84a','M2 -8l-7 9h4l-1 7 7-9h-4z'],might:['#ff9a4a','M0 -8l7 8h-4v7h-6v-7h-4z'],foe:['#ff6a55','M-1.6 -7h3.2l-.6 8h-2zM-1.6 3h3.2v3.2h-3.2z']};
const SIGN={};
function edgeMarks(c,b,t){
 const W=a3.W,H=a3.H,top=a3.top+6,low=a3.low,cx=W/2,cy=(top+low)/2;
 const mark=(x,y,z,kind,small)=>{
  const q=spot(x,y,z);v1.set(x,y+gy(x,z),z).applyMatrix4(a3.cam.matrixWorldInverse);const back=v1.z>-.2;
  if(!back&&q.x>10&&q.x<W-10&&q.y>a3.top-24&&q.y<H-(a3.view===WIDE?24:60))return;
  let dx=back?v1.x:q.x-cx,dy=back?Math.abs(v1.z)+2:q.y-cy;const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
  const k=Math.min((W/2-24)/Math.max(1e-3,Math.abs(dx)),(dy>0?low-cy:cy-top)/Math.max(1e-3,Math.abs(dy))),X=cx+dx*k,Y=cy+dy*k,[color,d]=MARK[kind],s=small?.8:1+.06*Math.sin(t*6);
  c.save();c.translate(X,Y);c.scale(s,s);c.save();c.rotate(Math.atan2(dy,dx));c.beginPath();c.moveTo(21,0);c.lineTo(13,-7);c.lineTo(13,7);c.closePath();c.fillStyle=color;c.fill();c.restore();
  c.beginPath();c.arc(0,0,14,0,TAU);c.fillStyle='#142324d8';c.fill();c.strokeStyle=color;c.lineWidth=2;c.stroke();c.fillStyle=color;c.fill(SIGN[kind]||(SIGN[kind]=new Path2D(d)));c.restore();
 };
 for(const i of b.space.items)if(!i.small)mark(i.x,.7,i.z,i.kind);
 if(b.e.hp>0&&b.time>1.5)mark(b.e.px,1,b.e.pz,'foe');
}
/* запасной вид без WebGL (или если видеокарта отвалилась посреди боя): те же места, но плоские бойцы */
function flatView(c,b,t){
 const W=a3.W,H=a3.H,g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#a9cbd6');g.addColorStop(.24,'#e8e6c8');g.addColorStop(.25,'#8aa35a');g.addColorStop(1,'#6f8a45');c.fillStyle=g;c.fillRect(0,0,W,H);
 const path=(pts,fill,stroke)=>{c.beginPath();let n=0;for(const p of pts){const q=spot(p[0],0,p[1]);if(!q.ok)continue;n++?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y)}c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}};
 const circ=(x,z,r,n=40)=>Array.from({length:n},(_,i)=>[x+Math.cos(i*TAU/n)*r,z+Math.sin(i*TAU/n)*r]);
 const F=a3.F,SOIL=['#a5835a','#8a7a4e','#c98a56','#e4ecef','#7c7d50','#5d4b45','#a39b8c'][F.rank],WET={mud:'#6d4f33',ice:'#bfe2ee',bog:'#4c5a2e',lava:'#ff7a22'},sp=b.space;
 path(circ(0,0,RING+.4,64),SOIL,'#f2f0dc');
 for(const m of F.mounds)path(circ(m.x,m.z,m.r*.8,24),'#ffffff1c');
 for(const q of F.pools)path(circ(q.x,q.z,q.r,26),WET[q.kind],'#0003');
 for(const q of F.pads)path(circ(q.x,q.z,.55,18),'#d9583c','#fff');
 for(const q of sp.falls)path(circ(q.x,q.z,q.r,24),'#ffd98a66','#ffd98a');
 const z=b.space.zone;
 if(z){const cs=Math.cos(z.yaw),sn=-Math.sin(z.yaw),at=(l,s)=>[z.ox+cs*l-sn*s,z.oz+sn*l+cs*s],f=z.locked?'#ffa02c66':'#ff4a2c55',s=z.locked?'#ffe27a':'#ff8a72';
  if(z.kind==='disc')path(circ(z.x,z.z,z.r),f,s);else if(z.kind==='strip')path([at(0,-z.half),at(z.len,-z.half),at(z.len,z.half),at(0,z.half)],f,s);
  else if(z.rays)path([[z.ox,z.oz],...z.rays.map((l,i)=>{const a=z.yaw-z.half+2*z.half*i/(z.rays.length-1);return[z.ox+Math.cos(a)*l,z.oz-Math.sin(a)*l]})],f,s)}
 /* всё, что стоит на поле, рисуется от дальнего к ближнему; ближнее к камере укрытие полупрозрачное */
 const STONE=['#d9b45a','#7e8a74','#c8743c','#c5dbe4','#6f7a5c','#54484a','#b4aea0'][F.rank],k0=a3.H/(2*Math.tan(a3.cam.fov*Math.PI/360)),list=[{f:b.p,x:b.p.px,z:b.p.pz},{f:b.e,x:b.e.px,z:b.e.pz}];
 for(const q of F.solids)list.push({x:q.x,z:q.z,r:q.r,h:q.h,c:/row|stump/.test(q.kind)?'#8a6238':STONE});
 for(const q of sp.crates)if(!q.off)list.push({x:q.x,z:q.z,r:.42,h:.8,c:'#b98a55',box:true});
 for(const q of [...sp.balls.filter(q=>!q.off),...sp.fly])list.push({x:q.x,z:q.z,r:.38,h:.76,c:'#e9d9a8',ball:true});
 for(const q of sp.items)list.push({x:q.x,z:q.z,item:q.kind,s:q.small?.7:1});
 for(const q of list)q.o=spot(q.x,0,q.z);
 const mine=list[0].o.d;
 for(const q of list.filter(q=>q.o.ok&&q.o.d>1).sort((a,z)=>z.o.d-a.o.d)){
  const f=q.f;
  if(!f){
   const s=k0/q.o.d,{x,y}=q.o;c.save();
   if(q.item){const [color,d]=MARK[q.item];c.translate(x,y-s*.7);c.scale(s*.032*q.s,s*.032*q.s);c.beginPath();c.arc(0,0,13,0,TAU);c.fillStyle='#142324cc';c.fill();c.fillStyle=color;c.fill(SIGN[q.item]||(SIGN[q.item]=new Path2D(d)));c.restore();continue}
   const w=q.r*s,h=q.h*s*.86;if(q.o.d<mine-.4)c.globalAlpha=.45;
   c.fillStyle='#0004';c.beginPath();c.ellipse(x,y,w*1.15,w*.5,0,0,TAU);c.fill();c.fillStyle=q.c;c.strokeStyle='#0005';c.lineWidth=1.5;c.beginPath();
   if(q.box)c.rect(x-w,y-h,w*2,h);else if(q.ball)c.ellipse(x,y-w,w,w,0,0,TAU);else{c.moveTo(x-w,y);c.lineTo(x-w*.92,y-h*.62);c.quadraticCurveTo(x-w*.7,y-h,x,y-h);c.quadraticCurveTo(x+w*.8,y-h,x+w*.94,y-h*.55);c.lineTo(x+w,y);c.ellipse(x,y,w,w*.42,0,0,Math.PI)}
   c.fill();c.stroke();if(q.box){c.beginPath();c.moveTo(x-w,y-h);c.lineTo(x+w,y);c.stroke()}c.restore();continue;
  }
  const o=spot(f.px,f.py,f.pz),k=5.2/o.d*(a3.H/640);path(circ(f.px,f.pz,.45,20),'#0008');
  const act=(f.action||0)/.24;
  fighter(c,f.id,o.x,o.y-4,.62*k,t+f.id*.5,{flip:spot(f.px+Math.cos(f.yaw),0,f.pz-Math.sin(f.yaw)).x<o.x,donor:f.donor,power:f.mutated>0,hit:(f.hit||0)/.24,action:act,dead:f.hp<=0,focus:0,wind:f.pre>0?f.pre:0,vel:0,skin:f.player?S.skin[f.id]||0:0});
  if(f.guard>0||f.inv>0||f.shield>0||f.mirror>0){c.strokeStyle=C+'99';c.lineWidth=2;c.beginPath();c.ellipse(o.x,o.y-50*k,46*k,60*k,0,0,TAU);c.stroke()}
 }
}
export const cam3D=a3;
