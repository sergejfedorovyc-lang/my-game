/* ============================================================
   Живое поле: находки, ящики, предметы, которые летят от удара, броски врага,
   камнепад, газ, ветер, лава и грибы-батуты. Картинки здесь нет:
   что нарисовать, складывается в space.fx, а рисует js/render3d/field3d.js.
   ============================================================ */
import { SFX, haptic } from '../audio/audio.js';
import { T } from '../core/i18n.js';
import { clamp, rand } from '../core/utils.js';
import { C, G, R, Y } from '../data/colors.js';
import { battle } from '../ui/state.js';
import { cc, floating, gainAdr, heal, hurt, slowed, strike } from './engine.js';
import { RING, clear, poolAt, ray } from './field.js';
import { hop, shove, toward } from './space.js';

/* находки: доля здоровья, заряд ульты, секунды силы; small — то же из ящика */
export const FIND={heal:{big:.12,small:.07},ult:{big:32,small:18},might:{big:7,small:5}};
export const MIGHT=1.25;                                  /* во сколько раз сильнее удары, пока действует сила */
const FIRST=7,EVERY=[8,11],MOST=2,LIVES=16;               /* первая находка, пауза между ними, сколько лежит сразу и как долго */
const BALL_BACK=11,CRATE_R=.42,BALL_R=.4;
export const KICK=1.45;                                   /* сила удара прилетевшим предметом */

export function makeWild(sp){
 const F=sp.F;
 Object.assign(sp,{
  crates:F.crates.map(c=>({...c,r:CRATE_R,off:false,crate:true})),
  balls:F.balls.map(c=>({...c,r:BALL_R,off:false,t:0,ball:true})),
  pads:F.pads.map(c=>({...c,cd:0,n:0})),
  items:[],fly:[],falls:[],wind:null,dropT:FIRST,wildT:F.wild?.first||0,wave:0
 });
}
const near=(a,x,z,d)=>(a.px-x)**2+(a.pz-z)**2<d*d;
const fx=(k,x,z,o)=>battle.space.fx.push({k,x,z,...o});

/* ---------- находки ---------- */
export const ITEM_NAME=k=>k==='heal'?T('Лечение','Лікування','Healing'):k==='ult'?T('Заряд ульты','Заряд ульти','Ult charge'):T('Сила','Сила','Might');
function drop(kind,x,z,small=false){battle.space.items.push({kind,x,z,small,t:0});fx('drop',x,z,{kind})}
function spawnFind(){
 const b=battle,sp=b.space,{p,e}=b,low=Math.min(p.hp/p.max,e.hp/e.max);
 /* место примерно на равном расстоянии от обоих, чтобы за находку была гонка */
 const free=sp.F.spots.filter(s=>!sp.items.some(i=>near({px:i.x,pz:i.z},s.x,s.z,1))&&!near(p,s.x,s.z,2.2)&&!near(e,s.x,s.z,2.2));if(!free.length)return;
 const w=s=>Math.abs(Math.hypot(p.px-s.x,p.pz-s.z)-Math.hypot(e.px-s.x,e.pz-s.z))+Math.random()*1.6,at=free.map(s=>[w(s),s]).sort((a,q)=>a[0]-q[0])[0][1];
 const r=Math.random(),kind=r<(low<.6?.5:.25)?'heal':r<.78?'ult':'might';
 drop(kind,at.x,at.z);
 b.log=ITEM_NAME(kind)+T(': беги первым!',': біжи першим!',': get there first!');SFX.ui(false);
}
function take(f,i){
 const v=FIND[i.kind][i.small?'small':'big'];
 if(i.kind==='heal'){const was=f.hp;heal(f,f.max*v);floating(f,'+'+Math.max(1,Math.round(f.hp-was)),G,1.3)}
 else if(i.kind==='ult'){gainAdr(f,v);floating(f,T('УЛЬТА +','УЛЬТА +','ULT +')+Math.round(v)+'%',Y,1.1)}
 else{f.might=Math.max(f.might,v);floating(f,T('СИЛА!','СИЛА!','MIGHT!'),Y,1.25)}
 fx('take',i.x,i.z,{kind:i.kind});
 if(f.player){SFX.coin();haptic('light')}
}

/* ---------- ящики ---------- */
export function smash(c){
 if(c.off)return;c.off=true;fx('crate',c.x,c.z);SFX.hit(false);
 const r=Math.random();if(r<.42)drop('heal',c.x,c.z,true);else if(r<.74)drop('ult',c.x,c.z,true);else if(r<.84)drop('might',c.x,c.z,true);
}
/* всё хрупкое рядом с бойцом или там, где test(круг) */
export function smashed(f,test=null){
 const sp=battle.space;
 for(const c of sp.crates)if(!c.off&&(test?test(c):near(f,c.x,c.z,.98)))smash(c);
 for(const c of sp.balls)if(!c.off&&(test?test(c):near(f,c.x,c.z,.95)))gone(c);
}
function gone(c){c.off=true;c.t=BALL_BACK;fx('shard',c.x,c.z)}

/* ---------- удар по предмету: летит во врага ---------- */
/* что можно ударить прямо отсюда; враг рядом важнее */
export function toyNear(p,e){
 const sp=battle.space;if(toward(p,e).l<2.3)return null;
 let best=null,d=1.45;for(const c of [...sp.balls,...sp.crates])if(!c.off){const l=Math.hypot(c.x-p.px,c.z-p.pz)-c.r;if(l<d-.45){best=c;d=l+.45}}
 return best;
}
export function hitToy(p,e,c){
 if(c.crate){smash(c);return}
 const bx=c.x-p.px,bz=c.z-p.pz,l=Math.hypot(bx,bz)||1,ex=e.px-c.x,ez=e.pz-c.z,m=Math.hypot(ex,ez)||1;
 let ux=ex/m,uz=ez/m;if((bx*ux+bz*uz)/l<-.35){ux=bx/l;uz=bz/l}      /* враг за спиной: летит туда, куда толкнули */
 c.off=true;c.t=BALL_BACK;
 /* враг может увернуться, если далеко */
 const dodge=m>3.5&&Math.random()<.22;
 battle.space.fly.push({by:p,to:e,x:c.x,z:c.z,ux,uz,v:13,t:0,toy:true,dodge,hit:()=>{strike(p,e,KICK,{sure:true});cc(e,'stun',.55);shove(e,p,1.1)}});
 SFX.whoosh(1);haptic('light');
}
/* бросок врага издалека */
export function launched(e,p,ux,uz,hit,miss){
 battle.space.fly.push({by:e,to:p,x:e.px+ux*.7,z:e.pz+uz*.7,ux,uz,v:12.5,t:0,hit,miss});SFX.whoosh(-1);
}
/* отбил бросок: летит обратно */
export function sendBack(p,e,mult,o){
 const g=toward(p,e);battle.space.fly.push({by:p,to:e,x:p.px+g.x*.7,z:p.pz+g.z*.7,ux:g.x,uz:g.z,v:17,t:0,hit:()=>{strike(p,e,mult,o);cc(e,'stun',.7)}});
}
function stepFly(dt){
 const sp=battle.space;
 sp.fly=sp.fly.filter(q=>{
  const s=q.v*dt,F=sp.F.solids;q.t+=dt;
  if(q.dodge&&toward(q.by,q.to).l&&near(q.to,q.x,q.z,2.6)&&!q.to.rush&&q.to.stun<=0&&!battle.telegraph){q.dodge=false;hop(q.to,{x:-q.uz,z:q.ux},1.7,.24);q.to.dodge=.3;floating(q.to,T('УВОРОТ','УХИЛ','DODGE'),C)}
  const wall=ray(F,q.x,q.z,q.ux,q.uz,s,.16).hit;
  q.x+=q.ux*s;q.z+=q.uz*s;
  if(wall){fx('shard',q.x,q.z);SFX.hit(false);q.miss?.(null,true);return false}
  const box=sp.crates.find(c=>!c.off&&(c.x-q.x)**2+(c.z-q.z)**2<.5);if(box&&q.toy){smash(box);fx('shard',q.x,q.z);return false}
  const d=q.to;
  if(d.hp>0&&d.py<.6&&near(d,q.x,q.z,.78)){
   if(d.dodge>0){q.miss?.(null);if(!q.miss)return true;q.miss=q.hit=null;return true}
   if(q.hit){q.hit();fx('shard',q.x,q.z);return false}
  }
  if(q.t>1.3||Math.hypot(q.x,q.z)>RING+1.6){q.miss?.(null);return false}
  return true;
 });
}

/* ---------- камнепад, газ, ветер ---------- */
function stepWeather(dt){
 const b=battle,sp=b.space,W=sp.F.wild,{p,e}=b;
 if(W&&(sp.wildT-=dt)<=0){
  sp.wildT=W.every+rand(-1,1);
  if(W.kind==='wind'){const a=rand(0,Math.PI*2);sp.wind={x:Math.cos(a),z:Math.sin(a),t:0,warn:1.2,end:3.6};b.log=T('Ветер! Спрячься за укрытие','Вітер! Сховайся за укриття','Wind! Get behind cover')}
  else{
   /* один круг под игроком, один под врагом, остальные рядом с ними */
   for(let i=0;i<W.n;i++){const f=i%2?e:p,k=i<2?.3:2.4,a=rand(0,Math.PI*2),d=rand(0,k);let x=f.px+Math.cos(a)*d,z=f.pz+Math.sin(a)*d;const l=Math.hypot(x,z);if(l>RING-.6){x*=(RING-.6)/l;z*=(RING-.6)/l}
    sp.falls.push({kind:W.kind,x,z,r:W.kind==='gas'?1.2:1.05,t:0,total:1.35+i*.22,skip:[Math.random()<.25,Math.random()<.25]})}
   b.log=W.kind==='gas'?T('Из топи идёт газ: отойди с кругов','З трясовини йде газ: відійди з кіл','Gas from the bog: leave the circles'):T('Камнепад: отойди с кругов','Каменепад: відійди з кіл','Rockfall: leave the circles');
  }
 }
 sp.falls=sp.falls.filter(c=>{
  if((c.t+=dt)<c.total)return true;
  fx(c.kind,c.x,c.z,{r:c.r});b.shake=Math.max(b.shake,4);
  for(const f of [p,e])if(f.hp>0&&f.py<.4&&f.dodge<=0&&near(f,c.x,c.z,c.r+.2)&&f.inv<=0){
   const v=f.max*(c.kind==='gas'?.045:.065);hurt(f,v);floating(f,'−'+Math.round(v),R,1.1);f.hit=.24;
   if(c.kind==='gas')slowed(f,2);else cc(f,'stun',.45);
   if(f.player)haptic('heavy');
  }
  smashed(p,o=>(o.x-c.x)**2+(o.z-c.z)**2<c.r*c.r);
  return false;
 });
 const w=sp.wind;if(w&&(w.t+=dt)>w.end)sp.wind=null;
}
const CALM={x:0,z:0};
/* ветер толкает обоих, но за укрытием тихо */
export function windOn(f){
 const w=battle.space.wind;if(!w||w.t<w.warn||f.hp<=0)return CALM;
 if(f.lee===undefined||(f.leeT=(f.leeT||0)-1)<=0){f.leeT=6;f.lee=!!ray(battle.space.F.solids,f.px,f.pz,-w.x,-w.z,2.8,.25).hit}
 const k=f.lee?0:1.9*Math.min(1,(w.t-w.warn)*4,(w.end-w.t)*4);return{x:w.x*k,z:w.z*k};
}

/* ---------- каждый кадр ---------- */
export function stepWild(dt){
 const b=battle,sp=b.space,{p,e}=b;
 stepFly(dt);stepWeather(dt);
 if((sp.dropT-=dt)<=0){sp.dropT=rand(...EVERY);if(sp.items.filter(i=>!i.small).length<MOST)spawnFind()}
 sp.items=sp.items.filter(i=>{
  if((i.t+=dt)>LIVES)return false;
  if(i.t<.35)return true;
  for(const f of [p,e])if(f.hp>0&&f.py<.7&&near(f,i.x,i.z,.8)){take(f,i);return false}
  return true;
 });
 /* предметы возвращаются на места, когда рядом никого */
 for(const c of sp.balls)if(c.off&&(c.t-=dt)<=0&&!near(p,c.x,c.z,1.4)&&!near(e,c.x,c.z,1.4)){c.off=false;fx('back',c.x,c.z)}
 for(const f of [p,e]){
  if(f.hp<=0||f.py>.1)continue;
  if(!f.rush)for(const u of sp.pads)if(near(f,u.x,u.z,.72)&&!(u.cd>0)&&!f.roll?.arc){
   const l=Math.hypot(f.mvx,f.mvz),g=toward(f,f===p?e:p),d=l>.6?{x:f.mvx/l,z:f.mvz/l}:g;
   u.cd=1.1;u.n++;hop(f,d,4.3,.62,{arc:1.75});SFX.whoosh(1);if(f.player)haptic('light');fx('boing',u.x,u.z);
  }
  if(poolAt(sp.F,f.px,f.pz)==='lava'&&f.inv<=0){
   hurt(f,f.max*.035*dt);f.hotT=(f.hotT||0)-dt;if(f.hotT<=0){f.hotT=.9;hurt(f,f.max*.018);floating(f,T('ЛАВА!','ЛАВА!','LAVA!'),'#ff9d5c',1.05);fx('hot',f.px,f.pz);if(f.player)haptic('medium')}
  }
 }
 for(const u of sp.pads)u.cd=Math.max(0,u.cd-dt);
}
/* линия броска свободна */
export const shotClear=(a,d)=>clear(battle.space.F.solids,a.px,a.pz,d.px,d.pz,.2);
