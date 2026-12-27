import { T } from '../core/i18n.js';
import { S } from '../core/save.js';
import { dayKey, unique } from '../core/utils.js';
import { inPlay } from '../data/cast.js';
import { HEROES, short } from '../data/heroes.js';
import { MAX_CHARGES, PARTS, PART_LVL_EFFECT, PART_LVL_MULT } from '../data/parts.js';

export function leagueName(n){
 return [
 T('Бронза','Бронза','Bronze'),
 T('Серебро','Срібло','Silver'),
 T('Золото','Золото','Gold'),
 T('Алмаз','Діамант','Diamond'),
 T('Мастер','Майстер','Master'),
 T('Мутант','Мутант','Mutant'),
 T('Апекс','Апекс','Apex')
 ][n];
}
/* лиги: порог рейтинга, награда за победу и сколько рейтинга снимает поражение */
export const LEAGUES=[
 {mmr:0,gold:100,dna:35,loss:0},{mmr:300,gold:130,dna:40,loss:24},{mmr:600,gold:170,dna:45,loss:33},
 {mmr:1000,gold:250,dna:50,loss:38},{mmr:1500,gold:300,dna:55,loss:40},{mmr:2100,gold:350,dna:60,loss:42},{mmr:2800,gold:400,dna:70,loss:45}
];
export const LOSS_DNA=10;
export function league(m=S.mmr[0]){
 let n=0;while(n<LEAGUES.length-1&&m>=LEAGUES[n+1].mmr)n++;
 return n;
}
export function maxLeague(){return league(S.mmr[0])}
export function available(i){return inPlay(i)&&(S.unlocked.includes(i)||HEROES[i].league<=maxLeague())}
export function hasSlot(i){return i===0||S.second||S.premium}
/* сколько мутаций сейчас на герое (заполненные открытые слоты); ?mut=N в адресе — для пробной ссылки.
   От этого зависит вид 3D-модели: у енота со второй мутацией вырастает второй хвост */
export function mutationCount(){
 const q=typeof location!=='undefined'?new URLSearchParams(location.search).get('mut'):null;
 if(q!=null&&q!=='')return Math.max(0,Math.min(2,Number(q)|0));
 return [0,1].filter(i=>S.slots[i]&&hasSlot(i)).length;
}
export function getItem(id){return S.inventory.find(x=>x.id===id)}
export function partName(p){
 const base=T(...PARTS[p.type].n);
 const lvl=p.lvl>0?` +${p.lvl}`:'';
 return p.hybrid>=0
 ?!inPlay(p.hybrid)||!inPlay(PARTS[p.type].donor)?`${T('[Мутант]','[Мутант]','[Mutant]')} ${base}${lvl}`:`${T('[Мутант]','[Мутант]','[Mutant]')} ${base}${lvl} (${short(PARTS[p.type].donor)} + ${short(p.hybrid)})`
 :base+lvl;
}
export function partMaxCharges(p){
 return Math.round((p.hybrid>=0?15:PARTS[p.type].q)*Math.pow(PART_LVL_MULT[0],p.lvl||0));
}
export function newPart(type,hybrid=-1){
 const part={id:unique(),type,hybrid,q:hybrid>=0?15:PARTS[type].q,lvl:0};
 part.q=partMaxCharges(part);
 return part;
}
export function partPrice(p){
 /* почти пустая сыворотка стоит дешевле полной */
 const full=Math.min(1,Math.max(0,p.q??1e9)/Math.max(1,partMaxCharges(p)));
 return Math.round(PARTS[p.type].price*(p.hybrid>=0?2.5:1)*Math.pow(PART_LVL_MULT[2],p.lvl||0)*(.4+.6*full));
}
export function partEffectMult(p){
 return PART_LVL_EFFECT[p.lvl||0]??1;
}
export function addCharges(p,n){
 p.q=Math.min(MAX_CHARGES,Math.max(0,p.q)+n);
 if(p.q>partMaxCharges(p))p.q=partMaxCharges(p);
}
export function currentStats(i,lv=S.native[i],star=S.ascend[i]||0){
 const h=HEROES[i];
 const k=1+star*.18;                 /* ascension stars: +18% to core stats each */
 return {...h,star,
 hp:Math.round(h.hp*(1+lv*.09)*k),
 atk:Math.round(h.atk*(1+lv*.085)*k),
 arm:h.arm+lv*1.2+star*2,
 spd:+(h.spd*(1+lv*.025)*(1+star*.03)).toFixed(2),
 eva:h.eva+lv+star*2,crit:h.crit+lv+star*2};
}
/* энергетик за золото дорожает с каждой покупкой за день: 150, 300, 600, дальше 1200. Иначе энергия ничего не ограничивает:
   пять боёв приносят больше золота, чем стоит пять энергии */
const ebToday=()=>S.eb?.d===dayKey()?Math.max(0,Math.floor(Number(S.eb.n)||0)):0;
export const energyPrice=()=>150*2**Math.min(3,ebToday());
export function energyBought(){S.eb={d:dayKey(),n:ebToday()+1}}
export function skinOf(i){return S.skin[i]||0}
export function skinOwned(i,k){return k===0||((S.skinOwned[i]||0)>>k&1)===1}
