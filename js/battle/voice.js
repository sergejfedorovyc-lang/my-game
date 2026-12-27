/* ============================================================
   Гусь говорит, шипит и танцует.

   Каждый кадр модуль смотрит на бой со стороны (кто замахнулся, попал, ушёл от удара, сколько здоровья осталось)
   и решает, пора ли гусю подать голос. На ход боя не влияет: ничего не меняет ни в уроне, ни во времени.
   Слова в lines.js, звуки и музыка в audio/goose.js, движения танца в render3d/dance.js, камера в render3d/wincam.js.

   Зовут его в четырёх местах: voiceFrame — каждый кадр (main.js), stage(f) — поза для рисования бойца
   (arena3d.js, scenes.js), stageCam — после камеры боя (arena3d.js), victory(show) — перед окном победы (result.js).
   ============================================================ */
import { LOOP, cackle, flap, gabble, has, hissing, honk, play, prep, prepTune, slap, tuneLevel, tuneStart, tuneStop } from '../audio/goose.js';
import { musicStop } from '../audio/audio.js';
import { S } from '../core/save.js';
import { rect } from '../core/shape.js';
import { T } from '../core/i18n.js';
import { overlayOpen } from '../ui/dom.js';
import { battle } from '../ui/state.js';
import { groundAt } from '../render3d/field3d.js';
import { goosePose, newPose } from '../render3d/dance.js';
import { camOff, danceCam, faceTo } from '../render3d/wincam.js';
import { LINES, PACE, VOICED } from './lines.js';

const DANCE={0:goosePose};                         /* чей танец как называется; пока танцует только гусь */
const recent=[];                                   /* что уже звучало в последних боях */
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lang=()=>S.lang==='uk'?2:S.lang==='en'?3:1;
let B=null,M=[],D=null,cam3D=null;                   /* бой, кто умеет говорить, танец, сцена объёмного боя */

/* ---------- начало и конец боя ---------- */
/* свой жребий: слова гуся не должны менять ход боя, который считает engine.js */
let sd=1+Date.now()%2147483000;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function begin(b){
 B=b;M=[];D=null;
 for(const f of [b.p,b.e]){
  const L=LINES[f.id];if(!L)continue;
  const o=f===b.p?b.e:b.p,q={f,o,L,deck:{},used:new Set(),say:null,free:0,hissAt:-9,adr:f.adr,stun:0,rate:f.player?1:.90,vol:f.player?1:.85,did:{},v:{beak:0,hiss:0},pose:{voice:null}};
  /* колода на бой: сначала то, чего давно не было слышно */
  const old=l=>{const i=recent.indexOf(l[0]);return i<0?1e9:i};for(const k in L)q.deck[k]=shuffle(L[k]).sort((a,b)=>old(b)-old(a));
  M.push(q);
 }
 if(!M.length)return;
 if(VOICED&&RU()){const want={start:2,hiss:1,heavy:2,hit:2,dodge:2,laugh:2,hurt:2,win:1,lose:1};      /* по порядку: что раньше понадобится */
  for(const k in want)for(const q of M)prep((q.deck[k]||[]).slice(0,want[k]).map(x=>x[0]));for(const q of M)prep(q.deck.hiss.slice(1).map(x=>x[0]))}
 else for(const q of M)prep(q.deck.hiss.slice(0,2).concat(VOICED?q.deck.laugh.slice(0,1):[]).map(x=>x[0]));
 if(VOICED)prep(['laughD']);if(M.some(q=>q.f.player))prepTune();
}
function finish(){
 for(const q of M)q.say?.s?.stop?.();
 if(D){D.open?.();tuneStop();camOff();D=null}      /* вышли посреди танца: касания больше не ловим */
 B=null;M=[];box?.remove();box=null;document.body.classList.remove('dancing');document.getElementById('danceTip')?.remove();
}

/* ---------- сказать ---------- */
const RU=()=>S.lang!=='uk'&&S.lang!=='en',LAUGH=/^(laugh|dance)$/,taped=k=>k==='hiss'||VOICED&&(RU()||LAUGH.test(k));      /* что есть в записи */
/* force — сказать в любом случае, cut — можно оборвать собственное шипение */
function say(q,kind,{force=false,cut=false,quiet=false,at=0}={}){
 const d=q.deck[kind];if(!d?.length)return false;const now=B.time;
 if(!force){
  if(q.say&&!(cut&&q.say.kind==='hiss')||now<q.free+PACE.gap[kind]||!cut&&now<q.hissAt+1.9)return false;
  for(const x of M)if(x!==q&&(x.say||now<x.free+.5))return false;            /* два гуся не перебивают друг друга */
 }
 const voiced=S.sound&&taped(kind),free=l=>!q.used.has(l[0]);let i=voiced?d.findIndex(l=>free(l)&&has(l[0])):-1;if(i<0)i=d.findIndex(free);if(i<0){if(!force&&kind!=='hiss')return false;i=0}                    /* за бой каждая реплика звучит один раз */
 if(voiced&&RU()&&!LAUGH.test(kind)&&kind!=='hiss'&&!has(d[i][0]))return false;                                  /* запись ещё качается: без голоса слова не показываем */
 if(q.say){q.say.s?.stop?.();q.say=null}
 const l=d.splice(i,1)[0];d.push(l);if(kind!=='hiss')q.used.add(l[0]);recent.splice(0,recent.length,...recent.filter(x=>x!==l[0]).slice(-40),l[0]);
 const text=l[lang()],opt={vol:q.vol*(quiet?.6:1),rate:q.rate,at};let s=null;
 if(kind==='hiss')s=play(l[0],{...opt,vol:opt.vol*.62,low:.7})||hissing(1.1,opt.vol*.62);
 else if(taped(kind))s=play(l[0],kind==='win'?{...opt,vol:opt.vol*1.15,low:.3}:opt);
 if(!s&&kind!=='hiss')s=LAUGH.test(kind)?cackle(kind==='dance'?8:6,opt):gabble(text,opt);
 const len=text.length*.052+.9;                                              /* столько нужно, чтобы прочитать */
 q.say={kind,text,s,t:0,d:s?.d||(kind==='hiss'?1.1:Math.min(2,len*.7)),show:Math.max(len,(s?.d||0)+.35)};
 if(kind==='hiss')q.hissAt=now;else q.free=now+q.say.d;
 bubble(q);return true;
}
/* насколько открыт клюв: по громкости записи, а без звука по слогам */
function mouth(q,dt){
 const s=q.say;let k=0,h=0;
 if(s){
  s.t+=dt;
  if(s.t<s.d){
   if(s.kind==='hiss'){h=Math.min(1,s.t*5,(s.d-s.t)*4);k=.45+.35*(s.s?.level()||.5)}
   else k=s.s?Math.pow(s.s.level(),.7):Math.max(0,Math.sin(s.t*17))*(.6+.4*Math.sin(s.t*5.3));
  }
  if(s.t>=s.show)q.say=null;
 }
 const e=1-Math.exp(-dt*30);q.v.beak+=(k-q.v.beak)*e;q.v.hiss+=(h-q.v.hiss)*(1-Math.exp(-dt*9));
 if(q.v.beak<.01)q.v.beak=0;if(q.v.hiss<.01)q.v.hiss=0;
}

/* ---------- что случилось в бою ---------- */
function watch(q,b){
 const {f,o}=q,t=b.time,hp=f.hp/f.max,near=b.space?Math.hypot(f.px-o.px,f.pz-o.pz)<2.7:true;
 const done=()=>{q.adr=f.adr;q.ohit=o.hit;q.ostun=o.stun;q.tele=b.telegraph;q.saved=b.st.saved;q.ult=b.ultE};
 if(q.saved==null)return done();
 if(f.hp<=0||o.hp<=0)return done();
 if(!q.did.start&&t>(f.player?.55:M.length>1?3.6:.55)){if(t>2.8||!S.sound||!taped('start')||q.deck.start.some(l=>has(l[0]))){q.did.start=true;say(q,'start')}}      /* первая запись ещё качается — подождём её */
 /* редкие события важнее частых, поэтому идут первыми */
 if(q.adr>=99&&f.adr<5||!f.player&&b.ultE&&!q.ult)say(q,'ult',{cut:true});
 else if(hp<.24&&!q.did.last&&f.stun<=0){if(say(q,'last')||!q.deck.last)q.did.last=q.did.hurt=true}
 else if(hp<.5&&!q.did.hurt&&f.stun<=0){if(say(q,'hurt')||!q.deck.hurt)q.did.hurt=true}
 else if(f.player&&b.st.saved>q.saved){if(!(o.stun>1.3&&rnd()<.5&&say(q,'laugh',{cut:true})))say(q,f.guard>.4&&q.tele>0&&b.telegraph<=0&&!f.roll?'parry':'dodge',{cut:true})}
 else if(!f.player&&b.telegraph>0&&!(q.tele>0)&&!b.ultE){if(rnd()>=PACE.wind||!say(q,'heavy'))hiss(q,5)}      /* гусь-враг замахнулся */
 else if(f.player&&b.telegraph>0&&!(q.tele>0))hiss(q,PACE.wary);                                                          /* на гуся замахнулись: огрызается */
 else if(o.stun>1.3&&!(q.ostun>.1)&&say(q,'laugh',{cut:true}));                                                  /* врезался или надолго оглушён: хохочет над ним */
 else if(o.stun>.55&&!(q.ostun>.1)&&rnd()<PACE.open)say(q,'heavy');                                       /* враг открылся */
 else if(o.hit>.2&&!(q.ohit>.15)&&f.action>0&&rnd()<(b.shake>=7?PACE.hit.heavy:PACE.hit.light))say(q,'hit');
 else if(near&&f.action<=0&&f.stun<=0&&t>q.free+2.5&&rnd()<.02)hiss(q,PACE.hiss);
 done();
}
const hiss=(q,every)=>B.time>q.hissAt+every&&say(q,'hiss');

/* ---------- кадр ---------- */
let was=0;
export function voiceFrame(now,paused){
 const dt=Math.min(.1,Math.max(0,(now-was)/1000));was=now;
 const b=battle;if(b!==B){finish();if(b)begin(b)}
 if(!B||!M.length)return;
 if(!b.ended){if(!paused)for(const q of M){if(q.f!==b.p&&q.f!==b.e)continue;watch(q,b)}}
 else if(!D&&!b.sung){
  b.sung=true;const q=M.find(q=>q.f===(b.award?.win?b.p:b.e)),z=M.find(q=>q.f===(b.award?.win?b.e:b.p));
  if(q)dance(q,z);else if(z){const go=()=>{if(B!==b)return;const w=z.say&&z.say.kind!=='hiss'?z.say.d-z.say.t:0;if(w>.05)setTimeout(go,w*1000+120);else say(z,'lose',{force:true})};setTimeout(go,350)}
 }
 if(!paused||b.ended)for(const q of M)mouth(q,dt);
 if(D)step(dt);
 place(dt,paused&&!b.ended);
}

/* ---------- танец победителя ---------- */
function dance(q,loser){
 const b=B,f=q.f;
 /* бой застыл на последнем ударе: гусь приземляется, щит и тряска гаснут */
 b.telegraph=0;b.ultE=false;b.slow=b.hitstop=b.shake=b.flash=0;b.texts=[];b.particles=[];b.spikes=[];if(b.space)b.space.zone=null;
 for(const x of [f,q.o]){x.action=x.pre=x.guard=x.inv=x.shield=x.mirror=x.stun=x.burn=x.ePo=x.eBl=x.might=x.mutated=0;x.rush=x.roll=null;x.mvx=x.mvz=0;x.windE=0}
 musicStop();for(const x of M)if(x.say&&(x!==q||x.say.kind==='hiss')){x.say.s?.stop?.();x.say=null}      /* начатую реплику победитель договорит, пока поворачивается */
 D={q,loser,clock:tuneStart(1.07),beat:-2,n:0,pose:newPose(),from:f.yaw||0,shown:!f.player,show:null,t:0,win:!!f.player};
 if(!f.player)tuneLevel(0,.01);                   /* победил гусь-враг: он пляшет под свой хохот, музыки нет */
 document.querySelector('.battle-screen')?.classList.add('dance');document.body.classList.add('dancing');
}
/* до окна победы: гусь танцует круг, касание открывает окно сразу. false — танцевать некому, всё как раньше */
export function victory(show){
 const b=battle;if(!b?.award?.win||!LINES[b.p.id]||!DANCE[b.p.id])return false;
 if(B!==b)voiceFrame(performance.now(),false);
 b.sung=true;const q=M.find(q=>q.f===b.p),z=M.find(q=>q.f===b.e);if(!q)return false;
 dance(q,z);D.show=show;
 const tip=document.createElement('div');tip.id='danceTip';tip.textContent=T('Коснись, чтобы открыть награду','Торкнись, щоб відкрити нагороду','Tap to open your reward');document.body.appendChild(tip);
 const at=performance.now(),me=D,tap=e=>{if(performance.now()-at<450)return;e.preventDefault();e.stopPropagation();open()};
 const open=me.open=()=>{removeEventListener('pointerdown',tap,true);removeEventListener('click',eat,true);tip.remove();if(me.shown)return;me.shown=true;tuneLevel(.55);
  addEventListener('click',eat,{capture:true,once:true});setTimeout(()=>removeEventListener('click',eat,true),350);if(battle===b)show()};
 /* касание, которым открыли окно, не должно нажать кнопку, что появилась под пальцем */
 const eat=e=>{e.preventDefault();e.stopPropagation()};
 addEventListener('pointerdown',tap,true);
 return true;
}
function step(dt){
 const d=D,{q}=d,f=q.f,b=B;d.t+=dt;
 const beat=d.clock.beat();d.beat=beat;const n=Math.max(0,Math.floor(beat/LOOP)),x=beat<0?Math.max(-2,beat):beat-n*LOOP,was=d.x??-3,wn=d.n;d.n=n;d.x=x;
 const o=DANCE[f.id](x,n,d.pose),passed=k=>n===wn?was<k&&x>=k:x>=k&&x<k+4;
 /* приземлиться, повернуться к зрителю за первые два шага, в нечётных кругах кружиться */
 for(const c of [f,q.o])c.py=Math.max(0,(c.py||0)-dt*4.5);
 const to=b.space?faceTo():null;if(to!=null){const k=clamp((beat+2)/2.6,0,1),e=k*k*(3-2*k);f.yaw=d.from+Math.atan2(Math.sin(to-d.from),Math.cos(to-d.from))*e+o.spin}
 /* звуки по долям. Первый круг со словами, дальше гусь хохочет и шипит через круг и тише, чтобы не мешать смотреть награду */
 const loud=n===0,talk=n===0||n<7&&n%2===0,quiet=!loud;
 if(n===0&&passed(-1.5))honk(415,.7*q.vol,.16);if(n===0&&passed(-1))honk(523,.8*q.vol,.2);
 if(n===0&&d.win&&!d.sung&&beat>=.35&&(!q.say||q.say.t>=q.say.d)){d.sung=true;if(beat<3.6)say(q,'win',{force:true})}      /* после своей прошлой реплики, но до хохота */
 if(talk&&passed(7.70))say(q,'dance',{force:true,quiet,at:d.clock.at(n*LOOP+8)-.07});         /* первое «а» ровно на долю */
 if(talk&&passed(12.3))say(q,'hiss',{force:true,quiet});
 if(loud||n%2===0){for(let k=0;k<8;k++)if(passed(k))slap(loud?.8:.35);for(const k of [14,15])if(passed(k)){slap(loud?1.3:.6);if(loud||S.music)honk(k===14?392:440,(loud?.9:.45)*q.vol,.26);flap(loud?1:.5)}if(passed(8)||passed(10))flap(loud?.8:.35)}
 if(!d.shown&&d.show&&beat>=LOOP-.15)d.open();
 if(d.win&&n>=8)tuneLevel(.25,2);
}
/* ---------- для рисования ---------- */
const NONE={};
export function stage(f){
 if(!M.length)return NONE;const q=M.find(q=>q.f===f);if(!q)return NONE;
 const P=q.pose;P.voice=q.v;P.dance=null;
 if(D?.q===q){P.dance=D.pose;D.pose.turn=-Math.PI/2+.12;D.pose.k=clamp((D.beat+2)/2.2,0,1);P.won=true}
 return P;
}
export const voiceTest=()=>({B,M,D,box});
export const dancing=()=>!!D;
export function stageCam(a3,dt){cam3D=a3;if(D?.q.f&&B?.space)danceCam(a3,D.q.f,D.q.o,D.beat,dt)}

/* ---------- облачко со словами ----------
   Одно на экран: говорит всегда кто-то один. Держится у головы, но не ложится ни на бойцов, ни на кнопки, ни на полоски здоровья */
let box=null,spot=null,rects=[],rectAt=0;
function bubble(q){
 const wrap=document.getElementById('arenaWrap');if(!wrap)return;
 if(!box||!box.isConnected){box=document.createElement('div');box.className='say3';box.innerHTML='<b></b><i></i>';wrap.appendChild(box)}
 box.firstChild.textContent=q.say.text;box.className='say3 '+q.say.kind+(q.f.player?'':' foe');void box.offsetWidth;box.classList.add('on');
 box.q=q;box.w=box.offsetWidth;box.h=box.offsetHeight;spot=null;rectAt=0;
}
/* точка поля → место на экране арены */
function at(a3,x,y,z){
 const v=a3.cam.matrixWorldInverse.elements,p=a3.cam.projectionMatrix.elements,X=v[0]*x+v[4]*y+v[8]*z+v[12],Y=v[1]*x+v[5]*y+v[9]*z+v[13],Z=v[2]*x+v[6]*y+v[10]*z+v[14];
 return{x:((p[0]*X+p[8]*Z)/-Z*.5+.5)*a3.cw,y:(.5-(p[5]*Y+p[9]*Z)/-Z*.5)*a3.ch,k:p[5]*a3.ch/2/-Z,ok:Z<-.2};
}
function body(f,W,H){
 if(!B.space||!cam3D?.cw){const x=f.x/360*W;return{x,y:H*.36,l:x-W*.15,r:x+W*.15,t:H*.34,b:H*.82}}
 const y=groundAt(cam3D.F,f.px,f.pz)+(f.py||0),big=D?.q.f===f,c=at(cam3D,f.px,y+(f.hp>0?big?2.12:1.62:.5),f.pz),d=at(cam3D,f.px,y,f.pz),w=(big?1.0:.62)*c.k;
 return{x:c.x,y:c.y,l:c.x-w,r:c.x+w,t:c.y,b:d.y,ok:c.ok};
}
function place(dt,hide){
 if(!box)return;const q=box.q,s=q?.say;
 if(!s||hide){box.classList.remove('on');return}
 if(!box.classList.contains('on'))box.classList.add('on');
 const wrap=box.parentNode,W=wrap.clientWidth,H=wrap.clientHeight,now=performance.now();
 if(now-rectAt>700){                                  /* где сейчас кнопки и полоски */
  rectAt=now;const A=rect(wrap);rects=[];
  for(const e of document.querySelectorAll('.b3d .hud3,.b3d .log3,.b3d .combat-btn,.b3d .slots3 .btn,.b3d .stick3,.b3d .tip3:not(.off),#overlay.open .sheet,#danceTip')){const r=rect(e),o=getComputedStyle(e).opacity;if(r.width&&o>.05)rects.push({l:r.left-A.left-4,r:r.left+r.width-A.left+4,t:r.top-A.top-4,b:r.top+r.height-A.top+4})}
 }
 const me=body(q.f,W,H),he=body(q.o,W,H),w=box.w,h=box.h,cut=(x,y,r)=>Math.max(0,Math.min(x+w,r.r)-Math.max(x,r.l))*Math.max(0,Math.min(y+h,r.b)-Math.max(y,r.t))/(w*h);
 const cost=(x,y)=>{let c=2.6*cut(x,y,me)+2.4*cut(x,y,he);for(const r of rects)c+=5*cut(x,y,r);const far=q=>Math.hypot(clamp(q.x,x,x+w)-q.x,clamp(q.y,y,y+h)-q.y),d=far(me);return c+d/230+(d>far(he)?.7:0)};      /* у чужой головы слова кажутся чужими */
 const fit=(x,y)=>[clamp(x,8,W-w-8),clamp(y,6,H-h-6)];
 const L=[];for(const dy of [-h-15,-h*2-20,-h*.35,h*.7,h*1.9])for(const kx of [.5,.82,.18])L.push(fit(me.x-w*kx,me.y+dy));
 for(const dy of [-h*1.2,-h*.2,h*.9,h*2])L.push(fit(me.l-w-10,me.y+dy),fit(me.r+10,me.y+dy));
 let best=0,bc=99;L.forEach((p,i)=>{const c=cost(...p)-(spot&&spot.i===i?.30:0);if(c<bc){bc=c;best=i}});
 const [x,y]=L[best];
 if(!spot)spot={i:best,x,y};else{spot.i=best;const e=1-Math.exp(-dt*11);spot.x+=(x-spot.x)*e;spot.y+=(y-spot.y)*e}
 /* хвостик показывает на голову */
 const up=spot.y+h/2<me.y+4,tx=clamp(me.x-spot.x,18,w-18);
 box.style.transform=`translate(${spot.x.toFixed(1)}px,${spot.y.toFixed(1)}px)`;box.style.setProperty('--tx',tx.toFixed(0)+'px');box.classList.toggle('under',!up);
}
