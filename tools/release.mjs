/* ============================================================
   Список файлов версии. Запускать последним шагом перед каждой выкладкой:
     node tools/release.mjs            — обновить release.json и index.html
     node tools/release.mjs --check    — только проверить, что список свежий (код выхода 1, если забыли)
   release.json: n — номер выкладки (время), files — отпечаток каждого файла. По нему js/core/boot.js понимает,
   что вышла новая версия, какие файлы скачать заново и какие 3D-модели уже лежат на телефоне.
   ============================================================ */
import fs from 'fs';import path from 'path';import {createHash} from 'crypto';import {fileURLToPath} from 'url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),at=p=>path.join(root,p);
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,12);
const walk=d=>fs.readdirSync(at(d),{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:1).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):[d+'/'+e.name]);
const META=/(<meta name="genesis-release" content=")\d*(">)/,LIST=/(<!-- модули:.*?-->\n)[\s\S]*?(<!-- \/модули -->)/;
/* все модули, которые нужны при запуске: браузер качает их разом, а не цепочкой */
function modules(){
 const out=[],go=f=>{if(out.includes(f))return;out.push(f);
  const src=fs.readFileSync(at(f),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
  for(const m of src.matchAll(/(?:^|[;\n}])\s*(?:import|export)\s*(?:[\w$*{][^'"`;]*?from\s*)?['"](\.[^'"]+)['"]/g))go(path.posix.join(path.posix.dirname(f),m[1]))};
 go('js/main.js');return out;
}
let html=fs.readFileSync(at('index.html'),'utf8');
if(!META.test(html)||!LIST.test(html))throw new Error('в index.html нет метки genesis-release или списка модулей');
const list=modules().map(f=>`<link rel="modulepreload" href="${f}">\n`).join('');
html=html.replace(LIST,(m,a,b)=>a+list+b);
const files={'index.html':hash(html.replace(META,'$1$2'))};
for(const d of ['css','fonts','img','js','models','sounds'])for(const f of walk(d))if(!/\.(txt|md)$/.test(f))files[f]=hash(fs.readFileSync(at(f)));
let old=null;try{old=JSON.parse(fs.readFileSync(at('release.json'),'utf8'))}catch{}
const same=old&&JSON.stringify(old.files)===JSON.stringify(files)&&html.match(META)[0].includes(`"${old.n}"`)&&html===fs.readFileSync(at('index.html'),'utf8');
if(same)console.log('release.json свежий, номер',old.n);
else if(process.argv.includes('--check')){console.log('release.json устарел: запустите node tools/release.mjs');process.exit(1)}
else{
 const n=Math.max(Math.floor(Date.now()/1000),(old?.n||0)+1),was=old?.files||{};
 fs.writeFileSync(at('release.json'),JSON.stringify({n,files},null,0).replace(/,"/g,',\n"')+'\n');
 fs.writeFileSync(at('index.html'),html.replace(META,`$1${n}$2`));
 console.log('номер',n,'· файлов',Object.keys(files).length,'· изменилось',Object.keys(files).filter(f=>was[f]!==files[f]).length,'· модулей при запуске',list.split('\n').length-1);
}
