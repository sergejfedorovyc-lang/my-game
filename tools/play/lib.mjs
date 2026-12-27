/* ============================================================
   Игра, сыгранная пальцами в настоящем браузере. Общая часть: свой маленький сервер, браузер, касания, бой по кадрам.
   Нужны Node 20+, playwright-core и Chromium с WebGL (хватает и программного):
     npm i --prefix /папка/рядом playwright-core      — в саму игру ничего не ставится
     PW=/папка/рядом/node_modules CHROME=/путь/к/chromium node tools/play/all.mjs
   ============================================================ */
import http from 'http';import fs from 'fs';import path from 'path';import {createRequire} from 'module';import {fileURLToPath} from 'url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../..');
const {chromium}=createRequire(path.join(process.env.PW||root,'x.js'))('playwright-core');
const MIME={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',woff2:'font/woff2',glb:'model/gltf-binary',png:'image/png',svg:'image/svg+xml'};
let base=process.env.GAME||null;
export async function serve(){
 if(base)return base;
 const s=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!p.startsWith(root)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':MIME[p.split('.').pop()]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(p).pipe(r)});
 await new Promise(ok=>s.listen(0,'127.0.0.1',ok));s.unref();return base=`http://127.0.0.1:${s.address().port}/`;
}
export const launch=()=>chromium.launch({executablePath:process.env.CHROME||undefined,headless:true,args:['--no-sandbox','--headless=shell','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--font-render-hinting=none']});
export const args=()=>Object.fromEntries(process.argv.slice(2).map(x=>x.split('=')));
export const noise=/KHR|stall|GPU|swiftshader/i;
const SAVE=o=>({v:8,gold:9e5,dna:9e4,gems:900,energy:900,energyProgress:1,energyTime:Date.now(),mmr:[0,0],mode:0,selected:0,unlocked:[0,1,2,3,4,5,6,7],premium:true,sound:false,music:false,tutorialDone:true,tips3d:5,autofight:false,lang:'ru',lastDaily:'2099-01-01',wins:60,losses:20,...o});
/* страница игры. mode: wide — телефон лежит, turn — телефон стоит, а игра нарисована лёжа, tall — игра стоя */
export async function page(b,{w=844,h=390,mode=w>h?'wide':'turn',dpr=1,query='',save={},tg='',phone=true,gate=false,turned=true,gl=true}={}){
 const url=await serve(),cx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,isMobile:phone,hasTouch:phone,locale:'ru-RU',timezoneId:'Europe/Kiev'}),pg=await cx.newPage();
 pg.errs=[];pg.on('pageerror',e=>pg.errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!noise.test(m.text()))pg.errs.push(m.text())});
 await cx.route('https://telegram.org/**',r=>r.fulfill({contentType:'text/javascript',body:tg}));
 await cx.addInitScript(([s,tall,gate,turned,gl])=>{
  if(!sessionStorage._s){localStorage.setItem('genesis_arena_v3_DEMO-0001',JSON.stringify(s));sessionStorage._s=1}
  if(tall)localStorage.setItem('genesis_screen','tall');if(turned)localStorage.setItem('genesis_turned','1');
  /* gate: кадры игры идут только по нашей команде, поэтому бой одинаков на любом компьютере */
  /* программная видеокарта: без сглаживания кадр считается в несколько раз быстрее */
  const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){return !gl&&/webgl/.test(t)?null:get.call(this,t,/webgl/.test(t)?{...o,antialias:false}:o)};
  if(gate){const R=requestAnimationFrame.bind(window);window.__free=true;window.requestAnimationFrame=cb=>window.__free?R(cb):1}
 },[SAVE(save),mode==='tall',gate,turned,gl]);
 await pg.goto(url+'index.html'+query);await pg.waitForFunction(()=>window.__booted,null,{timeout:60000});
 await pg.evaluate(async()=>{const I=p=>import(new URL('js/'+p,location.href).href);
  window.M={save:await I('core/save.js'),engine:await I('battle/engine.js'),result:await I('battle/result.js'),state:await I('ui/state.js'),dom:await I('ui/dom.js'),arena:await I('render3d/arena3d.js'),scenes:await I('render3d/scenes.js'),space:await I('battle/space.js'),field:await I('battle/field.js')}});
 return{pg,cx,url};
}
/* начать бой и дождаться обеих моделей */
export async function fight(pg,{rank=0,hero=0,foe=3,seed=1}={}){
 await pg.evaluate(([rank,hero,foe,seed])=>{const {S}=M.save;let q=seed*7919+17;Math.random=()=>(q=q*16807%2147483647)/2147483647;      /* один и тот же бой при том же зерне */
  S.mmr[0]=[0,300,600,1000,1500,2100,2800][rank]+20;S.selected=hero;S.energy=99;S.autofight=false;S.hunt=[{id:foe,seed:12344+seed,mmr:S.mmr[0]}];M.engine.startFight()},[rank,hero,foe,seed]);
 await pg.waitForFunction(()=>{const a=M.arena.cam3D;if(window.__pump)window.__pump();return a.models.p&&a.models.e&&!a.models.p.userData.rig.card&&!a.models.e.userData.rig.card},null,{timeout:90000,polling:120});
}
/* пальцы: координаты в точках экрана */
export async function hands(pg){
 const cdp=await pg.context().newCDPSession(pg),down=new Map(),send=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p}),all=()=>[...down].map(([id,[x,y]])=>({id,x,y}));
 return{down,
  async put(id,x,y){const was=down.has(id);down.set(id,[x,y]);await send(was?'touchMove':'touchStart',all())},
  async up(id){const q=down.get(id);if(!q)return;down.delete(id);await send('touchEnd',[{id,x:q[0],y:q[1]}])},
  async tap(id,x,y,ms=0){await this.put(id,x,y);if(ms)await pg.waitForTimeout(ms);await this.up(id)},
  async drag(x0,y0,x1,y1,n=10){await this.put(9,x0,y0);for(let i=1;i<=n;i++){await this.put(9,x0+(x1-x0)*i/n,y0+(y1-y0)*i/n);await pg.waitForTimeout(16)}await this.up(9);await pg.waitForTimeout(450)}};
}
export const button=(pg,n)=>pg.evaluate(n=>{const e=document.querySelector('.k3.'+n);if(!e)return null;const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2,r.width/2]},n);
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),deg=a=>Math.round(a*57.296);
