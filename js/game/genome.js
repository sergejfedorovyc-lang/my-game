/* ============================================================
   Правила древа генома: части противников, попытки взять ген, уровни,
   что включено, сколько это даёт в бою и что видно на 3D-модели.

   Запись в сохранении:
   S.gen[герой]={l:'0…' (по 8 знаков на зверя: зверь×8+место, уровень 0–5),
                 on:'--3-----' (по знаку на место тела: чей ген включён),
                 f:{'3c':2} (сколько неудач подряд на этом гене)}
   S.bits   — по 8 чисел на зверя: обычные части в запасе; S.bitsM — мутантные.
   S.hunt — следующий соперник; S.aim — чью ДНК собираем.
   ============================================================ */
import { S } from '../core/save.js';
import { T } from '../core/i18n.js';
import { COUNT, PLAY, inPlay } from '../data/cast.js';
import { DONORS, GENE_LV, GENE_MAX, GENE_NEED, GENE_PITY, GENE_TIERS, KIN, LOOT_CHANCE, LOOT_MAX, MUTANT_BONUS, RARITY, SERUM, SERUM_GOLD, SWAP_PARTS, ZONES, geneF, lootWeights, mutantChance } from '../data/genes.js';
import { names, short } from '../data/heroes.js';
import { RUNE_BY_ID, SYNERGIES } from '../data/runes.js';
import { levelEff, mergeEff } from './effects.js';

export const ZI=Object.fromEntries(ZONES.map((z,i)=>[z.id,i]));
export const ref=(d,z)=>'g'+d+z;
export const parseRef=r=>({d:+r[1],z:r[2],zi:ZI[r[2]],k:+r[1]*8+ZI[r[2]]});
export const geneOf=r=>{const {d,z}=parseRef(r);return DONORS[d].genes[z]};
export const tierOf=r=>ZONES[parseRef(r).zi].tier;
export const blankGen=()=>({l:'0'.repeat(COUNT*8),on:'-'.repeat(8),f:{}});
export const genOf=i=>S.gen[i];

/* ---------- что есть у героя ---------- */
export const geneLv=(i,r,g=genOf(i))=>+g.l[parseRef(r).k]||0;
const put=(s,k,c)=>s.slice(0,k)+c+s.slice(k+1);
export function setLv(g,r,lv){g.l=put(g.l,parseRef(r).k,String(lv))}
export function wear(g,r,on=true){const {d,zi}=parseRef(r);g.on=put(g.on,zi,on?String(d):'-')}
export const worn=(i,r,g=genOf(i))=>{const {d,zi}=parseRef(r);return g.on[zi]===String(d)};
/* включённые гены: ссылка и уровень. Гены зверей, которых сейчас нет в игре, спят (js/data/cast.js) */
export function active(i,g=genOf(i)){
 const out=[];
 for(let zi=0;zi<8;zi++){const c=g.on[zi];if(c==='-'||+c===i||!inPlay(+c))continue;const r=ref(c,ZONES[zi].id),lv=geneLv(i,r,g);if(lv)out.push({r,lv,d:+c,zi})}
 return out;
}
export const geneCount=(i,g=genOf(i))=>[...g.l].filter((c,k)=>c!=='0'&&(k>>3)!==i).length;
export const countTier=(i,d,tier,g=genOf(i))=>ZONES.filter(z=>z.tier===tier&&geneLv(i,ref(d,z.id),g)).length;

/* ---------- бой ---------- */
export const geneEff=(r,lv)=>levelEff(geneOf(r).eff,lv,geneF);
export const geneEffects=(i,g=genOf(i))=>mergeEff(active(i,g).map(x=>geneEff(x.r,x.lv)));
/* родство: доля врождённой силы зверя за число его включённых генов */
export function kinship(i,g=genOf(i)){
 const n={},o={};for(const x of active(i,g))n[x.d]=(n[x.d]||0)+1;
 for(const [d,c] of Object.entries(n))if(KIN[c])o[d]=KIN[c];
 return o;
}
export const kinCount=(i,d,g=genOf(i))=>active(i,g).filter(x=>x.d===d).length;
/* наборы рун: руна зверя вместе со «вторым куском» того же зверя. Второй кусок — сам герой этой породы
   или его включённый ген. Рун у каждого зверя одна, поэтому собрать пару из одних рун нельзя */
export const runePieces=(donor,runes=S.runes,i=S.selected)=>{const n=(runes||[]).filter(id=>RUNE_BY_ID[id]?.donor===donor).length;return n?n+(i===donor?1:0)+(kinCount(i,donor)?1:0):0};
export const runeSets=(runes=S.runes,i=S.selected)=>SYNERGIES.filter(s=>runePieces(s.donor,runes,i)>=s.need);
/* вид на модели: 'g3c@5,g4t@2' (после @ уровень гена) */
export const geneLook=(i,g=genOf(i))=>active(i,g).map(x=>x.r+'@'+x.lv).join(',');
/* прозвище: от трёх генов одного зверя — «Гусь-Росомаха», от трёх разных зверей — «Химера» */
export function hybridName(i,g=genOf(i)){
 const n={};for(const x of active(i,g))n[x.d]=(n[x.d]||0)+1;
 const top=Object.entries(n).sort((a,b)=>b[1]-a[1])[0];if(!top)return null;
 if(top[1]>=3)return short(i)+'-'+short(+top[0]);
 return Object.keys(n).length>=3?T('Химера','Химера','Chimera')+' · '+short(i):null;
}
export function lookHybrid(i,look){
 const g=blankGen();for(const x of (look||'').split(','))if(/^g\d[a-z]@/.test(x)){setLv(g,x,+x.split('@')[1]);wear(g,x)}
 return hybridName(i,g);
}

/* ---------- запас частей ---------- */
export const bits=r=>S.bits[parseRef(r).k]||0;
export const bitsM=r=>S.bitsM[parseRef(r).k]||0;
export const donorBits=d=>{let n=0;for(let z=0;z<8;z++)n+=(S.bits[d*8+z]||0)+(S.bitsM[d*8+z]||0);return n};
export const allBits=()=>{let n=0;for(const d of PLAY)n+=donorBits(d);return n};
export function addBit(r,mutant=false,n=1){const k=parseRef(r).k,a=mutant?S.bitsM:S.bits;a[k]=Math.min(999,(a[k]||0)+n)}
/* какие части уйдут, если нужны любые: сначала обычные и лишние, мутантные последними.
   Часть, из которой ещё не взят ген, бережём до конца (keep — та, которую хотим получить) */
export function cheapest(n,donor=null,keep=null){
 const list=[];
 for(let k=0;k<COUNT*8;k++){
  const d=k>>3;if(donor!=null&&d!==donor||!inPlay(d))continue;
  const z=ZONES[k&7],r=ref(d,z.id);if(r===keep)continue;
  const need=!S.gen.some((g,i)=>i!==d&&+g.l[k]);
  for(let j=0;j<(S.bits[k]||0);j++)list.push({r,m:false,w:z.tier*4+(need&&j===0?3:0)-Math.min(2,j*.1)});
  for(let j=0;j<(S.bitsM[k]||0);j++)list.push({r,m:true,w:z.tier*4+6});
 }
 return list.sort((a,b)=>a.w-b.w).slice(0,n);
}
export function takeBits(list){for(const x of list){const k=parseRef(x.r).k,a=x.m?S.bitsM:S.bits;a[k]=Math.max(0,a[k]-1)}}

/* ---------- состояние гена ----------
   own — это родной зверь, taken — ген есть, open — можно пробовать, locked — мало генов прошлой ступени */
export function geneState(i,r){
 const {d,z,zi}=parseRef(r),tier=ZONES[zi].tier,g=genOf(i),lv=geneLv(i,r,g),t=GENE_TIERS[tier];
 if(d===i)return{st:'own',tier};
 if(lv){
  const up=lv<GENE_MAX?GENE_LV[lv+1]:null;
  return{st:'taken',tier,lv,on:worn(i,r,g),busy:g.on[zi]!=='-'&&inPlay(+g.on[zi])&&g.on[zi]!==String(d)?+g.on[zi]:null,
   up:up&&{dna:Math.round(t.dna*up.dna/10)*10,parts:up.parts,gems:Math.ceil(t.gems*up.gems)}};
 }
 const need=GENE_NEED[tier],have=tier?countTier(i,d,tier-1,g):0;
 return{st:tier&&have<need?'locked':'open',tier,need,have,gate:t.gate,gated:S.native[i]<t.gate,
  cost:{dna:t.dna,gems:t.gems},fails:g.f[r.slice(1)]||0,part:bits(r),mutant:bitsM(r),swap:SWAP_PARTS[tier]};
}
export function geneChance(i,r,mutant=false){
 const s=geneState(i,r);
 return Math.min(100,GENE_TIERS[s.tier].ch+(s.fails||0)*GENE_PITY+(mutant?MUTANT_BONUS:0)+S.boost);
}
/* чего не хватает */
export const short_=c=>({dna:Math.max(0,(c.dna||0)-S.dna),gems:Math.max(0,(c.gems||0)-S.gems)});
/* попытка: часть и ДНК уходят всегда, алмазы только при удаче */
export function tryGene(i,r,mutant=false,rnd=Math.random){
 const s=geneState(i,r);
 if(s.st!=='open'||s.gated||S.dna<s.cost.dna||S.gems<s.cost.gems||!(mutant?s.mutant:s.part))return null;
 const ch=geneChance(i,r,mutant),g=genOf(i),key=r.slice(1);
 takeBits([{r,m:mutant}]);S.dna-=s.cost.dna;S.boost=0;
 const ok=rnd()*100<ch;
 if(ok){S.gems-=s.cost.gems;setLv(g,r,1);delete g.f[key];const c=g.on[parseRef(r).zi];if(c==='-'||!inPlay(+c))wear(g,r)}
 else g.f[key]=(g.f[key]||0)+1;
 return{ok,ch,next:ok?null:geneChance(i,r,false)};
}
export function canUp(i,r){const s=geneState(i,r);return !!s.up&&S.dna>=s.up.dna&&S.gems>=s.up.gems&&cheapest(s.up.parts,parseRef(r).d).length>=s.up.parts}
export function upGene(i,r){
 if(!canUp(i,r))return false;
 const s=geneState(i,r);
 takeBits(cheapest(s.up.parts,parseRef(r).d));S.dna-=s.up.dna;S.gems-=s.up.gems;
 setLv(genOf(i),r,s.lv+1);
 return true;
}
export function toggleGene(i,r){const g=genOf(i);if(!geneLv(i,r,g))return false;wear(g,r,!worn(i,r,g));return true}
/* обмен: несколько любых частей зверя на одну нужную */
export const canSwap=r=>cheapest(SWAP_PARTS[tierOf(r)],parseRef(r).d,r).length>=SWAP_PARTS[tierOf(r)];
export function swapBits(r){
 if(!canSwap(r))return false;
 takeBits(cheapest(SWAP_PARTS[tierOf(r)],parseRef(r).d,r));addBit(r);
 return true;
}
export const serumOf=r=>SERUM[parseRef(r).d][tierOf(r)];

/* ---------- добыча ---------- */
export const lootChance=(rank,extra=0)=>Math.min(LOOT_MAX,LOOT_CHANCE[rank]+Math.max(0,extra));
export function rollLoot(d,rank,mutations=0,extra=0,rnd=Math.random){
 if(rnd()>=lootChance(rank,extra))return null;
 const w=lootWeights(rank);let x=rnd()*100,tier=0;
 while(tier<3&&x>=w[tier]){x-=w[tier];tier++}
 const zs=ZONES.filter(z=>z.tier===tier),z=zs[Math.floor(rnd()*zs.length)];
 return{r:ref(d,z.id),mutant:rnd()<mutantChance(mutations)};
}
/* шанс каждой ступени, в процентах от победы */
export const lootTable=rank=>lootWeights(rank).map(w=>w*LOOT_CHANCE[rank]);
/* мутации и гены на бойце по его виду */
export const mutationsIn=look=>(look||'').split(',').filter(Boolean).length;

export const partName=r=>T(...geneOf(r).part);
export const geneName=r=>T(...geneOf(r).n);
export const rarity=r=>RARITY[tierOf(r)];
export { SERUM_GOLD, names };
