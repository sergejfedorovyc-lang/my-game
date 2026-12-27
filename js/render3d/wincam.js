/* ============================================================
   Камера победителя: выходит перед танцующим гусем там, где поле ничем не закрыто, и держит его в свободной
   части экрана, пока снизу или сбоку открыто окно итога. Работает после обычной камеры боя (arena3d.js).
   ============================================================ */
import { SUN, groundAt } from './field3d.js';
import { rect } from '../core/shape.js';

const PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos,abs=Math.abs;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(x,a,b)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
const thud=b=>Math.exp(-5.5*(b-Math.floor(b)));

const V={k:0,f:null};
export const camOff=()=>{V.k=0;V.f=null};
/* откуда смотреть: 28 направлений, лучшее — без камней и холмов на пути, не за край поля, рядом с прежним местом камеры, на свету */
function pick(a3,f,o,D,H){
 const c=a3.cam.position,was=Math.atan2(c.z-f.pz,c.x-f.px),F=a3.F,gy=(x,z)=>groundAt(F,x,z),sun=SUN;let best=1e9,th=was;
 for(let i=0;i<28;i++){
  const a=was+(i%2?1:-1)*Math.ceil(i/2)*TAU/28,x=cos(a),z=sin(a),y0=gy(f.px,f.pz);let q=.35*abs(Math.atan2(sin(a-was),cos(a-was)));
  for(const s of F.solids){if(s.off)continue;const dx=s.x-f.px,dz=s.z-f.pz,t=dx*x+dz*z,e=abs(dx*z-dz*x)-s.r;if(t>-.4&&t<D+.6+s.r&&e<1.1)q+=e<.55?6:2;else if(t<=-.4&&t>-2.2&&e<.8)q+=.3}
  if(o){const dx=o.px-f.px,dz=o.pz-f.pz,t=dx*x+dz*z,e=abs(dx*z-dz*x);if(t>.2&&t<D&&e<1.5)q+=5*(1-e/1.7)}     /* поверженный не лежит между камерой и гусем */
  for(let r=.8;r<=D;r+=.6)if(gy(f.px+x*r,f.pz+z*r)-y0>mix(.35,H-.35,r/D))q+=1.2;
  const R=Math.hypot(f.px+x*D,f.pz+z*D);if(R>10.2)q+=(R-10.2)*2.5;
  if(sun)q-=.55*(x*sun.x+z*sun.z)/Math.hypot(sun.x,sun.z);
  if(q<best){best=q;th=a}
 }
 return th;
}
/* свободная часть арены: без окна итога (оно снизу или сбоку) */
function room(a3){
 const W=a3.cw,H=a3.ch,tip=document.getElementById('danceTip')?54:0,all={x:0,y:H*.05,w:W,h:H*.92-tip},el=document.getElementById('arenaWrap'),s=document.querySelector('#overlay.open .sheet');if(!s||!el)return all;
 const A=rect(el),r=rect(s),R=r.left+r.width,k=[{x:0,y:H*.02,w:W,h:r.top-A.top-H*.02},{x:0,y:H*.04,w:r.left-A.left,h:H*.92},{x:R-A.left,y:H*.04,w:A.left+A.width-R,h:H*.92}];
 let b=null,bs=0;for(const q of k){const v=Math.min(q.w/SPAN,q.h/TALL);if(v>bs){bs=v;b=q}}
 return b&&bs*TALL>H*.16?b:{x:0,y:0,w:W,h:H*.34};
}
const SPAN=2.95,TALL=2.2;                               /* сколько места занимает гусь с поднятыми крыльями */
/* вызывать после обычной камеры боя; f — кто танцует, beat — доля, dt — время кадра */
export function danceCam(a3,f,o,beat,dt){
 const c=a3.cam,P=V;
 if(P.f!==f){Object.assign(P,{f,k:0,D:6,x:0,y:0,s:1,th:null})}
 if(!a3.cw)return;
 P.k=Math.min(1,P.k+dt/1.05);const k=sm(P.k,0,1),tan=Math.tan(c.fov*PI/360),asp=a3.cw/a3.ch,r=room(a3),fw=cl(r.w/a3.cw,.1,1),fh=cl(r.h/a3.ch,.1,1);
 const D=cl(Math.max(TALL/(2*tan*fh*.90),SPAN/(2*tan*asp*fw*.96)),3.2,11);
 if(P.th==null){P.D=D;P.th=pick(a3,f,o,D,1.6);P.x=P.tx=(r.x+r.w/2)/a3.cw*2-1;P.y=1-(r.y+r.h/2)/a3.ch*2}
 const e=1-Math.exp(-dt*4.5),nx=(r.x+r.w/2)/a3.cw*2-1,ny=1-(r.y+r.h/2)/a3.ch*2;P.D+=(D-P.D)*e;P.x+=(nx-P.x)*e;P.y+=(ny-P.y)*e;
 const gy=(x,z)=>groundAt(a3.F,x,z),th=P.th+.10*sin(beat*PI/16),d=P.D*(1-.014*(beat>=0?thud(beat):0)),y0=gy(f.px,f.pz),x=f.px+cos(th)*d,z=f.pz+sin(th)*d,y=Math.max(y0+1.95,gy(x,z)+.5);
 const q0=c.quaternion.clone(),p=c.position;p.x+=(x-p.x)*k;p.y+=(y-p.y)*k;p.z+=(z-p.z)*k;
 c.lookAt(f.px,y0+.98,f.pz);const q1=c.quaternion.clone();c.quaternion.copy(q0).slerp(q1,k);
 /* гусь не в середине кадра, а в середине свободного места: сдвигаем картинку, а не поворачиваем камеру */
 c.updateProjectionMatrix();const m=c.projectionMatrix.elements;m[8]=m[8]*(1-k)-P.x*k;m[9]=m[9]*(1-k)-P.y*k;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
 c.updateMatrixWorld();
 const ux=cos(th),uz=sin(th);
 if(a3.fill&&a3.gl){a3.fill.target.position.set(f.px,y0,f.pz);a3.fill.position.set(f.px+ux*3-uz*1.6,y0+3,f.pz+uz*3+ux*1.6);
  a3.rimA.position.set(f.px-ux*1.6-uz*2.1,y0+2.1,f.pz-uz*1.6+ux*2.1);a3.rimB.position.set(f.px-ux*1.6+uz*2.1,y0+2.1,f.pz-uz*1.6-ux*2.1)}
 return P.th;
}
/* куда повернуться гусю, чтобы смотреть в камеру (модель смотрит вдоль x) */
export const faceTo=()=>V.th==null?null:Math.atan2(-sin(V.th),cos(V.th));
