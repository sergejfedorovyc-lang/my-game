/* ============================================================
   3D-сцены: капсула (главный экран), арена (бой) и портреты героев.
   Один WebGL-холст переезжает между экранами, чтобы не плодить
   контексты (у телефонов их мало). Если WebGL недоступен или
   отвалился, игра сама возвращается к старой 2D-отрисовке.
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';
import { keepMoves } from './moves.js';
import { buildHero, animateHero, damageHero, updateDebris, clearDebris, disposeHero, HERO3D, SHELLS, ASSETS } from './models.js';
import { T } from '../core/i18n.js';
import { clamp } from '../core/utils.js';

/* ---------- поддержка и общий рендерер ---------- */
let failed=false;
export function use3D(){
 if(failed)return false;
 if(/[?&]gfx=2d\b/.test(location.search))return false;
 return HAS_WEBGL;
}
export const HAS_WEBGL=(()=>{
 try{const c=document.createElement('canvas');return !!(window.WebGLRenderingContext&&(c.getContext('webgl2')||c.getContext('webgl')))}
 catch{return false}
})();

let renderer=null;
function makeRenderer(alpha=true){
 const r=new THREE.WebGLRenderer({antialias:true,alpha,powerPreference:'high-performance'});
 r.setPixelRatio(Math.min(window.devicePixelRatio||1,QUALITY[0]));
 r.outputColorSpace=THREE.SRGBColorSpace;
 r.toneMapping=THREE.ACESFilmicToneMapping;
 r.toneMappingExposure=1.08;
 r.shadowMap.enabled=true;
 r.shadowMap.type=THREE.PCFSoftShadowMap;
 return r;
}
export function getRenderer(){
 if(renderer)return renderer;
 try{
  renderer=makeRenderer(true);
  renderer.domElement.className='gl-canvas';
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;renderer.domElement.remove()});
 }catch{failed=true;renderer=null}
 return renderer;
}
/* Подстройка под телефон: если кадры идут медленно, сначала уменьшаем
   чёткость, потом выключаем мягкие тени. Обратно не повышаем, чтобы картинка не прыгала. */
const QUALITY=[1.75,1.35,1,.85];
let qLevel=0,qFrames=0,qSlow=0,qLast=0;
export function adapt(r){
 const now=performance.now();
 if(qLast&&document.visibilityState==='visible'){
  const dt=now-qLast;
  if(dt<250){qFrames++;if(dt>26)qSlow++}
  if(qFrames>=90){
   if(qSlow>45&&qLevel<QUALITY.length-1){
    qLevel++;
    r.setPixelRatio(Math.min(window.devicePixelRatio||1,QUALITY[qLevel]));
    if(qLevel>=2&&r.shadowMap.type!==THREE.BasicShadowMap){r.shadowMap.type=THREE.BasicShadowMap;r.shadowMap.needsUpdate=true}
    if(qLevel>=2)SHELLS.on=false;      /* слои меха — первое, что убираем после чёткости */
   }
   qFrames=qSlow=0;
  }
 }
 qLast=now;
}
export function sizeTo(el,w,h){
 const r=getRenderer();if(!r)return;
 const cw=Math.max(1,Math.round(w)),ch=Math.max(1,Math.round(h));
 const s=r.getSize(new THREE.Vector2());
 if(s.x!==cw||s.y!==ch)r.setSize(cw,ch,false);
}

/* ---------- отражения: маленькая «студия» со светящимися панелями ----------
   Металл и глянец без отражений выглядят чёрными; эта карта даёт им блики. */
const envCache=new WeakMap();
export function studioEnv(r,tint=0x45e36a){
 if(envCache.has(r))return envCache.get(r);
 const s=new THREE.Scene();
 s.add(new THREE.Mesh(new THREE.BoxGeometry(10,10,10),new THREE.MeshBasicMaterial({color:0x14191e,side:THREE.BackSide})));
 const panel=(c,i,pos,rot,w=3,h=1.2)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(...pos);m.rotation.set(...rot);s.add(m)};
 panel(0xffffff,3.2,[0,4.8,0],[Math.PI/2,0,0],5,3);
 panel(0xffffff,1.6,[4.8,1.5,1],[0,-Math.PI/2,0],3,2);
 panel(tint,2.2,[-4.8,1,-1],[0,Math.PI/2,0],3,1.5);
 panel(0xff4757,1.4,[1,1,-4.8],[0,0,0],2.5,1);
 const pm=new THREE.PMREMGenerator(r);
 const tex=pm.fromScene(s,.04).texture;
 pm.dispose();
 envCache.set(r,tex);
 return tex;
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
const cap={lift:0,scene:null,camera:null,hero:null,key:'',bubbles:null,scan:null,scanLight:null};
function buildCapsuleScene(){
 const s=new THREE.Scene();
 s.fog=new THREE.Fog(0x070b0d,6,14);
 const cam=new THREE.PerspectiveCamera(30,360/290,.1,40);
 cam.position.set(0,1.25,6.2);cam.lookAt(0,1.0,0);
 s.add(new THREE.HemisphereLight(0x9fc4d6,0x0b0e10,.55));
 const key=new THREE.SpotLight(0xffffff,40,14,.5,.6,1.3);key.position.set(2.2,4.2,4);key.target.position.set(0,.9,0);
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0005;key.shadow.normalBias=.02;s.add(key,key.target);
 const rim=new THREE.PointLight(0x45e36a,9,6,1.5);rim.position.set(-1.6,2.1,-1.2);s.add(rim);
 const fill=new THREE.PointLight(0x6fe3ff,4,6,1.5);fill.position.set(1.8,.6,1.6);s.add(fill);
 /* стены лаборатории */
 const wall=new THREE.Mesh(new THREE.PlaneGeometry(14,8),new THREE.MeshStandardMaterial({color:0x0c1216,roughness:.9}));
 wall.position.set(0,3,-3.2);s.add(wall);
 for(let i=-3;i<=3;i++){
  const panel=new THREE.Mesh(new THREE.BoxGeometry(.9,3.4,.12),new THREE.MeshStandardMaterial({color:0x111a20,roughness:.6,metalness:.4}));
  panel.position.set(i*1.05,1.9,-3.05);s.add(panel);
  const stripe=new THREE.Mesh(new THREE.BoxGeometry(.6,.03,.02),glowMat(i%2?0x45e36a:0xff4757,1.4));
  stripe.position.set(i*1.05,3.2,-2.98);s.add(stripe);
 }
 const floor=new THREE.Mesh(new THREE.CircleGeometry(8,48),new THREE.MeshStandardMaterial({color:0x10161b,roughness:.4,metalness:.55}));
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;s.add(floor);
 /* сама капсула */
 const R=1.05,H=2.5;
 const base=new THREE.Mesh(new THREE.CylinderGeometry(R*1.25,R*1.35,.32,48),metalMat('#262d35'));base.position.y=.16;base.receiveShadow=true;base.castShadow=true;s.add(base);
 const top=new THREE.Mesh(new THREE.CylinderGeometry(R*1.2,R*1.12,.3,48),metalMat('#262d35'));top.position.y=H+.32;s.add(top);
 for(const y of [.33,H+.18]){const ring=new THREE.Mesh(new THREE.TorusGeometry(R*1.08,.035,10,64),glowMat(0x45e36a,2.4));ring.rotation.x=Math.PI/2;ring.position.y=y;s.add(ring)}
 const struts=cap.struts=new THREE.Group();s.add(struts);
 for(const a of [0,Math.PI*.5,Math.PI,Math.PI*1.5]){
  const strut=new THREE.Mesh(new THREE.BoxGeometry(.09,H,.09),metalMat('#39424c',.4));
  strut.position.set(Math.cos(a+.78)*R*1.12,H/2+.32,Math.sin(a+.78)*R*1.12);strut.castShadow=true;struts.add(strut);
 }
 const shell=cap.shell=new THREE.Group();s.add(shell);         /* стекло, жидкость и стойки: у крупного мутанта капсула раскрыта */
 const glass=new THREE.Mesh(new THREE.CylinderGeometry(R,R,H,48,1,true),
  new THREE.MeshPhysicalMaterial({color:0x9effd0,transparent:true,opacity:.12,roughness:.04,metalness:0,clearcoat:1,side:THREE.DoubleSide,depthWrite:false}));
 glass.position.y=H/2+.32;shell.add(glass);
 const liquid=new THREE.Mesh(new THREE.CylinderGeometry(R*.97,R*.97,H*.96,40),
  new THREE.MeshStandardMaterial({color:0x1d8f4a,emissive:0x0d4f28,emissiveIntensity:.5,transparent:true,opacity:.2,depthWrite:false}));
 liquid.position.y=H/2+.3;shell.add(liquid);
 /* пузыри */
 const N=40,bub=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,8),
  new THREE.MeshStandardMaterial({color:0xc8ffe0,emissive:0x5dff9a,emissiveIntensity:.6,transparent:true,opacity:.55,depthWrite:false}),N);
 bub.userData.seed=Array.from({length:N},(_,i)=>({a:i*2.39,r:.25+((i*37)%60)/100,v:.25+((i*13)%20)/40,o:(i*.61)%1,s:.012+((i*7)%10)/600}));
 s.add(bub);
 /* сканер */
 const scan=new THREE.Mesh(new THREE.TorusGeometry(R*1.02,.018,8,64),glowMat(0x7dff6a,3));scan.rotation.x=Math.PI/2;s.add(scan);
 const scanLight=new THREE.PointLight(0x45e36a,3,2.2,2);s.add(scanLight);
 s.environment=studioEnv(getRenderer());s.environmentIntensity=.55;
 Object.assign(cap,{scene:s,camera:cam,bubbles:bub,scan,scanLight});
}
const tmpM=new THREE.Matrix4(),tmpQ=new THREE.Quaternion(),tmpV=new THREE.Vector3(),tmpS=new THREE.Vector3();

/* ---------- герой крутится пальцем ----------
   Палец вбок поворачивает модель, вверх-вниз по-прежнему листает страницу
   (touch-action: pan-y в css). Отпустил — модель докручивается и остаётся,
   как её повернули; через несколько секунд снова слегка покачивается. */
const spin={yaw:-.25,vel:0,sway:1,idle:9,held:false,id:-1,t:0};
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
 if(spin.id!==id){if(spin.id>=0)spin.yaw=-.25;spin.id=id;spin.vel=0;spin.sway=1;spin.idle=9}
 if(spin.held){spin.sway=Math.max(0,spin.sway-dt*6)}
 else{
  spin.yaw+=clamp(spin.vel,-8,8)*dt;spin.vel=clamp(spin.vel,-8,8)*Math.exp(-dt*4.5);spin.idle+=dt;
  spin.sway=clamp(spin.sway+(spin.idle>4?dt*.35:-dt*6),0,1);
 }
 return spin.yaw+Math.sin(t*.45)*.55*spin.sway;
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
/* мутант не прячется под стеклом: капсула раскрыта, а от крупного отходит камера */
function fitCapsule(reach){
 const open=reach>0;
 cap.shell.visible=cap.struts.visible=!open;
 cap.camera.position.z=open?Math.min(8.6,6.2+Math.max(0,reach-1)*2.6):6.2;
 cap.camera.position.y=open?1.4:1.25;cap.camera.lookAt(0,open?1.1:1,0);
}
export function drawCapsule(id,t,donor,skin,lvl=0,star=0,mut=0,look=''){
 const r=getRenderer();if(!r||!cap.scene||!r.domElement.isConnected)return;
 const el=r.domElement,w=el.clientWidth;if(!w)return;
 const h=el.clientHeight||w*290/360;
 sizeTo(el,w,h);
 if(Math.abs(cap.camera.aspect-w/h)>.001){cap.camera.aspect=w/h;cap.camera.updateProjectionMatrix()}
 const key=id+'|'+donor+'|'+skin+'|'+lvl+'|'+star+'|'+mut+'|'+look+'|'+ASSETS.rev;
 if(cap.key!==key){
  const was=cap.hero;if(was)cap.scene.remove(was);
  cap.hero=buildHero(id,{skin,donor,lvl,star,mut,look});keepMoves(was,cap.hero);if(was)disposeHero(was);cap.hero.position.set(0,.33,0);
  cap.hero.scale.setScalar(.8);
  fitCapsule(look?heroReach(cap.hero):0);
  cap.scene.add(cap.hero);cap.key=key;
 }
 animateHero(cap.hero,{t});
 {/* гусь и сова раскрывают крылья шире стекла: капсула на это время поднимается */
  const rig=cap.hero.userData.rig,want=rig.open&&rig.mv?.spread>.02?1:0;cap.lift+=((want)-cap.lift)*.16;if(cap.lift<.002)cap.lift=0;
  const y=cap.lift*cap.lift*(3-2*cap.lift)*3.4;cap.shell.position.y=y;cap.struts.position.y=y;cap.bubbles.visible=cap.lift<.3;
 }
 cap.hero.rotation.y=spinYaw(id,t);              /* animateHero ставит поворот, возвращаем вращение витрины */
 const y=.45+(Math.sin(t*1.2)*.5+.5)*2.3;
 cap.scan.position.y=y;cap.scanLight.position.set(0,y,.9);
 const d=cap.bubbles.userData.seed;
 for(let i=0;i<d.length;i++){
  const b=d[i],k=(b.o+t*b.v*.18)%1;
  tmpV.set(Math.cos(b.a+t*.3)*b.r*.9,.4+k*2.35,Math.sin(b.a+t*.3)*b.r*.9);
  tmpS.setScalar(b.s*(1+k*.6));
  tmpM.compose(tmpV,tmpQ,tmpS);cap.bubbles.setMatrixAt(i,tmpM);
 }
 cap.bubbles.instanceMatrix.needsUpdate=true;
 adapt(r);
 r.render(cap.scene,cap.camera);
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
 s.environment=studioEnv(getRenderer());s.environmentIntensity=.5;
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
 const r=getRenderer();if(!r||!ar.scene||!r.domElement.isConnected)return;
 const dt=ar.lastT?Math.min(.05,Math.max(0,t-ar.lastT)):0;ar.lastT=t;
 const fighters=[['p',b.p],['e',b.e]];
 for(const [slot,f] of fighters){
  const key=f.id+'|'+f.donor+'|'+(skins[f.id]||0)+'|'+(f.lvl||0)+'|'+(f.star||0)+'|'+(f.mut||0)+'|'+(f.look||'')+'|'+ASSETS.rev;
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
 adapt(r);
 r.render(ar.scene,cam);
}

/* ============================================================
   ПОРТРЕТЫ (рисуются один раз и кэшируются)
   ============================================================ */
let pr=null;
const portraitCache=new Map();
export function portrait(id,skin,donor,lvl=0,star=0,w=160,h=150,look=''){
 const key=id+'|'+skin+'|'+donor+'|'+lvl+'|'+star+'|'+look+'|'+w+'x'+h+'|'+ASSETS.rev;
 if(portraitCache.has(key))return portraitCache.get(key);
 if(!use3D())return null;
 try{
  if(!pr){
   const r=makeRenderer(true);r.setPixelRatio(1);r.setSize(160,150,false);r.shadowMap.enabled=false;
   const s=new THREE.Scene();s.environment=studioEnv(r);s.environmentIntensity=.55;
   s.add(new THREE.HemisphereLight(0xcfe6ef,0x101418,1.1));
   const k=new THREE.DirectionalLight(0xffffff,2.2);k.position.set(2,3,4);s.add(k);
   const rim=new THREE.DirectionalLight(0x45e36a,1.4);rim.position.set(-3,2,-2);s.add(rim);
   const cam=new THREE.PerspectiveCamera(26,160/150,.1,30);
   pr={r,s,cam};
  }
  pr.r.setSize(w,h,false);pr.cam.aspect=w/h;pr.cam.updateProjectionMatrix();
  const hero=buildHero(id,{skin,donor,lvl,star,look});
  const tall=HERO3D[id].kind!=='mammal'||HERO3D[id].name==='hamster';
  if(w>200){                                  /* превью в лаборатории: герой целиком */
   if(HERO3D[id].kind==='goose'){pr.cam.position.set(2.1,1.35,6.6);pr.cam.lookAt(.25,1.02,0)}
   else if(tall){pr.cam.position.set(1.9,1.15,5.8);pr.cam.lookAt(.15,.88,0)}
   else{pr.cam.position.set(1.9,1.05,5.6);pr.cam.lookAt(.1,.62,0)}
  }else if(id===0){pr.cam.position.set(1.7,1.5,4.9);pr.cam.lookAt(.3,1.28,0)}
  else{pr.cam.position.set(1.6,tall?1.25:.95,4.1);pr.cam.lookAt(.35,tall?1.05:.75,0)}
  hero.rotation.y=-.5;
  animateHero(hero,{t:1.2});hero.rotation.y=-.5;
  pr.s.add(hero);
  pr.r.render(pr.s,pr.cam);
  const out=document.createElement('canvas');out.width=w;out.height=h;
  out.getContext('2d').drawImage(pr.r.domElement,0,0);
  pr.s.remove(hero);disposeHero(hero);
  portraitCache.set(key,out);
  return out;
 }catch{return null}
}

/* для отладки (?debug=1): сколько рисуется и сколько занято памяти видеокарты */
export function gfxInfo(){
 if(!renderer)return null;
 const i=renderer.info;
 return {calls:i.render.calls,triangles:i.render.triangles,geometries:i.memory.geometries,textures:i.memory.textures,pixelRatio:renderer.getPixelRatio(),quality:qLevel};
}
/* для проверок: поставить героя в капсуле под нужным углом */
export function spinTest(yaw){Object.assign(spin,{yaw,vel:0,sway:0,idle:0})}
export const capHero=()=>cap.hero;      /* тоже для проверок */
