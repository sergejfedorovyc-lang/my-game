import { TG, tgAtLeast, uid } from './telegram.js';
import { clamp, dayKey, unique } from './utils.js';
import { BODY, BODY_MAX, TREES } from '../data/evolution.js';
import { DONORS, GENE_MAX, ZONES } from '../data/genes.js';
import { HEROES } from '../data/heroes.js';
import { ENERGY_CAP, MAX_CHARGES, PARTS } from '../data/parts.js';
import { RUNE_BY_ID } from '../data/runes.js';

/* ?lab=1 — песочница древа: отдельное сохранение, облако не трогаем, настоящий прогресс не меняется */
export const LAB=typeof location!=='undefined'&&/[?&]lab=1\b/.test(location.search);
export const STORAGE = 'genesis_arena_v3_' + uid + (LAB?'_lab':'');
export const fresh = () => ({
 gold:1200,dna:400,gems:15,energy:15,energyProgress:1,
 energyTime:Date.now(),
 mmr:[0,0],mode:0,selected:0,team:[0,1,2],
 unlocked:[0,1,2],
 native:Array(8).fill(0),
 ascend:Array(8).fill(0),
 skin:Array(8).fill(0),skinOwned:Array(8).fill(1),
 gen:Array.from({length:8},(_,i)=>cleanGen(null,i)),bits:Array(64).fill(0),bitsM:Array(64).fill(0),dry:0,hunt:null,aim:null,
 evo:Array.from({length:8},()=>cleanEvo(null,-1)),
 inventory:[],
 chest:{queue:[],cap:80},
 slots:[null,null],runes:[null,null,null,null],runeOwned:[],second:false,
 premium:false,sound:true,music:true,vibration:true,lang:'ru',tutorialDone:false,autofight:false,fight3d:true,gfx:'auto',tips3d:0,
 wins:0,losses:0,boost:0,
 daily:0,lastDaily:'',
 day:dayKey(),ads:0,contracts:[],
 lots:[],auctionNext:0,
 messages:[]
});
export const SAVE_VERSION=8;
/* геном: запись одного героя (формат в js/game/genome.js); graft — прежнее скрещивание, переводим в гены */
const OLD_GRAFT=['','hjn','hjnec','hjnecta','hjnectag'];
export function cleanGen(raw,i,graft=null){
 const n=64,ok=raw&&typeof raw==='object';
 let l='';for(let k=0;k<n;k++){const v=ok?+String(raw.l||'')[k]:0;l+=(k>>3)!==i&&v>=1?Math.min(GENE_MAX,Math.floor(v)):0}
 let on='';for(let z=0;z<8;z++){const c=ok?String(raw.on||'')[z]:'-',d=+c;on+=/^[0-7]$/.test(c||'')&&d!==i&&+l[d*8+z]?c:'-'}
 const f={};
 if(ok&&raw.f&&typeof raw.f==='object')for(const [k,v] of Object.entries(raw.f)){const z=ZONES.findIndex(x=>x.id===k[1]);if(/^[0-7]$/.test(k[0])&&z>=0&&k.length===2&&!+l[+k[0]*8+z]&&v>0)f[k]=Math.min(5,Math.floor(v))}
 const out={l,on,f};
 if(!ok&&graft&&DONORS[graft.donor]&&graft.donor!==i&&graft.level>0){
  const set=OLD_GRAFT[Math.min(4,Math.round(graft.level))];
  out.l=[...l].map((c,k)=>(k>>3)===graft.donor&&set.includes(ZONES[k&7].id)?'1':c).join('');
  out.on=ZONES.map(z=>set.includes(z.id)?String(graft.donor):'-').join('');
 }
 return out;
}
/* древо эволюции: чинит запись одного героя, лишнее и невозможное отбрасывает (формат в js/game/evo.js) */
export function cleanEvo(raw,i){
 const out={p:'',s:'',b:BODY.map(p=>'--'.repeat(p.tiers.length)),free:raw&&Number(raw.free)===0?0:1};
 const tree=i>=0?TREES[i]:null;
 if(!raw||typeof raw!=='object'||!tree)return out;
 if(tree.paths.some(p=>p.id===raw.p)){out.p=raw.p;out.s=(String(raw.s||'').match(/^[ab]{0,3}/)||[''])[0]}
 const b=Array.isArray(raw.b)?raw.b:[];
 out.b=BODY.map((part,pi)=>{
  let str='',open=true;
  for(let t=0;t<part.tiers.length;t++){
   const side=String(b[pi]||'')[t*2],lv=parseInt(String(b[pi]||'')[t*2+1],16);
   open=open&&(side==='a'||side==='b')&&lv>=1;
   str+=open?side+Math.min(BODY_MAX,lv).toString(16):'--';
  }
  return str;
 });
 return out;
}
/* Пробные ссылки (?all=1, ?hero=N, ?mut=N, ?vs=N, ?goose=…, ?debug=1, #debug) — только посмотреть:
   в этом режиме ничего не записывается ни в телефон, ни в облако Telegram, настоящий прогресс не меняется. */
export const TEST_MODE = typeof location!=='undefined' && (/[?&](all|hero|mut|vs|goose|debug)=/.test(location.search) || location.hash==='#debug');
export function normalizeSave(raw){
 const base=fresh();
 if(!raw||typeof raw!=='object')return base;
 const d={...base,...raw};
 const num=(v,def)=>Number.isFinite(Number(v))?Number(v):def;
 const arr=(v,len)=>{const a=Array.isArray(v)?[...v]:[];while(a.length<len)a.push(0);return a.slice(0,len)};
 d.gold=Math.max(0,num(d.gold,base.gold));
 d.dna=Math.max(0,num(d.dna,base.dna));
 d.gems=Math.max(0,num(d.gems,base.gems));
 d.energy=Math.max(0,num(d.energy,base.energy));
 d.energyTime=num(d.energyTime,Date.now());
 d.energyProgress=Math.min(1,Math.max(0,num(d.energyProgress,0)));
 d.mmr=arr(d.mmr,2).map(v=>Math.max(0,num(v,0)));
 d.mode=0;                          /* 3v3 removed: everyone plays 1v1 */
 d.native=arr(d.native,HEROES.length).map(v=>Math.min(5,Math.max(0,Math.round(num(v,0)))));
 const g=Array.isArray(d.graft)?d.graft:[];
 /* прежнее скрещивание (graft) становится генами того же зверя и больше не хранится */
 d.gen=Array.from({length:HEROES.length},(_,i)=>cleanGen(Array.isArray(raw.gen)?raw.gen[i]:null,i,g[i]));
 delete d.graft;
 const cnt=a=>arr(a,64).map(v=>Math.min(999,Math.max(0,Math.floor(num(v,0)))));
 d.bits=cnt(d.bits);d.bitsM=cnt(d.bitsM);d.dry=Math.min(9,Math.max(0,Math.floor(num(d.dry,0))));
 d.hunt=Array.isArray(d.hunt)&&d.hunt.length&&d.hunt.every(h=>h&&HEROES[h.id]&&Number.isFinite(h.seed))?d.hunt.slice(0,1).map(h=>({id:h.id,seed:h.seed,mmr:num(h.mmr,0)})):null;
 d.aim=Number.isInteger(d.aim)&&HEROES[d.aim]?d.aim:null;                       /* чью ДНК игрок собирает: этот зверь чаще выходит в бой */
 d.evo=Array.from({length:HEROES.length},(_,i)=>cleanEvo(Array.isArray(d.evo)?d.evo[i]:null,i));
 d.unlocked=Array.isArray(d.unlocked)?[...new Set(d.unlocked.filter(i=>Number.isInteger(i)&&i>=0&&i<HEROES.length))]:[];
 d.selected=clamp(Math.round(num(d.selected,0)),0,HEROES.length-1);
 d.team=arr(d.team,3).map(v=>clamp(Math.round(num(v,0)),0,HEROES.length-1));
 for(let i=0;i<3;i++){
  if(d.team.indexOf(d.team[i])!==i){
   const free=HEROES.findIndex((_,j)=>!d.team.includes(j));
   d.team[i]=free>=0?free:i;
  }
 }
 d.inventory=(Array.isArray(d.inventory)?d.inventory:[])
  .filter(it=>it&&Number.isInteger(it.type)&&PARTS[it.type])
  .map(it=>({id:String(it.id??unique()),type:it.type,
   q:Math.max(0,Math.min(MAX_CHARGES,Math.round(num(it.q,0)))),
   hybrid:Number.isInteger(it.hybrid)&&it.hybrid>=0&&it.hybrid<HEROES.length?it.hybrid:-1,
   lvl:Math.min(3,Math.max(0,Math.round(num(it.lvl,0))))}));
 d.ascend=arr(d.ascend,HEROES.length).map(v=>Math.min(3,Math.max(0,Math.round(num(v,0)))));
 d.skin=arr(d.skin,HEROES.length).map(v=>Math.min(2,Math.max(0,Math.round(num(v,0)))));
 /* chest: storage for auction / battle trophies; equipped slots stay separate */
 const chestIn=d.chest&&typeof d.chest==='object'?d.chest:{};
 const has=s=>typeof s==='string'&&s&&d.inventory.some(it=>it.id===s);
 d.slots=arr(d.slots,2).map(v=>has(v)?v:null);
 for(let i=0;i<2;i++){
  if(d.slots[i]&&d.slots.indexOf(d.slots[i])!==i)d.slots[i]=null;
 }
 let queue=Array.isArray(chestIn.queue)?chestIn.queue.map(String).filter(has):[];
 queue=[...new Set(queue)].filter(id=>!d.slots.includes(id));
 d.chest={queue,cap:Math.max(40,Math.round(num(chestIn.cap,80)))};
 d.runes=arr(d.runes,4).map(v=>RUNE_BY_ID[v]?v:null);
 /* v5: bought runes and skins are remembered separately from what is equipped */
 const owned=Array.isArray(d.runeOwned)?d.runeOwned.filter(id=>RUNE_BY_ID[id]):[];
 d.runeOwned=[...new Set([...owned,...d.runes.filter(Boolean)])];
 d.skinOwned=arr(d.skinOwned,HEROES.length).map((v,i)=>(Math.round(num(v,0))&7)|1|(1<<d.skin[i]));
 d.music=d.music!==false;d.autofight=!!d.autofight;d.fight3d=d.fight3d!==false;if(!['auto','high','mid','low'].includes(d.gfx))d.gfx='auto';d.tips3d=Math.min(2,Math.max(0,Math.round(num(d.tips3d,0))));
 d.energyCap=ENERGY_CAP;
 d.messages=Array.isArray(d.messages)?d.messages.slice(-6):[];
 d.contracts=Array.isArray(d.contracts)?d.contracts:[];
 d.lots=Array.isArray(d.lots)?d.lots.filter(l=>l&&l.item&&PARTS[l.item.type]):[];
 d.boost=Math.min(60,Math.max(0,num(d.boost,0)));
 d.day=typeof d.day==='string'?d.day:dayKey();
 d.lastDaily=typeof d.lastDaily==='string'?d.lastDaily:'';
 d.lang=['ru','uk','en'].includes(d.lang)?d.lang:'ru';
 d.wins=Math.max(0,num(d.wins,0));d.losses=Math.max(0,num(d.losses,0));
 d.premium=!!d.premium;d.sound=d.sound!==false;d.vibration=d.vibration!==false;
 d.second=!!d.second;d.tutorialDone=!!d.tutorialDone;
 d.ads=Math.max(0,Math.round(num(d.ads,0)));
 d.daily=Math.round(num(d.daily,0))%7;
 d.auctionNext=num(d.auctionNext,0);
 d.version=SAVE_VERSION;
 return d;
}
export function parseSave(str){
 if(!str)return null;
 try{return normalizeSave(JSON.parse(str))}catch{return null}
}
export let S=fresh();
export let SAVE_QUEUED=false;
export let S_LOADED=false;
export function loadSave(){
 const local=parseSave(localStorage.getItem(STORAGE));
 const legacy=localStorage.getItem(STORAGE+'_backup');
 S=local||parseSave(legacy)||S;
 S_LOADED=!!(local||legacy);
 if(!local&&legacy){try{localStorage.removeItem(STORAGE+'_backup')}catch{}}
}
export function save(){
 if(TEST_MODE)return;
 try{
  S.version=SAVE_VERSION;
  if(S.messages.length>6)S.messages=S.messages.slice(-6);
  localStorage.setItem(STORAGE,JSON.stringify(S));
  cloudPush();
 }catch{}
}
export function saveSoon(){
 if(SAVE_QUEUED)return;
 SAVE_QUEUED=true;
 setTimeout(()=>{SAVE_QUEUED=false;save()},500);
}
/* ---------- cloud backup / export-import ---------- */
/* Telegram хранит не больше 4096 знаков в одной ячейке, а с двадцатью трофеями сохранение длиннее.
   Поэтому копия режется на куски: сначала пишутся куски в свободную половину (a или b), последней — шапка.
   Если запись оборвалась, шапка всё ещё указывает на прошлую целую копию.
   Старая ячейка genesis_save_v4 только читается. */
export const CLOUD_KEY='genesis_save_v4';
export const CLOUD_HEAD='genesis_save_v7',CLOUD_CHUNK=3000;
let cloudHalf=null;
export const checksum=str=>{let h=5381;for(let i=0;i<str.length;i++)h=(h*33^str.charCodeAt(i))>>>0;return h.toString(36)};
const cloud=()=>tgAtLeast('6.9')?TG?.CloudStorage:null;
const cloudSet=(cs,k,v)=>new Promise((ok,no)=>cs.setItem(k,v,err=>err?no(err):ok()));
const cloudGet=(cs,k)=>new Promise(ok=>{try{cs.getItem(k,(err,val)=>ok(err?null:val||null))}catch{ok(null)}});
export async function cloudWrite(cs,str){
 if(!cloudHalf){try{cloudHalf=JSON.parse(await cloudGet(cs,CLOUD_HEAD)).half}catch{cloudHalf='b'}}   /* где лежит целая копия */
 const half=cloudHalf==='a'?'b':'a',n=Math.ceil(str.length/CLOUD_CHUNK);
 for(let i=0;i<n;i++)await cloudSet(cs,`${CLOUD_HEAD}_${half}${i}`,str.slice(i*CLOUD_CHUNK,(i+1)*CLOUD_CHUNK));
 await cloudSet(cs,CLOUD_HEAD,JSON.stringify({half,n,sum:checksum(str)}));
 cloudHalf=half;
}
export async function cloudRead(cs){
 const head=await cloudGet(cs,CLOUD_HEAD);
 if(head){
  try{
   const h=JSON.parse(head);let str='';
   for(let i=0;i<h.n;i++)str+=await cloudGet(cs,`${CLOUD_HEAD}_${h.half}${i}`)||'';
   if(checksum(str)===h.sum){cloudHalf=h.half;return str}
  }catch{}
 }
 return cloudGet(cs,CLOUD_KEY);
}
export let cloudTimer=null;
/* Cloud writes stay off until the first-launch restore has finished,
   otherwise a fresh save could overwrite a real backup from another device. */
let cloudReady=false;
export function enableCloud(){cloudReady=true;cloudPush()}
let cloudBusy=false;
export function cloudPush(){
 if(!cloudReady||LAB||TEST_MODE)return;
 const cs=cloud();
 if(!cs?.setItem)return;
 clearTimeout(cloudTimer);
 cloudTimer=setTimeout(async()=>{
  if(cloudBusy)return cloudPush();
  cloudBusy=true;
  try{await cloudWrite(cs,JSON.stringify(S))}catch{}
  finally{cloudBusy=false}
 },1500);
}
export async function cloudPull(){
 const cs=LAB?null:cloud();
 if(!cs?.getItem)return null;
 const val=await cloudRead(cs);
 return val&&val.length>40?parseSave(val):null;
}
export const setS=v=>(S=v);
