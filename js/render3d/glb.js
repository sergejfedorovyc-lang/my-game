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
  try{return await loader.parseAsync(await bytes(url),'')}
  catch(e){if(k>=2||e.gone)throw e;await wait(k?4000:1000)}
 }
}
