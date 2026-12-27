import { TG, tgAtLeast, uid } from './telegram.js';
import { clamp, dayKey, unique } from './utils.js';
import { battle } from '../ui/state.js';
import { COUNT, inPlay } from '../data/cast.js';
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
 native:Array(COUNT).fill(0),
 ascend:Array(COUNT).fill(0),
 skin:Array(COUNT).fill(0),skinOwned:Array(COUNT).fill(1),
 gen:Array.from({length:COUNT},(_,i)=>cleanGen(null,i)),bits:Array(COUNT*8).fill(0),bitsM:Array(COUNT*8).fill(0),hunt:null,aim:null,
 evo:Array.from({length:COUNT},()=>cleanEvo(null,-1)),
 inventory:[],
 chest:{queue:[],cap:80},
 slots:[null,null],runes:[null,null,null,null],runeOwned:[],second:false,
 premium:false,sound:true,music:true,vibration:true,lang:'ru',tutorialDone:false,autofight:false,fight3d:true,gfx:'auto',tips3d:0,
 wins:0,losses:0,boost:0,
 daily:0,lastDaily:'',
 day:dayKey(),ads:0,contracts:[],
 lots:[],auctionNext:0,
 messages:[],rev:0                       /* rev — номер изменения прогресса, по нему сверяются копии с разных устройств */
});
export const SAVE_VERSION=9;                 /* 9: девятый зверь, петух; прежние сохранения дополняются сами */
/* геном: запись одного героя (формат в js/game/genome.js); graft — прежнее скрещивание, переводим в гены */
const OLD_GRAFT=['','hjn','hjnec','hjnecta','hjnectag'];
export function cleanGen(raw,i,graft=null){
 const n=COUNT*8,ok=raw&&typeof raw==='object',beast=c=>/^\d$/.test(c||'')&&+c<COUNT;
 let l='';for(let k=0;k<n;k++){const v=ok?+String(raw.l||'')[k]:0;l+=(k>>3)!==i&&v>=1?Math.min(GENE_MAX,Math.floor(v)):0}
 let on='';for(let z=0;z<8;z++){const c=ok?String(raw.on||'')[z]:'-',d=+c;on+=beast(c)&&d!==i&&+l[d*8+z]?c:'-'}
 const f={};
 if(ok&&raw.f&&typeof raw.f==='object')for(const [k,v] of Object.entries(raw.f)){const z=ZONES.findIndex(x=>x.id===k[1]);if(beast(k[0])&&z>=0&&k.length===2&&!+l[+k[0]*8+z]&&v>0)f[k]=Math.min(5,Math.floor(v))}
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
/* ---------- проверка сохранения ----------
   Код переноса могут прислать чужие люди, а копия может прийти битой, поэтому каждое поле собирается заново:
   числа в разумных пределах, строки без разметки, списки ограниченной длины. */
const MONEY=999999999,OLD=['gold','dna','gems','energy','mmr','inventory'];
const num=(v,def)=>{const n=typeof v==='number'?v:typeof v==='string'&&v.trim()?Number(v):NaN;return Number.isFinite(n)?n:def};
const int=(v,def,lo,hi)=>Math.min(hi,Math.max(lo,Math.floor(num(v,def))));
const arr=(v,len)=>{const a=Array.isArray(v)?v.slice(0,len):[];while(a.length<len)a.push(0);return a};
const own=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
const text=(v,n)=>typeof v==='string'?v.replace(/[<>"'`&\u0000-\u001f]/g,'').slice(0,n):'';
const okId=v=>(typeof v==='string'||typeof v==='number')&&v!==''?String(v).replace(/[^\w.-]/g,'_').slice(0,40):'';
const okDay=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)?v:'';
function cleanItem(it){
 if(!it||!Number.isInteger(it.type)||it.type<0||it.type>=PARTS.length)return null;
 return{id:okId(it.id)||unique(),type:it.type,q:int(it.q,0,0,MAX_CHARGES),
  hybrid:Number.isInteger(it.hybrid)&&it.hybrid>=0&&it.hybrid<HEROES.length?it.hybrid:-1,lvl:int(it.lvl,0,0,3)};
}
function cleanLot(l,now){
 const item=cleanItem(l?.item);if(!item)return null;
 const bid=int(l.bid,1,1,MONEY),mine=l.mine===true&&l.own!==true;
 return{id:okId(l.id)||unique(),item,currency:l.currency==='gems'?'gems':'gold',bid,buy:Math.max(bid+1,int(l.buy,bid+1,1,MONEY)),
  seller:text(l.seller,32),own:l.own===true,mine,hasBid:l.hasBid===true,
  end:Math.min(num(l.end,now),now+3e5),next:Math.min(num(l.next,now),now+6e4)};
}
const cleanDeal=c=>c&&Number.isInteger(c.hero)&&c.hero>=0&&c.hero<HEROES.length?{hero:c.hero,need:int(c.need,1,1,9),done:int(c.done,0,0,9),reward:int(c.reward,1,0,20),claimed:c.claimed===true}:null;
/* поля, которых эта версия не знает (их мог записать более новый выпуск), храним, если они небольшие */
function extras(raw,base){
 const o={};let n=0;
 for(const k of Object.keys(raw)){
  if(k in base||n>=20||/^(version|energyCap|graft)$/.test(k)||!/^[a-zA-Z]\w{0,30}$/.test(k)||k in Object.prototype)continue;
  try{if(JSON.stringify(raw[k]).length<2000){o[k]=raw[k];n++}}catch{}
 }
 return o;
}
export function normalizeSave(raw){
 const base=fresh();
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return base;
 const now=Date.now(),d={...extras(raw,base)};
 for(const k of Object.keys(base))d[k]=own(raw,k)?raw[k]:base[k];
 for(const k of ['gold','dna','gems'])d[k]=int(d[k],base[k],0,MONEY);
 d.energy=int(d.energy,base.energy,0,9999);
 d.energyTime=Math.min(now,num(d.energyTime,now));
 d.energyProgress=Math.min(1,Math.max(0,num(d.energyProgress,0)));
 d.mmr=arr(d.mmr,2).map(v=>int(v,0,0,99999));
 d.mode=0;                          /* 3v3 removed: everyone plays 1v1 */
 d.native=arr(d.native,HEROES.length).map(v=>Math.min(5,Math.max(0,Math.round(num(v,0)))));
 const g=Array.isArray(raw.graft)?raw.graft:[];
 /* прежнее скрещивание (graft) становится генами того же зверя и больше не хранится */
 d.gen=Array.from({length:HEROES.length},(_,i)=>{try{return cleanGen(Array.isArray(raw.gen)?raw.gen[i]:null,i,g[i])}catch{return cleanGen(null,i)}});
 const cnt=a=>arr(a,COUNT*8).map(v=>int(v,0,0,999));
 d.bits=cnt(d.bits);d.bitsM=cnt(d.bitsM);delete d.dry;
 const h=Array.isArray(d.hunt)?d.hunt[0]:null;
 d.hunt=h&&Number.isInteger(h.id)&&inPlay(h.id)&&Number.isFinite(h.seed)?[{id:h.id,seed:h.seed,mmr:int(h.mmr,0,0,99999)}]:null;
 d.aim=Number.isInteger(d.aim)&&inPlay(d.aim)?d.aim:null;                       /* чью ДНК игрок собирает: этот зверь чаще выходит в бой */
 d.evo=Array.from({length:HEROES.length},(_,i)=>{try{return cleanEvo(Array.isArray(raw.evo)?raw.evo[i]:null,i)}catch{return cleanEvo(null,i)}});
 d.unlocked=Array.isArray(d.unlocked)?[...new Set(d.unlocked.filter(i=>Number.isInteger(i)&&i>=0&&i<HEROES.length))]:[];
 d.selected=clamp(Math.round(num(d.selected,0)),0,HEROES.length-1);
 if(!inPlay(d.selected))d.selected=0;                                            /* герой сейчас спрятан (js/data/cast.js): выходит гусь, всё нажитое остаётся */
 d.team=arr(d.team,3).map(v=>clamp(Math.round(num(v,0)),0,HEROES.length-1));
 for(let i=0;i<3;i++){
  if(d.team.indexOf(d.team[i])!==i){
   const free=HEROES.findIndex((_,j)=>!d.team.includes(j));
   d.team[i]=free>=0?free:i;
  }
 }
 const ids=new Set();
 d.inventory=(Array.isArray(d.inventory)?d.inventory:[]).slice(0,2000).map(cleanItem).filter(Boolean);
 for(const it of d.inventory){if(ids.has(it.id))it.id=unique();ids.add(it.id)}
 d.ascend=arr(d.ascend,HEROES.length).map(v=>Math.min(3,Math.max(0,Math.round(num(v,0)))));
 d.skin=arr(d.skin,HEROES.length).map(v=>Math.min(2,Math.max(0,Math.round(num(v,0)))));
 /* chest: storage for auction / battle trophies; equipped slots stay separate */
 const chestIn=d.chest&&typeof d.chest==='object'?d.chest:{};
 const has=v=>{const id=okId(v);return id&&ids.has(id)?id:null};
 d.slots=arr(d.slots,2).map(has);
 if(d.slots[1]===d.slots[0])d.slots[1]=null;
 d.chest={queue:[...new Set((Array.isArray(chestIn.queue)?chestIn.queue:[]).slice(0,4000).map(has))].filter(id=>id&&!d.slots.includes(id)),cap:int(chestIn.cap,80,40,500)};
 d.runes=arr(d.runes,4).map(v=>own(RUNE_BY_ID,v)?v:null);
 /* v5: bought runes and skins are remembered separately from what is equipped */
 const owned=Array.isArray(d.runeOwned)?d.runeOwned.filter(id=>own(RUNE_BY_ID,id)):[];
 d.runeOwned=[...new Set([...owned,...d.runes.filter(Boolean)])];
 d.skinOwned=arr(d.skinOwned,HEROES.length).map((v,i)=>(Math.round(num(v,0))&7)|1|(1<<d.skin[i]));
 d.music=d.music!==false;d.autofight=!!d.autofight;d.fight3d=d.fight3d!==false;if(!['auto','high','mid','low'].includes(d.gfx))d.gfx='auto';d.tips3d=Math.min(5,Math.max(0,Math.round(num(d.tips3d,0))));
 d.energyCap=ENERGY_CAP;
 d.messages=(Array.isArray(d.messages)?d.messages.slice(-6):[]).map(m=>text(m,120)).filter(Boolean);
 d.contracts=(Array.isArray(d.contracts)?d.contracts.slice(0,3):[]).map(cleanDeal);
 if(d.contracts.length!==3||!d.contracts.every(Boolean))d.contracts=[];          /* refreshDay соберёт заново */
 /* свои лоты и лоты, где игрок ведёт торг, важнее чужих: их не отбрасываем */
 const lots=(Array.isArray(d.lots)?d.lots.slice(0,400):[]).map(l=>cleanLot(l,now)).filter(Boolean),lotIds=new Set();
 for(const l of lots){if(lotIds.has(l.id))l.id=unique();lotIds.add(l.id)}
 d.lots=[...lots.filter(l=>l.own||l.mine).slice(0,200),...lots.filter(l=>!l.own&&!l.mine).slice(0,12)];
 d.boost=int(d.boost,0,0,60);
 d.day=okDay(d.day)||dayKey();
 d.lastDaily=okDay(d.lastDaily);
 d.lang=['ru','uk','en'].includes(d.lang)?d.lang:'ru';
 d.wins=int(d.wins,0,0,MONEY);d.losses=int(d.losses,0,0,MONEY);
 d.premium=!!d.premium;d.sound=d.sound!==false;d.vibration=d.vibration!==false;
 d.second=!!d.second;d.tutorialDone=!!d.tutorialDone;
 d.ads=int(d.ads,0,0,999);
 d.daily=int(d.daily,0,0,6);
 d.auctionNext=num(d.auctionNext,0);
 d.rev=int(d.rev,0,0,MONEY);
 d.version=SAVE_VERSION;
 return d;
}
/* null — это не сохранение игры: мусор вместо кода не должен стирать прогресс */
export function parseSave(str){
 if(typeof str!=='string'||str.length>3e6)return null;
 try{
  const raw=JSON.parse(str.slice(str.indexOf('{'),str.lastIndexOf('}')+1));
  return OLD.filter(k=>own(raw,k)).length<3?null:normalizeSave(raw);
 }catch{return null}
}
/* ---------- память телефона ----------
   В Telegram Web со строгими настройками браузера localStorage бросает ошибку уже при обращении: играем без него, прогресс держит облако */
const disk={
 get(k){try{return localStorage.getItem(k)}catch{return null}},
 set(k,v){try{localStorage.setItem(k,v);return true}catch{return false}},
 del(k){try{localStorage.removeItem(k)}catch{}}
};
export let S=fresh();
export let SAVE_QUEUED=false;
/* всегда false: main.js при каждом запуске сверяется с облаком (cloudPull), а не только на новом телефоне */
export let S_LOADED=false;
const PREV=STORAGE+'_prev',BROKEN=STORAGE+'_broken',SYNC=STORAGE+'_sync',LEGACY=STORAGE+'_backup';
let legacyUsed=false;
export function loadSave(){
 const raw=disk.get(STORAGE),local=parseSave(raw),old=local?null:parseSave(disk.get(LEGACY));
 if(raw&&!local&&!TEST_MODE)disk.set(BROKEN,raw.slice(0,3e5));   /* не читается: откладываем, а не затираем */
 S=local||old||S;legacyUsed=!!old;
 if(local)try{const q=JSON.parse(disk.get(SYNC)||'null');if(q&&S.rev>=q.rev)seen={sum:q.sum,rev:q.rev}}catch{}
 lastKey=progressKey(S);
}
/* отпечаток того, что игрок заработал: торги ботов и восстановление энергии его не меняют */
const progressKey=s=>JSON.stringify([s.wins,s.losses,s.mmr,s.daily,s.lastDaily,s.second,s.premium,s.lang,s.native,s.ascend,s.skin,s.skinOwned,s.runes,s.runeOwned,s.unlocked,s.gen,s.evo,s.bits,s.bitsM,s.slots,s.inventory.length,s.contracts.map(c=>c?.claimed)]);
let lastKey='',warned=false,foreign=null;
const fights=s=>s.wins+s.losses;
/* чья копия дальше: где больше боёв, при равенстве — где больше изменений */
const further=(a,b)=>fights(a)!==fights(b)?fights(a)>fights(b):a.rev>b.rev;
export function save(){
 if(TEST_MODE)return;
 if(foreign&&absorb())return;
 try{
  S.version=SAVE_VERSION;
  if(S.messages.length>6)S.messages=S.messages.slice(-6);
  const key=progressKey(S);
  if(key!==lastKey){lastKey=key;S.rev=(S.rev||0)+1}
  const str=JSON.stringify(S);
  let ok=disk.set(STORAGE,str);
  if(!ok){for(const k of [BROKEN,PREV,'genesis_pics6'])disk.del(k);ok=disk.set(STORAGE,str)}   /* места нет: освобождаем то, без чего можно обойтись */
  if(ok&&legacyUsed){legacyUsed=false;disk.del(LEGACY)}
  if(!ok&&!cloud()&&!warned){warned=true;say('Телефон не даёт сохранить прогресс. Сделайте копию: Профиль, «Экспорт»','Телефон не дає зберегти прогрес. Зробіть копію: Профіль, «Експорт»','This device blocks saving. Make a copy: Profile, Export')}
 }catch{}
 cloudPush();
}
export function saveSoon(){
 if(SAVE_QUEUED)return;
 SAVE_QUEUED=true;
 setTimeout(()=>{SAVE_QUEUED=false;save()},500);
}
/* Замена всего сохранения (перенос кодом, облако): прежний прогресс откладываем, его можно вернуть через prevSave() */
export function setS(v){
 if(v!==S&&v!==pulled&&!TEST_MODE){                            /* pulled — копия из облака или соседней вкладки: она уже проверена */
  if(fights(S)+S.rev>0)disk.set(PREV,JSON.stringify(S));
  v.rev=Math.max(v.rev||0,S.rev||0)+1;force=true;
 }
 S=v;lastKey=progressKey(S);
 return S;
}
export const prevSave=()=>parseSave(disk.get(PREV));
const say=(ru,uk,en)=>import('../ui/dom.js').then(m=>m.toast(S.lang==='uk'?uk:S.lang==='en'?en:ru)).catch(()=>{});
const redraw=()=>import('../ui/views.js').then(m=>m.render(true)).catch(()=>{});
/* ---------- вторая вкладка с той же игрой ----------
   Она записала прогресс дальше нашего — берём его, иначе эта вкладка затёрла бы его своим старым */
function absorb(){
 const f=foreign;if(!f)return false;
 if(f.rev<=S.rev){foreign=null;return false}
 if(battle)return true;                 /* посреди боя не меняем, но и не затираем */
 foreign=null;pulled=f;setS(f);redraw();
 return true;
}
if(!TEST_MODE&&typeof window!=='undefined')window.addEventListener?.('storage',e=>{
 if(e.key!==STORAGE||!e.newValue)return;
 foreign=parseSave(e.newValue);absorb();
});
/* ---------- облако Telegram ----------
   До 1024 ячеек на игрока, в ячейке до 4096 знаков. Копия режется на куски: сначала пишутся куски в свободную половину (a или b),
   последней — шапка {half,n,sum,rev,prev}. Запись оборвалась — шапка всё ещё указывает на прошлую целую копию;
   кусок испорчен (не сошлась контрольная сумма) — берём половину prev. Ячейка genesis_save_v4 только читается.

   Перед каждой записью смотрим, не писало ли туда другое устройство (seen — последняя копия, которую мы видели):
   здесь с тех пор не играли — берём облачную; играли и там и тут — остаётся та, где больше боёв, вторая лежит в _prev.
   Облако не ответило — ничего не пишем: иначе новый телефон затёр бы копию пустым сохранением. */
export const CLOUD_KEY='genesis_save_v4';
export const CLOUD_HEAD='genesis_save_v7',CLOUD_CHUNK=3000;
const WAIT=10000,SOON=1500,CALM=60000,RETRY=[4000,15000,60000];
export const checksum=str=>{let h=5381;for(let i=0;i<str.length;i++)h=(h*33^str.charCodeAt(i))>>>0;return h.toString(36)};
const cloud=()=>tgAtLeast('6.9')?TG?.CloudStorage:null;
const timed=run=>new Promise((ok,no)=>{const t=setTimeout(()=>no('timeout'),WAIT);run(v=>{clearTimeout(t);ok(v)},e=>{clearTimeout(t);no(e)})});
const cloudSet=(cs,k,v)=>timed((ok,no)=>cs.setItem(k,v,err=>err?no(err):ok()));
const cloudGet=(cs,k)=>timed((ok,no)=>cs.getItem(k,(err,val)=>err?no(err):ok(val||null)));
const readHead=async cs=>{const h=await cloudGet(cs,CLOUD_HEAD);if(!h)return null;try{const o=JSON.parse(h);return o&&o.sum&&/^[ab]$/.test(o.half)&&o.n>0&&o.n<200?o:null}catch{return null}};
async function readHalf(cs,h){
 if(!h)return null;
 const parts=await Promise.all(Array.from({length:h.n},(_,i)=>cloudGet(cs,`${CLOUD_HEAD}_${h.half}${i}`))),str=parts.map(x=>x||'').join('');
 return checksum(str)===h.sum?str:null;
}
export async function cloudWrite(cs,str,head){
 const h=head===undefined?await readHead(cs):head;
 const half=h?.half==='a'?'b':'a',n=Math.ceil(str.length/CLOUD_CHUNK),sum=checksum(str);
 await Promise.all(Array.from({length:n},(_,i)=>cloudSet(cs,`${CLOUD_HEAD}_${half}${i}`,str.slice(i*CLOUD_CHUNK,(i+1)*CLOUD_CHUNK))));
 await cloudSet(cs,CLOUD_HEAD,JSON.stringify({half,n,sum,prev:h?{half:h.half,n:h.n,sum:h.sum}:null}));
 return sum;
}
export async function cloudRead(cs,head){
 const h=head===undefined?await readHead(cs):head;
 return await readHalf(cs,h)||await readHalf(cs,h?.prev)||cloudGet(cs,CLOUD_KEY);
}
let seen={sum:null,rev:-1},force=false,pulled=null,pulledSum='',pushed=-1;
let cloudReady=false,busy=false,timer=null,due=0,checked=0,wrote=0,fails=0;
const mark=(sum,rev)=>{if(TEST_MODE)return;seen={sum,rev};disk.set(SYNC,JSON.stringify(seen))};
/* копия другого устройства, которую надо взять вместо нашей, или null */
async function newer(cs,h){
 checked=Date.now();
 if(h?h.sum===seen.sum:seen.sum)return null;
 const c=parseSave(await cloudRead(cs,h));if(!c)return null;
 const played=seen.sum?S.rev!==seen.rev:fights(S)+S.rev>0;
 if(played&&!further(c,S)){mark(h?.sum||'old',-1);return null}
 if(played&&!TEST_MODE)disk.set(PREV,JSON.stringify(S));
 pulled=c;pulledSum=h?.sum||'old';
 return c;
}
const settle=c=>{mark(pulledSum,c.rev);pushed=c.rev;force=false};
/* при запуске: сохранение, которое нужно взять из облака, или null */
export async function cloudPull(){
 const cs=LAB?null:cloud();
 if(!cs?.getItem)return null;
 const c=await newer(cs,await readHead(cs));
 if(c)settle(c);
 return c;
}
/* Cloud writes stay off until the first-launch restore has finished,
   otherwise a fresh save could overwrite a real backup from another device. */
export function enableCloud(){cloudReady=true;pushed=seen.rev;cloudPush()}
/* прогресс уходит в облако через полторы секунды, мелочи (торги, энергия) — раз в минуту: Telegram не любит частых записей */
export function cloudPush(now=false){
 if(!cloudReady||LAB||TEST_MODE||!cloud()?.setItem)return;
 const at=Date.now()+(now?0:force||S.rev!==pushed?SOON:CALM);
 if(timer&&due<=at)return;             /* уже назначено раньше: не откладываем */
 clearTimeout(timer);due=at;timer=setTimeout(sync,at-Date.now());
}
function again(ms){clearTimeout(timer);due=Date.now()+ms;timer=setTimeout(sync,ms)}
async function sync(){
 timer=null;
 const cs=cloud();if(!cs)return;
 if(busy)return again(700);
 busy=true;
 try{
  const h=await readHead(cs),c=await newer(cs,h);
  if(c){
   if(battle)return again(5000);
   settle(c);setS(c);disk.set(STORAGE,JSON.stringify(S));redraw();
   say('Загружен прогресс с другого устройства','Завантажено прогрес з іншого пристрою','Progress from your other device loaded');
   return;
  }
  if(document.visibilityState!=='hidden'&&!force&&S.rev===pushed&&Date.now()-wrote<CALM)return;
  /* только латиница и цифры: кириллица и смайлики в имени не ломаются на границе кусков и не считаются за два-четыре знака */
  const str=JSON.stringify(S).replace(/[^ -~]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0')),rev=S.rev;force=false;wrote=Date.now();
  mark(await cloudWrite(cs,str,h),rev);pushed=rev;fails=0;
 }catch{force=true;again(RETRY[Math.min(fails++,2)])}
 finally{busy=false}
}
if(typeof document!=='undefined'){
 /* игру сворачивают: записываем и сразу отправляем копию; вернулись — смотрим, не играли ли тем временем на другом устройстве */
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)save();
  if(!cloudReady||LAB||TEST_MODE)return;
  if(document.hidden?force||S.rev!==pushed:Date.now()-checked>20000){clearTimeout(timer);sync()}
 });
 /* скрипт Telegram загрузился позже игры: облако стало доступно */
 document.addEventListener('tg-late',()=>{if(cloudReady){force=true;cloudPush()}});
}
