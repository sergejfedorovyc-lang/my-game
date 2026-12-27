/* Миниатюры мутаций: у каждого героя свой лист 8×5 (img/evo), порядок — три направления, потом части тела */
import { BODY, TREES } from '../data/evolution.js';

const ATLAS=['goose','capy','owl','wolverine','raccoon','badger','opossum','hamster','rooster'];
const ORDER=TREES.map(t=>{const o={};let n=0;for(const p of t.paths)for(const s of p.steps)for(const x of s)o[p.id+'.'+x.id]=n++;
 for(const b of BODY)for(const q of b.tiers)for(const x of q)o[x.id]=n++;return o});
export const picStyle=(i,ref)=>{const k=ORDER[i][ref]??0;return `background-image:url(img/evo/${ATLAS[i]}.webp);background-position:${(k%8)/7*100}% ${Math.floor(k/8)/4*100}%`};
export const thumb=(i,ref)=>`<i class="evo-pic" style="${picStyle(i,ref)}"></i>`;
