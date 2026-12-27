/* ============================================================
   3D-модели героев, собранные из гладких форм прямо в коде.
   Модель смотрит вдоль +X и стоит на y=0, высота ~1.6 ед.

   Устройство модели (rig):
   - root, body, head, tail, legs[], arms[] — части для анимации;
   - внутри тела лежат кости (череп, позвоночник, рёбра, кости лап);
   - снаружи — отделяемые детали (броня, перья, ухо, хвост...),
     которые отлетают, когда у героя падает здоровье;
   - «раны» — открытые места, через которые видны рёбра.
   Всё это только внешний вид: на характеристики, слоты мутаций
   и результат боя повреждения не влияют.
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';
import { addGear, gearList } from './gear.js';
import { cutParts, bareSkin, openWings, tintWings } from './strip.js';
import { movesFrame, movesPre } from './moves.js';
import { canWalk } from './gait.js';
import { SMALL_TEX } from './quality.js';
import { FRAME, HERO_KEYS, pic } from '../art/pics.js';
import { loadGLB, note, trouble } from './glb.js';
import { attachEvo, evoAsset, evoCool, evoDispose, evoFrame, evoPre, evoReady, evoSkip, evoTint } from './evo3d.js';
import { attachGenes, geneAsset, geneDispose, geneFrame, geneReady, geneTint, hasGenes, onlyEvo } from './gene3d.js';
import { clone as skeletonClone } from '../vendor/addons/SkeletonUtils.js';
export { gearList };

/* ---------- процедурные карты нормалей: мех и перья ---------- */
let FUR_NORMAL=null,FEATHER_NORMAL=null;
function noiseNormal(kind){
 const s=256,c=document.createElement('canvas');c.width=c.height=s;
 const g=c.getContext('2d');
 g.fillStyle='rgb(128,128,255)';g.fillRect(0,0,s,s);
 let seed=kind==='fur'?7:13;
 const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 if(kind==='fur'){
  for(let i=0;i<5200;i++){
   const x=rnd()*s,y=rnd()*s,a=-1.2+rnd()*.5,l=3+rnd()*7;
   const nx=Math.round(128+Math.cos(a+1.57)*70),ny=Math.round(128+Math.sin(a+1.57)*70);
   g.strokeStyle=`rgba(${nx},${ny},230,.55)`;g.lineWidth=.8+rnd()*.6;
   g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();
  }
 }else{
  for(let y=0;y<s+16;y+=11){
   for(let x=(y/11%2)*9;x<s+18;x+=18){
    const gr=g.createRadialGradient(x,y-4,1,x,y,11);
    gr.addColorStop(0,'rgb(128,150,255)');gr.addColorStop(.7,'rgb(128,118,240)');gr.addColorStop(1,'rgb(128,95,220)');
    g.fillStyle=gr;g.beginPath();g.ellipse(x,y,10,8,0,Math.PI,0,true);g.fill();
   }
  }
 }
 const t=new THREE.CanvasTexture(c);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(kind==='fur'?3:4,kind==='fur'?3:4);
 return t;
}
const furTex=()=>FUR_NORMAL||(FUR_NORMAL=noiseNormal('fur'));
const featherTex=()=>FEATHER_NORMAL||(FEATHER_NORMAL=noiseNormal('feather'));

/* ---------- материалы ---------- */
const matCache=new Map();
export function mat(kind,color,extra={}){
 const key=kind+color+JSON.stringify(extra);
 if(matCache.has(key))return matCache.get(key);
 let m;
 switch(kind){
  case 'fur':
   m=new THREE.MeshPhysicalMaterial({color,roughness:.9,sheen:1,sheenRoughness:.5,
    sheenColor:new THREE.Color(color).lerp(new THREE.Color('#ffffff'),.5),normalMap:furTex(),normalScale:new THREE.Vector2(.6,.6),...extra});break;
  case 'feather':
   m=new THREE.MeshPhysicalMaterial({color,roughness:.7,sheen:.7,sheenRoughness:.4,sheenColor:new THREE.Color('#ffffff'),
    normalMap:featherTex(),normalScale:new THREE.Vector2(.5,.5),...extra});break;
  case 'skin':m=new THREE.MeshPhysicalMaterial({color,roughness:.45,clearcoat:.3,clearcoatRoughness:.35,...extra});break;
  case 'metal':m=new THREE.MeshStandardMaterial({color,roughness:.3,metalness:.85,...extra});break;
  case 'glow':m=new THREE.MeshStandardMaterial({color:new THREE.Color(color).multiplyScalar(.6),emissive:color,emissiveIntensity:.7,roughness:.35,...extra});break;
  case 'eye':m=new THREE.MeshPhysicalMaterial({color,roughness:.05,clearcoat:1,clearcoatRoughness:.02,...extra});break;
  case 'bone':m=new THREE.MeshStandardMaterial({color:'#efe6cf',roughness:.55,...extra});break;
  case 'flesh':m=new THREE.MeshStandardMaterial({color:'#5a1f24',roughness:.7,emissive:'#2a0508',emissiveIntensity:.4,...extra});break;
  default:m=new THREE.MeshStandardMaterial({color,roughness:.6,...extra});
 }
 m.userData.kind=kind;
 matCache.set(key,m);
 return m;
}

/* ---------- геометрия и помощники ---------- */
export const G={
 sphere:new THREE.SphereGeometry(1,28,18),
 sphereMd:new THREE.SphereGeometry(1,20,14),
 sphereLo:new THREE.SphereGeometry(1,12,8),
 capsule:new THREE.CapsuleGeometry(1,1,8,18),
 cone:new THREE.ConeGeometry(1,1,28),
 hex:new THREE.CylinderGeometry(1,1,1,6),
 cyl:new THREE.CylinderGeometry(1,1,1,16),
 torus:new THREE.TorusGeometry(1,.12,10,40),
 rib:new THREE.TorusGeometry(1,.09,8,24,Math.PI*1.1)
};
export function mesh(geo,material,pos=[0,0,0],scl=[1,1,1],rot=[0,0,0],parent){
 if(geo===G.sphere&&Math.max(...scl)<.13)geo=G.sphereMd;      /* мелким деталям хватит простой сферы */
 const m=new THREE.Mesh(geo,material);
 m.position.set(...pos);m.scale.set(...scl);m.rotation.set(...rot);
 m.castShadow=true;m.receiveShadow=true;
 if(parent)parent.add(m);
 return m;
}
export function group(pos=[0,0,0],parent,rot){const g=new THREE.Group();g.position.set(...pos);if(rot)g.rotation.set(...rot);if(parent)parent.add(g);return g}
export function tube(points,radius,material,parent,taper=1,seg=28){
 const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
 const geo=new THREE.TubeGeometry(curve,seg,radius,14,false);
 if(taper!==1){
  const pos=geo.attributes.position,n=geo.parameters.tubularSegments,rs=geo.parameters.radialSegments,v=new THREE.Vector3();
  for(let i=0;i<=n;i++){
   const k=1-(1-taper)*(i/n),c=curve.getPointAt(i/n);
   for(let j=0;j<=rs;j++){const idx=i*(rs+1)+j;v.fromBufferAttribute(pos,idx).sub(c).multiplyScalar(k).add(c);pos.setXYZ(idx,v.x,v.y,v.z)}
  }
  geo.computeVertexNormals();
 }
 return mesh(geo,material,[0,0,0],[1,1,1],[0,0,0],parent);
}
/* глаз: яблоко, радужка, зрачок, блик + бровь */
let CUR=null;                       /* модель, которая сейчас собирается */
function eye(parent,pos,r,iris,side,brow){
 const g=group(pos,parent);CUR?.eyes.push(g);
 mesh(G.sphere,mat('eye','#f4f1e8'),[0,0,0],[r,r,r*.75],[0,0,0],g);
 mesh(G.sphere,mat('eye',iris,{emissive:iris,emissiveIntensity:.2}),[r*.3,0,side*r*.48],[r*.66,r*.66,r*.3],[0,side*.55,0],g);
 mesh(G.sphere,mat('eye','#030303'),[r*.42,0,side*r*.62],[r*.34,r*.4,r*.16],[0,side*.55,0],g);
 mesh(G.sphereLo,mat('basic','#ffffff',{emissive:'#ffffff',emissiveIntensity:1.6}),[r*.55,r*.3,side*r*.66],[r*.15,r*.15,r*.08],[0,0,0],g);
 if(brow)mesh(G.capsule,mat('skin',brow),[r*.15,r*.95,side*r*.2],[r*.22,r*.7,r*.22],[side*.15,0,Math.PI/2-.45],g);
 return g;
}
/* мягкое свечение вокруг светящихся деталей (вместо тяжёлого пост-эффекта) */
let GLOW_TEX=null;
const glowMats=new Map();
export function glow(parent,pos,color,size=.3,strength=.9){
 if(!GLOW_TEX){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,64,64);
  GLOW_TEX=new THREE.CanvasTexture(c);
 }
 const key=color+strength;
 if(!glowMats.has(key)){const m=new THREE.SpriteMaterial({map:GLOW_TEX,color,transparent:true,opacity:strength,blending:THREE.AdditiveBlending,depthWrite:false});m.userData.shared=true;glowMats.set(key,m)}
 const sp=new THREE.Sprite(glowMats.get(key));
 sp.position.set(...pos);sp.scale.set(size,size,1);sp.renderOrder=2;
 parent.add(sp);
 return sp;
}

/* ---------- мех из нескольких слоёв ----------
   Поверх шерсти и перьев рисуются 3 прозрачных «оболочки» с ворсинками.
   На слабом телефоне их отключает подстройка качества. */
export const SHELLS={on:true};
let STRAND_TEX=null;
function strandTex(){
 if(STRAND_TEX)return STRAND_TEX;
 const s=128,c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d');
 g.fillStyle='#000';g.fillRect(0,0,s,s);
 let seed=5;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 for(let i=0;i<2600;i++){const v=Math.floor(110+rnd()*145);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(rnd()*s,rnd()*s,1.4,1.4)}
 STRAND_TEX=new THREE.CanvasTexture(c);STRAND_TEX.wrapS=STRAND_TEX.wrapT=THREE.RepeatWrapping;STRAND_TEX.repeat.set(10,10);
 STRAND_TEX.colorSpace=THREE.NoColorSpace;
 return STRAND_TEX;
}
function shellMat(color,k){
 const m=new THREE.MeshStandardMaterial({color:new THREE.Color(color).lerp(new THREE.Color('#ffffff'),.05*k),roughness:.95,alphaMap:strandTex(),alphaTest:.3+k*.17});
 const off=k*.011;
 m.onBeforeCompile=sh=>{
  sh.uniforms.uOff={value:off};
  sh.vertexShader='uniform float uOff;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed += objectNormal * uOff;');
 };
 m.customProgramCacheKey=()=>'furshell';
 return m;
}
function addShells(rig){
 for(const g of [rig.body,rig.head]){
  if(!g)continue;
  for(const m of [...g.children]){
   if(!m.isMesh||!['fur','feather'].includes(m.material.userData.kind))continue;
   for(let k=1;k<=3;k++){
    const sh=new THREE.Mesh(m.geometry,shellMat(m.material.color,k));
    sh.position.copy(m.position);sh.quaternion.copy(m.quaternion);sh.scale.copy(m.scale);
    sh.castShadow=false;sh.receiveShadow=true;sh.userData.shell=true;
    g.add(sh);rig.shells.push(sh);rig.flash.push(sh.material);
   }
  }
 }
}

/* бронепластина лаборатории со светящейся эмблемой */
export function plate(parent,pos,rot,size,accent){
 const g=group(pos,parent,rot);g.userData.plate=size;
 mesh(G.hex,mat('metal','#8a95a0'),[0,0,0],[size,size*.16,size*1.12],[Math.PI/2,0,0],g);
 mesh(G.hex,mat('metal','#1f252c',{roughness:.5}),[0,0,size*.09],[size*.78,size*.16,size*.88],[Math.PI/2,0,0],g);
 for(let a=0;a<6;a++){                                               /* заклёпки */
  const an=a/6*Math.PI*2+Math.PI/6;
  mesh(G.sphereLo,mat('metal','#c3ccd4'),[Math.cos(an)*size*.88,Math.sin(an)*size*1.0,size*.08],[size*.06,size*.06,size*.04],[0,0,0],g);
 }
 const bolt=new THREE.Shape();
 [[0,.36],[-.16,0],[-.02,0],[-.12,-.36],[.16,.06],[.02,.06],[.12,.36]].forEach(([x,y],i)=>i?bolt.lineTo(x,y):bolt.moveTo(x,y));
 mesh(new THREE.ExtrudeGeometry(bolt,{depth:.03,bevelEnabled:false}),mat('glow',accent),[0,0,size*.17],[size*1.1,size*1.1,1],[0,0,0],g);
 glow(g,[0,0,size*.3],accent,size*2.2,.55);
 return g;
}
/* «рана»: тёмная полость с рёбрами, изначально скрыта */
function wound(parent,pos,rot,size){
 const g=group(pos,parent,rot);g.userData.wound=size;
 mesh(G.sphere,mat('flesh'),[0,0,-size*.25],[size,size*.8,size*.35],[0,0,0],g);
 for(let i=-1;i<=1;i++)mesh(G.rib,mat('bone'),[i*size*.42,0,0],[size*.52,size*.62,size*.5],[0,0,Math.PI*1.45],g);
 mesh(G.capsule,mat('bone'),[0,size*.55,-size*.1],[size*.08,size*.55,size*.08],[0,0,Math.PI/2],g);
 g.visible=false;
 return g;
}
/* кости внутри тела: позвоночник и рёбра */
function skeleton(rig,parent,len,height){
 const sk=group([0,0,0],parent);sk.name='skeleton';
 for(let i=0;i<7;i++)mesh(G.sphereLo,mat('bone'),[len*(.5-i/6),height*.45,0],[.05,.05,.05],[0,0,0],sk);
 for(let i=0;i<4;i++)mesh(G.rib,mat('bone'),[len*(.25-i*.15),height*.05,0],[height*.4,height*.5,height*.4],[Math.PI/2,0,Math.PI*1.45],sk);
 sk.visible=false;                        /* кости видны только через открытую рану */
 rig.skeleton=sk;
 return sk;
}

/* ---------- готовые модели (собраны в Blender из моделей пользователя) ----------
   Гусь — из Meshy, капибара — из TRELLIS.2: облегчены, со скелетом и анимациями.
   Пока файл не загрузился, на месте героя его готовая картинка (buildCard). Герой из кода — только по ?goose=code. */
export const ASSETS={rev:0,goose:null,capy:null,owl:null,wolverine:null,raccoon:null,badger:null,opossum:null,hamster:null,rooster:null,failed:false};
/* какой готовый файл у какого героя (по номеру героя) */
export const HERO_GLB=HERO_KEYS;
/* модели из Rodin собраны одним скриптом: точки для снаряжения лежат в самом файле (sock_body.gear) */
const AUTO={arms:[],legs:['sock_leg_FR','sock_leg_FL','sock_leg_BR','sock_leg_BL'],tail:'sock_tail',lids:true,auto:true,
 parts:[['tail_tip',.3]],sk:[.8,.45],wound:.16};
/* как собрать каждого: кости-точки, отлетающие детали, рёбра, материал, точки для снаряжения */
const GLB={
 goose:{arms:['sock_wing_R','sock_wing_L'],legs:['sock_leg_R','sock_leg_L'],tail:'sock_tail',
  parts:[['helmet',.55],['plate',.75],['wingtip_R',.4],['wingtip_L',.3],['tail_feathers',.2]],sk:[.62,.42],wound:.15,
  gear:{band:{y:-.17,r:.062},collar:{pos:[0,0,0],n:[.38,.92,0],r:.21,neck:true},
   shoulder:{pos:[.16,.3,.4],rot:[-.55,.25,0],s:.13},back:{pos:[-.22,.44,0],rot:[-Math.PI/2,0,0]},
   headTop:[-.02,.2,0],aura:.8,beak:[.05,-.075,0]}},
 capy:{arms:[],legs:['sock_leg_FR','sock_leg_FL','sock_leg_BR','sock_leg_BL'],tail:null,
  parts:[['ear_R',.45],['ear_L',.3]],sk:[.9,.5],wound:.17,
  gear:{band:{y:-.12,r:.085},collar:{pos:[.06,.05,0],n:[.7,.7,0],r:.27,neck:true},
   shoulder:{pos:[.4,.3,.27],rot:[-.34,-.06,0],s:.15},back:{pos:[-.1,.46,0],rot:[-Math.PI/2,0,0]},backYs:[.51,.46,.54],
   headTop:[0,.2,0],aura:1.1,bx:.8,by:.5,capsule:[-.4,.5]}},
 wolverine:{...AUTO},raccoon:{...AUTO,sk:[.5,.7]},badger:{...AUTO},opossum:{...AUTO},hamster:{...AUTO,sk:[.55,.45],wound:.13},
 rooster:{...AUTO,arms:['sock_wing_R','sock_wing_L'],legs:['sock_leg_R','sock_leg_L'],parts:[['tail_feathers',.25]],sk:[.55,.50],wound:.14},
 owl:{arms:['sock_wing_R','sock_wing_L'],legs:['sock_leg_R','sock_leg_L'],tail:null,lids:true,face:.55,
  parts:[['tuft_R',.5],['tuft_L',.35],['tail_feathers',.22]],sk:[.55,.6],wound:.16,
  gear:{band:{y:-.08,r:.07},collar:{pos:[-.03,-.02,0],n:[.45,.89,0],r:.45,neck:true},visor:{pos:[-.05,.1,0],s:[.65,1,.95]},
   shoulder:{pos:[.15,.25,.45],rot:[-.26,-.26,0],s:.14},back:{pos:[-.55,0,0],rot:[0,-Math.PI/2,0]},
   headTop:[0,.36,0],aura:.85}}
};
const glbFile={goose:q=>/[?&]goose=blender\b/.test(q)?'models/goose.glb':'models/goose_meshy.glb',capy:()=>'models/capybara.glb'};
const fileOf=(k,q)=>glbFile[k]?glbFile[k](q):'models/'+k+'.glb';
/* раскрытые крылья гуся и совы: маленький файл, приходит вместе с моделью */
let WINGS=null,WINGW=null;
const wingAsset=()=>WINGW||(WINGW=loadGLB('models/wings.glb').then(g=>{
 const w={goose:{},owl:{}};g.scene.traverse(o=>{if(o.isMesh){const [id,n]=o.name.split('__');w[id==='a0'?'goose':'owl'][n]=o.geometry}});WINGS=w;return true;
}).catch(()=>{WINGW=null;return false}));
/* модели грузятся по одной, когда герой впервые нужен на экране: на слабом телефоне
   не приходится сразу качать все восемь файлов. Тот, кого ждёт игрок (now), идёт без очереди. */
const PENDING={},LINE=[];let busy=false;
const codeOnly=k=>typeof location!=='undefined'&&new RegExp('[?&]'+k+'=code\\b').test(location.search);
function pump(){
 if(busy||!LINE.length)return;busy=true;
 const j=LINE.shift();j.run().catch(()=>false).then(ok=>{delete PENDING[j.k];busy=false;j.res(ok);pump()});
}
export function ensureAsset(k,now=false){
 if(!k||ASSETS[k])return Promise.resolve(!!ASSETS[k]);
 if(PENDING[k]){if(now){const i=LINE.findIndex(j=>j.k===k);if(i>0)LINE.unshift(LINE.splice(i,1)[0])}return PENDING[k]}
 if(codeOnly(k))return Promise.resolve(false);
 PENDING[k]=new Promise(res=>{
  const job={k,res,run:async()=>{
   if(COLD[k]){await warmUp(COLD[k]);ASSETS[k]=COLD[k];delete COLD[k];ASSETS.rev++;return true}
   try{
    const q=typeof location!=='undefined'?location.search:'',[g]=await Promise.all([loadGLB(fileOf(k,q)),k==='goose'||k==='owl'?wingAsset():0]);
    await unpackPics(g);ASSETS[k]=g;ASSETS.rev++;return true;
   }catch(e){const f=heroPath(k);if(!trouble[f])note(f,Object.assign(e instanceof Error?e:new Error(String(e)),{stage:'data'}));ASSETS.failed=true;return false}
  }};
  now?LINE.unshift(job):LINE.push(job);
 });
 pump();return PENDING[k];
}
/* готово ли всё, из чего собирается герой: ключ меняется, только когда пришёл ЕГО файл, поэтому
   загрузка чужих моделей не пересобирает героя на экране */
export const assetKey=(id,look='')=>{const k=HERO_GLB[id];return (ASSETS[k]?1:0)+(onlyEvo(look)&&evoReady(k)?2:0)+(hasGenes(look)&&geneReady()?4:0)};
export const heroReady=(id,look='')=>{const k=HERO_GLB[id];return !!ASSETS[k]&&(!onlyEvo(look)||evoReady(k))&&(!hasGenes(look)||geneReady())};
const heroPath=k=>fileOf(k,typeof location!=='undefined'?location.search:'');
export const heroFile=id=>heroPath(HERO_GLB[id]);

/* ---------- память ----------
   Развёрнутые картинки шкуры одного героя — около 37 МБ обычной памяти и 50 МБ видеопамяти. Держим их только у тех,
   кто на экране, и у одного запасного. У остальных остаётся сжатый файл картинки (1–2 МБ): когда герой снова понадобится,
   картинка разворачивается за доли секунды, из сети ничего не качается. */
const LIVE={},IDLE=[],COLD={},SKIN=['map','normalMap','roughnessMap','aoMap'];
const skinTex=g=>{const q=new Set();g?.scene.traverse(o=>{if(o.isMesh&&o.material.userData.hq)for(const k of SKIN)if(o.material[k])q.add(o.material[k])});return q};
function hold(k){LIVE[k]=(LIVE[k]||0)+1;const i=IDLE.indexOf(k);if(i>=0)IDLE.splice(i,1)}
function release(k){
 if(!LIVE[k]||--LIVE[k])return;IDLE.push(k);
 while(IDLE.length>1)coolDown(IDLE.shift());
}
const bitmap=(blob,small)=>createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none',...(small?{resizeWidth:1024,resizeHeight:1024,resizeQuality:'high'}:{})});
/* запомнить сжатые картинки и отпустить сам файл .glb (он больше не нужен) */
async function unpackPics(g){
 const P=g.parser,J=P?.json,list=[];
 try{
  const bySrc=new Map();for(const t of skinTex(g)){if(!bySrc.has(t.source))bySrc.set(t.source,[]);bySrc.get(t.source).push(t)}
  for(const [src,tex] of bySrc){
   const n=tex.map(t=>P.associations.get(t)?.textures).find(v=>v!=null),im=J.images[J.textures[n]?.source];if(!im||im.bufferView==null)continue;
   const e={src,tex,blob:new Blob([await P.getDependency('bufferView',im.bufferView)],{type:im.mimeType}),bmp:typeof ImageBitmap==='function'&&src.data instanceof ImageBitmap};
   if(SMALL_TEX&&src.data?.width>=2048){
    e.small=true;
    if(e.bmp){const b=await bitmap(e.blob,true);src.data.close();src.data=b}
    else{const c=document.createElement('canvas');c.width=src.data.width/2;c.height=src.data.height/2;c.getContext('2d').drawImage(src.data,0,0,c.width,c.height);src.data=c}
    src.needsUpdate=true;for(const t of tex)t.needsUpdate=true;
   }
   list.push(e);
  }
 }catch{}
 g.pics=list;try{P.cache?.removeAll()}catch{}g.parser=null;
}
function coolDown(k){
 const g=ASSETS[k];if(!g)return;
 for(const t of skinTex(g))t.dispose();
 g.scene.traverse(o=>o.geometry?.dispose());evoCool(k);
 if(!g.pics?.length||!g.pics.every(e=>e.bmp)||PENDING[k])return;
 for(const e of g.pics)e.src.data.close();
 COLD[k]=g;ASSETS[k]=null;
}
async function warmUp(g){await Promise.all(g.pics.map(async e=>{e.src.data=await bitmap(e.blob,e.small);e.src.needsUpdate=true;for(const t of e.tex)t.needsUpdate=true}))}
export function loadAssets(ids){
 const keys=ids?ids.map(i=>HERO_GLB[i]):HERO_GLB;
 return Promise.all(keys.map(k=>ensureAsset(k,true))).then(r=>r.some(Boolean));
}
function buildGLB(rig,key){
 const g=ASSETS[key],cfg=GLB[key],scene=skeletonClone(g.scene);
 rig.root.add(scene);rig.scene=scene;rig.face=cfg.face||0;rig.asset=key;hold(key);
 const sb=scene.getObjectByName('sock_body');
 rig.glb=cfg.auto&&sb?.userData?.gear?JSON.parse(sb.userData.gear):cfg.gear;
 const by=n=>scene.getObjectByName(n);
 rig.body=by('sock_body');rig.head=by('sock_head');rig.neck=by('sock_neck');rig.tail=cfg.tail?by(cfg.tail):null;
 rig.arms=cfg.arms.map(by).filter(Boolean);           /* первой — сторона, обращённая к камере */
 rig.legs=cfg.legs.map(by).filter(Boolean);
 rig.eyes=[by('eye_L'),by('eye_R')].filter(Boolean);
 rig.lids=cfg.lids?[by('lid_L'),by('lid_R')].filter(Boolean):[];  /* у совы веки опускаются на мгновение */
 for(const l of rig.lids)l.visible=false;
 /* у гуся из скрипта — тот же мягкий белый материал с рельефом перьев, что и у героев из кода */
 const swap={goose_body:['feather','#f4f2ec',.28],feather_white:['feather','#f1efe9',.18],feather_grey:['feather','#cfd2d4',.18]};
 scene.traverse(o=>{
  if(!o.isMesh)return;
  o.castShadow=true;o.receiveShadow=true;
  /* шар для сортировки задаём сами: иначе three считает его по всем вершинам скелета, это заметный рывок на телефоне */
  if(o.isSkinnedMesh){o.frustumCulled=false;o.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.8,0),2)}
  const m0=o.material,sw=swap[m0.name];
  if(sw){const m=mat(sw[0],sw[1]).clone();m.normalScale.set(sw[2],sw[2]);m.name=m0.name;o.material=m}
  /* шкура, рельеф, мокрый блеск глаз и мягкие тени в складках лежат в самом файле; тёмным зверям чуть больше отражённого света */
  else if(m0.userData.hq){m0.metalness=0;m0.envMapIntensity=key==='owl'?1.5:key==='capy'?1.25:1}
 });
 for(const [n,at] of cfg.parts){const o=by(n);if(o)part(rig,o,at)}
 /* второй хвост енота — мутация: виден со второй мутацией (два заполненных слота) */
 const t2=by('tail_2');if(t2)t2.visible=(rig.mut||0)>=2||/\.II/.test(rig.look||'');
 if(t2?.visible)bendTail(t2,scene);
 skeleton(rig,rig.body,cfg.sk[0],cfg.sk[1]);
 const ws=by('sock_wound'),wo=by('sock_wound_out');
 if(ws&&wo){                                   /* точка раны снята с поверхности модели в Blender */
  scene.updateMatrixWorld(true);
  const w=wound(ws,[0,0,0],[0,0,0],cfg.wound);w.lookAt(wo.getWorldPosition(new THREE.Vector3()));
  rig.wounds.push({obj:w,at:.5});
 }else rig.wounds.push({obj:wound(rig.body,[.43,.02,.33],[0,.9,0],cfg.wound),at:.5});
 rig.mixer=new THREE.AnimationMixer(scene);rig.actions={};
 for(const clip of g.animations){
  const a=rig.mixer.clipAction(clip);rig.actions[clip.name]=a;
  if(clip.name!=='idle'&&clip.name!=='step'){a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=false}
 }
 rig.actions.idle?.play();
 if(rig.actions.step){rig.actions.step.play();rig.actions.step.setEffectiveWeight(0)}
}

/* второй хвост отводим назад и вверх: в исходной модели он уходит за тело, и сбоку его не видно */
let TAIL2=null;
function bendTail(m,scene){
 if(!TAIL2){
  scene.updateMatrixWorld(true);
  const M=new THREE.Matrix4().copy(scene.matrixWorld).invert().multiply(m.matrixWorld),I=M.clone().invert(),g=m.geometry.clone(),P=g.attributes.position,N=g.attributes.normal;
  const pos=new Float32Array(P.count*3),nor=new Float32Array(P.count*3),b=new THREE.Vector3(-.22,.88,.08),v=new THREE.Vector3(),n=new THREE.Vector3(),q=new THREE.Quaternion(),q2=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,-1);
  const keep=new Uint8Array(P.count),ax=new THREE.Vector3(-.70,-.55,-.40).normalize();     /* корень хвоста в исходнике несёт кусок шкуры с бедра: его не рисуем */
  for(let i=0;i<P.count;i++){
   v.fromBufferAttribute(P,i).applyMatrix4(M).sub(b);const len=v.length();keep[i]=len>.58||(len>.12&&v.dot(ax)/len>.80)?1:0;n.fromBufferAttribute(N,i).transformDirection(M);
   const t=Math.min(1,Math.max(0,(v.length()-.14)/.38)),k=t*t*(3-2*t);
   q.setFromAxisAngle(Y,46*Math.PI/180*k);q2.setFromAxisAngle(Z,-4*Math.PI/180*k).multiply(q);
   v.applyQuaternion(q2).add(b).applyMatrix4(I);n.applyQuaternion(q2).transformDirection(I);
   v.toArray(pos,i*3);n.toArray(nor,i*3);
  }
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  const I0=g.index,idx=[];for(let i=0;i<I0.count;i+=3){const a=I0.getX(i),c=I0.getX(i+1),d=I0.getX(i+2);if(keep[a]&&keep[c]&&keep[d])idx.push(a,c,d)}g.setIndex(idx);
  g.computeBoundingSphere();g.computeBoundingBox();TAIL2=g;
 }
 m.geometry=TAIL2;
}

/* ---------- описание героев ---------- */
export const HERO3D=[
 {kind:'goose',fur:'#f3f1eb',fur2:'#c7cbd1',accent:'#7bc96f',iris:'#ff9d2a'},
 {kind:'mammal',name:'capybara',fur:'#a8794a',fur2:'#7a5233',belly:'#c79865',accent:'#d8a468',iris:'#2b1a10',
  body:[.98,.62,.58],head:[.46,.4,.38],snout:[.3,.3,.3],snoutLen:.3,ear:'round',earSize:.1,tail:'none',legLen:.34,neck:.06},
 {kind:'owl',fur:'#6e5b49',fur2:'#40352c',belly:'#d3bd95',accent:'#d9b36a',iris:'#ffb21e'},
 {kind:'mammal',name:'wolverine',fur:'#4c3629',fur2:'#2a1d18',belly:'#3c2b22',stripe:'#c79a62',accent:'#9cc46a',iris:'#3a2210',
  body:[.92,.54,.46],head:[.42,.36,.36],snout:[.24,.2,.22],snoutLen:.28,ear:'round',earSize:.1,tail:'bushy',legLen:.4,claws:true,neck:.12},
 {kind:'mammal',name:'raccoon',fur:'#8f989d',fur2:'#5b646c',belly:'#d3d8d8',mask:'#15191d',accent:'#8fb7c9',iris:'#1b1410',
  body:[.84,.5,.45],head:[.44,.38,.4],snout:[.2,.16,.18],snoutLen:.32,ear:'pointy',earSize:.16,tail:'ringed',legLen:.4,neck:.12},
 {kind:'mammal',name:'badger',fur:'#26282b',fur2:'#141619',belly:'#1c1e21',stripe:'#e2e0d4',accent:'#dd8257',iris:'#1a1210',
  body:[.95,.52,.5],head:[.4,.34,.36],snout:[.22,.17,.2],snoutLen:.28,ear:'tiny',earSize:.07,tail:'short',legLen:.34,claws:true,neck:.1},
 {kind:'mammal',name:'opossum',fur:'#b5b0ab',fur2:'#7f7c7f',belly:'#efe6da',face:'#f5eee4',accent:'#dba08c',iris:'#0e0b0b',
  body:[.84,.48,.43],head:[.4,.33,.32],snout:[.3,.15,.16],snoutLen:.42,ear:'leaf',earSize:.15,tail:'bare',legLen:.34,neck:.12},
 {kind:'mammal',name:'hamster',fur:'#e9b46a',fur2:'#c7843f',belly:'#fff1d4',accent:'#e6c163',iris:'#160e08',
  body:[.7,.6,.58],head:[.5,.45,.47],snout:[.2,.17,.22],snoutLen:.22,ear:'round',earSize:.12,tail:'none',legLen:.2,cheeks:true,neck:0},
 {kind:'goose',fur:'#c4552a',fur2:'#1d3a30',accent:'#ef7a3c',iris:'#ffb020'}
];

function skinColor(hex,skin){
 if(!skin)return hex;
 const c=new THREE.Color(hex);
 if(skin===1)c.offsetHSL(-.03,.12,-.02).lerp(new THREE.Color('#b8562a'),.22);
 else c.lerp(new THREE.Color('#5fd36a'),.32).offsetHSL(0,.05,-.03);
 return '#'+c.getHexString();
}

/* скины «Дикий» и «Токсичный»: оттенок поверх своей шкуры, рисунок и рельеф остаются (раньше скин менял только героя из кода, и покупка была не видна) */
const SKIN_TINT=[null,new THREE.Color(.66,.51,.36),new THREE.Color(.72,1.02,.52)];

/* Тени рисует один простой материал без картинки. Штатный материал three.js читал ради тени всю шкуру (2048×2048), а после
   смены героя держался за картинку прежнего и снова отправлял её в видеопамять. */
const DEPTH=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});DEPTH.userData.shared=true;
for(const k of ['map','alphaMap'])Object.defineProperty(DEPTH,k,{get:()=>null,set(){}});

/* ---------- сборка ---------- */
export function buildHero(id,{skin=0,donor=-1,lvl=0,star=0,code=false,mut=0,look='',card=false}={}){
 const d={...HERO3D[id]};
 for(const k of ['fur','fur2','belly','stripe','face'])if(d[k])d[k]=skinColor(d[k],skin);
 const accent=donor>=0?HERO3D[donor].accent:d.accent;
 const root=new THREE.Group();
 const rig={root,id,body:null,head:null,tail:null,tailPart:null,legs:[],arms:[],accent,flash:[],parts:[],wounds:[],skeleton:null,hp:1,
  eyes:[],shells:[],spin:[],seed:id*1.37,mut,look,skip:evoSkip(look,HERO_GLB[id]),evo:null};
 CUR=rig;
 const gk=HERO_GLB[id];
 if(gk&&!code&&!ASSETS[gk])ensureAsset(gk,true);
 const own=onlyEvo(look);                               /* свои мутации отдельно, чужие гены отдельно */
 if(own&&gk&&!code)evoAsset(gk);                       /* детали мутаций лежат в отдельном файле и грузятся, только когда нужны */
 if(gk&&ASSETS[gk]&&!code&&!card)buildGLB(rig,gk);
 else if(gk&&!code&&!codeOnly(gk)){CUR=null;return buildCard(rig)}              /* файл ещё в пути: на месте героя его картинка */
 else if(d.kind==='goose')buildGoose(rig,d,accent);
 else if(d.kind==='owl')buildOwl(rig,d,accent);
 else buildMammal(rig,d,accent);
 CUR=null;
 addGear(rig,d,accent,lvl,star);
 seat(root);
 if(look&&rig.glb)cutParts(rig,gk);                    /* новая часть вырастает вместо своей, а не поверх */
 if(rig.glb&&WINGS)openWings(rig,gk,WINGS);
 if(own&&rig.glb)attachEvo(rig,gk);
 if(hasGenes(look)&&!code){geneAsset();if(rig.glb)attachGenes(rig)}
 /* свои копии материалов у каждой модели: вспышка удара не красит соперника того же вида */
 const copies=new Map();
 root.traverse(o=>{
  if(!o.isMesh)return;
  if(!copies.has(o.material))copies.set(o.material,o.material.clone());
  o.material=copies.get(o.material);
 });
  /* сферу для сортировки получают и крылья, и грива: см. buildGLB */
 root.traverse(o=>{
  if(!o.isMesh)return;
  if(o.isSkinnedMesh&&!o.frustumCulled&&!o.boundingSphere)o.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.8,0),2);
  if(!(o.material.alphaTest>0))o.customDepthMaterial=DEPTH;
 });
 for(const m of copies.values()){
  if(rig.glb&&SKIN_TINT[skin]&&m.userData.hq&&!/eye/i.test(m.name))m.color.multiply(SKIN_TINT[skin]);
  if(m.type==='MeshPhysicalMaterial'||(rig.glb&&m.type==='MeshStandardMaterial'&&m.emissive&&m.emissive.getHex()===0))rig.flash.push(m);
  /* три звезды: металл становится золотым */
  if(star>=3&&m.metalness>.5)m.color.lerp(new THREE.Color('#d9b45c'),.75);
 }
 if(rig.evo)evoTint(rig);
 if(rig.gen)geneTint(rig);
 if(rig.cut?.wing||rig.open)bareSkin(rig);
 if(rig.open)tintWings(rig);
 if(!rig.glb){bake(root);addShells(rig)}
 if(rig.glb&&rig.id===0){rig.flesh=[];root.traverse(o=>{if(o.isMesh&&o.material.name==='flesh'){o.visible=false;rig.flesh.push(o)}})}
 root.userData.rig=rig;
 return root;
}
/* ---------- картинка вместо модели ----------
   Всегда повёрнута к камере, стоит на том же месте и того же роста, что и сама модель. */
const CARDS={};
function cardTex(id,flip){
 const k=id*2+(flip?1:0);if(CARDS[k])return CARDS[k];const im=pic(id,true);if(!im)return null;
 const t=new THREE.Texture(im);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;
 if(flip){t.wrapS=THREE.RepeatWrapping;t.repeat.x=-1;t.offset.x=1}
 return CARDS[k]=t;
}
function buildCard(rig){
 const {side,at}=FRAME[HERO_GLB[rig.id]],k=side/.8,m=new THREE.SpriteMaterial({transparent:true,opacity:0,depthWrite:false,toneMapped:false,fog:false});
 const sp=new THREE.Sprite(m);rig.card=sp;rig.body=new THREE.Group();rig.root.add(rig.body);rig.body.add(sp);rig.k=k;rig.at=at[0];
 sp.scale.set(k,k,1);sp.center.set(...at);sp.renderOrder=2;
 rig.root.userData.rig=rig;return rig.root;
}
function animateCard(rig,root,s){
 const sp=rig.card,m=sp.material,t=s.t||0,dt=rig.lastT==null?0:Math.min(.1,Math.max(0,t-rig.lastT));rig.lastT=t;
 const left=!!(s.flip||rig.flip);                       /* смотрит на противника, а не всегда вправо */
 if(!m.map||rig.left!==left){const x=cardTex(rig.id,left);if(x){if(!m.map)m.needsUpdate=true;m.map=x;rig.left=left;sp.center.x=left?1-rig.at:rig.at}}
 const want=m.map?rig.fade??1:0;m.opacity+=clampStep(want-m.opacity,dt*5);
 const act=Math.sin(Math.min(1,Math.abs(s.action||0))*Math.PI),hit=s.hit||0;
 sp.scale.set(rig.k*(1+act*.05),rig.k*(1+Math.sin(t*3)*.006-hit*.05),1);
 {const d=left?-1:1,r=m.rotation*d;m.rotation=d*(s.dead?Math.min(1.35,r+dt*4):-act*.12+(s.wind||0)*.1+hit*.1+(s.heavy||0)*.08)}
 m.color.setScalar(1+hit*1.2);
}
const clampStep=(d,k)=>Math.min(k,Math.max(-k,d));
/* Склейка: в каждой группе меши с одинаковым материалом сливаются в один.
   Модель выглядит так же, но телефон рисует её за ~15 вызовов вместо ~80. */
function bake(root){
 const groups=[];root.traverse(o=>{if(o.isGroup||o===root)groups.push(o)});
 for(const g of groups){
  const byMat=new Map();
  for(const c of g.children)if(c.isMesh&&!c.userData.keep){(byMat.get(c.material)||byMat.set(c.material,[]).get(c.material)).push(c)}
  for(const [m,list] of byMat){
   if(list.length<2)continue;
   const merged=mergeInto(list);merged.userData.own=true;
   const mesh=new THREE.Mesh(merged,m);mesh.castShadow=mesh.receiveShadow=true;
   for(const c of list)g.remove(c);
   g.add(mesh);
  }
 }
}
function mergeInto(list){
 let vCount=0,iCount=0;
 const parts=list.map(c=>{
  c.updateMatrix();
  let geo=c.geometry.clone().applyMatrix4(c.matrix);
  if(!geo.index){const n=geo.attributes.position.count,idx=new Uint32Array(n);for(let i=0;i<n;i++)idx[i]=i;geo.setIndex(new THREE.BufferAttribute(idx,1))}
  vCount+=geo.attributes.position.count;iCount+=geo.index.count;
  return geo;
 });
 const pos=new Float32Array(vCount*3),nor=new Float32Array(vCount*3),uv=new Float32Array(vCount*2),idx=new Uint32Array(iCount);
 let vo=0,io=0;
 for(const geo of parts){
  const P=geo.attributes.position,N=geo.attributes.normal,U=geo.attributes.uv,I=geo.index;
  pos.set(P.array.subarray?P.array.slice(0,P.count*3):P.array,vo*3);
  if(N)nor.set(N.array.slice(0,N.count*3),vo*3);
  if(U)uv.set(U.array.slice(0,U.count*2),vo*2);
  for(let k=0;k<I.count;k++)idx[io+k]=I.array[k]+vo;
  vo+=P.count;io+=I.count;
  geo.dispose();
 }
 const out=new THREE.BufferGeometry();
 out.setAttribute('position',new THREE.BufferAttribute(pos,3));
 out.setAttribute('normal',new THREE.BufferAttribute(nor,3));
 out.setAttribute('uv',new THREE.BufferAttribute(uv,2));
 out.setIndex(new THREE.BufferAttribute(idx,1));
 out.computeBoundingSphere();
 return out;
}
/* Посадка брони и ран на поверхность тела.
   Формы тела — эллипсоиды; броню выдвигаем вдоль её лицевой стороны, пока
   задняя грань не окажется снаружи всех эллипсоидов, а рану — пока её центр
   не выйдет на поверхность. Так ничего не тонет в теле ни у одного героя. */
const _v=new THREE.Vector3(),_n=new THREE.Vector3(),_inv=new THREE.Matrix4(),_q=new THREE.Quaternion();
function insideDepth(meshes,p){
 let worst=Infinity;
 for(const m of meshes){_v.copy(p).applyMatrix4(m.userData.inv);worst=Math.min(worst,_v.length())}
 return worst;                       /* <1 — точка внутри хотя бы одной формы */
}
function seat(root){
 const holders=[];root.traverse(o=>{if(o.userData.plate||o.userData.wound)holders.push(o)});
 for(const h of holders){
  const parent=h.parent;
  const meshes=parent.children.filter(c=>c.isMesh&&(c.geometry===G.sphere||c.geometry===G.sphereMd));
  if(!meshes.length)continue;
  for(const m of meshes){m.updateMatrix();m.userData.inv=_inv.copy(m.matrix).invert().clone()}
  _n.set(0,0,1).applyQuaternion(h.quaternion).normalize();
  const size=h.userData.plate||h.userData.wound;
  const probes=[];
  if(h.userData.plate){
   for(let a=0;a<6;a++){const an=a/6*Math.PI*2;probes.push(new THREE.Vector3(Math.cos(an)*size*.85,Math.sin(an)*size*.95,-size*.08))}
   probes.push(new THREE.Vector3(0,0,-size*.08));
  }else probes.push(new THREE.Vector3(0,0,size*.02));
  _q.copy(h.quaternion);
  for(let step=0;step<60;step++){
   let ok=true;
   for(const pr of probes){
    const w=pr.clone().applyQuaternion(_q).add(h.position);
    if(insideDepth(meshes,w)<1){ok=false;break}
   }
   if(ok)break;
   h.position.addScaledVector(_n,.01);
  }
 }
}

/* отделяемая деталь: at — доля здоровья, ниже которой она отлетает */
function part(rig,obj,at){rig.parts.push({obj,at,off:false})}

function buildGoose(rig,d,accent){
 const body=group([0,.8,0],rig.root);rig.body=body;
 const white=mat('feather',d.fur),grey=mat('feather',d.fur2),orange=mat('skin','#ff8a1e'),orangeD=mat('skin','#d8641a');
 mesh(G.sphere,white,[-.05,0,0],[.68,.44,.42],[0,0,-.14],body);
 mesh(G.sphere,white,[.3,-.02,0],[.38,.38,.37],[0,0,0],body);
 mesh(G.sphere,grey,[-.1,-.22,0],[.55,.2,.34],[0,0,-.1],body);
 skeleton(rig,body,1.1,.5);
 for(const side of [1,-1]){
  const wing=group([-.02,.14,.33*side],body,[side*.22,0,.26]);rig.arms.push(wing);
  mesh(G.sphere,white,[-.12,0,0],[.42,.18,.07],[0,0,-.12],wing);
  const tips=group([0,0,0],wing);
  for(let i=0;i<6;i++)mesh(G.sphere,i%2?grey:white,[-.2-i*.1,-.04-i*.025,side*.01],[.3-i*.02,.1,.05],[0,0,-.22-i*.08],tips);
  mesh(new THREE.BoxGeometry(.26,.06,.08),mat('metal','#808b96'),[.04,.03,.04*side],[1,1,1],[0,0,.2],wing);
  if(side===1)part(rig,tips,.4);
  for(let i=0;i<3;i++)mesh(G.cyl,mat('bone'),[-.15-i*.14,-.02,0],[.018,.14,.018],[0,0,Math.PI/2-.2],wing);
 }
 const tail=group([-.7,.1,0],body);rig.tail=tail;
 const tailF=group([0,0,0],tail);
 for(let i=-1;i<=1;i++)mesh(G.sphere,i?grey:white,[-.12,.02,i*.07],[.22,.07,.06],[i*.2,0,.5],tailF);
 part(rig,tailF,.2);
 tube([[.4,.16,0],[.56,.42,0],[.5,.72,0],[.6,.95,0],[.68,1.04,0]],.14,white,body,.85);
 const head=group([.72,1.1,0],body);rig.head=head;
 mesh(G.sphere,white,[0,0,0],[.25,.22,.21],[0,0,0],head);
 const helmet=group([0,0,0],head);
 mesh(G.torus,mat('metal','#717c87'),[-.02,.04,0],[.235,.235,.4],[0,Math.PI/2,0],helmet);
 mesh(G.sphereLo,mat('glow',accent),[-.02,.27,0],[.03,.03,.03],[0,0,0],helmet);
 part(rig,helmet,.55);
 const beak=group([.2,-.03,0],head);
 mesh(G.sphere,orange,[.12,0,0],[.2,.075,.075],[0,0,-.12],beak);
 mesh(G.sphere,orangeD,[.1,-.06,0],[.16,.045,.06],[0,0,.05],beak);
 mesh(G.sphereLo,mat('skin','#2a1206'),[.2,.03,.04],[.015,.01,.012],[0,0,0],beak);
 mesh(G.sphereLo,mat('skin','#2a1206'),[.2,.03,-.04],[.015,.01,.012],[0,0,0],beak);
 mesh(G.sphere,mat('skin','#1d1a18'),[-.02,.01,0],[.05,.08,.09],[0,0,0],beak);
 for(const side of [1,-1])eye(head,[.11,.06,.16*side],.055,d.iris,side,'#1d1a18');
 const pl=plate(body,[.34,0,.3],[0,.5,-.12],.19,accent);part(rig,pl,.75);
 rig.wounds.push({obj:wound(body,[.26,-.1,.4],[0,.45,0],.19),at:.5});
 for(const side of [1,-1]){
  const leg=group([.05,-.3,.15*side],body);rig.legs.push(leg);
  mesh(G.sphere,white,[0,.02,0],[.12,.12,.11],[0,0,0],leg);
  mesh(G.capsule,orange,[0,-.22,0],[.035,.15,.035],[0,0,.08],leg);
  const foot=new THREE.Shape();foot.moveTo(0,0);foot.lineTo(.24,.13);foot.quadraticCurveTo(.31,0,.24,-.13);foot.lineTo(0,0);
  mesh(new THREE.ExtrudeGeometry(foot,{depth:.025,bevelEnabled:true,bevelSize:.012,bevelThickness:.01}),orange,[.02,-.46,0],[1,1,1],[-Math.PI/2,0,0],leg);
 }
}

function buildOwl(rig,d,accent){
 const body=group([0,.76,0],rig.root);rig.body=body;
 const fur=mat('feather',d.fur),dark=mat('feather',d.fur2),belly=mat('feather',d.belly);
 mesh(G.sphere,fur,[0,.05,0],[.48,.6,.45],[0,0,0],body);
 mesh(G.sphere,belly,[.2,-.02,0],[.34,.48,.35],[0,0,0],body);
 for(let i=0;i<12;i++){const a=i%3-1,y=-.3+Math.floor(i/3)*.15;mesh(G.sphereLo,dark,[.5-Math.abs(y)*.25,y,a*.11],[.02,.035,.045],[0,0,0],body)}
 skeleton(rig,body,.5,.7);
 const head=group([.06,.66,0],body);rig.head=head;
 mesh(G.sphere,fur,[0,0,0],[.42,.36,.4],[0,0,0],head);
 for(const side of [1,-1]){
  mesh(G.sphere,belly,[.25,0,.15*side],[.12,.21,.18],[0,side*.4,0],head);
  eye(head,[.32,.03,.15*side],.105,d.iris,side,d.fur2);
 }
 const tufts=group([0,0,0],head);
 for(const side of [1,-1])mesh(G.cone,dark,[-.02,.38,.2*side],[.08,.26,.06],[side*.3,0,.25],tufts);
 part(rig,tufts,.55);
 mesh(G.cone,mat('skin','#e0a43a'),[.42,-.08,0],[.06,.16,.05],[0,0,-Math.PI/2-.6],head);
 for(const side of [1,-1]){
  const wing=group([-.08,.05,.4*side],body,[side*.15,0,.1]);rig.arms.push(wing);
  const feathers=group([0,0,0],wing);
  for(let i=0;i<5;i++)mesh(G.sphere,i%2?dark:fur,[-.05-i*.06,-.12*i,0],[.26,.44-i*.05,.07],[0,0,-.12],feathers);
  if(side===1)part(rig,feathers,.3);
 }
 const tail=group([-.45,-.35,0],body);rig.tail=tail;
 mesh(G.sphere,dark,[0,0,0],[.22,.08,.2],[0,0,.5],tail);
 const pl=plate(body,[.36,.2,.26],[0,.6,0],.15,accent);part(rig,pl,.75);
 rig.wounds.push({obj:wound(body,[.1,-.1,.4],[0,.2,0],.16),at:.5});
 for(const side of [1,-1]){
  const leg=group([.12,-.55,.16*side],body);rig.legs.push(leg);
  mesh(G.capsule,mat('skin','#d9a441'),[0,-.08,0],[.05,.07,.05],[0,0,0],leg);
  for(let k=-1;k<=1;k++)mesh(G.cone,mat('metal','#2a2d31'),[.07,-.2,k*.05],[.02,.09,.02],[0,0,-1.8],leg);
 }
}

function buildMammal(rig,d,accent){
 const fur=mat('fur',d.fur),fur2=mat('fur',d.fur2),belly=mat('fur',d.belly);
 const legH=d.legLen,[bx,by,bz]=d.body;
 const body=group([0,legH+by*.82,0],rig.root);rig.body=body;
 mesh(G.sphere,fur,[bx*.38,by*.06,0],[bx*.5,by*.98,bz*.98],[0,0,-.08],body);
 mesh(G.sphere,fur,[-bx*.02,0,0],[bx*.72,by*.9,bz*.95],[0,0,0],body);
 mesh(G.sphere,fur,[-bx*.45,-by*.02,0],[bx*.5,by*.92,bz*.96],[0,0,.08],body);
 mesh(G.sphere,belly,[bx*.05,-by*.38,0],[bx*.75,by*.5,bz*.82],[0,0,0],body);
 if(d.stripe)mesh(G.sphere,mat('fur',d.stripe),[-bx*.05,by*.6,0],[bx*.9,by*.28,bz*.62],[0,0,0],body);
 skeleton(rig,body,bx*1.4,by*1.1);
 const head=group([bx*.82,by*.42+d.neck,0],body);rig.head=head;
 const [hx,hy,hz]=d.head;
 mesh(G.sphere,fur,[bx*-.05,-hy*.25,0],[hx*.7,hy*.7,hz*.75],[0,0,.3],head);
 mesh(G.sphere,fur,[0,0,0],[hx,hy,hz],[0,0,0],head);
 const face=d.face?mat('fur',d.face):belly;
 const snout=group([hx*.7,-hy*.18,0],head);
 mesh(G.sphere,face,[d.snoutLen*.35,0,0],[d.snout[0],d.snout[1],d.snout[2]],[0,0,0],snout);
 mesh(G.sphere,face,[d.snoutLen*.1,d.snout[1]*.35,0],[d.snout[0]*.8,d.snout[1]*.7,d.snout[2]*.85],[0,0,-.3],snout);
 mesh(G.sphere,mat('skin',d.name==='opossum'?'#f0a39a':'#141214'),[d.snoutLen*.35+d.snout[0]*.95,d.snout[1]*.2,0],[.06,.048,.07],[0,0,0],snout);
 mesh(new THREE.BoxGeometry(.12,.012,.12),mat('skin','#2a1616'),[d.snoutLen*.35+d.snout[0]*.6,-d.snout[1]*.55,0],[1,1,1],[0,0,-.1],snout);
 if(d.mask)for(const side of [1,-1])mesh(G.sphere,mat('fur',d.mask),[hx*.5,hy*.15,hz*.52*side],[hx*.34,hy*.27,hz*.3],[0,side*.5,0],head);
 if(d.cheeks)for(const side of [1,-1])mesh(G.sphere,belly,[hx*.38,-hy*.38,hz*.62*side],[hx*.42,hy*.38,hz*.36],[0,0,0],head);
 for(const side of [1,-1]){
  eye(head,[hx*.6,hy*.24,hz*.62*side],hx*(d.name==='hamster'?.21:.17),d.iris,side,d.fur2);
  const es=d.earSize,earMat=d.name==='opossum'?mat('skin','#e9a6a0'):fur2;
  const ear=group([-hx*.05,hy*.8,hz*.58*side],head);
  if(d.ear==='pointy'){mesh(G.cone,earMat,[0,es*.4,0],[es*.55,es,es*.22],[side*.25,0,-.15],ear);mesh(G.cone,mat('skin','#3a2a2a'),[es*.05,es*.35,side*es*.06],[es*.32,es*.7,es*.1],[side*.25,0,-.15],ear)}
  else if(d.ear==='leaf')mesh(G.sphere,earMat,[0,es*.4,0],[es*.55,es*.75,es*.12],[side*.3,0,-.1],ear);
  else{mesh(G.sphere,earMat,[0,es*.3,0],[es,es*.9,es*.35],[side*.3,0,0],ear);mesh(G.sphere,mat('skin','#5a3a34'),[es*.08,es*.3,side*es*.1],[es*.6,es*.55,es*.15],[side*.3,0,0],ear)}
  if(side===1)part(rig,ear,.55);
 }
 const pl=plate(body,[bx*.18,by*.22,bz*.93],[0,0,0],Math.min(bx,by)*.3,accent);part(rig,pl,.75);
 rig.wounds.push({obj:wound(body,[-bx*.12,-by*.08,bz*.85],[0,.2,0],Math.min(bx,by)*.36),at:.5});
 const tail=group([-bx*.92,by*.08,0],body);rig.tail=tail;
 const tailPart=group([0,0,0],tail);rig.tailPart=tailPart;
 if(d.tail==='bushy')tube([[0,0,0],[-.22,.1,0],[-.42,.24,0],[-.52,.36,0]],.13,fur2,tailPart,.45);
 else if(d.tail==='ringed'){
  const pts=[[0,0,0],[-.22,.14,0],[-.42,.32,0],[-.5,.52,0]];
  tube(pts,.12,fur,tailPart,.6);
  const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));
  for(let i=1;i<5;i++){const p=curve.getPointAt(i/5.2),k=.118*(1-i*.08);mesh(G.torus,mat('fur',d.mask),[p.x,p.y,0],[k,k,.7],[Math.PI/2,0,Math.atan2(p.y,p.x)],tailPart)}
 }
 else if(d.tail==='bare')tube([[0,0,0],[-.25,-.08,0],[-.5,.02,0],[-.66,.18,0]],.05,mat('skin','#e9b8ae'),tailPart,.35);
 else if(d.tail==='short')mesh(G.cone,fur2,[-.1,0,0],[.08,.22,.08],[0,0,1.9],tailPart);
 if(d.tail!=='none')part(rig,tailPart,.25);
 for(const [fx,side] of [[.55,1],[.55,-1],[-.5,1],[-.5,-1]]){
  const leg=group([bx*fx,-by*.5,bz*.55*side],body);rig.legs.push(leg);
  mesh(G.sphere,fur,[0,0,0],[.16,.2,.14],[0,0,0],leg);
  mesh(G.capsule,fur2,[0,-legH*.48,0],[.085,legH*.4,.085],[0,0,fx>0?.05:-.05],leg);
  mesh(G.cyl,mat('bone'),[0,-legH*.48,0],[.03,legH*.9,.03],[0,0,0],leg);
  mesh(G.sphere,fur2,[.05,-legH-.02,0],[.12,.06,.1],[0,0,0],leg);
  if(d.claws)for(let k=-1;k<=1;k++)mesh(G.cone,mat('skin','#e8e2d2'),[.15,-legH-.03,k*.04],[.014,.07,.014],[0,0,-1.75],leg);
 }
}

/* освобождает память модели (общие формы не трогаем) */
export function disposeHero(root){
 if(!root)return;
 if(root.userData.busy){root.userData.gone=true;return}      /* шейдеры ещё собираются: уберём, когда закончат (readyHero в scenes.js) */
 const mats=new Set();
 root.traverse(o=>{if(o.isSkinnedMesh)o.skeleton?.dispose();if(o.isMesh&&!o.userData.shell){if(o.geometry.userData.own)o.geometry.dispose();mats.add(o.material)}else if(o.isMesh)mats.add(o.material)});
 const rig=root.userData.rig;
 if(rig?.asset){release(rig.asset);rig.asset=null}
 if(rig?.evo)evoDispose(rig);
 if(rig?.gen)geneDispose(rig);
 for(const p of rig?.parts||[])p.obj.traverse(o=>{if(o.isMesh){if(o.geometry.userData.own)o.geometry.dispose();mats.add(o.material)}});
 for(const m of mats)if(!m.userData.shared)m.dispose();
}

/* ---------- повреждения ----------
   damageHero вызывается каждый кадр с долей здоровья (0..1).
   Перешли порог — деталь отрывается и летит, рана открывается.
   push: направление удара (+1 вправо, −1 влево) */
const debris=[];
export function damageHero(root,hpFrac,scene,push=1){
 const rig=root.userData.rig;if(!rig)return;
 rig.hp=hpFrac;
 for(const w of rig.wounds)w.obj.visible=hpFrac<w.at;
 /* плоть под перьями хвоста и крыльев видна, только когда они уже оторваны: со спины она торчала и у целого гуся */
 if(rig.flesh)for(const m of rig.flesh)m.visible=rig.parts.some(p=>p.off);
 if(rig.skeleton)rig.skeleton.visible=hpFrac<.5;
 for(const p of rig.parts){
  if(p.off||hpFrac>=p.at)continue;
  p.off=true;
  if(!scene||!p.obj.parent){p.obj.visible=false;continue}
  scene.attach(p.obj);
  debris.push({obj:p.obj,vx:push*(1.2+Math.random()*1.6),vy:2.2+Math.random()*1.6,vz:(Math.random()-.2)*1.6,
   rx:(Math.random()-.5)*12,rz:(Math.random()-.5)*12,ground:null,life:0});
  const bone=mesh(G.capsule,mat('bone'),[0,0,0],[.025,.07,.025],[0,0,Math.random()*3]);
  bone.position.copy(p.obj.getWorldPosition(new THREE.Vector3()));
  scene.add(bone);
  debris.push({obj:bone,vx:push*(.8+Math.random()),vy:2.6,vz:(Math.random()-.5),rx:9,rz:7,ground:null,life:0});
 }
}
export function updateDebris(dt,ground){
 for(const d of debris){
  const groundY=typeof ground==='function'?ground(d.obj.position.x,d.obj.position.z):ground;
  d.life+=dt;
  if(d.ground!==null)continue;
  d.vy-=9.5*dt;
  d.obj.position.x+=d.vx*dt;d.obj.position.y+=d.vy*dt;d.obj.position.z+=d.vz*dt;
  d.obj.rotation.x+=d.rx*dt;d.obj.rotation.z+=d.rz*dt;
  if(d.obj.position.y<=groundY+.04){
   d.obj.position.y=groundY+.04;
   if(Math.abs(d.vy)>1.5){d.vy*=-.35;d.vx*=.5;d.rx*=.4;d.rz*=.4}
   else d.ground=d.obj.position.y;
  }
 }
}
export function clearDebris(scene){
 for(const d of debris)scene?.remove(d.obj);
 debris.length=0;
}

/* ---------- анимация ----------
   s: {t, action(-1..1 рывок), wind(0..1 замах), hit(0..1), dead, stun, power, flip, vel} */
const WHITE=new THREE.Color('#ffffff'),TMP=new THREE.Color();
export function animateHero(root,s){
 const rig=root.userData.rig;if(!rig)return;
 if(rig.card)return animateCard(rig,root,s);
 if(rig.glb)return animateGLB(rig,root,s);
 const t=s.t||0,dir=s.flip?-1:1;
 root.rotation.y=s.flip?Math.PI:0;
 const breathe=Math.sin(t*3)*.02;
 const lunge=Math.sin(Math.abs(s.action||0)*Math.PI);
 const hurt=1-Math.min(1,rig.hp*1.4);
 const lean=lunge*.32-(s.wind||0)*.28-(s.hit||0)*.35+(s.vel||0)*.0006*dir-hurt*.08;
 rig.body.rotation.z=lean;
 rig.body.scale.set(1+(s.wind||0)*.04-breathe*.5,1+breathe-(s.hit||0)*.06,1);
 rig.body.position.x=lunge*.12;
 if(rig.head){
  rig.head.rotation.z=Math.sin(t*1.7)*.05+(s.stun>0?Math.sin(t*14)*.18:0)-lean*.4;
  rig.head.rotation.y=Math.sin(t*.9)*.12;
 }
 if(rig.tail)rig.tail.rotation.z=Math.sin(t*4.2)*.18+lunge*.3;
 /* шаг, когда герой движется; клевок у гуся при ударе */
 const walk=Math.min(1,Math.abs(s.vel||0)/60);
 rig.legs.forEach((l,i)=>{l.rotation.z=lunge*(i%2?.45:-.45)+Math.sin(t*3+i)*.02+walk*Math.sin(t*15+i*Math.PI)*.45});
 if(rig.head&&rig.id===0)rig.head.rotation.z-=lunge*.55;
 /* моргание раз в несколько секунд */
 const bl=((t+rig.seed)*.31)%1;
 const lid=bl<.035?.12:1;
 for(const e of rig.eyes)e.scale.y=lid;
 for(const sp of rig.spin)sp.obj.rotation[sp.axis]=t*sp.speed;
 for(const sh of rig.shells)sh.visible=SHELLS.on;
 rig.arms.forEach((a,i)=>{a.rotation.x=(i?-1:1)*(.15+lunge*.55+Math.sin(t*3.4)*.05)});
 if(s.dead)root.rotation.x=Math.min(1.45,(root.rotation.x||0)+.08);else root.rotation.x=0;
 const hit=s.hit||0,pw=s.power?(.35+.25*Math.sin(t*8)):0;
 for(const m of rig.flash){
  if(!m.userData.base)m.userData.base=m.emissive.clone();
  m.emissive.copy(m.userData.base);
  if(pw)m.emissive.lerp(TMP.set(rig.accent),pw*.35);
  if(hit)m.emissive.lerp(WHITE,hit*.6);
 }
}

const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* анимация гуся из Blender: клипы скелета + вспышки и моргание */
function animateGLB(rig,root,s){
 const t=s.t||0,dt=rig.lastT==null?0:Math.min(.1,Math.max(0,t-rig.lastT));rig.lastT=t;
 /* сова в бою разворачивается к зрителю на три четверти, чтобы было видно её лицо, а не только тёмное крыло */
 root.rotation.y=s.ground&&!s.flat?0:s.flip?Math.PI+rig.face:-rig.face;
 if(s.dance&&s.flat)root.rotation.y+=wrapA(s.dance.turn-root.rotation.y)*s.dance.k+s.dance.spin;       /* прежний бой сбоку: танцует лицом к зрителю */
 /* клип «step» качает лапы по часам и не знает про землю: он остался только модели без колен, остальные ходят сами (gait.js) */
 const A=rig.actions,walk=s.ground&&canWalk(rig)?0:Math.min(1,Math.abs(s.vel||0)/60);
 A.idle?.setEffectiveWeight(1-walk*.8);A.step?.setEffectiveWeight(walk);
 const act=Math.abs(s.action||0),hit=s.hit||0;
 if(act>.05&&(rig.prevAct||0)<=.05)A.attack?.reset().play();
 if(hit>(rig.prevHit||0)+.2)A.hit?.reset().play();
 if(s.adr!=null&&(rig.prevAdr||0)>=99&&s.adr<5)A.ult?.reset().play();
 rig.prevAct=act;rig.prevHit=hit;rig.prevAdr=s.adr;
 if(rig.evo)evoPre(rig);
 movesPre(rig);
 rig.mixer.update(dt);
 movesFrame(rig,t,dt,s);
 if(rig.evo)evoFrame(rig,t,dt,s);
 if(rig.gen)geneFrame(rig,t,dt,s);
 if(s.dead)root.rotation.x=Math.min(1.45,(root.rotation.x||0)+.08);else root.rotation.x=0;
 const bl=((t+rig.seed)*.31)%1;
 for(const e of rig.eyes)e.scale.y=bl<.035?.15:1;
 for(const l of rig.lids||[])l.visible=bl<.035;   /* веко видно только в момент моргания */
 for(const sp of rig.spin)sp.obj.rotation[sp.axis]=t*sp.speed;
 const pw=s.power?(.35+.25*Math.sin(t*8)):0;
 for(const m of rig.flash){
  if(!m.userData.base)m.userData.base=m.emissive.clone();
  m.emissive.copy(m.userData.base);
  if(pw)m.emissive.lerp(TMP.set(rig.accent),pw*.35);
  if(hit)m.emissive.lerp(WHITE,hit*.6);
 }
}
/* для проверок: чьи картинки сейчас развёрнуты */
export const memTest=()=>({LIVE,IDLE:[...IDLE],COLD:Object.keys(COLD),HOT:HERO_GLB.filter(k=>ASSETS[k])});
