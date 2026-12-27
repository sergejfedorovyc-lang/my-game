/* ============================================================
   Соперник: его выбирает игра. Следующий соперник записан в сохранении и
   меняется только после боя, поэтому перезапуском игры его не перебрать.
   Чаще выходит зверь, чью ДНК игрок собирает (экран генома), и зверь из контракта.
   ============================================================ */
import { S, saveSoon } from '../core/save.js';
import { PLAY, inPlay } from '../data/cast.js';
import { HEROES } from '../data/heroes.js';
import { FOE_LADDER, foeK, mmrOfK } from '../data/evolution.js';
import { botEvo, heroK } from './bots.js';
import { league } from './rules.js';

/* после поражений соперники чуть слабее, после побед снова обычные: S.form — сколько поражений ещё не отыграно */
export const FORM_STEP=45,FORM_MAX=6;
export const formOf=()=>Math.min(FORM_MAX,Math.max(0,Math.floor(Number(S.form)||0)));
export const AIM=.35,BOUNTY=.25;                           /* доля боёв с выбранным зверем и со зверем из контракта */
/* простой генератор: одно и то же зерно даёт одного и того же соперника */
export function seedRnd(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const huntPool=()=>{const r=league();return PLAY.filter(i=>HEROES[i].league<=r+1)};
/* зверь той же породы тоже выходит (гусь на гуся), но реже: доля от обычного */
export const TWIN=.35;
/* рейтинг один на всех героев, и его задаёт самый сильный. Для остальных соперник слабее во столько же раз,
   во сколько слабее сам герой: нового зверя можно растить в любой лиге, а не проигрывать им подряд */
export function fairMmr(m){
 const own=heroK(S.selected),best=Math.max(own,...S.unlocked.map(heroK));
 return own>best*.95?m:Math.min(m,Math.round(mmrOfK(Math.max(FOE_LADDER[0][1],foeK(m)*own/best))));
}
const fair=h=>({...h,mmr:fairMmr(h.mmr)});
export function nextFoe(){
 const h=S.hunt?.[0];if(h&&inPlay(h.id))return fair(h);
 const pool=huntPool(),w=i=>i===S.selected?TWIN:1;
 const any=a=>{let x=Math.random()*a.reduce((n,i)=>n+w(i),0);return a.find(i=>(x-=w(i))<0)??a[0]};
 const want=S.contracts.filter(c=>!c.claimed&&c.done<c.need&&inPlay(c.hero)).map(c=>c.hero),x=Math.random();
 const id=x<AIM&&pool.includes(S.aim)?S.aim:x>=AIM&&x<AIM+BOUNTY&&want.length?any(want):any(pool);
 S.hunt=[{id,seed:Math.floor(Math.random()*2**31),mmr:Math.max(0,S.mmr[0]-formOf()*FORM_STEP)}];saveSoon();
 return fair(S.hunt[0]);
}
export const foeOf=h=>botEvo(h.id,h.mmr,seedRnd(h.seed));
