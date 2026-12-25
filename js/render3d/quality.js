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
/* с какой ступени начинать: слабую память видно сразу, остальное запоминаем с прошлого раза */
const mem=typeof navigator!=='undefined'&&navigator.deviceMemory||8;
export const SMALL_TEX=mem<=3;                      /* картинки шкуры вдвое мельче: 2 ГБ памяти не тянут полные */
const start=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(Array.isArray(v)&&v.length===2)return v.map(n=>Math.min(2,Math.max(0,n|0)))}catch{}return mem<=3?[1,2]:mem<=4?[0,1]:[0,0]};
const st={lv:start(),n:0,slow:0,late:0,last:0,skip:60,good:0,ceil:[0,0],wait:[600,600],sc:-1,fps:0,acc:0};
const forced=()=>{const i=GFX.indexOf(S.gfx);return i>0?i-1:-1};
export const tier=sc=>{const f=forced();return f>=0?f:st.lv[sc]};
export const ratio=sc=>Math.min((typeof devicePixelRatio==='number'&&devicePixelRatio)||1,TIERS[tier(sc)][sc?'fight':'cap']);
/* новая модель, новый экран: первые кадры всегда долгие (файлы, сборка шейдеров), по ним судить нельзя */
export function settle(n=45){st.skip=Math.max(st.skip,n);st.n=st.slow=st.late=0}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(st.lv))}catch{}};
/* вызывается каждый кадр; true — ступень сменилась */
export function measure(sc){
 const now=performance.now(),dt=now-st.last;st.last=now;
 if(st.sc!==sc){st.sc=sc;settle(60);return true}
 if(document.visibilityState!=='visible'||dt>250){settle(20);return false}
 st.acc+=(dt-st.acc)*.05;st.fps=st.acc?Math.round(1000/st.acc):0;
 if(st.skip>0){st.skip--;return false}
 st.n++;if(dt>27)st.slow++;if(dt>19)st.late++;
 if(st.n<100)return false;
 const slow=st.slow/st.n,late=st.late/st.n,lv=st.lv[sc];st.n=st.slow=st.late=0;
 if(forced()>=0)return false;
 if(slow>.4&&lv<2){                                  /* не успевает: ступень вниз; вернёмся не раньше, чем через wait хороших кадров */
  if(st.up===sc)st.wait[sc]=Math.min(9e4,st.wait[sc]*4);
  st.up=-1;st.lv[sc]=lv+1;st.good=0;keep();settle(40);return true;
 }
 if(late<.08){st.good+=100;if(lv>0&&st.good>=st.wait[sc]){st.up=sc;st.good=0;st.lv[sc]=lv-1;keep();settle(40);return true}}
 else st.good=0;
 return false;
}
/* что сейчас на экране: для строки в настройках */
export const gfxNow=()=>({home:tier(0),fight:tier(1),fps:st.fps,sharp:[ratio(0),ratio(1)],screen:(typeof devicePixelRatio==='number'&&devicePixelRatio)||1});
