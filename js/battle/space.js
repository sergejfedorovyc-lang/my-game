/* ============================================================
   Объём боя: где стоят бойцы на круглой арене и как они двигаются.
   Урон, мутации, ульты и парирование остаются в engine.js, здесь только
   место: подбежать, отойти, обойти сбоку, выйти из-под сильного удара.
   Единица длины — примерно рост гуся пополам; центр арены в (0, 0).
   Работает и без картинки, поэтому баланс проверяется расчётом.
   ============================================================ */
import { clamp } from '../core/utils.js';
import { battle } from '../ui/state.js';

export const RING=3.6;             /* радиус арены */
export const REACH=1.12;           /* с какого расстояния достаёт удар */
const BODY=.95;                    /* ближе бойцы не сходятся */
export const DODGE_CD=1.25;

const TAU=Math.PI*2;
export const wrapAng=a=>{a=(a+Math.PI)%TAU;return(a<0?a+TAU:a)-Math.PI};
export const yawOf=(x,z)=>Math.atan2(-z,x);        /* модели смотрят вдоль +x */
export function toward(a,d){
 const x=d.px-a.px,z=d.pz-a.pz,l=Math.hypot(x,z)||1e-4;
 return {x:x/l,z:z/l,l};
}
function place(f,x){
 Object.assign(f,{px:x,pz:0,py:0,yaw:x<0?0:Math.PI,mvx:0,mvz:0,rush:null,roll:null,dodge:0,windE:0,orbit:Math.random()<.5?1:-1,orbitT:1.5});
}
export function makeSpace(b){
 place(b.p,-1.9);place(b.e,1.9);
 b.space={stick:{x:0,y:0},zone:null,shots:[],hits:[]};
 b.dodgeCD=0;b.slow=0;
}
const moveSpeed=f=>((f.player?2.2:1.7)+.75*clamp(f.spd,.6,1.9))*(f.speed>0?1.15:1)*(f.slow>0?.68:1);

/* ---------- подбежать и ударить ----------
   Без объёма удар срабатывает сразу, как раньше. В объёме боец добегает
   (или долетает по дуге), и только тогда вызывается fn(достал ли). */
export function engage(a,d,fn,o={}){
 if(!battle.space){fn(true);return}
 if(a.rush&&!a.rush.to){a.rush.fns.push(fn);return}
 const g=toward(a,d);
 a.roll=null;
 a.rush={d,fns:[fn],t:0,arc:o.arc||0,speed:o.speed||10,max:o.max||.62,dur:o.arc?clamp(g.l/9,.24,.42):0};
}
/* рывок в точку: сильный удар врага. По пути задевает только того, кто в опасной зоне */
function charge(a,d,x,z,fn,o={}){
 const l=Math.hypot(x-a.px,z-a.pz);
 a.roll=null;
 a.rush={d,to:{x,z},from:{x:a.px,z:a.pz},fns:[fn],t:0,arc:o.arc||0,speed:o.speed||12,max:.5,dur:o.arc?.3:Math.max(.08,l/(o.speed||12)),sweep:!o.arc};
}
export function hop(f,dir,len,t=.2){f.roll={x:dir.x*len/t,z:dir.z*len/t,t}}
export function hopBack(f,other,len){const g=toward(f,other);hop(f,{x:-g.x,z:-g.z},len)}

/* удар сзади: враг поворачивается не мгновенно, и его можно обойти */
export function behind(a,d){
 const g=toward(d,a);
 return Math.cos(wrapAng(d.yaw-yawOf(g.x,g.z)))<-.3;
}

/* ---------- опасные зоны сильных ударов ---------- */
export function openZone(e,p,ult){
 const kind=ult?'cone':e.attacks%2?'strip':'disc';
 battle.space.zone={kind,x:p.px,z:p.pz,yaw:e.yaw,total:battle.telegraph,lock:ult?.44:.36,locked:false,
  len:kind==='cone'?4.6:4.4,half:kind==='cone'?.62:.6,r:1.12};
 aim(battle.space.zone,e,p);
}
function aim(z,e,p){
 const g=toward(e,p);
 z.yaw=yawOf(g.x,g.z);z.ox=e.px;z.oz=e.pz;
 if(z.kind==='disc'){z.x=p.px;z.z=p.pz}
}
export function inZone(z,f,pad=.2){
 if(!z||f.dodge>0||f.py>.32)return false;
 if(z.kind==='disc')return Math.hypot(f.px-z.x,f.pz-z.z)<z.r+pad;
 const dx=f.px-z.ox,dz=f.pz-z.oz,c=Math.cos(z.yaw),s=-Math.sin(z.yaw),along=dx*c+dz*s,side=Math.abs(-dx*s+dz*c);
 if(z.kind==='strip')return along>-.3&&along<z.len+pad&&side<z.half+pad;
 return Math.hypot(dx,dz)<z.len+pad&&(Math.abs(Math.atan2(side,along))<z.half||along>-.2&&side<.45);
}
/* сильный удар врага: hit() если задело, miss() если игрок ушёл из зоны */
export function releaseZone(e,p,hit,miss){
 const sp=battle.space,z=sp.zone;
 if(!z){engage(e,p,hit,{speed:12});return}
 const end=ok=>{sp.zone=null;ok?hit():miss()};
 z.fire=true;
 if(z.kind==='strip'){
  const c=Math.cos(z.yaw),s=-Math.sin(z.yaw);let x=e.px+c*z.len,q=e.pz+s*z.len;const l=Math.hypot(x,q);if(l>RING){x*=RING/l;q*=RING/l}
  charge(e,p,x,q,end);
 }else if(z.kind==='disc')charge(e,p,z.x-Math.cos(z.yaw)*.5,z.z+Math.sin(z.yaw)*.5,()=>end(inZone(z,p)),{arc:1.1});
 else if(inZone(z,p))engage(e,p,()=>end(p.dodge<=0),{speed:15});
 else end(false);
}

/* камера стоит чуть сбоку, поэтому «вверх» на стике — между «к врагу» и «в глубину экрана» */
const CK=Math.cos(.42),SK=Math.sin(.42);
const screenTurn=(x,y)=>[x*CK-y*SK,y*CK+x*SK];
/* ---------- уклонение ---------- */
export function dodgeRoll(f,other,sx,sy){
 const g=toward(f,other),r={x:-g.z,z:g.x},l=Math.hypot(sx,sy);
 if(l<.25){                                          /* без направления — вбок, туда, где больше места */
  const k=(f.px*r.x+f.pz*r.z)>0?-1:1;sx=k;sy=-.15;
 }else{sx/=l;sy/=l;if(f.player)[sx,sy]=screenTurn(sx,sy)}
 hop(f,{x:g.x*sy+r.x*sx,z:g.z*sy+r.z*sx},1.9,.24);
 f.roll.dodge=true;f.dodge=.32;f.rush=null;f.saved=false;
}

/* ---------- движение за кадр ---------- */
function clampRing(f){const l=Math.hypot(f.px,f.pz);if(l>RING){f.px*=RING/l;f.pz*=RING/l}}
function turnTo(f,yaw,rate,dt){f.yaw+=clamp(wrapAng(yaw-f.yaw),-rate*dt,rate*dt)}
function stepRush(f,dt){
 const r=f.rush;r.t+=dt;
 const g=toward(f,r.d),ox=f.px,oz=f.pz;let done=false,ok=false;
 if(r.to){
  const k=Math.min(1,r.t/r.dur);
  f.px=r.from.x+(r.to.x-r.from.x)*k;f.pz=r.from.z+(r.to.z-r.from.z)*k;
  if(r.arc)f.py=Math.sin(k*Math.PI)*r.arc;
  if(r.sweep&&toward(f,r.d).l<REACH&&inZone(battle.space.zone,r.d)){done=ok=true}
  else if(k>=1)done=true;
 }else{
  const left=g.l-REACH*.92;
  const v=r.arc?Math.max(4,left/Math.max(dt,r.dur-r.t)):r.speed;
  const s=clamp(v*dt,0,Math.max(0,left));
  f.px+=g.x*s;f.pz+=g.z*s;
  if(r.arc){f.py=Math.sin(Math.min(1,r.t/r.dur)*Math.PI)*r.arc;done=r.t>=r.dur;ok=g.l<=REACH+.5}
  else{done=left<=s+.02||r.t>=r.max;ok=left<=s+.35}
  if(!r.arc&&left<r.speed*.09||r.arc&&r.dur-r.t<.12)f.action=Math.max(f.action,.24);   /* замах начинается чуть раньше касания */
  turnTo(f,yawOf(g.x,g.z),16,dt);
 }
 f.mvx=(f.px-ox)/dt;f.mvz=(f.pz-oz)/dt;
 if(done){f.rush=null;f.py=0;for(const fn of r.fns)fn(ok)}
}
export function moveFighter(f,other,dt){
 const b=battle,sp=b.space,g=toward(f,other),ox=f.px,oz=f.pz;
 f.dodge=Math.max(0,f.dodge-dt);
 if(f.hp<=0||f.stun>0){if(f.rush){f.rush=null;f.py=0;if(sp.zone&&!f.player)sp.zone=null}f.windE=0}
 if(f.rush){stepRush(f,dt);clampRing(f);return}
 let vx=0,vz=0;
 if(f.roll){vx=f.roll.x;vz=f.roll.z;f.roll.t-=dt;if(f.roll.t<=0)f.roll=null}
 else if(f.hp>0&&f.stun<=0){
  const r={x:-g.z,z:g.x},v=moveSpeed(f);let ax=0,ay=0;      /* ax — вбок, ay — к противнику */
  if(f.player){
   ax=sp.stick.x;ay=sp.stick.y;
   const l=Math.hypot(ax,ay);if(l>1){ax/=l;ay/=l}
   if(!l&&b.af){ax=.32*f.orbit;ay=clamp((g.l-1.9)*.8,-.5,.6)}
  }else if(b.telegraph<=0&&f.windE<=0){
   f.orbitT-=dt;if(f.orbitT<=0){f.orbit=Math.random()<.5?1:-1;f.orbitT=1.4+Math.random()*2}
   ax=.42*f.orbit;ay=clamp((g.l-2.05)*.9,-.62,.85);
  }
  if(f.player)[ax,ay]=screenTurn(ax,ay);
  vx=(r.x*ax+g.x*ay)*v;vz=(r.z*ax+g.z*ay)*v;
 }
 /* отдача от ударов: f.vx в движке — толчок вперёд или назад */
 const push=f.vx*(f.player?1:-1)/60;
 f.px+=(vx+g.x*push)*dt;f.pz+=(vz+g.z*push)*dt;
 /* бойцы не проходят друг сквозь друга */
 const n=toward(f,other);
 if(n.l<BODY&&other.py<.3){const k=BODY-n.l;f.px-=n.x*k;f.pz-=n.z*k}
 clampRing(f);
 f.mvx=(f.px-ox)/dt;f.mvz=(f.pz-oz)/dt;
 /* игрок всегда лицом к врагу, враг поворачивается медленнее, а при замахе и оглушении стоит как стоял */
 if(f.hp>0){
  const z=sp.zone;
  if(f.player)turnTo(f,yawOf(g.x,g.z),12,dt);
  else if(f.stun<=0){if(z){if(!z.locked){aim(z,f,other);f.yaw=z.yaw}}else turnTo(f,yawOf(g.x,g.z),3.6,dt)}
 }
}
export function stepSpace(dt){
 const b=battle,sp=b.space,z=sp.zone;
 b.dodgeCD=Math.max(0,b.dodgeCD-dt);
 if(z&&!z.fire){
  if(b.telegraph<=0)sp.zone=null;                     /* удар сорван парированием или оглушением */
  else if(!z.locked&&b.telegraph<=z.lock)z.locked=true;
 }
 for(const s of sp.shots)s.t+=dt;
 sp.shots=sp.shots.filter(s=>s.t<.16);
}
