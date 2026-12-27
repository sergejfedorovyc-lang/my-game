/* ============================================================
   3D-сцены: капсула (главный экран), арена (бой) и портреты героев.
   Один WebGL-холст переезжает между экранами, чтобы не плодить
   контексты (у телефонов их мало). Если WebGL недоступен или
   отвалился, игра сама возвращается к старой 2D-отрисовке.
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';
import { keepMoves } from './moves.js';
import { TIERS, due, measure, ratio, settle, tier } from './quality.js';
import { buildHero, animateHero, assetKey, damageHero, ensureAsset, heroFile, heroReady, updateDebris, clearDebris, disposeHero, HERO_GLB, SHELLS } from './models.js';
import { evoAsset } from './evo3d.js';
import { geneAsset, hasGenes, onlyEvo } from './gene3d.js';
import { progress } from './glb.js';
import { FRAME } from '../art/pics.js';
import { battle } from '../ui/state.js';
import { overlayOpen } from '../ui/dom.js';
import { T } from '../core/i18n.js';
import { clamp } from '../core/utils.js';

/* ---------- поддержка и общий рендерер ---------- */
let failed=false,lost=false;
export function use3D(){
 if(failed||lost)return false;
 if(/[?&]gfx=2d\b/.test(location.search))return false;
 return HAS_WEBGL;
}
export const HAS_WEBGL=(()=>{
 try{const c=document.createElement('canvas'),g=c.getContext('webgl2');g?.getExtension('WEBGL_lose_context')?.loseContext();return !!g}      /* three.js умеет только WebGL2; пробный контекст сразу отпускаем */
 catch{return false}
})();

let renderer=null;
function makeRenderer(alpha=true){
 const r=new THREE.WebGLRenderer({antialias:true,alpha,powerPreference:'high-performance'});
 r.setPixelRatio(ratio(0));
 r.outputColorSpace=THREE.SRGBColorSpace;
 /* яркий огонь и мясо не выцветают в розовое: стандартная выцветка пересвета убавлена втрое */
 THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace('Desaturation = 0.15','Desaturation = 0.05');
 r.toneMapping=THREE.NeutralToneMapping;         /* цвета шкуры остаются такими, какие они в модели */
 r.toneMappingExposure=1.12;
 r.debug.checkShaderErrors=/[?&]debug=1\b/.test(location.search);      /* проверка заставляла ждать сборку каждого шейдера: рывок на телефоне */
 r.shadowMap.enabled=true;
 r.shadowMap.type=THREE.PCFSoftShadowMap;
 return r;
}
export function getRenderer(){
 if(renderer)return renderer;
 try{
  renderer=makeRenderer(true);const el=renderer.domElement;
  el.className='gl-canvas';
  el.addEventListener('webglcontextlost',e=>{e.preventDefault();if(renderer?.domElement===el)onLost()});
  el.addEventListener('webglcontextrestored',()=>{if(renderer?.domElement===el)onBack()});
 }catch{failed=true;renderer=null}
 return renderer;
}
/* ---------- видеокарта отвалилась ----------
   Телефон отбирает её у свёрнутой игры, когда ему не хватает памяти. Раньше после этого до перезапуска оставалась пустая
   капсула. Теперь на это время включается плоский вид с картинкой героя, а потом 3D возвращается само. */
let losses=0,revive=0;
const watch=[];
export const glOn=()=>!!renderer&&!lost&&!failed;
export const onGL=fn=>watch.push(fn);                /* fn(true) — 3D вернулось, fn(false) — пропало */
function onLost(){
 lost=true;losses++;renderer.domElement.style.display='none';
 if(battle?.gl){battle.gl=false;battle.hadGL=true}
 clearTimeout(revive);
 if(losses>6)failed=true;else revive=setTimeout(rebuild,document.hidden?15000:4000);     /* обычно браузер возвращает её сам; если нет — новый холст */
 for(const fn of watch)fn(false);
}
function onBack(){
 clearTimeout(revive);lost=false;renderer.domElement.style.display='';
 envCache.delete(renderer);const env=studioEnv(renderer);      /* карта бликов жила только в видеопамяти */
 for(const q of envScenes)q.environment=env;
 applied='';settle(60);last=null;calm.fn=calm.keep;
 if(battle?.hadGL)battle.gl=true;
 for(const fn of watch)fn(true);
}
function rebuild(){
 if(!lost||failed)return;
 if(document.hidden){revive=setTimeout(rebuild,3000);return}
 const old=renderer;renderer=null;
 const r=getRenderer();if(!r){for(const fn of watch)fn(false);return}
 r.domElement.style.cssText=old.domElement.style.cssText;old.domElement.replaceWith(r.domElement);
 const z=old.getSize(new THREE.Vector2());r.setSize(z.x,z.y,false);try{old.dispose()}catch{}
 onBack();
}
/* ---------- шейдеры ----------
   three.js выбрасывает собранный шейдер вместе с последней моделью, которая им рисовалась, и при каждой смене героя
   собирал те же самые заново. Держим их: разных всего несколько десятков. */
const pinned=new WeakSet();
export function pin(){for(const p of renderer?.info.programs||[])if(!pinned.has(p)&&renderer.info.programs.length<160){pinned.add(p);p.usedTimes++}}
const tick=()=>new Promise(r=>{let ok=false;const go=()=>{if(!ok){ok=true;r()}};requestAnimationFrame(go);setTimeout(go,120)});
/* Собрать шейдеры и отправить картинки в видеопамять до первого показа, не останавливая игру. Герой пока невидим. */
export async function readyHero(o,scene,cam){
 const r=getRenderer();if(!r||lost)return;
 o.userData.busy=true;
 try{
  await Promise.race([r.compileAsync(o,cam,scene),new Promise(q=>setTimeout(q,8000))]);pin();
  const tex=new Set();o.traverse(m=>{for(const q of m.material?[].concat(m.material):[])for(const k of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'])if(q[k]?.image)tex.add(q[k])});
  for(const t of tex){if(lost||o.userData.gone)break;r.initTexture(t);await tick()}
 }catch{}
 o.userData.busy=false;
 if(o.userData.gone)disposeHero(o);
}
/* Подстройка под телефон (ступени — в quality.js): sc 0 — капсула, 1 — бой */
let applied='',last=null,odd=0;
export function adapt(r,sc=0,key=null,fps=60){
 measure(sc,fps);
 const t=tier(sc),pr=ratio(sc),id=sc+'|'+t+'|'+pr;
 if(applied!==id){
  applied=id;const q=TIERS[t];
  if(Math.abs(r.getPixelRatio()-pr)>.001)r.setPixelRatio(pr);
  const type=q.soft?THREE.PCFSoftShadowMap:THREE.BasicShadowMap;
  if(r.shadowMap.type!==type){r.shadowMap.type=type;r.shadowMap.needsUpdate=true}
  SHELLS.on=q.fur;
 }
 /* экономный бой: тени обновляются через кадр, это почти половина треугольников */
 const lite=sc===1&&t===2;r.shadowMap.autoUpdate=!lite;if(lite)r.shadowMap.needsUpdate=!!((odd^=1));
 if(key)fitShadow(key,sc);
}
function fitShadow(key,sc){const n=TIERS[tier(sc)].shadow;if(key.shadow.mapSize.x!==n){key.shadow.mapSize.setScalar(n);key.shadow.map?.dispose();key.shadow.map=null}}
/* Репетиция: один кадр сцены в уголок 2×2 точки, чтобы шейдеры теней и карта теней были готовы до боя */
export function rehearse(scene,cam,key,sc){
 const r=renderer;if(!glOn()||!r.domElement.isConnected||!last)return;
 const z=r.getSize(new THREE.Vector2()),p=r.getPixelRatio();fitShadow(key,sc);
 r.setViewport(0,0,2/p,2/p);r.setScissor(0,0,2/p,2/p);r.setScissorTest(true);
 try{r.render(scene,cam);pin()}finally{r.setScissorTest(false);r.setViewport(0,0,z.x,z.y);last();settle(20)}
}
export function sizeTo(el,w,h){
 const r=getRenderer();if(!r)return;
 const cw=Math.max(1,Math.round(w)),ch=Math.max(1,Math.round(h));
 const s=r.getSize(new THREE.Vector2());
 if(s.x!==cw||s.y!==ch)r.setSize(cw,ch,false);
}

/* ---------- отражения: маленькая «студия» со светящимися панелями ----------
   Металл и глянец без отражений выглядят чёрными; эта карта даёт им блики. */
const envCache=new WeakMap(),envScenes=[];
export const useEnv=s=>{s.environment=studioEnv(getRenderer());envScenes.push(s)};
export function studioEnv(r){
 if(envCache.has(r))return envCache.get(r);
 const s=new THREE.Scene();
 /* комната: сверху светлее, снизу тёмный пол, поэтому у зверя есть верх и низ даже в тени */
 const box=new THREE.BoxGeometry(10,10,10),P=box.attributes.position,cl=new Float32Array(P.count*3);
 for(let i=0;i<P.count;i++){const up=P.getY(i)>0;cl.set(up?[.34,.38,.41]:[.085,.08,.075],i*3)}
 box.setAttribute('color',new THREE.BufferAttribute(cl,3));
 s.add(new THREE.Mesh(box,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
 const panel=(c,i,pos,w,h)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(...pos);m.lookAt(0,0,0);s.add(m)};
 panel(0xfffaf2,5.5,[1.2,4.7,1.5],4.4,3);             /* большой мягкий свет над головой */
 panel(0xfff3e4,3.4,[4.6,1.6,2.6],1.6,3.4);            /* окно справа спереди: блик в глазах */
 panel(0xe6f2ff,1.7,[-4.4,1.2,3],1.5,3);
 panel(0x7dffb0,1.5,[-3.6,1.4,-4.2],2,3);              /* зелёный отсвет лаборатории только сзади */
 panel(0xbfe6ff,2.4,[3.4,2,-4.4],2,3);
 const pm=new THREE.PMREMGenerator(r);
 const tex=pm.fromScene(s,.03).texture;
 pm.dispose();
 envCache.set(r,tex);
 return tex;
}

/* мягкое тёмное пятно под лапами: зверь стоит на полу, а не висит над ним */
let BLOB=null;
export function footShadow(size=1){
 if(!BLOB){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(.45,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);BLOB=new THREE.CanvasTexture(c)}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:BLOB,transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
 m.rotation.x=-Math.PI/2;m.scale.set(size*1.5,size,1);m.renderOrder=0;return m;
}
/* стекло видно по краям и бликам, а зверь за ним остаётся в своём цвете */
function glassMat(color,power,strength,side=THREE.FrontSide){
 return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(color)},p:{value:power},k:{value:strength}},
  vertexShader:'varying vec3 vN;varying vec3 vV;varying float vY;void main(){vec4 o=vec4(position,1.);\n#ifdef USE_INSTANCING\no=instanceMatrix*o;\n#endif\nvec4 q=modelViewMatrix*o;vN=normalize(normalMatrix*normal);vV=normalize(-q.xyz);vY=uv.y;gl_Position=projectionMatrix*q;}',
  fragmentShader:'uniform vec3 c;uniform float p,k;varying vec3 vN;varying vec3 vV;varying float vY;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));float e=smoothstep(0.,.12,vY)*smoothstep(1.,.9,vY);float a=pow(f,p)*k*(.55+.45*e);gl_FragColor=vec4(c*a,1.);}'});
}

/* ---------- общие кусочки окружения ---------- */
export function glowMat(color,i=2){return new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:i,roughness:.4})}
export function metalMat(color='#2b323a',rough=.32){return new THREE.MeshStandardMaterial({color,metalness:.9,roughness:rough})}
function tank(color,h=3.2,r=.55){
 const g=new THREE.Group();
 const glass=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,32,1,true),
  new THREE.MeshPhysicalMaterial({color,emissive:color,emissiveIntensity:.25,transparent:true,opacity:.22,roughness:.05,metalness:0,side:THREE.DoubleSide,depthWrite:false}));
 glass.position.y=h/2;g.add(glass);
 const liquid=new THREE.Mesh(new THREE.CylinderGeometry(r*.92,r*.92,h*.78,24),
  new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.55,transparent:true,opacity:.35,depthWrite:false}));
 liquid.position.y=h*.4;g.add(liquid);
 for(const y of [0,h]){
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(r*1.15,r*1.15,.22,32),metalMat());cap.position.y=y;cap.castShadow=true;g.add(cap);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(r*1.16,.025,8,48),glowMat(color,2.5));ring.rotation.x=Math.PI/2;ring.position.y=y+(y?-.12:.12);g.add(ring);
 }
 return g;
}

/* ============================================================
   КАПСУЛА
   ============================================================ */
const cap={lift:0,scene:null,camera:null,hero:null,key:'',next:null,old:null,shown:-1,bubbles:null,scan:null};
function buildCapsuleScene(){
 const s=new THREE.Scene();
 const cam=new THREE.PerspectiveCamera(30,360/290,.1,40);
 cam.position.set(0,1.25,5);cam.lookAt(0,1.0,0);
 s.add(new THREE.HemisphereLight(0xe4eef4,0x2a2724,.55));
 const key=cap.key_=new THREE.SpotLight(0xfff6ea,58,14,.5,.7,1.3);key.position.set(2.3,4.4,3.8);key.target.position.set(0,.8,0);
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0004;key.shadow.normalBias=.018;key.shadow.radius=3;s.add(key,key.target);
 /* цветной свет только сзади: он обводит шерсть по краю и не красит всего зверя */
 const rim=new THREE.SpotLight(0x5dffa0,20,9,.7,.9,1.4);rim.position.set(-2.4,2.4,-2.3);rim.target.position.set(0,.9,0);s.add(rim,rim.target);
 const cool=new THREE.SpotLight(0xcfe9ff,34,9,.7,.9,1.4);cool.position.set(2.6,2.7,-2.2);cool.target.position.set(0,.9,0);s.add(cool,cool.target);
 /* лаборатория за капсулой: размытая картинка, чтобы взгляд оставался на звере */
 const wall=new THREE.Mesh(new THREE.PlaneGeometry(13,6.5),new THREE.MeshBasicMaterial({map:labTexture()}));
 wall.position.set(0,2.2,-3.4);s.add(wall);
 const floor=new THREE.Mesh(new THREE.CircleGeometry(8,48),new THREE.MeshStandardMaterial({color:0x0c1115,roughness:.34,metalness:.55,envMapIntensity:.5}));
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;s.add(floor);
 /* сама капсула */
 const R=1.12,H=2.6;
 const base=new THREE.Mesh(new THREE.LatheGeometry([[0,.32],[R*1.02,.32],[R*1.06,.3],[R*1.2,.3],[R*1.24,.27],[R*1.24,.2],[R*1.3,.17],[R*1.36,.06],[R*1.36,0]].map(p=>new THREE.Vector2(...p)),72),metalMat('#39434d',.36));base.receiveShadow=true;base.castShadow=true;base.material.side=THREE.DoubleSide;s.add(base);
 const deck=new THREE.Mesh(new THREE.CircleGeometry(R*1.0,64),new THREE.MeshStandardMaterial({map:deckTexture(),roughness:.5,metalness:.35}));deck.rotation.x=-Math.PI/2;deck.position.y=.326;deck.receiveShadow=true;s.add(deck);
 cap.blob=footShadow(1.2);cap.blob.position.y=.332;s.add(cap.blob);
 const top=new THREE.Mesh(new THREE.CylinderGeometry(R*1.2,R*1.12,.3,48),metalMat('#39434d'));top.position.y=H+.42;s.add(top);
 for(const y of [.325,H+.26]){const ring=new THREE.Mesh(new THREE.TorusGeometry(R*1.07,.02,10,80),glowMat(0x45e36a,1.5));ring.rotation.x=Math.PI/2;ring.position.y=y;s.add(ring)}
 const struts=cap.struts=new THREE.Group();s.add(struts);
 for(const a of [-2.35,-.79]){                                   /* стойки только сзади: передние закрывали морду */
  const strut=new THREE.Mesh(new THREE.BoxGeometry(.08,H,.08),metalMat('#4a555f',.35));
  strut.position.set(Math.cos(a)*R*1.08,H/2+.32,Math.sin(a)*R*1.08);strut.rotation.y=-a;struts.add(strut);
 }
 const shell=cap.shell=new THREE.Group();s.add(shell);         /* стекло и жидкость: у крупного мутанта капсула раскрыта */
 const cyl=new THREE.CylinderGeometry(R,R,H,64,1,true);
 const back=new THREE.Mesh(cyl,glassMat(0x2fae68,1.3,.20,THREE.BackSide));back.position.y=H/2+.32;back.renderOrder=-1;shell.add(back);
 const glass=new THREE.Mesh(cyl,glassMat(0xaef5d2,3.6,.75));glass.position.y=H/2+.32;glass.renderOrder=4;shell.add(glass);
 for(const [a,w,o] of [[2.32,.05,.17],[2.2,.018,.12],[.62,.026,.1]]){        /* длинные блики на стекле, в стороне от морды */
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,H*.86),new THREE.MeshBasicMaterial({color:0xe6fff2,transparent:true,opacity:o,depthWrite:false,blending:THREE.AdditiveBlending}));
  m.position.set(Math.cos(a)*R,H/2+.32,Math.sin(a)*R);m.rotation.y=Math.PI/2-a;m.renderOrder=5;shell.add(m);
 }
 /* пузыри */
 const N=22,bub=new THREE.InstancedMesh(new THREE.SphereGeometry(1,14,10),glassMat(0xc8ffe0,1.8,.8),N);
 bub.userData.seed=Array.from({length:N},(_,i)=>({a:i*2.39,r:.55+((i*37)%50)/100,v:.25+((i*13)%20)/40,o:(i*.61)%1,s:.010+((i*7)%10)/750}));
 s.add(bub);
 /* сканер */
 const scan=new THREE.Mesh(new THREE.TorusGeometry(R*1.01,.008,6,80),glowMat(0x7dff6a,2));scan.rotation.x=Math.PI/2;shell.add(scan);
 useEnv(s);s.environmentIntensity=.85;
 Object.assign(cap,{scene:s,camera:cam,bubbles:bub,scan});
}
const paint=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
/* стена лаборатории не в фокусе: колбы, приборы и огоньки мягкими пятнами */
function labTexture(){
 return paint(512,256,(x,w,h)=>{
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0a1014');g.addColorStop(.55,'#121b20');g.addColorStop(1,'#080c0f');x.fillStyle=g;x.fillRect(0,0,w,h);
  const soft=(cx,cy,rx,ry,c,a)=>{x.save();x.translate(cx,cy);x.scale(rx,ry);const q=x.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,c);q.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=a;x.fillStyle=q;x.fillRect(-1,-1,2,2);x.restore()};
  soft(w/2,h*.55,w*.36,h*.6,'#26453d',.6);
  for(const [cx,c] of [[62,'#2f9d5c'],[142,'#2b7f93'],[372,'#2b7f93'],[452,'#a8742c']]){soft(cx,h*.55,30,84,c,.8);soft(cx,h*.55,14,64,'#d8fff0',.16);soft(cx,h*.24,30,12,'#000',.9);soft(cx,h*.87,34,14,'#000',.9)}
  for(let i=0;i<9;i++){const cx=24+i*58;soft(cx,h*.12,20,3.4,i%3===1?'#ffb46a':'#7dffb0',.8)}
  for(let i=0;i<26;i++)soft((i*97)%w,h*.3+(i*53)%110,2.6,2.6,['#7dffb0','#8fe0ff','#ffd08a'][i%3],.75);
 });
}
/* круг под лапами: плиты и тонкие кольца */
function deckTexture(){
 return paint(512,512,(x,w)=>{
  x.fillStyle='#232b32';x.fillRect(0,0,w,w);const r=30,h=r*Math.sqrt(3)/2;
  for(let j=-1;j*h<w+40;j++)for(let i=-1;i*r*3<w+60;i++){const cx=i*r*3+(j%2?r*1.5:0),cy=j*h;x.beginPath();for(let q=0;q<6;q++){const a=q*Math.PI/3;x.lineTo(cx+Math.cos(a)*r*.93,cy+Math.sin(a)*r*.93)}x.closePath();x.fillStyle=['#2d363e','#323c45','#29323a'][((i*5+j*3)%3+3)%3];x.fill();x.strokeStyle='#3d4852';x.lineWidth=1;x.stroke()}
  const g=x.createRadialGradient(w/2,w/2,w*.18,w/2,w/2,w*.5);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(4,8,10,.75)');x.fillStyle=g;x.fillRect(0,0,w,w);
  x.strokeStyle='#59d88a';x.globalAlpha=.5;x.lineWidth=2;for(const q of [.30,.455]){x.beginPath();x.arc(w/2,w/2,w*q,0,7);x.stroke()}
  x.globalAlpha=.6;for(let i=0;i<48;i++){x.save();x.translate(w/2,w/2);x.rotate(i*Math.PI/24);x.fillStyle='#8fb7a4';x.fillRect(w*.425,-1,i%4?5:11,2);x.restore()}
 });
}
const tmpM=new THREE.Matrix4(),tmpQ=new THREE.Quaternion(),tmpV=new THREE.Vector3(),tmpS=new THREE.Vector3();

/* ---------- герой крутится пальцем ----------
   Палец вбок поворачивает модель, вверх-вниз по-прежнему листает страницу
   (touch-action: pan-y в css). Отпустил — модель докручивается и остаётся,
   как её повернули; через несколько секунд снова слегка покачивается. */
const spin={yaw:-.25,vel:0,sway:1,idle:9,held:false,id:-1,t:0,from:0};
const SPUN='genesis_spun';
const spunBefore=()=>{try{return localStorage.getItem(SPUN)==='1'}catch{return true}};
function bindSpin(stage){
 if(stage.dataset.spin)return;stage.dataset.spin='1';
 let id=null,x0=0,y0=0,x=0,tm=0;
 if(!spunBefore()){
  const h=document.createElement('div');h.className='spin-hint';
  h.innerHTML=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12c0-2.5 4-4.5 9-4.5s9 2 9 4.5-4 4.5-9 4.5"/><path d="M15 13.5l-3 3 3 3"/></svg>${T('Крути пальцем','Крути пальцем','Drag to turn')}`;
  stage.appendChild(h);
 }
 stage.addEventListener('pointerdown',e=>{if(id!==null||e.target?.closest?.('[data-a]'))return;id=e.pointerId;x0=x=e.clientX;y0=e.clientY;tm=e.timeStamp;spin.vel=0});
 stage.addEventListener('pointermove',e=>{
  if(e.pointerId!==id)return;
  if(!spin.held){
   if(Math.abs(e.clientX-x0)<5||Math.abs(e.clientX-x0)<Math.abs(e.clientY-y0))return;
   spin.held=true;x=e.clientX;tm=e.timeStamp;
   try{stage.setPointerCapture(id)}catch{}
   if(!spunBefore()){try{localStorage.setItem(SPUN,'1')}catch{}stage.querySelector('.spin-hint')?.remove()}
   return;
  }
  const k=Math.PI*2/Math.max(240,stage.clientWidth*.85),d=(e.clientX-x)*k,dt=Math.max(8,e.timeStamp-tm)/1000;
  spin.yaw+=d;spin.vel=spin.vel*.5+d/dt*.5;x=e.clientX;tm=e.timeStamp;
 });
 const end=e=>{if(e.pointerId!==id)return;id=null;if(spin.held&&e.timeStamp-tm>90)spin.vel=0;if(spin.held)spin.idle=0;spin.held=false};
 stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);
}
function spinYaw(id,t){
 const dt=Math.min(.05,Math.max(0,t-spin.t));spin.t=t;
 if(spin.id!==id){if(spin.id>=0)spin.yaw=-.25;spin.id=id;spin.vel=0;spin.sway=1;spin.idle=9;spin.from=t}
 if(spin.held){spin.sway=Math.max(0,spin.sway-dt*6)}
 else{
  spin.yaw+=clamp(spin.vel,-8,8)*dt;spin.vel=clamp(spin.vel,-8,8)*Math.exp(-dt*4.5);spin.idle+=dt;
  spin.sway=clamp(spin.sway+(spin.idle>4?dt*.35:-dt*6),0,1);
 }
 return spin.yaw+Math.sin((t-spin.from)*.45)*.55*spin.sway;
}
export function mountCapsule(stage){
 if(!use3D()||!stage)return false;
 const r=getRenderer();if(!r)return false;
 if(!cap.scene)buildCapsuleScene();
 const old=stage.querySelector('#capsuleCanvas');
 if(old)old.style.display='none';
 if(r.domElement.parentNode!==stage)stage.insertBefore(r.domElement,stage.firstChild);
 r.domElement.style.cssText='';
 bindSpin(stage);
 return true;
}
/* насколько герой с мутациями выступает в стороны и вверх (в единицах капсулы) */
const _box=new THREE.Box3();
function heroReach(hero){
 hero.updateMatrixWorld(true);_box.makeEmpty();
 hero.traverse(o=>{if(o.isMesh&&!o.userData.fx&&o.visible){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();_box.union(_b2.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld))}});
 return Math.max(Math.abs(_box.min.x),Math.abs(_box.max.x),Math.abs(_box.min.z),Math.abs(_box.max.z),(_box.max.y-.33)/2.1);
}
const _b2=new THREE.Box3();
/* мутант не прячется под стеклом: капсула раскрыта. Камера держит зверя целиком и крупно: низкому подходит ближе,
   за вставшим на задние лапы и за раскрытыми крыльями отъезжает */
const BODY=[[2.02,.95],[1.45,1.0],[1.78,.8],[1.32,1.16],[1.66,1.0],[1.1,1.1],[1.12,1.2],[1.06,.82]];      /* рост и размах от середины у каждого героя (в капсуле, с полом) */
const view={z:0,y:0};
function fitCapsule(reach){cap.reach=reach;cap.open=reach>0;cap.shell.visible=cap.struts.visible=!cap.open;view.z=0}
function aimCapsule(id,dt){
 const c=cap.camera,rig=cap.hero.userData.rig,[h0,w0]=BODY[id],th=Math.tan(c.fov*Math.PI/360),sp=cap.lift;
 let top=h0,wide=w0;
 if(rig.head){rig.head.getWorldPosition(tmpV);top=Math.max(top,tmpV.y+(id===0?.22:.34))}
 if(cap.open){top=Math.max(top,cap.reach*2.1*.8+.33);wide=Math.max(wide,cap.reach)}
 wide+=sp*.55;top=Math.max(top,sp?h0+sp*.12:0);
 const low=.1;let mid=(top+low)/2+.02,z=Math.max((top-low)/2/th*1.10+.35,wide/th/c.aspect*1.02+.5,3.5);const k=view.z?1-Math.exp(-dt*3):1;
 if(rig.card){const F=FRAME[HERO_GLB[id]].cam;if(F[1]>z){z=F[1];mid=F[0]-z*.075}}      /* картинка снята с этого места: модель сменит её без скачка */
 view.z+=(z-view.z)*k;view.y+=(mid-view.y)*k;
 c.position.set(0,view.y+view.z*.075,view.z);c.lookAt(0,view.y-.02,0);
}
/* поставить героя в капсулу вместо прежнего; картинка, уступая модели, мягко гаснет поверх неё */
function putHero(h,id,look,t){
 const was=cap.hero,same=cap.shown===id;
 if(cap.old){cap.scene.remove(cap.old);disposeHero(cap.old);cap.old=null}
 if(was){
  keepMoves(was,h);
  if(same&&was.userData.rig.card&&!h.userData.rig.card){cap.old=was;was.userData.rig.fade=0;if(!spin.held&&spin.idle>=9){spin.yaw=-.25;spin.from=t}}
  else{cap.scene.remove(was);disposeHero(was)}
 }
 h.visible=true;if(h.parent!==cap.scene)cap.scene.add(h);
 cap.hero=h;cap.shown=id;fitCapsule(look&&!h.userData.rig.card?heroReach(h):0);settle();
}
const seatHero=h=>{h.position.set(0,.33,0);h.scale.setScalar(.8);const c=h.userData.rig.card;if(c)c.material.depthTest=false;return h};
/* пока файл в пути — сколько скачано; потом та же строка снова подсказывает, что героя можно крутить */
let hintAt=0;
function loadHint(el,id,wait,t){
 if(t-hintAt<.25)return;hintAt=t;const stage=el.parentNode;let h=stage?.querySelector('.load-hint');
 if(!wait){if(h){h.remove();stage.querySelector('.spin-hint')?.style.removeProperty('display')}return}
 const p=progress[heroFile(id)],text=T('Загружаю модель','Завантажую модель','Loading the model')+(p?' '+Math.round(p*100)+'%':'…');
 if(!h){h=document.createElement('div');h.className='spin-hint load-hint';h.setAttribute('role','status');stage.appendChild(h);const q=stage.querySelector('.spin-hint:not(.load-hint)');if(q)q.style.display='none'}
 if(h.textContent!==text)h.textContent=text;
}
/* что сделать, когда игрок просто смотрит на капсулу: warm.js заранее готовит следующий бой */
export const calm={fn:null,keep:null};
export function drawCapsule(id,t,donor,skin,lvl=0,star=0,mut=0,look=''){
 const r=getRenderer();if(!r||lost||!cap.scene||!r.domElement.isConnected)return;
 /* спокойной капсуле хватает 30 кадров в секунду, под пальцем и во время смены героя — все 60 */
 const live=spin.held||spin.idle<1.5||cap.old||cap.next||cap.lift>.01&&cap.lift<.99,fps=live?60:30;
 if(!due(0,fps))return;
 const el=r.domElement,w=el.clientWidth;if(!w)return;
 const h=el.clientHeight||w*290/360;
 sizeTo(el,w,h);
 if(Math.abs(cap.camera.aspect-w/h)>.001){cap.camera.aspect=w/h;cap.camera.updateProjectionMatrix()}
 const full=heroReady(id,look),key=id+'|'+donor+'|'+skin+'|'+lvl+'|'+star+'|'+mut+'|'+look+'|'+assetKey(id,look);
 if(cap.key!==key){
  cap.key=key;cap.wait=t;calm.fn=calm.keep;
  if(cap.next){cap.scene.remove(cap.next);disposeHero(cap.next);cap.next=null}
  const q=seatHero(buildHero(id,{skin,donor,lvl,star,mut,look}));
  if(q.userData.rig.card)putHero(q,id,look,t);
  else{                                              /* модель собирается невидимой, на экране пока прежний вид */
   q.visible=false;cap.next=q;cap.scene.add(q);
   readyHero(q,cap.scene,cap.camera).then(()=>{if(cap.next===q)cap.nextOk=q});
  }
 }
 if(cap.next){
  if(cap.nextOk===cap.next){const q=cap.next;cap.next=cap.nextOk=null;putHero(q,id,look,t)}
  else if(cap.shown!==id&&t-cap.wait>.12)putHero(seatHero(buildHero(id,{card:true})),id,look,t);
 }
 if(!full&&t-(cap.ask||0)>5){cap.ask=t;ensureAsset(HERO_GLB[id],true);if(onlyEvo(look))evoAsset(HERO_GLB[id]);if(hasGenes(look))geneAsset()}     /* связь пропадала — просим ещё раз */
 if(full&&!cap.next&&calm.fn&&t-cap.wait>1.6&&!live){const f=calm.fn;calm.fn=null;f()}
 if(!cap.hero)return;
 loadHint(el,id,cap.hero.userData.rig.card,t);
 const dt=Math.min(.05,Math.max(0,t-(cap.t||0)));cap.t=t;
 animateHero(cap.hero,{t});
 if(cap.old){animateHero(cap.old,{t});if(cap.old.userData.rig.card.material.opacity<=0){cap.scene.remove(cap.old);disposeHero(cap.old);cap.old=null}}
 {/* гусь и сова раскрывают крылья шире стекла: капсула на это время поднимается */
  const rig=cap.hero.userData.rig,want=rig.open&&rig.mv?.spread>.02?1:0;cap.lift+=(want-cap.lift)*(1-Math.exp(-dt*10.5));if(cap.lift<.002)cap.lift=0;
  const y=cap.lift*cap.lift*(3-2*cap.lift)*3.4;cap.shell.position.y=y;cap.struts.position.y=y;cap.bubbles.visible=cap.lift<.3;
 }
 cap.hero.rotation.y=spinYaw(id,t);              /* animateHero ставит поворот, возвращаем вращение витрины */
 const y=.45+(Math.sin(t*1.2)*.5+.5)*2.3;
 cap.scan.position.y=y;cap.blob.scale.set(BODY[id][1]*1.75,BODY[id][1]*1.05,1);cap.blob.rotation.z=cap.hero.rotation.y;
 aimCapsule(id,dt);
 const d=cap.bubbles.userData.seed;
 for(let i=0;i<d.length;i++){
  const b=d[i],k=(b.o+t*b.v*.18)%1;
  tmpV.set(Math.cos(b.a+t*.3)*b.r*.9,.4+k*2.35,Math.sin(b.a+t*.3)*b.r*.9);
  tmpS.setScalar(b.s*(1+k*.6));
  tmpM.compose(tmpV,tmpQ,tmpS);cap.bubbles.setMatrixAt(i,tmpM);
 }
 cap.bubbles.instanceMatrix.needsUpdate=true;
 adapt(r,0,cap.key_,fps);
 r.render(cap.scene,cap.camera);last=()=>r.render(cap.scene,cap.camera);
}

/* ============================================================
   АРЕНА
   Координаты боя (x от 28 до 332 на поле шириной 360) переводятся
   в 3D так, чтобы надписи и искры 2D-слоя совпадали с героями.
   ============================================================ */
const ar={scene:null,camera:null,models:{},keys:{},shields:{},base:new THREE.Vector3(),prevHit:{},prevAct:{}};
/* искры и пыль: один набор из 64 частиц, рисуется за один вызов */
const SPARKS=64,sparkData=[];
let sparkMesh=null;
const _m4=new THREE.Matrix4(),_p=new THREE.Vector3(),_s=new THREE.Vector3(),_qq=new THREE.Quaternion(),_c=new THREE.Color();
function ensureSparks(){
 if(sparkMesh)return;
 sparkMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),SPARKS);
 sparkMesh.frustumCulled=false;sparkMesh.renderOrder=3;
 for(let i=0;i<SPARKS;i++){sparkData.push({life:0});_m4.makeScale(0,0,0);sparkMesh.setMatrixAt(i,_m4);sparkMesh.setColorAt(i,_c.set(0xffffff))}
 ar.scene.add(sparkMesh);
}
let sparkNext=0;
function burst(x,y,dir,n,color,dust=false){
 ensureSparks();
 for(let k=0;k<n;k++){
  const idx=sparkNext,d=sparkData[idx];sparkNext=(sparkNext+1)%SPARKS;
  const a=(Math.random()-.5)*(dust?1.2:2.4);
  d.x=x;d.y=y;d.z=(Math.random()-.5)*.3;
  const sp=dust?.6+Math.random()*.8:2.2+Math.random()*2.6;
  d.vx=dir*Math.cos(a)*sp*(dust?-1:1);d.vy=dust?.3+Math.random()*.5:Math.sin(a)*sp+1.2;d.vz=(Math.random()-.5)*1.5;
  d.life=d.max=dust?.55:.32+Math.random()*.18;d.size=dust?.05+Math.random()*.05:.018+Math.random()*.02;d.dust=dust;
  sparkMesh.setColorAt(idx,_c.set(color));
 }
 sparkMesh.instanceColor.needsUpdate=true;
}
function updateSparks(dt){
 if(!sparkMesh)return;
 for(let i=0;i<SPARKS;i++){
  const d=sparkData[i];
  if(d.life<=0){_m4.makeScale(0,0,0);sparkMesh.setMatrixAt(i,_m4);continue}
  d.life-=dt;
  d.vy-=(d.dust?1.2:9)*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;
  if(d.dust){d.vx*=.94}
  const k=Math.max(0,d.life/d.max),sz=d.dust?d.size*(1.8-k):d.size*(.4+k);
  _p.set(d.x,d.y,d.z);_s.setScalar(sz);_m4.compose(_p,_qq,_s);sparkMesh.setMatrixAt(i,_m4);
 }
 sparkMesh.instanceMatrix.needsUpdate=true;
}
export const ARENA_UNIT=60;               /* пикселей поля на 1 единицу мира */
export const ARENA_GROUND=-1.29;          /* уровень пола: ноги на y=220 из 285 */
function buildArenaScene(){
 const s=new THREE.Scene();
 s.fog=new THREE.Fog(0x06090b,9,22);
 const cam=new THREE.PerspectiveCamera(35,360/285,.1,60);
 cam.position.set(0,0,7.54);cam.lookAt(0,0,0);
 ar.base.copy(cam.position);
 s.add(new THREE.HemisphereLight(0xa9c7d8,0x0a0c0e,.5));
 const key=new THREE.DirectionalLight(0xffffff,2.4);key.position.set(2,6,5);
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);
 Object.assign(key.shadow.camera,{left:-5,right:5,top:4,bottom:-3,near:.5,far:20});key.shadow.bias=-.0006;key.shadow.normalBias=.02;
 key.target.position.set(0,ARENA_GROUND,0);s.add(key,key.target);
 const rimP=new THREE.PointLight(0x45e36a,14,9,1.6);rimP.position.set(-3.4,1.4,-1.5);s.add(rimP);
 const rimE=new THREE.PointLight(0xff4757,14,9,1.6);rimE.position.set(3.4,1.4,-1.5);s.add(rimE);
 ar.rimE=rimE;ar.key=key;
 /* пол */
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(30,16),new THREE.MeshStandardMaterial({color:0x11171c,roughness:.38,metalness:.6}));
 floor.rotation.x=-Math.PI/2;floor.position.y=ARENA_GROUND;floor.receiveShadow=true;s.add(floor);
 const ring=new THREE.Mesh(new THREE.RingGeometry(3.05,3.12,96),new THREE.MeshBasicMaterial({color:0x45e36a,transparent:true,opacity:.55}));
 ring.rotation.x=-Math.PI/2;ring.position.y=ARENA_GROUND+.005;ring.scale.set(1,.45,1);s.add(ring);
 const inner=new THREE.Mesh(new THREE.RingGeometry(1.4,1.43,96),new THREE.MeshBasicMaterial({color:0x6fe3ff,transparent:true,opacity:.25}));
 inner.rotation.x=-Math.PI/2;inner.position.y=ARENA_GROUND+.006;inner.scale.set(1,.45,1);s.add(inner);
 /* задник: стена, колбы, трубы */
 const wall=new THREE.Mesh(new THREE.PlaneGeometry(30,12),new THREE.MeshStandardMaterial({color:0x0b1014,roughness:.85}));
 wall.position.set(0,2,-6);s.add(wall);
 const tanks=[[-5.2,-4.6,0x45e36a],[-2.6,-5.2,0xff4757],[2.6,-5.2,0x45e36a],[5.2,-4.6,0xff4757],[0,-5.6,0x6fe3ff]];
 for(const [x,z,c] of tanks){const tk=tank(c,3.6,.6);tk.position.set(x,ARENA_GROUND,z);s.add(tk)}
 for(const side of [-1,1]){
  const pipe=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
   new THREE.Vector3(side*7,3.6,-5.5),new THREE.Vector3(side*4.2,3.2,-4),new THREE.Vector3(side*3.5,1.2,-3.6),new THREE.Vector3(side*4.6,ARENA_GROUND,-3)]),40,.12,10),metalMat('#38424b',.45));
  pipe.castShadow=true;s.add(pipe);
 }
 /* пылинки в свете */
 const N=60,pos=new Float32Array(N*3);
 for(let i=0;i<N;i++){pos[i*3]=(Math.random()-.5)*12;pos[i*3+1]=ARENA_GROUND+Math.random()*4.5;pos[i*3+2]=-Math.random()*4}
 const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(pos,3));
 ar.dust=new THREE.Points(dg,new THREE.PointsMaterial({color:0x9fe8d2,size:.035,transparent:true,opacity:.5,depthWrite:false}));
 s.add(ar.dust);
 useEnv(s);s.environmentIntensity=.5;
 Object.assign(ar,{scene:s,camera:cam});
}
function freeArena(){for(const k of Object.keys(ar.models)){ar.scene.remove(ar.models[k]);disposeHero(ar.models[k]);delete ar.models[k];delete ar.keys[k]}}
let arenaRO=null;
export function mountArena(wrap,overlay){
 if(!use3D()||!wrap||!overlay)return false;
 const r=getRenderer();if(!r)return false;
 if(!ar.scene)buildArenaScene();
 clearDebris(ar.scene);
 for(const d of sparkData)d.life=0;
 ar.prevHit={};ar.prevAct={};
 freeArena();
 ar.lastT=0;
 const el=r.domElement;
 wrap.insertBefore(el,overlay);
 const place=()=>{
  const wr=wrap.getBoundingClientRect(),or=overlay.getBoundingClientRect();
  el.style.cssText=`position:absolute;left:${or.left-wr.left}px;top:${or.top-wr.top}px;width:${or.width}px;height:${or.height}px;border-radius:13px;pointer-events:none`;
  sizeTo(el,or.width,or.height);
 };
 place();
 arenaRO?.disconnect();
 if(typeof ResizeObserver==='function'){arenaRO=new ResizeObserver(place);arenaRO.observe(overlay)}
 overlay.classList.add('over-gl');
 return true;
}
export function unmountArena(){arenaRO?.disconnect();arenaRO=null;if(ar.scene)clearDebris(ar.scene)}

function shieldFor(slot){
 if(ar.shields[slot])return ar.shields[slot];
 const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),new THREE.MeshPhysicalMaterial({color:0x6fe3ff,emissive:0x2aa6c8,emissiveIntensity:.6,transparent:true,opacity:.18,roughness:.1,clearcoat:1,depthWrite:false}));
 ar.scene.add(m);ar.shields[slot]=m;return m;
}
/* искры мутаций: огонь, яд и кровь на враге, возрождение, ульты древа */
export const FX_BURST={revive:[40,0xffb53a],ult_burn:[34,0xff7a22],ult_burnheal:[34,0xffb53a],ult_poison:[30,0x7dff3a],ult_barrier:[22,0xf2e2b8],ult_stun:[26,0xf2e2b8],ult_hits:[16,0x9fe08a],barrier:[10,0xf2e2b8],echo:[8,0x9fe08a],sting:[10,0xffd27a]};
function evoSparks(f,m,dt){
 const dir=f.player?1:-1,x=m.position.x;
 for(const [ch,c] of [['burn',0xff7a22],['ePo',0x7dff3a],['eBl',0xff4757]])if(f[ch]>0&&Math.random()<dt*9)burst(x+(Math.random()-.5)*.7,ARENA_GROUND+.5+Math.random()*.8,Math.random()<.5?1:-1,1,c);
 for(const e of f.fx||[]){const q=FX_BURST[e];if(q)burst(x+(e.startsWith('ult')?dir*.8:0),ARENA_GROUND+(e.startsWith('ult')?1.5:.9),dir,q[0],q[1])}
 if(f.fx)f.fx.length=0;
}
export function drawArena(b,t,skins){
 const r=getRenderer();if(!r||lost||!ar.scene||!r.domElement.isConnected||!due(1,60))return;
 const dt=ar.lastT?Math.min(.05,Math.max(0,t-ar.lastT)):0;ar.lastT=t;
 const fighters=[['p',b.p],['e',b.e]];
 for(const [slot,f] of fighters){
  const key=f.id+'|'+f.donor+'|'+(skins[f.id]||0)+'|'+(f.lvl||0)+'|'+(f.star||0)+'|'+(f.mut||0)+'|'+(f.look||'')+'|'+assetKey(f.id,f.look);
  if(ar.keys[slot]!==key){
   if(ar.models[slot]){ar.scene.remove(ar.models[slot]);disposeHero(ar.models[slot])}
   ar.models[slot]=buildHero(f.id,{skin:f.player?(skins[f.id]||0):0,donor:f.donor,lvl:f.lvl||0,star:f.star||0,mut:f.mut||0,look:f.look||''});
   ar.models[slot].scale.setScalar(.88);
   ar.scene.add(ar.models[slot]);ar.keys[slot]=key;
  }
  const m=ar.models[slot];
  const action=(f.action||0)/.24;
  m.position.set((f.x-180)/ARENA_UNIT,ARENA_GROUND+Math.sin(action*Math.PI)*.18,0);
  animateHero(m,{t:t+f.id*.5,flip:!f.player,action,wind:f.pre>0?f.pre:0,hit:(f.hit||0)/.24,
   dead:f.hp<=0,stun:f.stun,power:f.mutated>0||(f.charged&&f.player),vel:f.vx,adr:f.adr,echo:f.fx?.includes('echo'),ultFx:f.fx?.some(x=>x.startsWith('ult')),bar:f.bar>=1});
  evoSparks(f,m,dt);
  /* искры при попадании и пыль при рывке */
  const hitNow=f.hit||0,prevHit=ar.prevHit[slot]||0;
  if(hitNow>prevHit+.05)burst(m.position.x+(f.player?.25:-.25),ARENA_GROUND+.85,f.player?-1:1,f.max&&f.hp/f.max<.35?22:14,0xffd27a);
  ar.prevHit[slot]=hitNow;
  const act=f.action||0,prevAct=ar.prevAct[slot]||0;
  if(act>prevAct+.1)burst(m.position.x,ARENA_GROUND+.05,f.player?-1:1,8,0x9aa7b0,true);
  ar.prevAct[slot]=act;
  /* только внешний вид: на здоровье, мутации и итог боя не влияет */
  damageHero(m,Math.max(0,f.hp)/(f.max||1),ar.scene,f.player?-1:1);
  const sh=shieldFor(slot),hard=f.guard>0||f.inv>0||f.shield>0||f.mirror>0,on=hard||f.bar>=1;
  sh.visible=on;
  if(on){
   sh.position.set(m.position.x,ARENA_GROUND+.95,0);sh.scale.set(1.05,1.15,.9);
   /* щит от мутаций древа костяной и бледный, обычный блок голубой */
   sh.material.color.set(!hard?0xf2e2b8:f.mirror>0?0xe8f0f4:0x6fe3ff);sh.material.emissive.set(hard?0x2aa6c8:0x9a7a3a);
   sh.material.opacity=!hard?.08+.10*Math.min(1,f.bar/(f.max*.08)):f.shield>0?.26:.16;
  }
 }
 /* тряска камеры и вспышки света */
 const cam=ar.camera;
 cam.position.copy(ar.base);
 if(b.shake){cam.position.x+=(Math.random()-.5)*b.shake*.012;cam.position.y+=(Math.random()-.5)*b.shake*.012}
 ar.rimE.intensity=14+(b.telegraph>0?22*(.5+.5*Math.sin(t*20)):0);
 ar.key.intensity=2.4+(b.flash||0)*6;
 ar.dust.rotation.y=t*.02;
 updateDebris(dt,ARENA_GROUND);
 updateSparks(dt);
 adapt(r,1,ar.key);
 r.render(ar.scene,cam);last=null;pin();
}

/* ============================================================
   ПОРТРЕТЫ (рисуются один раз и кэшируются)
   ============================================================ */
const portraitCache=new Map();
/* Снимает героя в капсуле при том же свете, что и готовые картинки из img/heroes, в углу того же холста: размер холста
   не меняется и новые шейдеры не нужны. Зовём, только когда файлы героя уже здесь (heroReady). */
export function portrait(id,skin,donor,lvl=0,star=0,w=160,h=150,look=''){
 const key=id+'|'+skin+'|'+donor+'|'+lvl+'|'+star+'|'+look+'|'+w+'x'+h;
 if(portraitCache.has(key))return portraitCache.get(key);
 if(!use3D()||!heroReady(id,look))return null;
 const hide=[];let hero=null,r=null,was=null,pq=0,back=false;
 try{
  r=getRenderer();if(!r)return null;
  if(!cap.scene)buildCapsuleScene();
  hero=seatHero(buildHero(id,{skin,donor,lvl,star,look}));
  const F=FRAME[HERO_GLB[id]],[cy,cz]=F.cam,whole=w>200,cam=new THREE.PerspectiveCamera(46,1,.1,40);
  cam.position.set(0,cy,cz);cam.lookAt(0,cy-cz*.075-.02,0);
  /* рамка: портрет — голова и грудь, большая картинка — зверь целиком с запасом под броню */
  const [fx,fy,fs]=whole?F.full:F.port,q=fs*(whole?1.16:1),a=w/h,sh=whole?q:a>1?q/a:q,sw=sh*a,top=whole?fy+q/2+.02:fy+fs/2;
  cam.setViewOffset(1000,1000,(fx-sw/2+1)*500,(1-top)*500,sw*500,sh*500);
  animateHero(hero,{t:1.2});hero.rotation.y=whole?-.5:-.72;
  for(const l of hero.userData.rig.lids||[])l.visible=false;
  for(const o of cap.scene.children)if(!o.isLight&&o.visible){hide.push(o);o.visible=false}
  cap.scene.add(hero);
  const el=r.domElement,fit=el.width>=w&&el.height>=h;pq=r.getPixelRatio();was=r.getSize(new THREE.Vector2());
  if(fit){r.setViewport(0,0,w/pq,h/pq);r.setScissor(0,0,w/pq,h/pq);r.setScissorTest(true)}
  else{back=true;r.setPixelRatio(1);r.setSize(w,h,false)}
  r.render(cap.scene,cam);
  const out=document.createElement('canvas');out.width=w;out.height=h;
  out.getContext('2d').drawImage(el,0,el.height-h,w,h,0,0,w,h);
  portraitCache.set(key,out);if(portraitCache.size>24)portraitCache.delete(portraitCache.keys().next().value);
  return out;
 }catch{return null}
 finally{
  for(const o of hide)o.visible=true;
  if(hero){cap.scene?.remove(hero);pin();disposeHero(hero)}
  if(r&&was){
   if(back){r.setPixelRatio(pq);r.setSize(was.x,was.y,false)}else{r.setScissorTest(false);r.setViewport(0,0,was.x,was.y)}
   if(r.domElement.isConnected)last?.();              /* вернуть на холст то, что на нём было */
   settle(20);
  }
 }
}

/* для отладки (?debug=1): сколько рисуется и сколько занято памяти видеокарты */
export function gfxInfo(){
 if(!renderer)return null;
 const i=renderer.info;
 return {calls:i.render.calls,triangles:i.render.triangles,geometries:i.memory.geometries,textures:i.memory.textures,pixelRatio:renderer.getPixelRatio(),programs:i.programs.length,quality:[tier(0),tier(1)]};
}
/* для проверок: поставить героя в капсуле под нужным углом */
export function spinTest(yaw){Object.assign(spin,{yaw,vel:0,sway:0,idle:0})}
export const capHero=()=>cap.hero,capCam=()=>cap;      /* тоже для проверок */
