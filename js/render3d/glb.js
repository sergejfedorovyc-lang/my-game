/* ============================================================
   Загрузка файлов .glb.
   Файлы сжаты (EXT_meshopt_compression, сделано tests/perf-pack.mjs): вершины те же, весят в 1,5…2 раза меньше.
   Распаковывает WebAssembly; если он в браузере выключен, подгружается запасной распаковщик на обычном JS.
   Связь пропала или замерла — пробуем ещё дважды, а не остаёмся без героя до перезапуска.
   ============================================================ */
import { GLTFLoader } from '../vendor/addons/GLTFLoader.js';
import { MeshoptDecoder as WASM } from '../vendor/addons/meshopt_decoder.js';

const plain=()=>import('../vendor/addons/meshopt_decoder_js.js').then(m=>m.MeshoptDecoder);
let dec=null;
const decoder=()=>dec||(dec=WASM.supported?WASM.ready.then(()=>WASM,plain):plain());
const loader=new GLTFLoader().setMeshoptDecoder({supported:true,decodeGltfBufferAsync:(...a)=>decoder().then(d=>d.decodeGltfBufferAsync(...a))});
const wait=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- почему модель не пришла ----------
   Последняя неудача по каждому файлу: буква причины и подробность для разработчика. Пришла — запись стирается.
   B — страница или браузер не пустили файл, I — телефон не в сети, S — связь оборвалась, T — 20 секунд тишины,
   H — сайт ответил ошибкой, D — файл повреждён или не распаковался, G — нет 3D-графики. */
export const trouble={};
let barred=0;
if(typeof addEventListener==='function')addEventListener('securitypolicyviolation',e=>{if((e.effectiveDirective||e.violatedDirective||'').startsWith('connect'))barred=Date.now()});
export function note(url,e){
 const m=String(e?.message||e||''),off=typeof navigator!=='undefined'&&navigator.onLine===false;
 const c=/^HTTP (\d+)/.exec(m)?'H'+RegExp.$1:Date.now()-barred<4000?'B':off?'I':e?.name==='AbortError'?'T':e?.stage==='data'?'D':'S';
 trouble[url]={c,m:(e?.name||'')+' '+m.slice(0,120),n:(trouble[url]?.n||0)+1,at:Date.now()};
}

/* сколько уже скачано: для строки «Загрузка 45%» */
export const progress={};
async function bytes(url){
 const stop=typeof AbortController==='function'?new AbortController():null;let timer=0;
 const alive=()=>{clearTimeout(timer);timer=setTimeout(()=>stop?.abort(),20000)};       /* 20 секунд тишины — считаем, что связь оборвалась */
 try{
  alive();const r=await fetch(url,stop?{signal:stop.signal}:{});
  if(!r.ok)throw Object.assign(new Error('HTTP '+r.status),{gone:r.status===404});
  const all=+r.headers.get('content-length')||0,zip=!!r.headers.get('content-encoding');
  if(!r.body?.getReader)return await r.arrayBuffer();
  const rd=r.body.getReader(),list=[];let n=0;
  for(;;){const {done,value}=await rd.read();if(done)break;alive();list.push(value);n+=value.length;progress[url]=all&&!zip?Math.min(1,n/all):0}
  const out=new Uint8Array(n);let o=0;for(const c of list){out.set(c,o);o+=c.length}
  return out.buffer;
 }finally{clearTimeout(timer);delete progress[url]}
}
export async function loadGLB(url){
 for(let k=0;;k++){
  try{
   const b=await bytes(url);let g;
   try{g=await loader.parseAsync(b,'')}catch(e){throw Object.assign(new Error(e?.message||'parse'),{stage:'data'})}
   delete trouble[url];return g;
  }catch(e){if(k>=2||e.gone||Date.now()-barred<4000){note(url,e);throw e}await wait(k?4000:1000)}
 }
}
