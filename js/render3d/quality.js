/* ============================================================
   Качество картинки.
   Три ступени: 0 высокая, 1 средняя, 2 экономная. В режиме «Авто» игра сама меряет, успевает ли телефон,
   спускается на ступень, если кадры опаздывают, и пробует вернуться, когда становится легко.
   У капсулы и у боя ступени свои: маленькая капсула может быть чёткой и там, где бой уже нет.
   ============================================================ */
import { S } from '../core/save.js';

/* предел чёткости (точек экрана на точку вёрстки), мягкие тени и размер их карты */
export const TIERS=[
 {cap:3,fight:2.2,soft:true,shadow:2048,fur:true},
 {cap:2,fight:1.5,soft:true,shadow:1024,fur:true},
 {cap:1.4,fight:1,soft:false,shadow:512,fur:false}
];
export const GFX=['auto','high','mid','low'];
const KEY='genesis_gfx';
/* с какой ступени начинать. Telegram на Android сам называет класс телефона: «…; SDK 34; LOW)», AVERAGE или HIGH;
   где его нет, смотрим на память. Дальше ступень подскажут кадры, она запоминается до следующего раза. */
const nav=typeof navigator!=='undefined'?navigator:{};
export const PHONE=(/Telegram-Android\/[^(]*\([^)]*;\s*(LOW|AVERAGE|HIGH)\s*\)/.exec(nav.userAgent||'')||[])[1]||'';
const mem=nav.deviceMemory||8;
export const SMALL_TEX=mem<=3||PHONE==='LOW';       /* картинки шкуры вдвое мельче: 2 ГБ памяти не тянут полные */
const first=()=>{const a=mem<=3?[1,2]:mem<=4?[0,1]:[0,0],b={LOW:[1,2],AVERAGE:[1,1]}[PHONE]||[0,0];return a.map((v,i)=>Math.max(v,b[i]))};
const start=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(Array.isArray(v)&&v.length===2)return v.map(n=>Math.min(2,Math.max(0,n|0)))}catch{}return first()};
const st={lv:start(),n:0,slow:0,late:0,even:0,last:0,skip:60,good:0,wait:[1800,1800],sc:-1,fps:0,acc:0,drawn:[0,0],half:false,was:null};
const forced=()=>{const i=GFX.indexOf(S.gfx);return i>0?i-1:-1};
export const tier=sc=>{const f=forced();return f>=0?f:st.lv[sc]};
export const ratio=sc=>Math.min((typeof devicePixelRatio==='number'&&devicePixelRatio)||1,TIERS[tier(sc)][sc?'fight':'cap']);
/* пора ли рисовать: экраны на 120 Гц не заставляем рисовать бой 120 раз в секунду, а спокойной капсуле хватает 30.
   Меньше работы — телефон не греется и медленнее садится. */
export function due(sc,fps){
 const now=performance.now(),gap=now-st.drawn[sc];
 if(gap<(fps>30?10:28))return false;
 st.drawn[sc]=now;return true;
}
/* новая модель, новый экран: первые кадры всегда долгие (файлы, сборка шейдеров), по ним судить нельзя */
export function settle(n=45){st.skip=Math.max(st.skip,n);st.n=st.slow=st.late=st.even=0}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(st.lv))}catch{}};
/* вызывается при каждой отрисовке; fps — сколько кадров в секунду мы сами себе поставили; true — ступень сменилась */
export function measure(sc,fps=60){
 const now=performance.now(),dt=now-st.last;st.last=now;
 if(st.sc!==sc){st.sc=sc;st.was=null;settle(60);return true}
 if(document.visibilityState!=='visible'||dt>250){settle(20);return false}
 st.acc+=(dt-st.acc)*.05;st.fps=st.acc?Math.round(1000/st.acc):0;
 if(st.skip>0){st.skip-=Math.max(1,dt/17);return false}
 const want=fps<=30||st.half?1000/30:1000/60;
 st.n++;if(dt>want*1.62)st.slow++;if(dt>want*1.14)st.late++;if(Math.abs(dt-1000/30)<2.6)st.even++;
 /* обычно судим по сотне кадров; если явно не успевает — сразу по тридцати, чтобы не мучить слабый телефон */
 if(st.n<100&&!(st.n>=30&&st.slow>st.n*.75&&st.even<st.n*.85))return false;
 const slow=st.slow/st.n,late=st.late/st.n,even=st.even/st.n,lv=st.lv[sc];st.n=st.slow=st.late=st.even=0;
 if(forced()>=0)return false;
 if(slow>.4&&lv<2){                                  /* не успевает: ступень вниз; вернёмся не раньше, чем через wait хороших кадров */
  /* ровно 30 кадров и до, и после снижения — это не медленный телефон, а режим экономии заряда (iPhone, Android):
     экран сам обновляется вдвое реже. Возвращаем чёткость и дальше меряем относительно 30. */
  if(even>.85&&st.was&&st.was.sc===sc){st.half=true;st.lv[sc]=st.was.lv;st.was=null;keep();settle(40);return true}
  st.was=even>.85?{sc,lv}:null;
  if(st.up===sc)st.wait[sc]=Math.min(9e4,st.wait[sc]*4);
  st.up=-1;st.lv[sc]=lv+1;st.good=0;keep();settle(40);return true;
 }
 if(late<.08){st.good+=100;if(lv>0&&st.good>=st.wait[sc]){st.up=sc;st.good=0;st.lv[sc]=lv-1;keep();settle(40);return true}}
 else st.good=0;
 return false;
}
/* что сейчас на экране: для строки в настройках */
export const gfxNow=()=>({home:tier(0),fight:tier(1),fps:st.fps,sharp:[ratio(0),ratio(1)],screen:(typeof devicePixelRatio==='number'&&devicePixelRatio)||1});
