/* ============================================================
   Голова соперника и авто-боя: куда бежать и чем ударить.
   Соперник то наседает, то отрывается на другой конец поля, бегает за находками,
   не лезет в лаву и уходит из-под камней. Укрытия обходит по дорогам из field.js.
   ============================================================ */
import { clamp, rand } from '../core/utils.js';
import { battle } from '../ui/state.js';
import { GIRTH, RING, clear, hillAt, poolAt } from './field.js';
import { angry, hop, sees, toward, walkTo } from './space.js';

/* непоседливость героев: насколько часто зверь отрывается и бьёт издалека. Капибара и медоед давят, сова и хомяк носятся */
export const TEMPER=[.5,.2,.85,.35,.75,.25,.6,.9];
const MELEE=[5.5,3];                         /* сколько секунд соперник наседает: спокойный и непоседа */
const calm=f=>rand(.75,1.25)*(MELEE[0]+(MELEE[1]-MELEE[0])*TEMPER[f.id]);

/* место, чтобы оторваться: подальше от врага, лучше за укрытием или на холме, не через лаву */
function spotFar(f,o){
 const F=battle.space.F;let best=-1e9,at=null;
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6+rand(0,.5),r=rand(4.6,7),x=o.px+Math.cos(a)*r,z=o.pz+Math.sin(a)*r;if(Math.hypot(x,z)>RING-.7)continue;
  if(poolAt(F,x,z)==='lava'||F.solids.some(s=>(s.x-x)**2+(s.z-z)**2<(s.r+GIRTH)**2))continue;
  const l=Math.hypot(x-f.px,z-f.pz),q=toward(f,o),back=((x-f.px)*q.x+(z-f.pz)*q.z)/(l||1);
  const v=-l*.35-(back>.5?3:0)+(hillAt(F,x,z)>.35?1.2:0)+(clear(F.solids,x,z,o.px,o.pz,.1)?0:.9)+rand(0,1.2);
  if(v>best){best=v;at={x,z}}
 }
 return at;
}
export function breakAway(f,o,t=2.4){
 const at=spotFar(f,o),l=at&&Math.hypot(at.x-f.px,at.z-f.pz);
 if(at&&toward(f,o).l<2.8&&!f.roll&&l>1)hop(f,{x:(at.x-f.px)/l,z:(at.z-f.pz)/l},Math.min(3.3,l),.38,{arc:.75});      /* отрывается прыжком */
 f.mood=at?{k:'open',t,look:0,...at}:{k:'close',t:calm(f),look:0}}

/* каждый пропущенный удар торопит соперника оторваться: стоять и терпеть длинную серию он не будет */
export function stung(e,p){const m=e.mood;if(m?.k==='close'&&(m.t-=.55)<=0&&e.stun<=0&&!e.rush&&battle.telegraph<=0){breakAway(e,p,rand(1.6,2.6));e.dodge=Math.max(e.dodge,.2)}}

/* стоит ли бежать за находкой */
function wanted(f,o){
 const sp=battle.space;let best=0,it=null;
 for(const i of sp.items){
  const id=f.player?'eyeP':'eyeE';if(i[id]===undefined)i[id]=Math.random()<(f.player?.7:.5+battle.rank*.07);if(!i[id])continue;
  const l=Math.hypot(i.x-f.px,i.z-f.pz),m=Math.hypot(i.x-o.px,i.z-o.pz);if(l-m>2.2&&l>2.5)continue;
  const need=i.kind==='heal'?(1-f.hp/f.max)*13:i.kind==='ult'?(100-f.adr)*.065:6.5,v=need*(i.small?.7:1)-l*.75;
  if(v>best){best=v;it=i}
 }
 return it;
}

/* направление движения: {x, z, k — доля скорости, free — смотреть, куда бежит} или null */
export function think(f,o,g,dt){
 const b=battle,sp=b.space,F=sp.F,m=f.mood||(f.mood={k:'close',t:calm(f),look:0});
 if(b.ended||o.hp<=0)return null;
 /* сейчас сюда прилетит камень или вырвется газ */
 for(const c of sp.falls){
  if(c.skip[f.player?0:1]||c.t<.3)continue;
  const x=f.px-c.x,z=f.pz-c.z,d=Math.hypot(x,z);
  if(d<c.r+.45){const u=d>.15?{x:x/d,z:z/d}:{x:-g.z*f.orbit,z:g.x*f.orbit};return{...u,free:true}}
 }
 if((m.look-=dt)<=0){
  m.look=.35;const i=wanted(f,o);
  if(i)m.item=i;else if(m.item&&!sp.items.includes(m.item))m.item=null;
 }
 if(m.item&&sp.items.includes(m.item)){const d=walkTo(f,m.item.x,m.item.z,dt);return{x:d.x,z:d.z,free:true}}
 if(m.k==='open'){
  m.t-=dt;const d=walkTo(f,m.x,m.z,dt);
  if(m.t>0&&d.l>.4)return{x:d.x,z:d.z,free:g.l>2.4,run:true};
  f.mood={k:'close',t:calm(f),look:0};
 }
 if(!f.player&&g.l<3.2&&(m.t-=dt)<=0&&f.stun<=0){breakAway(f,o,rand(1.5,2.4));return null}
 if(g.l>2.9||!sees(f,o)){const d=walkTo(f,o.px,o.pz,dt);return{x:d.x,z:d.z,free:g.l>3.2}}
 /* рядом: кружит, держит расстояние */
 f.orbitT-=dt;if(f.orbitT<=0){f.orbit=Math.random()<.5?1:-1;f.orbitT=1.4+Math.random()*2}
 const ax=(f.player?.32:.42)*f.orbit,ay=f.player?clamp((g.l-1.9)*.8,-.5,.6):clamp((g.l-2.05)*.9,-.62,.85);
 let x=-g.z*ax+g.x*ay,z=g.x*ax+g.z*ay;
 for(const q of F.lava){const dx=f.px+x*.9-q.x,dz=f.pz+z*.9-q.z,d=Math.hypot(dx,dz);if(d<q.r+.25){f.orbit*=-1;f.orbitT=1;const n=Math.hypot(f.px-q.x,f.pz-q.z)||1;x=(f.px-q.x)/n;z=(f.pz-q.z)/n;break}}
 return{x,z};
}
/* авто-бой: игрок стоит в лаве или в круге — уйти важнее, чем ударить */
export const uneasy=f=>battle.space.falls.some(c=>!c.skip[0]&&c.t>.3&&Math.hypot(f.px-c.x,f.pz-c.z)<c.r+.35)||poolAt(battle.space.F,f.px,f.pz)==='lava';

/* ---------- чем ударит соперник ----------
   hit — обычный удар; strip, disc, cone, shot — сильные, их видно на земле; '' — ещё не время */
export function choose(e,p){
 const b=battle,g=toward(e,p),see=sees(e,p),m=e.mood,T=TEMPER[e.id];
 if(m?.k==='open'&&m.t>0&&g.l>1.6)return '';
 if(e.adr>=100)return see&&g.l<4.2?'cone':'';
 if(!see)return '';
 if(g.l<=2.9)return (e.attacks+1)%3===0||Math.random()<.23?(e.attacks%2?'disc':'strip'):'hit';
 const r=Math.random();
 if(g.l>3.6&&r<.22+.34*T+angry()*.3&&!b.easy)return 'shot';
 if(g.l<8.4&&r<.72)return 'strip';
 return g.l<7&&r<.88?'disc':'';
}
