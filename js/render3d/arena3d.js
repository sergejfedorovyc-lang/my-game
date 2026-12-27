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
import { keepMoves } from './moves.js';
import { overlayOpen } from '../ui/dom.js';
import { animateHero, assetKey, buildHero, clearDebris, damageHero, disposeHero, updateDebris } from './models.js';
import { due, settle } from './quality.js';
import { FX_BURST, adapt, footShadow, getRenderer, glOn, glowMat, metalMat, onGL, pin, readyHero, rehearse, sizeTo, use3D, useEnv } from './scenes.js';

const TAU=Math.PI*2,SIZE=.88,TILT=.72;      /* TILT: камера сбоку от линии боя, чтобы свой герой не закрывал врага */
const a3={scene:null,cam:new THREE.PerspectiveCamera(50,.6,.1,40),holders:{},models:{},keys:{},next:{},prev:{},ready:{},drawn:true,W:360,H:640,yaw:0,look:new THREE.Vector3(),init:false,cine:0,end:0};
const v1=new THREE.Vector3(),v2=new THREE.Vector3(),m4=new THREE.Matrix4(),qq=new THREE.Quaternion(),vs=new THREE.Vector3(),col=new THREE.Color();

/* ---------- арена ---------- */
/* пол: плитка из шестигранников повторяется, поэтому остаётся чёткой и вблизи; рельеф и блеск у швов свои */
const TILE=2.4;                                                /* сторона повторяющегося куска в единицах арены */
function plates(kind){
 const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d'),n=4,m=6,W=1024/n,r=W/3,H=1024/m,sy=H/(r*Math.sqrt(3));      /* n рядов по 3r и m по высоте: края сходятся */
 let sd=5;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
 x.fillStyle=kind==='c'?'#11171b':kind==='h'?'#000':'#fff';x.fillRect(0,0,1024,1024);
 const hex=(cx,cy,q)=>{x.beginPath();for(let a=0;a<6;a++)x.lineTo(cx+Math.cos(a*TAU/6)*q,cy+Math.sin(a*TAU/6)*q*sy);x.closePath()};
 for(let j=-1;j<=m*1+1;j++)for(let o=0;o<2;o++)for(let i=-1;i<=n;i++){
  const cx=i*W+(o?W/2:0),cy=j*H+(o?H/2:0),id=(((i+n)%n)*7+((j+m)%m)*13+o*5)%7;
  if(kind==='c'){hex(cx,cy,r*.955);x.fillStyle=['#28323a','#2c373f','#252f36','#303b43','#27313a','#2a343c','#232c33'][id];x.fill();x.strokeStyle='#3b4751';x.lineWidth=1.5;x.stroke();
   if(id===3){hex(cx,cy,r*.62);x.strokeStyle='#40505a';x.lineWidth=3;x.stroke()}
   if(id===5)for(let a=0;a<6;a++){x.beginPath();x.arc(cx+Math.cos(a*TAU/6)*r*.74,cy+Math.sin(a*TAU/6)*r*.74*sy,3.2,0,TAU);x.fillStyle='#151b20';x.fill();x.strokeStyle='#4b5963';x.lineWidth=1;x.stroke()}}
  else if(kind==='h'){for(let q=0;q<5;q++){hex(cx,cy,r*(.99-q*.012));x.fillStyle=`rgb(${60+q*38},${60+q*38},${60+q*38})`;x.fill()}if(id===3){hex(cx,cy,r*.62);x.strokeStyle='#9a9a9a';x.lineWidth=5;x.stroke()}}
  else{hex(cx,cy,r*.955);const v=[118,132,108,96,124,138,112][id];x.fillStyle=`rgb(${v},${v},${v})`;x.fill()}
 }
 if(kind!=='h'){                                                 /* потёртости и царапины */
  for(let i=0;i<220;i++){const a=rnd()*TAU,l=10+rnd()*60,px=rnd()*1024,py=rnd()*1024;x.globalAlpha=.05+rnd()*.16;x.strokeStyle=kind==='c'?(rnd()<.5?'#6b7a84':'#0b0f12'):(rnd()<.5?'#fff':'#333');x.lineWidth=.6+rnd()*1.3;x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke()}
  for(let i=0;i<40;i++){const px=rnd()*1024,py=rnd()*1024,q=30+rnd()*90,g=x.createRadialGradient(px,py,0,px,py,q);g.addColorStop(0,kind==='c'?'rgba(8,11,13,.32)':'rgba(255,255,255,.28)');g.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=1;x.fillStyle=g;x.fillRect(px-q,py-q,q*2,q*2)}
 }
 x.globalAlpha=1;return c;
}
/* карта высот → карта наклонов */
function relief(c,k){
 const W=c.width,s=c.getContext('2d').getImageData(0,0,W,W).data,o=document.createElement('canvas');o.width=o.height=W;const x=o.getContext('2d'),im=x.createImageData(W,W),d=im.data,H=new Float32Array(W*W);
 for(let i=0;i<H.length;i++)H[i]=s[i*4];
 for(let j=0;j<W;j++){const up=((j+W-1)%W)*W,dn=((j+1)%W)*W,y=j*W;for(let i=0;i<W;i++){const a=(H[y+(i+W-1)%W]-H[y+(i+1)%W])*k,b=(H[dn+i]-H[up+i])*k,l=1/Math.sqrt(a*a+b*b+1),q=(y+i)*4;d[q]=(a*l*.5+.5)*255;d[q+1]=(b*l*.5+.5)*255;d[q+2]=(l*.5+.5)*255;d[q+3]=255}}
 x.putImageData(im,0,0);return o;
}
function* floorMesh(){
 const tex=(c,srgb)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.setScalar(20/TILE/2);t.anisotropy=8;return t};
 const c=plates('c');yield;const h=plates('h');yield;const n=relief(h,.02);yield;const q=plates('r');yield;
 const m=new THREE.Mesh(new THREE.CircleGeometry(10,72),new THREE.MeshStandardMaterial({map:tex(c,true),normalMap:tex(n),roughnessMap:tex(q),roughness:1,metalness:.45,envMapIntensity:.55}));
 m.rotation.x=-Math.PI/2;m.receiveShadow=true;return m;
}
/* разметка арены отдельными тонкими кольцами: чёткая с любого расстояния */
function marks(s){
 const add=(geo,c,o,y=.006)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));m.rotation.x=-Math.PI/2;m.position.y=y;s.add(m);return m};
 add(new THREE.RingGeometry(RING+.95,10,72,1),0x05080a,.72);
 add(new THREE.RingGeometry(1.985,2.015,96),0x6fe3ff,.34);add(new THREE.RingGeometry(.6,.63,64),0x45e36a,.4);
 const tick=[],P=[];for(let i=0;i<12;i++){const a=i*TAU/12,l=i%3?.16:.4,c=Math.cos(a),n=Math.sin(a),w=.016;for(const [r,e] of [[2.05,-1],[2.05+l,-1],[2.05+l,1],[2.05,-1],[2.05+l,1],[2.05,1]])P.push(c*r-n*w*e,n*r+c*w*e,0)}
 const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));add(tg,0x6fe3ff,.45);
 /* жёлтая предупреждающая полоса по краю */
 const hz=document.createElement('canvas');hz.width=64;hz.height=32;{const x=hz.getContext('2d');x.fillStyle='#12161a';x.fillRect(0,0,64,32);x.fillStyle='#d9a72f';x.beginPath();x.moveTo(0,32);x.lineTo(20,0);x.lineTo(52,0);x.lineTo(32,32);x.fill()}
 const ht=new THREE.CanvasTexture(hz);ht.colorSpace=THREE.SRGBColorSpace;ht.wrapS=THREE.RepeatWrapping;ht.anisotropy=8;
 const n=96,r0=RING+.55,r1=RING+.83,V=[],U=[],I=[];for(let i=0;i<=n;i++){const a=i*TAU/n,c=Math.cos(a),q=Math.sin(a);V.push(c*r0,q*r0,0,c*r1,q*r1,0);U.push(i,0,i,1);if(i<n)I.push(i*2,i*2+1,i*2+3,i*2,i*2+3,i*2+2)}
 const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(V,3));hg.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));hg.setIndex(I);
 const hm=add(hg,0xffffff,.85);hm.material.map=ht;
 /* надписи */
 const tc=document.createElement('canvas');tc.width=512;tc.height=80;{const x=tc.getContext('2d');x.fillStyle='#8fc4ae';x.font='bold 64px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('SECTOR 07',256,42)}
 const tt=new THREE.CanvasTexture(tc);tt.colorSpace=THREE.SRGBColorSpace;tt.anisotropy=8;
 for(let i=0;i<4;i++){const g=new THREE.Group();g.rotation.y=i*TAU/4;const m=new THREE.Mesh(new THREE.PlaneGeometry(2.1,.33),new THREE.MeshBasicMaterial({map:tt,transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));m.rotation.x=-Math.PI/2;m.position.set(0,.007,-2.62);g.add(m);s.add(g)}
}
function wallTexture(){
 const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');
 const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#05080a');g.addColorStop(.45,'#0d1419');g.addColorStop(1,'#131c22');x.fillStyle=g;x.fillRect(0,0,512,512);
 for(let i=0;i<4;i++){
  const q=i*128;
  x.fillStyle='#18232a';x.fillRect(q+10,130,108,340);x.fillStyle='#0c1317';x.fillRect(q+22,150,84,196);
  x.fillStyle=i%2?'#ff5a4a':'#45e36a';x.fillRect(q+22,138,84,5);
  x.fillStyle='#24323b';for(let j=0;j<9;j++)x.fillRect(q+30,164+j*20,68,5);
  x.fillStyle='#0a1013';x.fillRect(q+22,372,84,82);x.fillStyle=['#45e36a','#ffcb47','#6fe3ff'][i%3];for(let j=0;j<4;j++)x.fillRect(q+32+j*18,384,9,4);
  x.fillStyle='#05090b';x.fillRect(q,100,4,412);
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.repeat.set(6,1);return t;
}
/* Арена собирается по шагам: в спокойной капсуле — понемногу между кадрами (prepareArena), а если бой начался раньше — сразу целиком */
let plan=null;
function build(){if(!plan)plan=steps();while(!plan.next().done);plan=null}
function* steps(){
 const s=new THREE.Scene();
 s.background=new THREE.Color(0x06090b);s.fog=new THREE.Fog(0x070b0e,10,24);
 s.add(new THREE.HemisphereLight(0xdfeaf1,0x2b2825,.6));
 const key=a3.key=new THREE.DirectionalLight(0xfff7ee,2.35);key.position.set(2.5,7,3.5);
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);
 Object.assign(key.shadow.camera,{left:-3.4,right:3.4,top:3.4,bottom:-3.4,near:.5,far:16});key.shadow.bias=-.0005;key.shadow.normalBias=.018;key.shadow.radius=2.5;
 s.add(key,key.target);
 /* цветные огни позади бойцов ходят вместе с камерой: обводят силуэт, а шкура остаётся в своём цвете */
 a3.rimA=new THREE.PointLight(0x7dffb0,5,7,1.6);a3.rimB=new THREE.PointLight(0xffa585,4.5,7,1.6);s.add(a3.rimA,a3.rimB);
 s.add(yield* floorMesh());marks(s);yield;
 a3.blobs=[footShadow(1.15),footShadow(1.15)];for(const m of a3.blobs){m.position.y=.012;s.add(m)}
 const wall=new THREE.Mesh(new THREE.CylinderGeometry(12,12,7,48,1,true),new THREE.MeshBasicMaterial({map:wallTexture(),side:THREE.BackSide}));
 wall.position.y=3.5;s.add(wall);
 const under=new THREE.Mesh(new THREE.CircleGeometry(12.2,40),new THREE.MeshBasicMaterial({color:0x080c0f}));under.rotation.x=-Math.PI/2;under.position.y=-.02;s.add(under);
 const lid=new THREE.Mesh(new THREE.CircleGeometry(12,32),new THREE.MeshBasicMaterial({color:0x05080a}));lid.rotation.x=Math.PI/2;lid.position.y=7;s.add(lid);
 for(const [r,y,c,i] of [[RING+.42,.02,0x45e36a,1.8],[11.85,5.3,0x45e36a,1.6],[4.6,6.8,0xdff3ff,2.2]]){
  const m=new THREE.Mesh(new THREE.TorusGeometry(r,.035,6,96),glowMat(c,i));m.rotation.x=Math.PI/2;m.position.y=y;s.add(m);
 }
 yield;
 /* колбы по кругу: одна форма на все, чтобы телефон рисовал их за несколько вызовов */
 const N=12,inst=(geo,mat,f)=>{const m=new THREE.InstancedMesh(geo,mat,N);for(let i=0;i<N;i++){const a=(i+.5)*TAU/N;f(m,i,a)}m.instanceMatrix.needsUpdate=true;s.add(m);return m};
 const put=(y,r=10.4)=>(m,i,a)=>m.setMatrixAt(i,m4.compose(v1.set(Math.cos(a)*r,y,Math.sin(a)*r),qq.identity(),vs.set(1,1,1)));
 const hues=[0x45e36a,0xff5a3c,0x6fe3ff,0xffb53a];
 const liquid=inst(new THREE.CylinderGeometry(.62,.62,3,20,1,true),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false}),put(1.8));
 for(let i=0;i<N;i++)liquid.setColorAt(i,col.set(hues[i%4]).multiplyScalar(.75));liquid.instanceColor.needsUpdate=true;
 for(const y of [.2,3.35])inst(new THREE.CylinderGeometry(.76,.82,.42,20),metalMat('#2a333b',.4),put(y));
 inst(new THREE.CapsuleGeometry(.24,.75,4,10),new THREE.MeshBasicMaterial({color:0x07100e}),put(1.75));      /* тёмный силуэт внутри */
 /* пылинки */
 const D=70,pos=new Float32Array(D*3);for(let i=0;i<D;i++){const a=Math.random()*TAU,r=Math.random()*6;pos[i*3]=Math.cos(a)*r;pos[i*3+1]=.2+Math.random()*3.6;pos[i*3+2]=Math.sin(a)*r}
 const dc=document.createElement('canvas');dc.width=dc.height=32;{const q=dc.getContext('2d'),g=q.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');q.fillStyle=g;q.fillRect(0,0,32,32)}
 const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(pos,3));
 a3.dust=new THREE.Points(dg,new THREE.PointsMaterial({color:0xa8ead6,size:.05,map:new THREE.CanvasTexture(dc),transparent:true,opacity:.5,depthWrite:false}));s.add(a3.dust);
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
  const base=new THREE.Mesh(area,flat(0xff3b30,.2)),fill=new THREE.Mesh(area,flat(0xff5a2c,.42)),line=new THREE.Mesh(edge,flat(0xffb199,.95));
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
 o.line.material.color.set(hot?0xffe27a:0xff8a72);o.fill.material.color.set(hot?0xffa02c:0xff4a2c);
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
 sparkMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),NS);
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
  a3.gl=true;clearDebris(a3.scene);freeHeroes(true);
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
 if(!shields[k]){shields[k]=new THREE.Mesh(new THREE.SphereGeometry(1,28,20),new THREE.MeshBasicMaterial({color:0x6fe3ff,transparent:true,opacity:.18,depthWrite:false,blending:THREE.AdditiveBlending}));a3.scene.add(shields[k])}
 return shields[k];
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
  if(nx?.ok){put(slot,nx);delete a3.next[slot]}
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
  for(const [ch,cl] of [['burn',0xff7a22],['ePo',0x7dff3a],['eBl',0xff4757]])if(f[ch]>0&&Math.random()<dt*9)burst(f.px+(Math.random()-.5)*.6,.4+Math.random()*.8,f.pz+(Math.random()-.5)*.6,c,s,1,cl);
  for(const e of f.fx||[]){const q=FX_BURST[e],u=e.startsWith('ult');if(q)burst(f.px+(u?c*.7:0),u?1.3:.9,f.pz+(u?s*.7:0),c,s,q[0],q[1])}
  if(f.fx)f.fx.length=0;
  if(act>pv.act+.4&&act>.8){swipe(f,f.player?0xbfffd0:0xffc2a0,(f.adr||0)<1)}
  pv.act=act;
  if(speed>3.4&&f.py<.1&&Math.random()<dt*26)burst(f.px,.05,f.pz,-c,-s,1,0x1d2327,true);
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
 b.space.hits.length=0;
 for(const s of b.space.shots){const k=s.t/.16;burst(s.f.px+(s.d.px-s.f.px)*k,.9+Math.sin(k*Math.PI)*.25,s.f.pz+(s.d.pz-s.f.pz)*k,0,0,1,0xffd27a)}
 for(const q of swipes){if(q.life<=0){q.m.visible=false;continue}q.life-=dt;q.m.visible=true;const k=1-q.life/.2;q.m.rotation.y=q.yaw+q.k*(k*1.5-.95);q.m.material.opacity=Math.sin(Math.min(1,k*1.1)*Math.PI)*.75}
 drawZone(b,t);
 a3.key.intensity=2.35+(b.flash||0)*5;a3.rimB.intensity=4.5+(b.telegraph>0?14*(.5+.5*Math.sin(t*20)):0);
 a3.dust.rotation.y=t*.03;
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
  const g=c.createRadialGradient(W/2,H*.42,W*.45,W/2,H*.42,H*.62);g.addColorStop(0,'#ff475700');g.addColorStop(1,hot?'#ffb03a55':'#ff475755');c.fillStyle=g;c.fillRect(0,0,W,H);
  if(q.ok){
   c.save();c.translate(q.x,clamp(q.y-14,96,H*.6));c.rotate(Math.sin(t*19)*.08);const s=hot?1.18:1;c.scale(s,s);
   c.beginPath();c.moveTo(0,-24);c.lineTo(21,13);c.lineTo(-21,13);c.closePath();c.fillStyle=hot?'#7a4a00':'#5a0f1a';c.strokeStyle=hot?Y:R;c.lineWidth=2.5;c.lineJoin='round';c.fill();c.stroke();
   c.fillStyle='#fff';c.font='bold 25px sans-serif';c.fillText('!',0,8);c.restore();
  }
 }
 if(b.perfectFlash>0){const k=b.perfectFlash,q=spot(b.p.px,.9,b.p.pz);c.save();c.globalAlpha=clamp(k,0,1)*.6;c.strokeStyle='#fff';c.lineWidth=3*k;c.beginPath();c.arc(q.x,q.y,50+(1-k)*110,0,TAU);c.stroke();c.strokeStyle=C;c.lineWidth=2*k;c.beginPath();c.arc(q.x,q.y,26+(1-k)*70,0,TAU);c.stroke();c.restore()}
 const rows=[];
 for(const a of [...b.texts].reverse()){
  const f=a.f||b.p,q=spot(f.px,1.35+f.py,f.pz);if(!q.ok)continue;
  c.globalAlpha=clamp(a.life*2,0,1);
  c.font=`bold ${Math.round(17*(a.size||1))}px "Roboto Condensed",sans-serif`;
  const w=c.measureText(a.text).width/2+6,x=clamp(q.x+(a.ox||0)*1.6,w,W-w);
  let y=clamp(q.y-(116-a.y)*1.25,112,H-250);const hit=o=>Math.abs(o.x-x)<o.w+w&&Math.abs(o.y-y)<19;
  for(let n=0;n<6;n++){const o=rows.find(hit);if(!o)break;y=o.y-19}       /* надписи не ложатся друг на друга */
  rows.push({x,y,w});
  c.lineWidth=3.5;c.lineJoin='round';c.strokeStyle='#05090d';c.strokeText(a.text,x,y);c.fillStyle=a.color;c.fillText(a.text,x,y);
 }
 c.globalAlpha=1;
 if(b.slow>0){c.strokeStyle='#4fd6ff';c.globalAlpha=Math.min(.5,b.slow*1.4);c.lineWidth=10;c.strokeRect(0,0,W,H);c.globalAlpha=1}
 if(b.flash>0){c.fillStyle=`rgba(255,223,211,${b.flash*.32})`;c.fillRect(0,0,W,H)}
}
/* запасной вид без WebGL (или если видеокарта отвалилась посреди боя): те же места, но плоские бойцы */
function flatView(c,b,t){
 const W=a3.W,H=a3.H,g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0a1014');g.addColorStop(.4,'#141c22');g.addColorStop(1,'#0c1115');c.fillStyle=g;c.fillRect(0,0,W,H);
 const path=(pts,fill,stroke)=>{c.beginPath();let n=0;for(const p of pts){const q=spot(p[0],0,p[1]);if(!q.ok)continue;n++?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y)}c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}};
 const circ=(x,z,r,n=40)=>Array.from({length:n},(_,i)=>[x+Math.cos(i*TAU/n)*r,z+Math.sin(i*TAU/n)*r]);
 path(circ(0,0,RING+.4),'#1a242b','#45e36a');path(circ(0,0,2),null,'#6fe3ff44');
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
