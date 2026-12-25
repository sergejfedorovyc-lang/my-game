/* ============================================================
   Охота: перед боем игрок видит трёх соперников и выбирает, за чьими
   частями идти. Тройка записана в сохранении и меняется только после боя,
   поэтому перезапуском игры соперников не перебрать.
   ============================================================ */
import { S, saveSoon } from '../core/save.js';
import { HEROES } from '../data/heroes.js';
import { NO_TREE_CAP, botEvo } from './bots.js';
import { hasTree } from './evo.js';
import { league } from './rules.js';

/* простой генератор: одно и то же зерно даёт одного и того же соперника */
export function seedRnd(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const huntPool=()=>{const r=league();return HEROES.map((_,i)=>i).filter(i=>i!==S.selected&&HEROES[i].league<=r+1)};
const foeMmr=()=>hasTree(S.selected)?S.mmr[0]:Math.min(S.mmr[0],NO_TREE_CAP);
const mk=id=>({id,seed:Math.floor(Math.random()*2**31),mmr:foeMmr()});
export function huntList(){
 if(S.hunt&&S.hunt.every(h=>h.id!==S.selected))return S.hunt;
 const pool=huntPool(),out=[];
 /* если есть невыполненный контракт, его зверь чаще оказывается среди соперников */
 const want=S.contracts.filter(c=>!c.claimed&&c.done<c.need&&c.hero!==S.selected).map(c=>c.hero);
 if(want.length&&Math.random()<.6)out.push(want[Math.floor(Math.random()*want.length)]);
 while(out.length<3&&pool.length){const x=pool.splice(Math.floor(Math.random()*pool.length),1)[0];if(!out.includes(x))out.push(x)}
 out.sort(()=>Math.random()-.5);
 S.hunt=out.map(mk);saveSoon();
 return S.hunt;
}
export const foeOf=h=>botEvo(h.id,h.mmr,seedRnd(h.seed));
