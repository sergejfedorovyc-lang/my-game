/* ============================================================
   Целый бой, сыгранный пальцами: каждый удар, шаг, прыжок и уклонение — касание по экрану настоящего браузера.
   На каждом кадре проверяется: герой идёт и уклоняется туда, куда показывает палец; после уклонения не бросается на врага сам;
   никто не стоит в камне; оба бойца на экране и не под кнопками; ошибок нет. С видео=1 кадры ложатся в папку.
   node tools/play/fight.mjs размер=844x390 [вид=wide|turn|tall] лига=0..6 герой=0..7 враг=0..7 зерно=1 сек=170 [видео=/папка шаг=4 dpr=1 графика=mid]
   ============================================================ */
import fs from 'fs';import {args,button,fight,hands,launch,page,wrap} from './lib.mjs';
const A=args(),[w,h]=(A['размер']||'844x390').split('x').map(Number),mode=A['вид']||(w>h?'wide':'turn'),dir=A['видео'],MAX=+(A['сек']||170),name=A['имя']||`${mode} ${w}x${h}`,SKIP=+(A['с']||0);
let sd=+(A['зерно']||1)*7919+13;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const b=await launch(),{pg}=await page(b,{w,h,mode,dpr:+(A.dpr||1),gate:true,query:A['адрес']||'',save:{lang:A['язык']||'ru',gfx:A['графика']||'mid'}});
await pg.evaluate(video=>{                                         /* свои часы: шаги боя и рисование по команде */
 const r=M.scenes.getRenderer(),real=r.render.bind(r),now=performance.now.bind(performance);let show=false,clock=now();window.__t=now()/1000;r.render=(...a)=>{if(show)real(...a)};
 const draw=s=>{const b=M.state.battle;show=s;clock=Math.max(clock+40,now());performance.now=()=>clock;M.arena.drawArena3D(b,window.__t,M.save.S.skin);M.arena.overlay3D(b.ctx,window.__t);performance.now=now};
 window.__pump=()=>{window.__t+=.03;draw(false)};
 const T=M.arena.cam3D,V=T.cam.position.clone(),P=(x,y,z)=>{V.set(x,y,z).project(T.cam);return[(V.x*.5+.5)*T.cw,(-V.y*.5+.5)*T.ch]};
 const look=()=>{const b=M.state.battle,s=b.space,p=b.p,e=b.e,z=s.zone;
  let inside=0;for(const f of [p,e])if(f.py<.1&&!f.roll&&!f.rush)for(const q of s.F.solids)inside=Math.max(inside,q.r+.3-Math.hypot(f.px-q.x,f.pz-q.z));
  /* мешает ли что-то идти туда, куда ведёт палец: камень, ящик, враг или край поля */
  const l=Math.hypot(s.stick.x,s.stick.y)||1,X=s.stick.x/l,Y=s.stick.y/l,c=Math.cos(s.cam),q=-Math.sin(s.cam),dx=-X*q+Y*c,dz=X*c+Y*q,near=(x,z,r)=>{const u=x-p.px,v=z-p.pz,d=Math.hypot(u,v);return d-r<1.3&&(u*dx+v*dz)/(d||1)>.1};
  const shut=[...s.F.solids,...[...s.crates,...s.balls].filter(q=>!q.off).map(q=>({x:q.x,z:q.z,r:.42}))].some(q=>near(q.x,q.z,q.r))||near(e.px,e.pz,.7)||Math.hypot(p.px+dx*.6,p.pz+dz*.6)>M.field.RING-.5;
  return{shut,ice:M.field.poolAt(s.F,p.px,p.pz)==='ice',t:b.time,p:[p.px,p.pz],e:[e.px,e.pz],pp:P(p.px,.8+p.py,p.pz),ee:P(e.px,.8+e.py,e.pz),eh:P(e.px,1.7+e.py,e.pz),l:Math.hypot(e.px-p.px,e.pz-p.pz),zone:z?{kind:z.kind,locked:z.locked,in:M.space.inZone(z,p)}:null,
   dcd:b.dodgeCD,pcd:b.parryCD,bcd:b.blockCD||0,adr:p.adr,stun:p.stun,roll:p.roll?(p.roll.dodge?'d':p.roll.jump?'j':'x'):'',rush:!!p.rush,py:p.py,cam:s.cam,ehp:e.hp/e.max,ended:b.ended,inside,stick:[s.stick.x,s.stick.y]}};
 window.GO=(n,dt,s)=>{const b=M.state.battle;for(let i=0;i<n;i++){if(!b.ended)M.engine.updateBattle(dt);window.__t+=dt}draw(s);M.engine.battleHUD();return look()};
},!!dir);
await pg.waitForTimeout(500);await pg.evaluate(()=>{window.__free=false});await fight(pg,{rank:+(A['лига']||0),hero:+(A['герой']||0),foe:+(A['враг']??3),seed:+(A['зерно']||1)});
await pg.evaluate(n=>{window.__free=false;M.state.battle.time=0;let s=n*7919+17;Math.random=()=>(s=s*16807%2147483647)/2147483647},+(A['зерно']||1));
const H=await hands(pg),scr=(x,y)=>mode==='turn'?[w-y,x]:[x,y],K={};for(const k of ['attack','dodge','parry','jump','block','ultimate'])K[k]=await button(pg,k);
const Wg=mode==='turn'?h:w,Hg=mode==='turn'?w:h,KB=Object.values(K).filter(Boolean).map(([x,y,r])=>mode==='turn'?[y,w-x,r]:[x,y,r]);      /* кнопки в координатах игры */
const base=[Math.min(110,Wg*.2),Hg*(mode==='tall'?.72:.66)];
const stick=async a=>{if(a===null)return H.up(1);if(!H.down.has(1))await H.put(1,...scr(...base));await H.put(1,...scr(base[0]+Math.cos(a)*58,base[1]-Math.sin(a)*58))};      /* a — угол на экране: 0 вправо, π/2 вверх */
const lift=()=>H.up(2),press=async(k,hold=false)=>{if(!K[k])return;await lift();await H.put(2,K[k][0]+(rnd()-.5)*18,K[k][1]+(rnd()-.5)*18);if(!hold)await lift()};
const ang=(a,b)=>Math.atan2(-(b[1]-a[1]),b[0]-a[0]);
const R={frames:0,wrong:[],dodges:0,dodgeBad:[],lunge:[],inside:0,offscreen:0,under:0,underE:0,hudE:0,walk:0,walkBad:0,camMax:0};
if(dir)fs.mkdirSync(dir,{recursive:true});
let s=await pg.evaluate(()=>GO(1,1/60,false)),plan={k:'go',t:0},thumb=null,watch=null,prev=s,seen=null,lastA=-9,n=0;const STEP=1/60,TICKS=dir?+(A['шаг']||4):2;
const t0=Date.now();
while(!s.ended&&s.t<MAX&&Date.now()-t0<(+(A['предел']||900))*1000){
 /* ---------- решение игрока ---------- */
 const to=ang(s.pp,s.ee);
 if(s.zone&&seen!==s.zone.kind+Math.floor(s.t)&&s.zone.locked&&s.zone.in){seen=s.zone.kind+Math.floor(s.t);const r=rnd();
  if(r<.5&&s.dcd<=0){thumb=wrap(to+(rnd()<.5?1:-1)*(1.3+rnd()*1.2));await stick(thumb);await press('dodge');watch={t:s.t,thumb,s,kind:'dodge'};R.dodges++;plan={k:'hold',t:s.t+.35}}
  else if(r<.75&&s.pcd<=0){await press('parry');lastA=s.t}
  else if(K.jump){thumb=wrap(to+(rnd()<.5?1.5:-1.5));await stick(thumb);await press('jump');lastA=s.t;plan={k:'hold',t:s.t+.5}}}
 else if(s.t>=plan.t){const r=rnd();
  if(s.adr>=100&&s.l<5){await press('ultimate');lastA=s.t;plan={k:'go',t:s.t+.4}}
  else if(s.l>2.4){thumb=wrap(to+(rnd()-.5)*.5);await stick(thumb);plan={k:'go',t:s.t+.25}}
  else if(r<.62){if(H.down.has(1)&&rnd()<.6)await stick(null);await press('attack',rnd()<.5);lastA=s.t;plan={k:'hit',t:s.t+.45+rnd()*.5};}
  else if(r<.74&&s.dcd<=0){thumb=wrap(rnd()*6.28);await stick(thumb);if(rnd()<.5&&!H.down.has(2))await press('attack');await press('dodge');watch={t:s.t,thumb,s,kind:'dodge'};R.dodges++;plan={k:'hold',t:s.t+.6}}
  else if(r<.8&&s.dcd<=0){await stick(null);await press('dodge');watch={t:s.t,thumb:null,s,kind:'dodge'};R.dodges++;plan={k:'hold',t:s.t+.5}}
  else if(r<.87&&s.bcd<=0){await press('block');plan={k:'go',t:s.t+.3}}
  else{thumb=wrap(to+(rnd()<.5?1.6:-1.6)+(rnd()-.5));await stick(thumb);plan={k:'walk',t:s.t+.5+rnd()*.7}}}
 if(plan.k==='hit'&&s.t>plan.t-.1)await lift();
 prev=s;s=await pg.evaluate(([n,dt,s])=>GO(n,dt,s),[TICKS,STEP,!!dir&&s.t>=SKIP]);n++;R.frames++;
 /* ---------- проверки кадра ---------- */
 R.camMax=Math.max(R.camMax,Math.abs(wrap(s.cam-prev.cam))/(TICKS*STEP));
 const c=Math.cos(prev.cam),q=-Math.sin(prev.cam),dx=s.p[0]-prev.p[0],dz=s.p[1]-prev.p[1],mv=Math.atan2(dx*c+dz*q,-dx*q+dz*c),ml=Math.hypot(dx,dz);   /* ход по полю относительно камеры: 90° — вглубь */
 const real=Math.hypot(...prev.stick)>.5&&Math.hypot(prev.stick[0]-s.stick[0],prev.stick[1]-s.stick[1])<.1?Math.atan2(s.stick[1],s.stick[0]):null;
 if(real!==null&&!s.shut&&!prev.shut&&!s.ice&&!s.roll&&!prev.roll&&!s.rush&&!prev.rush&&s.stun<=0&&s.py<.05&&ml>.03){R.walk++;if(Math.abs(wrap(mv-real))>.9){R.walkBad++;if(A['подробно'])console.log('мимо',s.t.toFixed(2),'палец',Math.round(real*57.3),'идёт',Math.round(mv*57.3),'скорость',(ml/(TICKS*STEP)).toFixed(1),'до врага',s.l.toFixed(1))}}
 if(watch){if(s.roll==='d'){watch.roll=(watch.roll||0)+1;watch.x=(watch.x||0)+dx*c+dz*q;watch.y=(watch.y||0)-dx*q+dz*c;watch.end=s;watch.was=watch.was||prev;watch.shut=watch.shut||watch.roll<3&&s.shut}
  else if(watch.roll&&s.t-watch.t>.75){
   const m=Math.atan2(watch.x,watch.y),l=Math.hypot(watch.x,watch.y),off=watch.thumb===null?null:Math.round(Math.abs(wrap(m-watch.thumb))*57.3),d0=watch.was.l,d1=watch.end.l;
   const toFoe=watch.thumb===null?1:Math.abs(wrap(watch.thumb-ang(watch.was.pp,watch.was.ee)))*57.3;
   const w0=watch.was,E=[w0.e[0]-w0.p[0],w0.e[1]-w0.p[1]],Q=[watch.end.p[0]-w0.p[0],watch.end.p[1]-w0.p[1]],cs=(E[0]*Q[0]+E[1]*Q[1])/(Math.hypot(...E)*Math.hypot(...Q)||1);   /* без пальца: не к врагу */
   if(watch.thumb===null?cs>.35&&l>.6:off>65&&l>1.1&&toFoe>50&&(!watch.shut||cs>.35))      /* палец в камень или за край: огибает, но не к врагу */
    R.dodgeBad.push({t:+watch.t.toFixed(1),off,l:+l.toFixed(1),d0:+d0.toFixed(1),d1:+d1.toFixed(1),toFoe:Math.round(toFoe)});
   watch=null}
  else if(watch.roll&&s.rush&&s.t-watch.t<.75&&lastA<watch.t){R.lunge.push(+s.t.toFixed(1));watch=null}
  else if(!watch.roll&&s.t-watch.t>1)watch=null}
 if(s.inside>.12)R.inside++;
 const off=([x,y])=>x<0||x>Wg||y<0||y>Hg;if(off(s.pp)||(s.t>1.5&&off(s.ee)))R.offscreen++;
 const under=([x,y])=>Object.values(KB).some(([X,Y,r])=>Math.hypot(x-X,y-Y)<r*.9);if(under(s.pp))R.under++;if(under(s.ee))R.underE++;if(s.eh[1]<(mode==='tall'?70:44)&&s.t>1.5)R.hudE++;
 if(dir&&s.t>=SKIP)await pg.screenshot({path:`${dir}/${String(n).padStart(5,'0')}.jpg`,type:'jpeg',quality:82,timeout:60000});
}
await lift();await stick(null);
const pct=x=>+(x/R.frames*100).toFixed(1);const errs=pg.errs.filter(Boolean);
const walk=+(R.walkBad/Math.max(1,R.walk)*100).toFixed(1),why=[];
if(R.dodgeBad.length)why.push('уклонение не за пальцем '+JSON.stringify(R.dodgeBad));if(R.lunge.length)why.push('после уклонения кинулся на врага '+R.lunge);
if(walk>4)why.push('идёт не за пальцем '+walk+'%');if(pct(R.inside)>.5)why.push('стоит в камне '+pct(R.inside)+'%');if(pct(R.offscreen)>4)why.push('боец за экраном '+pct(R.offscreen)+'%');
if(pct(R.under)>1)why.push('герой под кнопкой '+pct(R.under)+'%');if(pct(R.underE)>6)why.push('враг под кнопкой '+pct(R.underE)+'%');if(errs.length)why.push('ошибки '+errs.slice(0,3));
console.log(why.length?'ПЛОХО ':'  ок  ',name.padEnd(14),`бой ${s.t.toFixed(0)} с, ${s.ended?(s.ehp<=0?'победа':'поражение'):'не доигран'}; кадров ${R.frames}, уклонений ${R.dodges}; ход мимо пальца ${walk}%, за экраном ${pct(R.offscreen)}%, враг под кнопкой ${pct(R.underE)}%`,why.join('; '));
await b.close();process.exit(why.length?1:0);
