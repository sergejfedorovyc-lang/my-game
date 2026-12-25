import { TG, tgAtLeast, uid } from './telegram.js';
import { clamp, dayKey, unique } from './utils.js';
import { BODY, BODY_MAX, TREES } from '../data/evolution.js';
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
 graft:Array.from({length:8},()=>({donor:-1,level:0,pity:0})),
 evo:Array.from({length:8},()=>cleanEvo(null,-1)),
 inventory:[],
 chest:{queue:[],cap:80},
 slots:[null,null],runes:[null,null,null,null],runeOwned:[],second:false,
 premium:false,sound:true,music:true,vibration:true,lang:'ru',tutorialDone:false,autofight:false,
 wins:0,losses:0,boost:0,
 daily:0,lastDaily:'',
 day:dayKey(),ads:0,contracts:[],
 lots:[],auctionNext:0,
 messages:[]
});
export const SAVE_VERSION=7;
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
 d.graft=Array.from({length:HEROES.length},(_,i)=>{
  const it=g[i]||{};
  return {donor:Number.isInteger(it.donor)&&it.donor>=0&&it.donor<HEROES.length?it.donor:-1,
   level:Math.min(4,Math.max(0,Math.round(num(it.level,0)))),
   pity:Math.min(100,Math.max(0,num(it.pity,0)))};
 });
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
 d.music=d.music!==false;d.autofight=!!d.autofight;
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
   if(checksum(str)===h.sum){cloudHalf=h.half==='b'?'b':'a';return str}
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
