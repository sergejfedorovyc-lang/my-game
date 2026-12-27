/* ============================================================
   Уклонение и прыжок двумя пальцами: один держит стик, другой жмёт кнопку, во все стороны.
   Герой должен улететь туда, куда показывает палец, развернуться туда же и не броситься после этого на врага.
   node tools/play/dodge.mjs [кнопка=dodge|jump] [размер=844x390] [вид=wide|turn|tall]
   ============================================================ */
import {args,button,deg,fight,hands,launch,page,wrap} from './lib.mjs';
const A=args(),act=A['кнопка']||'dodge',[w,h]=(A['размер']||'844x390').split('x').map(Number),mode=A['вид']||(w>h?'wide':'turn');
const b=await launch(),{pg}=await page(b,{w,h,mode,gate:true});
/* часы свои: шаг боя за шагом, поэтому загруженный компьютер на результат не влияет; картинку не рисуем */
await pg.evaluate(act=>{
 M.scenes.getRenderer().render=()=>{};let clock=performance.now();const now=performance.now.bind(performance);window.__t=clock/1000;
 const draw=()=>{const b=M.state.battle;clock=Math.max(clock+33,now());performance.now=()=>clock;M.arena.drawArena3D(b,window.__t,M.save.S.skin);performance.now=now};window.__pump=()=>{window.__t+=.03;draw()};
 const calm=()=>{const b=M.state.battle,s=b.space;b.p.hp=b.p.max=b.e.hp=b.e.max=1e6;b.e.stun=20;b.p.adr=b.p.stun=0;s.falls.length=s.items.length=0;s.wildT=9;for(const c of s.balls){c.off=true;c.t=99}};
 window.STEP=n=>{const b=M.state.battle;for(let i=0;i<n;i++){calm();M.engine.updateBattle(1/60);window.__t+=1/60;if(i%2||i===n-1)draw();
  const R=window.REC;if(R)R.push({x:b.p.px,z:b.p.pz,ex:b.e.px,ez:b.e.pz,t:b.time*1000,cam:b.space.cam,yaw:b.p.yaw,go:!!(act==='jump'?b.p.roll?.jump||b.p.rush?.arc:b.p.roll?.dodge),rush:!!b.p.rush})}M.engine.battleHUD()};
 window.PUT=(d,ang)=>{const b=M.state.battle,p=b.p,e=b.e,s=b.space;
  s.F.solids.length=s.crates.length=0;const SPOT=[0,0];                    /* пустое поле: проверяем руки, а не камни */
  Object.assign(p,{px:SPOT[0],pz:SPOT[1],rush:null,roll:null,chase:null,cd:0,py:0});Object.assign(e,{px:SPOT[0]+Math.cos(ang)*d,pz:SPOT[1]-Math.sin(ang)*d,rush:null,roll:null});
  Object.assign(b,{dodgeCD:0,time:20,hush:0,wantDodge:null,next:null,af:false});s.goal=null;s.thumb.at=-9;M.arena.cam3D.init=false};
},act);
await fight(pg,{});await pg.evaluate(()=>{window.__free=false});
const H=await hands(pg),W8=ms=>pg.evaluate(n=>STEP(n),Math.max(1,Math.round(ms/16.7))),scr=(x,y)=>mode==='turn'?[w-y,x]:[x,y],Wg=mode==='turn'?h:w,Hg=mode==='turn'?w:h,o=[Math.min(110,Wg*.22),Hg*.62];
const lead=(a,l=60)=>H.put(1,...scr(o[0]+Math.cos(a)*l,o[1]-Math.sin(a)*l)),B=await button(pg,act),K=await button(pg,'attack'),press=async(q,ms)=>{await H.put(2,q[0],q[1]);await W8(ms);await H.up(2)},hit=()=>press(B,50);
const down=async a=>{await H.put(1,...scr(...o));await lead(a)};
const WAYS={
 'стик держат':async a=>{await down(a);await W8(90);await rec();await hit()},
 'только что ударил':async a=>{await down(a);await W8(60);await press(K,40);await W8(170);await rec();await hit()},
 '«Атаку» держат':async a=>{await down(a);await H.put(3,K[0],K[1]);await W8(420);await rec();await hit()},
 'стик повернули в миг нажатия':async a=>{await down(a+Math.PI);await W8(90);await rec();await H.put(2,B[0],B[1]);await W8(40);await lead(a);await W8(30);await H.up(2)},
 'стик отпустили чуть раньше':async a=>{await down(a);await W8(90);await H.up(1);await W8(50);await rec();await hit()},
 'авто-бой включён':async a=>{await down(a);await pg.evaluate(()=>{M.state.battle.af=true});await W8(90);await rec();await hit()},
 ...(act==='dodge'?{'взмах':async a=>{await rec();await H.put(1,...scr(...o));await lead(a,28);await lead(a);await H.up(1)}}:{}),
 'без стика':async()=>{await rec();await hit()}};
const rec=()=>pg.evaluate(()=>{window.REC=[]});
let bad=0,all=0;
for(const [n,f] of Object.entries(WAYS)){const fails=[];
 for(const d of [1.3,2.6,4.4])for(const g of [0,45,90,135,180,225,270,315]){
  const a=g/57.296,free=n==='без стика';await pg.evaluate(([d,g])=>PUT(d,g),[d,(g*1.7)%360/57.3]);await W8(70);await f(a);await W8(1000);
  const R=await pg.evaluate(()=>{const r=window.REC;window.REC=null;return r});for(const id of [1,2,3])await H.up(id);
  const i0=R.findIndex(r=>r.go);all++;
  if(n==='взмах'){const r=R[Math.max(0,i0-1)],c=Math.cos(r.cam),s=-Math.sin(r.cam),x=r.ex-r.x,z=r.ez-r.z,near=Math.abs(wrap(a-Math.atan2(x*c+z*s,-x*s+z*c)));      /* взмах к врагу — шаг, а не уклонение */
   if(near<1.1){if(i0>=0)fails.push(`${g}° от ${d} м: взмах к врагу стал уклонением`);continue}if(near<1.3)continue}
  if(i0<0){fails.push(`${g}° от ${d} м: не сработало`);continue}
  let i=i0;while(i<R.length-1&&R[i].go)i++;const p=R[Math.max(0,i0-1)],q=R[i],dx=q.x-p.x,dz=q.z-p.z,c=Math.cos(p.cam),s=-Math.sin(p.cam),go=Math.atan2(dx*c+dz*s,-dx*s+dz*c);
  const ex=p.ex-p.x,ez=p.ez-p.z,foe=Math.atan2(ex*c+ez*s,-ex*s+ez*c),toFoe=Math.abs(wrap(a-foe));
  const mid=R[Math.floor((i0+i)/2)],face=Math.abs(wrap(mid.yaw-Math.atan2(-dz,dx)));
  if(free){if(act==='dodge'&&Math.abs(wrap(go-foe))<1.2)fails.push(`${g}° от ${d} м: полетел к врагу`);continue}
  if(toFoe<(/отпустили/.test(n)?1.4:1.05))continue;                                     /* палец ведёт на самого врага: там можно и ударить, и упереться */
  if(Math.abs(wrap(go-a))>.45)fails.push(`палец ${g}°, враг в ${d} м: мимо на ${deg(Math.abs(wrap(go-a)))}°`);
  else if(face>.9)fails.push(`палец ${g}°: летит боком`);
  const off=r=>{const c=Math.cos(r.cam),s=-Math.sin(r.cam),x=r.ex-r.x,z=r.ez-r.z;return Math.abs(wrap(a-Math.atan2(x*c+z*s,-x*s+z*c)))};      /* камера за это время повернулась: считаем по ней */
  if(R.some((r,k)=>k>i&&r.t<q.t+650&&r.rush&&!R[k-1].rush&&off(r)>1.25))fails.push(`палец ${g}°, враг в ${d} м: сразу бросился на врага`);
 }
 bad+=fails.length;console.log(fails.length?'ПЛОХО ':'  ок  ',(act==='jump'?'прыжок: ':'уклонение: ')+n,fails.slice(0,6).join('; '));
}
console.log(`       ${mode} ${w}x${h}: проверено ${all}, плохих ${bad}`);await b.close();process.exit(bad?1:0);
