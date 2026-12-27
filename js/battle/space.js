/* ============================================================
   Объём боя: где стоят бойцы и как они двигаются по полю.
   Урон, мутации, ульты и парирование остаются в engine.js, само поле — в field.js,
   находки, ящики и погода — в wild.js, решения соперника и авто-боя — в brain.js.
   Здесь только место: подбежать, отойти, обойти укрытие, выйти из-под сильного удара.
   Единица длины — примерно рост гуся пополам; середина поля в (0, 0).
   Работает и без картинки, поэтому баланс проверяется расчётом.
   ============================================================ */
import { clamp } from '../core/utils.js';
import { battle } from '../ui/state.js';
import { GIRTH, RING, START, clear, field, hillAt, poolAt, pushOut, ray, wayTo } from './field.js';
import { think } from './brain.js';
import { FOE } from './pace.js';
import { launched, makeWild, smashed, stepWild, windOn } from './wild.js';
export { RING };

export const REACH=1.12;           /* с какого расстояния достаёт удар */
export const LUNGE=1.9;            /* с такого расстояния удар ещё и сам подтягивает к врагу; дальше надо добежать */
const BODY=.95;                    /* ближе бойцы не сходятся */
export const DODGE_CD=1.25;
const ROLL_T=.3,ROLL_L=2.1,STEER=.15;       /* уклонение: сколько длится, как далеко, и сколько времени после нажатия его ещё ведёт палец */
export const LEAP=4.6;             /* докуда достаёт прыжок-удар */

const TAU=Math.PI*2;
export const wrapAng=a=>{a=(a+Math.PI)%TAU;return(a<0?a+TAU:a)-Math.PI};
export const yawOf=(x,z)=>Math.atan2(-z,x);        /* модели смотрят вдоль +x */
export function toward(a,d){
 const x=d.px-a.px,z=d.pz-a.pz,l=Math.hypot(x,z)||1e-4;
 return {x:x/l,z:z/l,l};
}
function place(f,x){
 Object.assign(f,{px:x,pz:0,py:0,yaw:x<0?0:Math.PI,mvx:0,mvz:0,sx:0,sz:0,rush:null,roll:null,chase:null,mood:null,dodge:0,windE:0,might:0,orbit:Math.random()<.5?1:-1,orbitT:1.5});
}
export function makeSpace(b,seed=Math.floor(Math.random()*2**31)){
 place(b.p,-START);place(b.e,START);
 const F=field(b.rank||0,seed);
 b.space={F,stick:{x:0,y:0},thumb:{x:0,y:0,at:-9},goal:null,cam:null,zone:null,shots:[],hits:[],fx:[],calm:0,hpP:b.p.hp};
 makeWild(b.space,seed);b.e.max=Math.round(b.e.max*FOE.hp);b.e.hp=b.e.max;
 b.dodgeCD=0;b.slow=0;b.hush=0;b.wantDodge=null;
}
/* всё, во что можно упереться: укрытия, целые ящики и предметы на своих местах */
export const blocks=sp=>sp.F.solids.concat(sp.crates,sp.balls);
const SPRINT=1.32;
/* соперник сердится, если от него всё время бегают: через 5 секунд без попаданий он разгоняется и чаще бросает издалека */
export const angry=()=>clamp((battle.space.calm-5)/8,0,1);
const moveSpeed=(f,run)=>((f.player?2.35:1.95+angry()*1.5)+.75*clamp(f.spd,.6,1.9))*(run?SPRINT:1)*(f.speed>0?1.15:1)*(f.slow>0?.68:1);
/* видно ли врага: между бойцами нет укрытия */
export const sees=(a,d,R=.12)=>clear(battle.space.F.solids,a.px,a.pz,d.px,d.pz,R);
/* достанет ли обычный удар отсюда */
export function inReach(a,d){const l=toward(a,d).l;return l<=REACH+.1||l<=REACH+LUNGE&&clear(battle.space.F.solids,a.px,a.pz,d.px,d.pz,GIRTH-.12)}
/* бежать к врагу и, когда он окажется рядом, вызвать fn */
export function chase(f,fn,t=2.6){f.chase={fn,t};battle.space.goal=null}

/* ---------- подбежать и ударить ----------
   Без объёма удар срабатывает сразу, как раньше. В объёме боец добегает
   (или долетает по дуге), и только тогда вызывается fn(достал ли). */
export function engage(a,d,fn,o={}){
 if(!battle.space){fn(true);return}
 if(a.rush&&!a.rush.to){a.rush.fns.push(fn);return}
 const g=toward(a,d);
 a.roll=null;a.chase=null;
 a.rush={d,fns:[fn],t:0,arc:o.arc||0,jump:!!o.jump,speed:o.speed||10,max:o.max||.62,dur:o.arc?clamp(g.l/9,.24,.62):0};
}
/* рывок в точку: сильный удар врага. По пути задевает только того, кто в опасной зоне */
function charge(a,d,x,z,fn,o={}){
 const l=Math.hypot(x-a.px,z-a.pz);
 a.roll=null;
 a.rush={d,to:{x,z},from:{x:a.px,z:a.pz},fns:[fn],t:0,arc:o.arc||0,speed:o.speed||12,max:.9,dur:o.arc?clamp(l/11,.3,.6):Math.max(.08,l/(o.speed||12)),sweep:!o.arc};
}
/* толчок, отскок, перелёт; arc — высота дуги, slam — если по дороге укрытие, боец ударится о него */
export function hop(f,dir,len,t=.2,o={}){f.roll={x:dir.x*len/t,z:dir.z*len/t,t,dur:t,arc:o.arc||0,slam:o.slam||null}}
export function hopBack(f,other,len){const g=toward(f,other);hop(f,{x:-g.x,z:-g.z},len)}
/* сильный удар отбрасывает: d летит от a, на льду дальше */
export function shove(d,a,len,slam){
 if(!battle.space||d.hp<=0||d.immortal>0)return;
 const g=toward(a,d),ice=poolAt(battle.space.F,d.px,d.pz)==='ice';
 d.rush=null;d.chase=null;hop(d,g,len*(ice?1.7:1),.18+len*.03,{slam});
}

/* удар сзади: враг поворачивается не мгновенно, и его можно обойти */
export function behind(a,d){
 const g=toward(d,a);
 return Math.cos(wrapAng(d.yaw-yawOf(g.x,g.z)))<-.3;
}
/* кто стоит выше: с холма удар сильнее */
export const above=(a,d)=>hillAt(battle.space.F,a.px,a.pz)-hillAt(battle.space.F,d.px,d.pz)>.38;

/* ---------- опасные зоны сильных ударов ----------
   strip — рывок по прямой, disc — прыжок в точку, cone — ульта веером, shot — бросок издалека.
   Укрытие обрывает полосу и закрывает от веера */
export function openZone(e,p,kind){
 const l=toward(e,p).l,z={kind,x:p.px,z:p.pz,yaw:e.yaw,total:battle.telegraph,lock:kind==='cone'?.44:.36,locked:false,
  max:kind==='cone'?4.6:kind==='shot'?11:clamp(l+1.7,4.4,9),half:kind==='cone'?.62:kind==='shot'?.34:.6,r:1.12,hit:null};
 z.len=z.max;battle.space.zone=z;aim(z,e,p);
}
export const CONE_RAYS=16;
function aim(z,e,p){
 const g=toward(e,p),S=battle.space.F.solids;
 z.yaw=yawOf(g.x,g.z);z.ox=e.px;z.oz=e.pz;
 if(z.kind==='disc'){z.x=p.px;z.z=p.pz;return}
 if(z.kind==='cone'){
  z.rays=z.rays||new Float32Array(CONE_RAYS+1);
  for(let i=0;i<=CONE_RAYS;i++){const a=z.yaw-z.half+2*z.half*i/CONE_RAYS;z.rays[i]=ray(S,z.ox,z.oz,Math.cos(a),-Math.sin(a),z.max,.05).d}
  return;
 }
 const q=ray(S,z.ox,z.oz,g.x,g.z,z.max,z.kind==='shot'?.2:GIRTH-.1);
 z.len=q.d;z.hit=q.hit;
}
export function inZone(z,f,pad=.2){
 if(!z||f.dodge>0||f.py>.32)return false;
 if(z.kind==='disc')return Math.hypot(f.px-z.x,f.pz-z.z)<z.r+pad;
 const dx=f.px-z.ox,dz=f.pz-z.oz,c=Math.cos(z.yaw),s=-Math.sin(z.yaw),along=dx*c+dz*s,side=Math.abs(-dx*s+dz*c);
 if(z.kind!=='cone')return along>-.3&&along<z.len+(z.hit?0:pad)&&side<z.half+pad;
 return Math.hypot(dx,dz)<z.max+pad&&(Math.abs(Math.atan2(side,along))<z.half||along>-.2&&side<.45)&&clear(battle.space.F.solids,z.ox,z.oz,f.px,f.pz,.05);
}
/* сильный удар врага: hit() если задело, miss(укрытие) если игрок ушёл из зоны; укрытие есть, если враг в него врезался */
export function releaseZone(e,p,hit,miss){
 const sp=battle.space,z=sp.zone;
 if(!z){engage(e,p,hit,{speed:12});return}
 const end=(ok,wall=null)=>{sp.zone=null;ok?hit():miss(wall)};
 z.fire=true;
 if(z.kind==='shot'){sp.zone=null;launched(e,p,Math.cos(z.yaw),-Math.sin(z.yaw),hit,miss);return}
 if(z.kind==='strip'){
  const c=Math.cos(z.yaw),s=-Math.sin(z.yaw);let x=e.px+c*z.len,q=e.pz+s*z.len;const l=Math.hypot(x,q);if(l>RING){x*=RING/l;q*=RING/l}
  charge(e,p,x,q,ok=>end(ok,ok?null:z.hit));
 }else if(z.kind==='disc')charge(e,p,z.x-Math.cos(z.yaw)*.5,z.z+Math.sin(z.yaw)*.5,()=>end(inZone(z,p)),{arc:clamp(toward(e,p).l*.3,1.1,2.2)});
 else{smashed(e,c=>inZone(z,{px:c.x,pz:c.z,dodge:0,py:0}));if(inZone(z,p))engage(e,p,()=>end(p.dodge<=0),{speed:15});else end(false)}
}

/* «Вверх» на стике — вглубь экрана. Куда смотрит камера, записывает картинка (sp.cam); в расчёте без картинки это «к врагу» */
function screenDir(f,g,x,y){
 const cam=battle.space.cam,ux=cam===null?g.x:Math.cos(cam),uz=cam===null?g.z:-Math.sin(cam);
 return{x:-uz*x+ux*y,z:ux*x+uz*y};
}
/* куда показывает большой палец: сам стик или то, где он был только что (палец часто соскальзывает за миг до кнопки) */
export function thumb(late=.2){
 const sp=battle.space,s=sp.stick;if(Math.hypot(s.x,s.y)>=.2)return s;
 return battle.time-sp.thumb.at<late?sp.thumb:null;
}
/* палец на стике и куда он ведёт: 1 — прямо на врага, -1 — прочь от него; без пальца null */
export function thumbTo(f,other){
 const s=battle.space.stick;return Math.hypot(s.x,s.y)<.2?null:leads(f,other,s.x,s.y);
}
export function leads(f,other,x,y){const l=Math.hypot(x,y)||1,g=toward(f,other),d=screenDir(f,g,x/l,y/l);return d.x*g.x+d.z*g.z}
/* палец ведёт в камень: герой не упирается и не дёргается, а плавно огибает его с той стороны, что ближе к пальцу */
function slip(f,d){
 let near=null,gap=.45,side=0;
 for(const s of blocks(battle.space)){
  if(s.off)continue;const x=s.x-f.px,z=s.z-f.pz,l=Math.hypot(x,z)||1e-3,R=s.r+GIRTH,g=l-R;if(g>=gap||x*d.x+z*d.z<=0)continue;
  const c=(d.x*z-d.z*x)/l;if(Math.abs(c)*l>R)continue;                       /* мимо */
  near={s,x:x/l,z:z/l};gap=g;side=Math.abs(c)<.2&&f.slipOn===s?f.slip:c>0?1:-1;
 }
 if(!near){f.slipOn=null;return d}
 f.slipOn=near.s;f.slip=side;
 const tx=near.z*side,tz=-near.x*side,w=smoothstep(1-Math.max(0,gap)/.45),x=d.x*(1-w)+tx*w,z=d.z*(1-w)+tz*w,l=Math.hypot(x,z)||1;
 return{x:x/l,z:z/l};
}
/* бросок в камень: если рядом с пальцем (до 50°) есть свободный путь, лучше он */
/* сколько можно пролететь под этим углом: до камня и с учётом края поля (вдоль края боец скользит, наружу не вылетает) */
function room(f,S,a,len,wide=GIRTH-.12){
 const x=Math.cos(a),z=Math.sin(a),nx=f.px+x*len,nz=f.pz+z*len,k=Math.min(1,RING/Math.hypot(nx,nz));
 return Math.min(len,ray(S,f.px,f.pz,x,z,len,wide).d,Math.hypot(nx*k-f.px,nz*k-f.pz));
}
function around(f,d,len,g){
 const S=blocks(battle.space),a0=Math.atan2(d.z,d.x),foe=a=>Math.cos(a)*g.x+Math.sin(a)*g.z,was=Math.max(.1,foe(a0));
 let best=room(f,S,a0,len),at=a0;if(best>len*.75)return d;
 for(const k of [.3,-.3,.6,-.6,.85,-.85,1.15,-1.15,1.5,-1.5]){
  if(Math.abs(k)>.9&&best>.8)break;                                                         /* сильно в сторону — только когда иначе герой остался бы на месте */
  const v=room(f,S,a0+k,len)-Math.abs(k)*.5-Math.max(0,foe(a0+k)-was)*6;if(v>best+.25){best=v;at=a0+k}      /* огибая камень, не сворачивает к врагу */
 }
 return{x:Math.cos(at),z:Math.sin(at)};
}
function escape(f,g){
 const sp=battle.space,z=sp.zone,S=blocks(sp),away=Math.atan2(-g.z,-g.x);let best=-99,d=null;
 for(let i=-4;i<=4;i++){
  const a=away+i*.36,x=Math.cos(a),q=Math.sin(a),nx=f.px+x*ROLL_L,nz=f.pz+q*ROLL_L;
  let v=room(f,S,a,ROLL_L,GIRTH-.1)-Math.abs(i)*.12-(poolAt(sp.F,nx,nz)==='lava'?3:0)+Math.random()*.15;
  if(z&&!inZone(z,{px:nx,pz:nz,dodge:0,py:0}))v+=1.6;
  if(v>best){best=v;d={x,z:q}}
 }
 return d;
}
export function dodgeRoll(f,other,sx,sy,held=true){
 const g=toward(f,other);let l=Math.hypot(sx,sy);
 /* палец только что отпустили, а вёл он к врагу, в камень или за край: это был разбег, а не направление уклонения */
 if(!held&&l){const q=screenDir(f,g,sx/l,sy/l);if(q.x*g.x+q.z*g.z>.2||room(f,blocks(battle.space),Math.atan2(q.z,q.x),ROLL_L)<ROLL_L*.75)l=0}
 const d=l>=.2?around(f,screenDir(f,g,sx/l,sy/l),ROLL_L,g):escape(f,g);
 hop(f,d,ROLL_L,ROLL_T);
 Object.assign(f.roll,{dodge:true,age:0,led:l>=.2});f.dodge=.36;f.rush=null;f.chase=null;f.saved=false;
}
/* палец довернули в самый миг нажатия: пока бросок только начался, он идёт за пальцем */
function steerRoll(f,other,dt){
 const r=f.roll;r.age+=dt;if(!f.player||r.age>(r.jump?.12:STEER))return;
 const s=battle.space.stick,l=Math.hypot(s.x,s.y);if(l<.35)return;
 const q=screenDir(f,toward(f,other),s.x/l,s.y/l),d=r.jump?q:around(f,q,ROLL_L*.8,toward(f,other)),v=Math.hypot(r.x,r.z),same=(d.x*r.x+d.z*r.z)/v;if(same>.985)return;
 if(same<.4){r.t=r.dur;if(r.dodge)f.dodge=Math.max(f.dodge,.34)}           /* развернулся: бросок начинается заново, полной длины */
 r.x=d.x*v;r.z=d.z*v;r.led=true;
}
/* прыжок туда, куда показывает палец, хоть через укрытие; без пальца — вперёд, к врагу */
export function leapAway(f,other){
 const s=thumb(),g=toward(f,other),l=s?Math.hypot(s.x,s.y):0,d=l?screenDir(f,g,s.x/l,s.y/l):g;
 f.rush=null;f.chase=null;hop(f,d,3.4,.42,{arc:1.25});f.roll.age=0;f.roll.jump=true;
}
/* палец ведёт не к врагу: прыжок должен идти за пальцем, а не бить */
export function leapsAside(f,other){
 const s=thumb();if(!s)return false;const l=Math.hypot(s.x,s.y),g=toward(f,other),d=screenDir(f,g,s.x/l,s.y/l);
 return d.x*g.x+d.z*g.z<.6;
}

/* ---------- движение за кадр ---------- */
function clampRing(f){const l=Math.hypot(f.px,f.pz);if(l>RING){f.px*=RING/l;f.pz*=RING/l;return true}return false}
function turnTo(f,yaw,rate,dt){f.yaw+=clamp(wrapAng(yaw-f.yaw),-rate*dt,rate*dt)}
/* в прыжке можно лететь над камнем, но сесть на него нельзя: ко второй половине прыжка бойца плавно сносит к краю. k — доля прыжка */
function softLand(f,k){
 const w=smoothstep((k-.35)/.62);if(w<=0)return;
 for(let n=0;n<2;n++)for(const s of battle.space.F.solids){const dx=f.px-s.x,dz=f.pz-s.z,m=(s.r+GIRTH)*w,q=dx*dx+dz*dz;if(q<m*m){const d=Math.sqrt(q)||1e-3;f.px=s.x+(q?dx/d:1)*m;f.pz=s.z+(q?dz/d:0)*m}}
}
const smoothstep=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function stepRush(f,dt){
 const r=f.rush,sp=battle.space;r.t+=dt;
 if(r.jump&&r.t<.13&&leapsAside(f,r.d)){leapAway(f,r.d);return}      /* прыжок-удар: палец довернули в сторону */
 const g=toward(f,r.d),ox=f.px,oz=f.pz;let done=false,ok=false;
 if(r.to){
  const k=Math.min(1,r.t/r.dur);
  f.px=r.from.x+(r.to.x-r.from.x)*k;f.pz=r.from.z+(r.to.z-r.from.z)*k;
  if(r.arc){f.py=Math.sin(k*Math.PI)*r.arc;softLand(f,k)}
  if(r.sweep){smashed(f);if(toward(f,r.d).l<REACH&&inZone(sp.zone,r.d))done=ok=true}
  if(!done&&k>=1)done=true;
 }else{
  const left=g.l-REACH*.92;
  const v=r.arc?Math.max(4,left/Math.max(dt,r.dur-r.t)):r.speed;
  const s=clamp(v*dt,0,Math.max(0,left));
  f.px+=g.x*s;f.pz+=g.z*s;
  if(r.arc){f.py=Math.sin(Math.min(1,r.t/r.dur)*Math.PI)*r.arc;softLand(f,r.t/r.dur);done=r.t>=r.dur;ok=g.l<=REACH+.5}
  else{pushOut(sp.F.solids,f);done=left<=s+.02||r.t>=r.max;ok=left<=s+.35}
  if(!r.arc&&left<r.speed*.09||r.arc&&r.dur-r.t<.12)f.action=Math.max(f.action,.24);   /* замах начинается чуть раньше касания */
  turnTo(f,yawOf(g.x,g.z),16,dt);
 }
 f.mvx=(f.px-ox)/dt;f.mvz=(f.pz-oz)/dt;f.sx=f.sz=0;
 if(done){f.rush=null;f.py=0;for(const fn of r.fns)fn(ok)}
}
/* идти к точке в обход укрытий; дорога уточняется несколько раз в секунду */
export function walkTo(f,x,z,dt){
 const w=f.way;
 if(!w||(w.t-=dt)<=0||(w.tx-x)**2+(w.tz-z)**2>.25)f.way={...wayTo(battle.space.F,f.px,f.pz,x,z),tx:x,tz:z,t:.18+Math.random()*.08};
 else if((w.x-f.px)**2+(w.z-f.pz)**2<.05)w.t=0;
 const q=f.way,gx=(q.x===q.tx&&q.z===q.tz?x:q.x)-f.px,gz=(q.x===q.tx&&q.z===q.tz?z:q.z)-f.pz,l=Math.hypot(gx,gz);
 return l<.02?{x:0,z:0,l:q.l}:{x:gx/l,z:gz/l,l:q.l};
}
/* игрок ткнул в землю: бежать туда; камень или край поля — встать рядом */
export function goTo(x,z){
 const b=battle,q={px:x,pz:z};pushOut(blocks(b.space),q,GIRTH+.05);const l=Math.hypot(q.px,q.pz),k=l>RING-.55?(RING-.55)/l:1;
 b.p.chase=null;b.space.goal={x:q.px*k,z:q.pz*k,t:5};
}
export function moveFighter(f,other,dt){
 const b=battle,sp=b.space,g=toward(f,other),ox=f.px,oz=f.pz,out=f.hp<=0||f.stun>0;
 f.dodge=Math.max(0,f.dodge-dt);f.might=Math.max(0,f.might-dt);
 if(out){if(f.rush){f.rush=null;f.py=0;if(sp.zone&&!f.player)sp.zone=null}f.windE=0;f.chase=null}
 if(f.rush){stepRush(f,dt);clampRing(f);return}
 let vx=0,vz=0,face=null,free=false,run=g.l>3,arc=0,slam=null,quick=0;
 if(f.roll){
  const r=f.roll;if(r.dodge||r.jump){steerRoll(f,other,dt);face=yawOf(r.x,r.z);quick=26}
  vx=r.x;vz=r.z;r.t-=dt;arc=r.arc;slam=r.slam;
  if(arc)f.py=Math.max(0,Math.sin(clamp(1-r.t/r.dur,0,1)*Math.PI))*arc;
  if(r.t<=0){f.roll=null;f.py=0}
 }else if(!out){
  const l=Math.hypot(sp.stick.x,sp.stick.y),auto=!f.player||b.af&&!l&&!sp.goal;let d=null,k=1;
  if(f.player&&l){                                    /* стик */
   d=screenDir(f,g,sp.stick.x/Math.max(1,l),sp.stick.y/Math.max(1,l));k=Math.min(1,l);sp.goal=null;f.chase=null;
   {const n=slip(f,d);k*=Math.hypot(d.x,d.z);d=n}f.bump=0;
   /* корпус смотрит туда, куда бежит; к врагу поворачивается, только если идёт прямо на него или бьёт */
   free=!(f.action>0)&&(g.l>3.2||d.x*g.x+d.z*g.z<.8);
  }else if(f.chase){                                  /* нажал «Атаку» издалека: добежать и ударить */
   if((f.chase.t-=dt)<=0)f.chase=null;
   else if(inReach(f,other)){const fn=f.chase.fn;f.chase=null;fn()}
   else{d=walkTo(f,other.px,other.pz,dt);free=g.l>3.2;run=g.l>5.5}
  }else if(f.player&&sp.goal){                        /* ткнул в землю: туда и бежит */
   d=walkTo(f,sp.goal.x,sp.goal.z,dt);free=g.l>3.2;
   if(d.l<.25||(sp.goal.t-=dt)<=0){sp.goal=null;d=null}
  }
  if(f.rush)return;
  if(!d&&auto&&(f.player||b.telegraph<=0&&f.windE<=0)){d=think(f,other,g,dt);if(d){free=!!d.free;k=d.k??1;run=run||!!d.run}}
  if(d&&(d.x||d.z)){
   /* упёрся в ящик или камень: чуть в сторону, чтобы соскользнуть */
   if(f.bump>0){f.bump-=dt;const c=Math.cos(.9*f.orbit),s=Math.sin(.9*f.orbit);d={x:d.x*c-d.z*s,z:d.x*s+d.z*c}}
   const v=moveSpeed(f,run)*k;vx=d.x*v;vz=d.z*v;face=free?yawOf(d.x,d.z):null;
  }
 }
 const pool=f.py<.1?poolAt(sp.F,f.px,f.pz):'';
 if(!f.roll&&!arc){
  if(pool==='mud'||pool==='bog'||pool==='lava'){const k=pool==='lava'?.85:.62;vx*=k;vz*=k}
  /* по льду боец скользит: разгоняется и тормозит медленно */
  const k=pool==='ice'?Math.min(1,dt*2.4):1;f.sx+=(vx-f.sx)*k;f.sz+=(vz-f.sz)*k;vx=f.sx;vz=f.sz;
 }else{f.sx=vx*.35;f.sz=vz*.35}
 /* отдача от ударов: f.vx в движке — толчок вперёд или назад */
 const push=f.vx*(f.player?1:-1)/60,w=windOn(f);
 f.px+=(vx+g.x*push+w.x)*dt;f.pz+=(vz+g.z*push+w.z)*dt;
 /* бойцы не проходят друг сквозь друга */
 const n=toward(f,other);
 if(n.l<BODY&&other.py<.3&&!arc){const k=BODY-n.l;f.px-=n.x*k;f.pz-=n.z*k}
 let wall=arc?(softLand(f,f.roll?1-f.roll.t/f.roll.dur:1),null):pushOut(blocks(sp),f);
 if(clampRing(f)&&slam)wall=wall||{edge:true};
 if(wall){
  if(slam&&f.roll){f.roll=null;f.py=0;slam(wall)}
  const c=Math.hypot(f.px-ox,f.pz-oz)/dt,want=Math.hypot(vx,vz);
  if(want>1&&c<want*.45){f.jam=(f.jam||0)+dt;if(!f.player&&f.jam>.35){smashed(f)}if(f.jam>.12&&!(f.bump>0)){f.bump=.4;if(Math.random()<.35)f.orbit*=-1}}else f.jam=0;
 }else f.jam=0;
 f.mvx=(f.px-ox)/dt;f.mvz=(f.pz-oz)/dt;
 /* рядом с врагом боец всегда лицом к нему, издалека смотрит, куда бежит; враг поворачивается медленнее,
    а при замахе и оглушении стоит как стоял */
 if(f.hp>0){
  const z=sp.zone;
  if(f.player)turnTo(f,face??yawOf(g.x,g.z),quick||12,dt);
  else if(f.stun<=0){if(z){if(!z.locked){aim(z,f,other);turnTo(f,z.yaw,14,dt)}}else turnTo(f,face??yawOf(g.x,g.z),face!==null?quick||8:3.6,dt)}
 }
}
export function stepSpace(dt){
 const b=battle,sp=b.space,z=sp.zone;
 b.dodgeCD=Math.max(0,b.dodgeCD-dt);b.hush=Math.max(0,b.hush-dt);
 if(Math.hypot(sp.stick.x,sp.stick.y)>=.2){sp.thumb.x=sp.stick.x;sp.thumb.y=sp.stick.y;sp.thumb.at=b.time}
 if(z&&!z.fire){
  if(b.telegraph<=0)sp.zone=null;                     /* удар сорван парированием или оглушением */
  else if(!z.locked&&b.telegraph<=z.lock)z.locked=true;
 }
 sp.calm=b.p.hp<sp.hpP-.5?0:sp.calm+dt;sp.hpP=b.p.hp;
 for(const s of sp.shots)s.t+=dt;
 sp.shots=sp.shots.filter(s=>s.t<.16);
 stepWild(dt);
}
