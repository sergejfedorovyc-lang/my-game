/* ============================================================
   Соперник: его выбирает игра. Следующий соперник записан в сохранении и
   меняется только после боя, поэтому перезапуском игры его не перебрать.
   Чаще выходит зверь, чью ДНК игрок собирает (экран генома), и зверь из контракта.
   ============================================================ */
import { S, saveSoon } from '../core/save.js';
import { HEROES } from '../data/heroes.js';
import { botEvo } from './bots.js';
import { league } from './rules.js';

export const AIM=.35,BOUNTY=.25;                           /* доля боёв с выбранным зверем и со зверем из контракта */
/* простой генератор: одно и то же зерно даёт одного и того же соперника */
export function seedRnd(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const huntPool=()=>{const r=league();return HEROES.map((_,i)=>i).filter(i=>i!==S.selected&&HEROES[i].league<=r+1)};
export function nextFoe(){
 const h=S.hunt?.[0];if(h&&h.id!==S.selected)return h;
 const pool=huntPool(),any=a=>a[Math.floor(Math.random()*a.length)];
 const want=S.contracts.filter(c=>!c.claimed&&c.done<c.need&&c.hero!==S.selected).map(c=>c.hero),x=Math.random();
 const id=x<AIM&&pool.includes(S.aim)?S.aim:x>=AIM&&x<AIM+BOUNTY&&want.length?any(want):any(pool);
 S.hunt=[{id,seed:Math.floor(Math.random()*2**31),mmr:S.mmr[0]}];saveSoon();
 return S.hunt[0];
}
export const foeOf=h=>botEvo(h.id,h.mmr,seedRnd(h.seed));
