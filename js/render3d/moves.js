/* ============================================================
   Повадки героев: собственные движения каждого зверя поверх клипов скелета.

   Каждый кадр движение пишет, чего оно хочет, в каналы (подъём на задние лапы, взмах крыльев, поворот
   шеи, лапы, хвост). Каналы сглаживаются, поэтому удар может прервать любую позу без рывка, и только потом
   поворачивают кости. Мутации, чужие гены, снаряжение и раны висят на тех же костях и едут вместе с ними.
   На бой, здоровье и дальность удара движения не влияют.

   Оси модели: x вперёд, y вверх, z вправо. Подъём головы и передней части: поворот вокруг z в плюс.
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';
import { poseWings } from './strip.js';
import { gaitLegs, gaitPlan } from './gait.js';
import { voicePose } from './dance.js';

const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);
const _q=new THREE.Quaternion(),_p=new THREE.Quaternion(),_pi=new THREE.Quaternion(),_v=new THREE.Vector3(),_m=new THREE.Matrix4(),_s=new THREE.Vector3(),_o=new THREE.Vector3(),PV=new THREE.Vector3();
const sin=Math.sin,PI=Math.PI,abs=Math.abs;
const sm=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const env=(u,a=.2,b=.8)=>sm(u,0,a)*(1-sm(u,b,1));

/* ---------- кости ---------- */
function bones(rig){
 if(rig.bones)return rig.bones;const o=rig.bones={};
 rig.scene.traverse(b=>{if(b.isBone&&!o[b.name])o[b.name]=b});return o;
}
/* запомнить кость такой, какой её оставил клип: перед следующим шагом вернём */
function touch(rig,b){
 const S=rig.mv.saved;let r=S.get(b);if(!r)S.set(b,r={q:new THREE.Quaternion(),p:new THREE.Vector3(),s:new THREE.Vector3(),on:false});
 if(!r.on){r.on=true;r.q.copy(b.quaternion);r.p.copy(b.position);r.s.copy(b.scale)}
}
function frame(rig,b){_m.identity();for(let p=b.parent;p&&p!==rig.scene;p=p.parent){p.updateMatrix();_m.premultiply(p.matrix)}return _m}
/* повернуть кость вокруг оси модели; с точкой опоры кость ещё и переезжает по дуге */
export function rot(rig,name,ax,a,piv){
 const b=bones(rig)[name];if(!b||abs(a)<1e-4)return;
 if(!rig.mv)rig.mv=fresh(rig);
 touch(rig,b);frame(rig,b).decompose(_o,_p,_s);
 _q.setFromAxisAngle(ax,a).multiply(_p).premultiply(_pi.copy(_p).invert());
 b.quaternion.premultiply(_q);
 if(piv){_v.copy(piv).applyMatrix4(_m.invert());b.position.sub(_v).applyQuaternion(_q).add(_v)}
}
function shift(rig,name,x,y,z){
 const b=bones(rig)[name];if(!b||!x&&!y&&!z)return;touch(rig,b);
 frame(rig,b).decompose(_o,_p,_s);b.position.add(_v.set(x,y,z).applyQuaternion(_pi.copy(_p).invert()).divide(_s));
}

/* ---------- каналы ----------
   rear подъём, low приседание, px/py сдвиг, roll/pitch/yaw всё тело, bx/by/bz туловище, n* шея, h* голова,
   tx/ty/tz хвост, L/R передние лапы (z вперёд, x в сторону), l/r задние, wf/wa/wy крылья (wd: насколько левое ниже правого, wb: расправлены во всю длину), ear уши, sq объём, jaw клюв (0 закрыт, 1 настежь) */
const CH=['rear','low','px','py','roll','pitch','yaw','bx','by','bz','nx','ny','nz','hx','hy','hz','tx','ty','tz','Lz','Rz','Lx','Rx','lz','rz','wf','wa','wy','wd','wb','ear','sq','jaw'];
const zero=()=>{const o={};for(const k of CH)o[k]=0;return o};
const fresh=rig=>({saved:new Map(),c:zero(),w:zero(),cur:null,u:0,wait:.9+(rig.id*.37)%1,last:-1,act:0,st:9,sk:0,big:false,spin:9,seed:rig.id*7.3+1,flap:0,spread:0});
const rnd=M=>{M.seed=(M.seed*16807+11)%2147483647;return (M.seed%1000)/1000};

/* где у четвероногого таз, вокруг которого он встаёт, и насколько высоко встаёт */
const HIP={1:[-.62,.50,.95],3:[-.62,.50,1.15],5:[-.50,.45,1.15],6:[-.20,.30,1.10],7:[-.25,.32,1.10]};
const BI={0:[-.10,.55],2:[-.05,.45],4:[.05,.72],8:[-.05,.60]};       /* двуногие наклоняются вокруг таза */

const BIRD=id=>id===0||id===2||id===8;                  /* у птиц свои крылья: ими взмахивают в уклонении */

/* ---------- повадки ----------
   home: что герой делает в капсуле; hit: удары; big(p): замах сильного удара; run(v, p): на ходу, v — от шага (0) до бега (1), p — фаза круга шагов; win: победа */
const dig=(c,t,e)=>{c.low+=.03*e;c.nz-=.34*e;c.hz-=.20*e;c.Lz+=(.22+.62*sin(t*13))*e;c.Rz+=(.22-.62*sin(t*13))*e;c.tz+=.3*e;c.by+=sin(t*13)*.05*e};
const shake=(c,t,e)=>{c.bx+=sin(t*27)*.13*e;c.nx+=sin(t*27-.8)*.22*e;c.hx+=sin(t*27-1.4)*.20*e;c.tx+=sin(t*27)*.3*e;c.ty+=sin(t*27+1)*.35*e;c.ear+=sin(t*27)*.3*e};
const beat=(c,t,e,w=11,a=.55,b=.62)=>{c.wf+=e;c.wa+=(a+b*sin(t*w))*sm(e,.3,1);c.wy+=.18*sin(t*w+1.3)*e};
export const HAB=[
 /* гусь: бьёт крыльями, шипит с вытянутой шеей, чистит перья, трясёт хвостом */
 {home:[
  [2.9,(c,u,t)=>{const e=env(u,.14,.86);beat(c,t,e);c.rear+=.30*e;c.nz+=.12*e;c.hz+=.10*e;c.py+=.035*abs(sin(t*11))*e;c.ty+=sin(t*9)*.15*e}],
  [2.6,(c,u,t)=>{const e=env(u,.2,.82);c.nz-=1.30*e;c.hz+=1.10*e;c.ny+=sin(t*3.4)*.22*e;c.rear-=.08*e;c.wf+=.55*e;c.wa+=(.25+.10*sin(t*16))*e;c.tz-=.2*e;c.jaw+=.62*e}],
  [3.2,(c,u,t)=>{const e=env(u,.22,.80);c.ny+=2.3*e;c.hy+=.55*e;c.nz+=.62*e;c.hz+=(.70+.18*sin(t*13))*e}],
  [1.5,(c,u,t)=>{const e=env(u,.2,.75);c.ty+=sin(t*24)*.45*e;c.bx+=sin(t*24)*.05*e;c.tz+=.15*e;c.nz+=.1*e}]],
  hit:[(c,e,t)=>{c.jaw+=.55*e;c.nz-=.85*e;c.hz+=.35*e;c.px+=.10*e;c.wf+=.8*e;c.wa+=.25*e},
       (c,e,t)=>{c.jaw+=.45*e;c.rear+=.25*e;c.wf+=e;c.wa+=1.35*e;c.wy-=.55*e;c.py+=.10*e;c.nz-=.25*e}],
  big:(c,p,t)=>{c.jaw+=.7*p;beat(c,t,p,14,.30,.60);c.rear+=.42*p;c.nz+=.18*p;c.hz+=.15*p;c.py+=.10*p},
  run:(c,v,p)=>{const r=sm(v,.35,.95);c.wf+=.85*r;c.wa+=(.40+.42*sin(2*p))*r;c.nz-=(.06*v+.46*r);c.hz+=(.05*v+.40*r);c.px+=.03*r},win:0},
 /* капибара: садится, стрижёт ушами, отряхивается, зевает */
 {home:[
  [3.6,(c,u,t)=>{const e=env(u,.2,.82);c.rear+=.85*e;c.hz-=.08*e;c.ny+=sin(t*1.3)*.25*e;c.ear+=Math.pow(Math.max(0,sin(t*6)),6)*.6*e;c.Lz-=.35*e;c.Rz-=.35*e}],
  [1.7,(c,u,t)=>shake(c,t,env(u,.2,.75))],
  [2.8,(c,u,t)=>{const e=env(u,.3,.7);c.nz+=.32*e;c.hz+=.42*e;c.hx+=.10*sin(t*2)*e;c.low+=.03*e;c.ear-=.4*e}],
  [2.4,(c,u,t)=>{const e=env(u);c.Lz+=sin(t*12)*.42*e;c.nz-=.28*e;c.hz-=.2*e;c.by+=.08*e}]],
  hit:[(c,e)=>{c.nz-=.35*e;c.hz+=.10*e;c.px+=.16*e;c.low+=.05*e},
       (c,e)=>{c.rear+=.28*e;c.nz+=.25*e;c.hz-=.35*e;c.px+=.12*e;c.Lz+=.5*e;c.Rz+=.5*e}],
  big:(c,p,t)=>{c.rear+=.92*p;c.nz+=.10*p;c.Lz+=(.15+.18*sin(t*13))*p;c.Rz+=(.15-.18*sin(t*13))*p;c.ear-=.5*p},
  run:(c,v,p)=>{c.nz-=.05*v+.10*sin(p)*sm(v,.6,1);c.ear-=.4*v},win:0},
 /* сова: взлетает на месте, вертит головой, качает ею по кругу, распушается */
 {home:[
  [3.2,(c,u,t)=>{const e=env(u,.16,.84);beat(c,t,e,9.5,.50,.72);c.py+=(.26+.05*sin(t*9.5+2))*sm(e,.35,1);c.lz-=.35*e;c.rz-=.35*e;c.rear+=.12*e}],
  [3.8,(c,u,t)=>{const e=env(u,.14,.88),k=sm(u,.10,.30)-2*sm(u,.42,.62)+sm(u,.80,.95);c.ny+=1.75*k*e;c.hz-=.05*e}],
  [2.4,(c,u,t)=>{const e=env(u);c.nx+=sin(t*4.4)*.30*e;c.nz+=Math.cos(t*4.4)*.14*e;c.hx+=sin(t*4.4)*.25*e;c.low+=.02*sin(t*4.4)*e}],
  [2.2,(c,u,t)=>{const e=env(u,.25,.75);c.sq+=.07*e;c.bx+=sin(t*25)*.06*e;c.nx+=sin(t*25-1)*.10*e;c.nz-=.1*e}]],
  hit:[(c,e)=>{c.wf+=e;c.wa+=.15*e;c.py+=.16*e;c.rear+=.42*e;c.lz+=1.15*e;c.rz+=1.15*e;c.px+=.10*e},
       (c,e)=>{c.wf+=e;c.wa+=1.25*e;c.wy-=.5*e;c.nz-=.30*e;c.px+=.14*e;c.py+=.08*e}],
  big:(c,p,t)=>{beat(c,t,p,12,.35,.70);c.py+=.40*p;c.rear+=.25*p;c.lz+=.45*p;c.rz+=.45*p},
  run:(c,v,p)=>{const r=sm(v,.35,.85);c.wf+=r;c.wa+=(.45+.55*sin(p+.6))*r;c.rear-=.16*r+.05*v;c.nz+=.10*r},win:0},
 /* росомаха: встаёт столбиком и нюхает воздух, роет, отряхивается, рычит */
 {home:[
  [3.8,(c,u,t)=>{const e=env(u,.18,.84);c.rear+=1.08*e;c.ny+=sin(t*1.7)*.40*e;c.hz+=(.12+.06*sin(t*15))*e;c.Lz-=.85*e;c.Rz-=.75*e}],
  [2.4,(c,u,t)=>dig(c,t,env(u))],
  [1.7,(c,u,t)=>shake(c,t,env(u,.2,.75))],
  [2.3,(c,u,t)=>{const e=env(u,.2,.8);c.low+=.05*e;c.nz-=.22*e;c.hz+=.28*e;c.hx+=sin(t*19)*.07*e;c.tz+=.45*e;c.rear+=.10*e}]],
  hit:[(c,e)=>{c.rear+=.62*e;c.by+=.38*e;c.Rz+=1.05*e;c.Lz-=.4*e;c.px+=.10*e;c.nz-=.15*e},
       (c,e)=>{c.rear+=.62*e;c.by-=.38*e;c.Lz+=1.05*e;c.Rz-=.4*e;c.px+=.10*e;c.nz-=.15*e}],
  big:(c,p,t)=>{c.rear+=1.10*p;c.hz+=.22*p;c.hx+=sin(t*21)*.05*p;c.Lz+=.75*p;c.Rz+=.75*p;c.Lx-=.35*p;c.Rx+=.35*p;c.tz+=.3*p},
  run:(c,v,p)=>{c.nz-=.10*v+.08*sin(p)*sm(v,.4,.9);c.tz+=(.3+.12*sin(p+1))*v},win:0},
 /* енот: моет лапки, вскидывает руки, пританцовывает, озирается */
 {home:[
  [3.4,(c,u,t)=>{const e=env(u,.18,.84);c.Lz+=(.75+.24*sin(t*12))*e;c.Rz+=(.75-.24*sin(t*12))*e;c.Lx+=.16*e;c.Rx-=.16*e;c.nz-=.18*e;c.hz-=.22*e;c.rear-=.06*e;c.ty+=sin(t*2.6)*.35*e}],
  [2.4,(c,u,t)=>{const e=env(u,.2,.8);c.Lz+=(1.45+.15*sin(t*14))*e;c.Rz+=(1.45-.15*sin(t*14))*e;c.Lx-=.55*e;c.Rx+=.55*e;c.rear+=.12*e;c.py+=.03*abs(sin(t*7))*e;c.hz+=.12*e;c.tz+=.35*e}],
  [3.0,(c,u,t)=>{const e=env(u);c.roll+=sin(t*6)*.10*e;c.bx-=sin(t*6)*.08*e;c.Lz+=(.5+.45*sin(t*6))*e;c.Rz+=(.5-.45*sin(t*6))*e;c.py+=.045*abs(sin(t*6))*e;c.ty+=sin(t*6)*.5*e}],
  [2.8,(c,u,t)=>{const e=env(u),k=sm(u,.1,.3)-2*sm(u,.45,.65)+sm(u,.85,1);c.ny+=.55*k;c.hz+=.05*e;c.Lz+=.35*e;c.Rz+=.35*e;c.ty-=.4*k}]],
  hit:[(c,e)=>{c.Lz+=1.35*e;c.Rz-=.3*e;c.by-=.30*e;c.rear-=.18*e;c.px+=.12*e},
       (c,e)=>{c.Rz+=1.35*e;c.Lz-=.3*e;c.by+=.30*e;c.rear-=.18*e;c.px+=.12*e}],
  big:(c,p,t)=>{c.Lz+=(1.5+.12*sin(t*20))*p;c.Rz+=(1.5-.12*sin(t*20))*p;c.Lx-=.55*p;c.Rx+=.55*p;c.rear+=.20*p;c.tz+=.4*p;c.hz+=.12*p},
  run:(c,v,p)=>{const a=(.30+.25*sm(v,.3,.9))*sin(p);c.rear-=.05+.16*v;c.Lz+=.12+.20*v+a;c.Rz+=.12+.20*v-a;c.nz+=.10*v;c.tz+=.25*v;c.ty+=.16*sin(p)},win:1},
 /* медоед: роет когтями, встаёт и машет лапами, отряхивается, задирает хвост и рычит */
 {home:[
  [2.7,(c,u,t)=>dig(c,t,env(u,.18,.84))],
  [3.2,(c,u,t)=>{const e=env(u,.18,.84);c.rear+=1.05*e;c.Lz+=(-.35+.42*sin(t*8))*e;c.Rz+=(-.35-.42*sin(t*8))*e;c.ny+=sin(t*2)*.25*e;c.hz+=.10*e}],
  [2.3,(c,u,t)=>{const e=env(u,.2,.8);c.tz+=.9*e;c.low+=.05*e;c.nz-=.15*e;c.hz+=.25*e;c.hx+=sin(t*20)*.08*e;c.ty+=sin(t*5)*.2*e}],
  [1.6,(c,u,t)=>shake(c,t,env(u,.2,.75))]],
  hit:[(c,e)=>{c.rear+=.55*e;c.Lz+=.95*e;c.Rz+=.95*e;c.px+=.14*e;c.nz-=.30*e},
       (c,e)=>{c.low+=.04*e;c.nz-=.30*e;c.hz+=.35*e;c.hx+=.45*e;c.px+=.20*e}],
  big:(c,p,t)=>{c.rear+=1.12*p;c.Lz+=(.35+.55*sin(t*14))*p;c.Rz+=(.35-.55*sin(t*14))*p;c.hz+=.18*p;c.tz+=.5*p},
  run:(c,v,p)=>{c.nz-=.16*v;c.hz+=.14*v;c.tz+=.35+.45*v;c.ty+=.10*sin(p)},win:1},
 /* опоссум: притворяется мёртвым, встаёт, шипит и качается, крутит хвостом */
 {home:[
  [5.0,(c,u,t)=>{const e=env(u,.10,.86),tw=Math.pow(Math.max(0,sin(t*2.1)),18);c.roll+=1.42*e;c.py+=.15*e;c.nz-=.25*e;c.hz-=.2*e;c.Lz+=(.55+.3*tw)*e;c.Rz+=.35*e;c.lz-=(.4+.35*tw)*e;c.rz-=.3*e;c.tz+=.3*e;c.ny-=sm(u,.62,.70)*(1-sm(u,.76,.82))*.55}],
  [3.2,(c,u,t)=>{const e=env(u,.18,.84);c.rear+=1.05*e;c.ny+=sin(t*1.9)*.35*e;c.hz+=.06*sin(t*14)*e;c.Lz-=.6*e;c.Rz-=.5*e}],
  [2.6,(c,u,t)=>{const e=env(u,.2,.8);c.low+=.03*e;c.nz-=.10*e;c.hz+=.32*e;c.by+=sin(t*3.6)*.10*e;c.ny+=sin(t*3.6)*.25*e;c.tz+=.6*e}],
  [2.6,(c,u,t)=>{const e=env(u);c.ty+=sin(t*4.5)*.75*e;c.tz+=(.35+.4*Math.cos(t*4.5))*e;c.ny-=.35*e}]],
  hit:[(c,e)=>{c.nz-=.18*e;c.hz+=.38*e;c.px+=.22*e;c.tz+=.4*e},
       (c,e)=>{c.rear+=.50*e;c.Rz+=.95*e;c.Lz+=.35*e;c.by+=.25*e;c.px+=.12*e}],
  big:(c,p,t)=>{c.rear+=1.0*p;c.hz+=.30*p;c.ny+=sin(t*17)*.09*p;c.Lz+=.45*p;c.Rz+=.45*p;c.tz+=.8*p},
  run:(c,v,p)=>{c.nz-=.06*v;c.tz+=.15+.3*v;c.ty+=.30*sin(p-.8)},win:1},
 /* хомяк: садится и умывается, семенит, надувается, подпрыгивает */
 {home:[
  [3.8,(c,u,t)=>{const e=env(u,.15,.86);c.rear+=1.0*e;c.Lz+=(1.0+.30*sin(t*13))*e;c.Rz+=(1.0+.30*sin(t*13+.5))*e;c.Lx+=.35*e;c.Rx-=.35*e;c.hz-=(.34+.10*sin(t*13))*e;c.hx+=sin(t*3)*.12*e}],
  [2.4,(c,u,t)=>{const e=env(u);c.Lz+=sin(t*24)*.6*e;c.Rz-=sin(t*24)*.6*e;c.lz-=sin(t*24)*.6*e;c.rz+=sin(t*24)*.6*e;c.py+=.02*abs(sin(t*24))*e;c.nz+=.06*e;c.bz+=sin(t*24)*.03*e}],
  [2.2,(c,u,t)=>{const e=env(u,.3,.7);c.sq+=.11*e;c.rear+=.55*e;c.Lz-=.3*e;c.Rz-=.3*e;c.hx+=sin(t*22)*.05*e}],
  [1.8,(c,u,t)=>{const e=env(u,.12,.88);c.py+=.24*abs(sin(u*PI*3))*e;c.rear+=.22*e;c.Lz+=.45*e;c.Rz+=.45*e}]],
  hit:[(c,e)=>{c.py+=.16*e;c.px+=.20*e;c.rear+=.30*e;c.Lz+=1.0*e;c.Rz+=1.0*e},
       (c,e)=>{c.rear+=.75*e;c.Rz+=1.1*e;c.Lz-=.2*e;c.by+=.35*e;c.px+=.10*e}],
  big:(c,p,t)=>{c.rear+=1.05*p;c.sq+=.12*p;c.Lz+=(.35+.45*sin(t*18))*p;c.Rz+=(.35-.45*sin(t*18))*p;c.py+=.05*abs(sin(t*18))*p},
  run:(c,v,p)=>{c.nz-=.05*v;c.ear-=.35*v},win:3},
 /* петух: кукарекает, вытянувшись на носках, роет землю лапами, клюёт, вертит головой рывками, хлопает крыльями.
    Бьёт клювом, потом лапами в прыжке; каждый третий удар, шпоры, — обеими лапами с оборотом корпуса */
 {home:[
  [3.6,(c,u,t)=>{const f=env(u,.06,.30)*(1-sm(u,.26,.34)),e=env(u,.36,.86);beat(c,t,f,15,.55,.60);c.py+=.03*f;c.rear+=.20*f+.34*e;c.nz+=.10*f+.30*e;c.hz+=.34*e+.03*sin(t*26)*e;c.jaw+=(.85+.12*sin(t*26))*e;c.tz+=.18*e;c.wf+=.35*e;c.wa+=.12*e}],
  [3.4,(c,u,t)=>{const e=env(u,.14,.84),k=t*8.5,l=Math.pow(Math.max(0,sin(k)),2),r=Math.pow(Math.max(0,sin(k+PI)),2),one=sin(t*2.1)>0;c.rear-=.34*e;c.nz-=.28*e;c.hz-=.22*e;(one?c.lz-=(.85*l-.20)*e:c.rz-=(.85*r-.20)*e);c.tz-=.25*e;c.by+=(one?.06:-.06)*e;c.py+=.012*(l+r)*e}],
  [3.0,(c,u,t)=>{const e=env(u,.16,.86),k=Math.pow(abs(sin(t*4.6)),5);c.rear-=(.42+.10*k)*e;c.nz-=(.62+.42*k)*e;c.hz-=(.30+.16*k)*e;c.jaw+=.30*k*e;c.tz-=.30*e;c.ny+=.22*Math.round(sin(t*1.7)*1.4)*e*(1-k)}],
  [3.2,(c,u,t)=>{const e=env(u,.10,.90),q=Math.round(sin(t*2.3+sin(t*.9)*2)*2)/2;c.ny+=.62*q*e;c.hx+=.22*Math.round(sin(t*3.1))*e;c.nz+=.12*e;c.hz+=.06*e}],
  [1.6,(c,u,t)=>{const e=env(u,.18,.78);beat(c,t,e,17,.55,.62);c.rear+=.26*e;c.py+=.05*abs(sin(t*17))*e;c.nz+=.12*e;c.tz+=.12*e;c.bx+=sin(t*23)*.05*e}]],
  hit:[(c,e)=>{c.jaw+=.35*e;c.rear-=.30*e;c.nz-=.70*e;c.hz+=.20*e;c.px+=.14*e;c.wf+=.6*e;c.wa+=.35*e;c.tz-=.15*e},
       (c,e)=>{c.py+=.20*e;c.px+=.10*e;c.rear+=.52*e;c.lz+=1.35*e;c.rz+=.75*e;c.wf+=e;c.wa+=1.05*e;c.wy-=.35*e;c.nz-=.10*e;c.jaw+=.25*e},
       (c,e)=>{c.py+=.30*e;c.px+=.16*e;c.rear+=.72*e;c.lz+=1.30*e;c.rz+=1.45*e;c.by+=.40*e;c.wf+=e;c.wa+=1.35*e;c.wy-=.45*e;c.jaw+=.45*e}],
  big:(c,p,t)=>{c.jaw+=.55*p;beat(c,t,p,15,.55,.55);c.py+=.16*p;c.rear+=.46*p;c.lz+=(.45+.25*sin(t*15))*p;c.rz+=(.45-.25*sin(t*15))*p;c.nz+=.20*p;c.hz+=.12*p;c.tz+=.2*p},
  run:(c,v,p)=>{const r=sm(v,.35,.95),w=1-r,k=((p/PI)%1+1)%1,n=k<.65?k/.65*.5-.25:.25-(k-.65)/.35*.5;      /* голова едет назад относительно тела, потом рывок вперёд */
   c.nz+=n*.62*w*sm(v,.03,.15);c.hz-=n*.55*w*sm(v,.03,.15);c.wf+=.80*r;c.wa+=(.35+.38*sin(2*p))*r;c.rear-=.18*r;c.nz-=.22*r;c.hz+=.22*r;c.tz-=.10*r},win:0}
];

/* модель пересобрали (докачались детали): герой продолжает движение с того же места */
export function keepMoves(from,to){
 const a=from?.userData.rig,b=to?.userData.rig;if(a?.mv&&b&&a.id===b.id){b.mv={...a.mv,c:{...a.mv.c},saved:new Map()};b.lastT=a.lastT}
}

/* ---------- кадр ---------- */
/* до шага клипа возвращаем костям их позу: клип пишет только то, что изменилось */
export function movesPre(rig){
 if(!rig.mv)return;
 for(const [b,r] of rig.mv.saved)if(r.on){r.on=false;b.quaternion.copy(r.q);b.position.copy(r.p);b.scale.copy(r.s)}
}
export function movesFrame(rig,t,dt,s){
 const H=HAB[rig.id];if(!H)return;
 const M=rig.mv||(rig.mv=fresh(rig)),w=M.w,c=M.c,act=abs(s.action||0),fight=s.action!=null;
 for(const k of CH)w[k]=0;
 let rate=20;if(rig.gen)for(const m of rig.gen.move)m.steps=false;
 if(s.roll&&!M.roll)M.spin=0;
 /* походка: где стоят лапы и как качается тело. Кувырком и прыжком лапы от земли отрываются */
 const B=fight?gaitPlan(rig,s,dt,M,M.spin<.30):null,G=B?M.g:null;
 if(s.dead){w.wf=.9;w.wa=1.25;w.nz=-.25;w.jaw=.30;w.Lz=.3;w.Rz=.2;rate=5;M.cur=null}
 else if(!fight){
  /* капсула: повадки по очереди, между ними герой просто дышит */
  if(!M.cur){M.wait-=dt;if(M.wait<=0){let k=M.last<0?0:Math.floor(rnd(M)*H.home.length);if(k===M.last)k=(k+1)%H.home.length;M.last=k;M.cur=H.home[k];M.u=0}}
  if(M.cur){M.u+=dt/M.cur[0];if(M.u>=1){M.cur=null;M.wait=1.2+rnd(M)*2.2}else M.cur[1](w,M.u,t)}
 }else{
  rate=20;
  const v=G?sm(G.v,.3,3.6)*G.go:Math.min(1,abs(s.vel||0)/70),stun=s.stun>0,ph=G?(G.ph-G.o[0])*2*PI:t*15;
  if(act>.05&&M.act<=.05&&act>.5){M.st=0;M.sk^=1}                    /* удары чередуются */
  M.act=act;M.st+=dt;
  M.roll=!!s.roll;M.spin+=dt;
  const p=Math.max(s.heavy||0,s.wind&&s.heavy==null?s.wind:0);
  if(p>.3)M.big=true;else if(M.st>.6)M.big=false;
  if(s.dance){const d=s.dance.w;for(const q in d)w[q]+=d[q];M.cur=null;rate=26}
  else if(s.won){const h=H.home[H.win];M.cur=null;M.u=(M.u+dt/h[0]);if(M.u>.78)M.u=.24;h[1](w,M.u,t);rate=9}
  else if(s.intro){const h=H.home[H.win];M.u=Math.min(1,M.u+dt/h[0]*1.25);h[1](w,M.u,t);rate=11}
  else if(stun){w.low+=.05;w.nz-=.28;w.nx+=sin(t*7)*.28;w.hx+=sin(t*7-.7)*.22;w.roll+=sin(t*3.5)*.09;w.wf+=.6;w.wa+=1.1+.1*sin(t*5);w.ear-=.5;w.tz-=.3}
  else{
   if(p>0)H.big(w,sm(p,0,.55),t);
   else if((G?G.go>.05:v>.1)&&M.st>.35)H.run(w,G?v:sm(v,.1,.8),ph);
   if(M.st<.5){const e=sm(M.st,0,.07)*(1-sm(M.st,.16,.48));H.hit[s.spur&&H.hit[2]?2:M.sk](w,e*(M.big?1.25:1),t);rate=34}
   if(p<=0&&v<.1&&M.st>1.2){                                             /* стойка: перетаптывается и следит */
    const q=Math.pow(Math.max(0,sin(t*.9+rig.id)),6);w.low+=.015*(1+sin(t*4.2));w.by+=sin(t*2.1)*.05;w.ty+=sin(t*3)*.18;w.nz-=.06;
    if(BIRD(rig.id)){w.wf+=.5*sm(q,.2,.8);w.wa+=.2*q}else if(rig.id===4){w.Lz+=.45+.12*sin(t*5);w.Rz+=.45-.12*sin(t*5)}else w.rear+=.30*q;
   }
  }
  const h=Math.min(1,(s.hit||0)*2.6);if(h){w.rear+=.22*h;w.nz+=.20*h;w.hz-=.25*h;w.px-=.08*h;w.wf+=.6*h;w.wa+=.9*h;w.Lz+=.35*h;w.Rz+=.2*h;w.jaw+=.5*h;rate=30}
  if(s.voice&&!s.dance){const e=M.st<.5?sm(M.st,0,.07)*(1-sm(M.st,.16,.48)):0;voicePose(w,s.voice,Math.max(e,p,stun?1:0),v)}
  if(M.spin<.34){w.wf+=1;w.wa+=.4+.9*sin(M.spin*20);w.low+=BIRD(rig.id)?0:.06;w.py+=(BIRD(rig.id)?.30:.12)*sin(M.spin/.34*PI);rate=30}
 }
 /* чужие крылья на звере без своих: он взмахивает ими в повадках, на бегу и в ударе */
 if(rig.winged==null)rig.winged=!BIRD(rig.id)&&/g[02]a@|hive\.IVb/.test(rig.look||'');
 if(rig.winged&&!s.dead){
  w.wf=1;
  if(!fight||s.won||s.intro)w.wa+=(.45+.55*sin(t*10))*sm(sin(t*.8+rig.id),-.1,.3);
  else{const v=G?sm(G.v,.5,3)*G.go:Math.min(1,abs(s.vel||0)/70),e=M.st<.5?sm(M.st,0,.07)*(1-sm(M.st,.16,.48)):0,p=M.big||s.heavy>0?1:0;w.wa+=e*1.1+(1-e)*Math.max(v,p)*(.42+.55*sin(t*14))}
 }
 const k=1-Math.exp(-dt*rate);for(const q of CH){c[q]+=(w[q]-c[q])*k;if(abs(c[q])<1e-4)c[q]=0}
 const say=s.dead?0:Math.max(s.voice?.beak||0,s.dance?.beak||0);if(say>c.jaw)c.jaw=say;            /* клюв успевает за каждым слогом */
 M.flap=c.wa*Math.min(1,c.wf);M.spread=Math.min(1,c.wf);M.sweep=c.wy;M.arm=[c.Lz,c.Rz];      /* этим же машут крылья мутаций и чужие крылья */
 apply(rig,c,M,B);
 /* упавший лежит на земле боком, а не наполовину в ней */
 M.down=s.dead?(M.down||0)+(1-(M.down||0))*(1-Math.exp(-dt*7)):0;if(M.down>.01)shift(rig,'root',0,0,-SIDE[rig.id]*M.down);
 if(B)gaitLegs(rig,s,dt,M,b=>touch(rig,b),freeLegs(rig,c,M));
}
const SIDE=[.19,.26,.22,.33,.42,.27,.33,.27,.20];                            /* половина толщины тела */
/* какие лапы сейчас заняты не ходьбой: бьют, машут, оторвались вместе с телом (0 — стоит на земле, 1 — свободна) */
const FREE={},HOVER={FL:1,FR:1,BL:1,BR:1,L:1,R:1};
function freeLegs(rig,c,M){
 if(rig.evo?.lift)return HOVER;                                         /* сова-призрак парит, лапы висят */
 const id=rig.id,roll=M.spin<.34&&id>=5&&id<8?1:0,up=HIP[id]?sm(c.rear,.12,.42):0,on=(a,b=0)=>Math.max(roll,sm(abs(a)+abs(b),.16,.55));
 if(HIP[id]){FREE.FL=Math.max(up,on(c.Lz,c.Lx));FREE.FR=Math.max(up,on(c.Rz,c.Rx));FREE.BL=on(c.lz);FREE.BR=on(c.rz)}
 else if(id===4){FREE.BL=on(c.lz);FREE.BR=on(c.rz)}else{FREE.L=on(c.lz);FREE.R=on(c.rz)}
 return FREE;
}
const K={};
function apply(rig,c0,M,W){
 const id=rig.id,hip=HIP[id],bi=BI[id],B=bones(rig);if(!B.body)return;let c=c0;
 if(W){                                                               /* раскачка шага; голова при этом держится ровнее тела */
  c=Object.assign(K,c0);const y=M.g.off+W.yaw;c.yaw+=y;c.ny-=M.g.off*.95+W.yaw*.8;c.nx-=W.roll*.7;c.nz-=W.pitch*.55;
  rot(rig,'root',X,W.roll,PV.set(0,.12,0));rot(rig,'root',Z,W.pitch,PV.set(hip?hip[0]*.4:0,hip?hip[1]:bi[1],0));
  shift(rig,'root',0,W.y-c.low,W.z);c.low=0;
  if(abs(W.sp)+abs(W.sr)+abs(W.sy)>.004){rot(rig,'root',Z,W.sp,PV.set(0,0,0));rot(rig,'root',X,-W.sr,PV.set(0,0,0));shift(rig,'root',0,W.sy,0)}
 }
 /* всё тело: сдвиг, завал на бок, кувырок хомяка и опоссума при уклонении */
 const sp=M.spin<.34?M.spin/.34:0;
 if(sp&&id===7)rot(rig,'root',Z,-2*PI*sm(sp,0,1),PV.set(.05,.46,0));
 else if(sp&&(id===6||id===5))rot(rig,'root',X,2*PI*sm(sp,0,1),PV.set(0,.40,0));
 if(c.roll){rot(rig,'root',X,c.roll,PV.set(0,0,.12*Math.min(1,abs(c.roll))));shift(rig,'root',0,.10*abs(sin(c.roll)),0)}
 rot(rig,'root',Z,c.pitch);rot(rig,'root',Y,c.yaw);
 if(c.px||c.py)shift(rig,'root',c.px,c.py,0);
 if(c.sq&&B.body){touch(rig,B.body);B.body.scale.multiplyScalar(1+c.sq)}
 if(c.low)shift(rig,'body',0,-c.low,0);
 const at=(x,y,z)=>PV.set(x,y,z).applyMatrix4(ROOT(rig));          /* точки опоры едут вместе с телом */
 if(hip){
  const a=Math.min(hip[2],c.rear);
  if(a){const p=at(hip[0],hip[1],0),z=AX(rig,Z);rot(rig,'body',z,a,p);rot(rig,'leg_FL',z,a,p);rot(rig,'leg_FR',z,a,p)}
  if(c.by||c.bx||c.bz){
   for(const [ax,v] of [[Y,c.by],[X,c.bx],[Z,c.bz]])if(v){const p=at(hip[0],hip[1]+.1,0),z=AX(rig,ax);for(const n of ['body','leg_FL','leg_FR'])if(n==='body'||ax!==X)rot(rig,n,z,v,p)}
  }
  neck(rig,c,-a*.62);
  rot(rig,'leg_FL',AX(rig,Z),c.Lz);rot(rig,'leg_FR',AX(rig,Z),c.Rz);rot(rig,'leg_FL',AX(rig,X),c.Lx);rot(rig,'leg_FR',AX(rig,X),c.Rx);
  rot(rig,'leg_BL',AX(rig,Z),c.lz);rot(rig,'leg_BR',AX(rig,Z),c.rz);
 }else{
  const p=at(bi[0],bi[1],0);rot(rig,'body',AX(rig,Z),c.rear+c.bz,p);rot(rig,'body',AX(rig,Y),c.by,p);rot(rig,'body',AX(rig,X),c.bx,p);
  neck(rig,c,-c.rear*.6);
  if(id===4){                                                       /* лапы енота гнутся в локте, предплечье свободно от тела */
   for(const [n,z,a,b] of [['arm_L',-.20,c.Lz,c.Lx],['arm_R',.30,c.Rz,c.Rx]]){rot(rig,n,AX(rig,Z),a,skinAt(rig,'body',.30,.86,z));rot(rig,n,AX(rig,X),b,skinAt(rig,'body',.30,.86,z))}
   rot(rig,'leg_BL',AX(rig,Z),c.lz);rot(rig,'leg_BR',AX(rig,Z),c.rz)}
  else{rot(rig,'leg_L',AX(rig,Z),c.lz);rot(rig,'leg_R',AX(rig,Z),c.rz)}
 }
 rot(rig,'tail',AX(rig,Z),-c.tz-(hip?Math.min(hip[2],c.rear)*(id===6?.95:.7):0));      /* встал на задние лапы — хвост не уходит под пол */
rot(rig,'tail',AX(rig,Y),c.ty);rot(rig,'tail',AX(rig,X),c.tx);
 if(B.jaw)beak(rig,B.jaw,c.jaw);
 if(c.ear){rot(rig,'ear_L',AX(rig,X),-c.ear);rot(rig,'ear_R',AX(rig,X),c.ear*.8)}
/* крылья феникса и костяные щиты сидят на костях старых крыльев */
 if(rig.cut?.wing&&!rig.cut.geneWing&&id===0){const f=Math.max(-.2,Math.min(1,M.flap))*(/dragon/.test(rig.look)?1:.45)*(1-c.wb)+M.spread*.12+c.wb*(1.7-1.3*c.wa);for(const [n,k] of [['wing_L',1],['wing_R',-1]])rot(rig,n,AX(rig,X),k*f)}
 if(rig.open)poseWings(rig,M.spread,c.wa,c.wy,c.wd,c.wb);
}
/* клюв: нижняя половина ходит на своей кости, рот внутри рисуется, только пока открыт */
const GAPE=.80;
function beak(rig,b,k){
 const J=rig.jaw||(rig.jaw={ax:Z.clone().applyQuaternion(_q.setFromRotationMatrix(_m.copy(skel(rig).boneInverses[skel(rig).bones.indexOf(b)]))),in:[]});
 if(!J.on){J.on=true;rig.scene.traverse(o=>{if(/^mouth_/.test(o.name))J.in.push(o)})}
 const on=k>.012;for(const o of J.in)o.visible=on;if(!on)return;
 touch(rig,b);b.quaternion.multiply(_q.setFromAxisAngle(J.ax,-GAPE*Math.min(1.1,k)));
}
const skel=rig=>rig.skl||(rig.skl=rig.scene.getObjectByProperty('isSkinnedMesh',true).skeleton);
/* шея держит голову ровно, когда тело поднимается; длинная шея гуся гнётся в двух местах */
function neck(rig,c,lvl){
 if(rig.stiff==null)rig.stiff=/armor\.IVa/.test(rig.look||'')?.35:1;                 /* шея в костяных кольцах гнётся мало */
 const st=rig.stiff;
 const N=bones(rig).neck1?['neck1','neck2']:['neck'],k=1/N.length;
 for(const n of N){rot(rig,n,AX(rig,Z),(c.nz+lvl)*k*st);rot(rig,n,AX(rig,Y),c.ny*(N.length>1?k:.5)*st);rot(rig,n,AX(rig,X),c.nx*k)}
 rot(rig,'head',AX(rig,Z),c.hz*st);rot(rig,'head',AX(rig,Y),c.hy+(N.length>1?0:c.ny*.5));rot(rig,'head',AX(rig,X),c.hx);
}
/* оси и точки корня: когда герой лежит на боку, его «вперёд» и «вверх» поворачиваются вместе с ним */
const _r=new THREE.Matrix4(),_ax={x:new THREE.Vector3(),y:new THREE.Vector3(),z:new THREE.Vector3()},_rq=new THREE.Quaternion(),_ra=new THREE.Vector3(),_rb=new THREE.Vector3(),REST=new WeakMap();
/* точка тела героя (в позе покоя) там, где она сейчас */
const _t=new THREE.Matrix4(),_tv=new THREE.Vector3();
function skinAt(rig,name,x,y,z){
 const sk=rig.skl||(rig.skl=rig.scene.getObjectByProperty('isSkinnedMesh',true).skeleton),b=bones(rig)[name];
 b.updateMatrix();_t.copy(b.matrix);for(let p=b.parent;p&&p!==rig.scene;p=p.parent){p.updateMatrix();_t.premultiply(p.matrix)}
 return _tv.set(x,y,z).applyMatrix4(sk.boneInverses[sk.bones.indexOf(b)]).applyMatrix4(_t);
}
function ROOT(rig){
 const b=bones(rig).root;if(!b)return _r.identity();
 let inv=REST.get(rig);if(!inv){const sk=rig.scene.getObjectByProperty('isSkinnedMesh',true)?.skeleton,i=sk?sk.bones.indexOf(b):-1;REST.set(rig,inv=i>=0?sk.boneInverses[i].clone():new THREE.Matrix4())}
 b.updateMatrix();_r.copy(b.matrix);for(let p=b.parent;p&&p!==rig.scene;p=p.parent){p.updateMatrix();_r.premultiply(p.matrix)}return _r.multiply(inv);
}
function AX(rig,a){ROOT(rig).decompose(_ra,_rq,_rb);return (a===X?_ax.x:a===Y?_ax.y:_ax.z).copy(a).applyQuaternion(_rq)}
