/* ============================================================
   Мутации древа эволюции на 3D-модели.

   Вид приходит строкой look: 'dragon.I,dragon.IIa,h1a@3' (см. evoLook в game/evo.js).
   Детали лежат в models/goose_evo.glb: каждый меш назван «мутация__кость__материал»,
   собран в Blender прямо по поверхности гуся (скрипт kit.py) и здесь садится на свою
   кость скелета, поэтому двигается вместе с героем. Вершинные цвета несут рисунок
   и мягкие тени, атрибут _base — точку на теле, из которой деталь растёт с уровнем.

   Цвет тела меняет evoTint: перекраска считается по месту на теле и не требует текстур.
   Огонь, дым, искры и капли — спрайты, их двигает evoFrame.
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';
import { ASSETS } from './models.js';
import { loadGLB } from './glb.js';
import { clone as skeletonClone } from '../vendor/addons/SkeletonUtils.js';
import { TINT, GLOWS, MEAN } from './evotint.js';
import { canWalk } from './gait.js';

const FILE={};
for(const k of ['goose','capy','owl','wolverine','raccoon','badger','opossum','hamster','rooster'])FILE[k]='models/'+k+'_evo.glb';
const KIT={},WAIT={};
export const evoReady=k=>!!KIT[k],evoFile=k=>FILE[k];
/* героя больше нет на экране: детали уходят из видеопамяти, в обычной остаются и вернутся сами */
export const evoCool=k=>{for(const e of KIT[k]?.meshes||[]){e.geo.dispose();for(const q in e.cache||{})e.cache[q].dispose?.()}};
export function evoAsset(k){
 if(!FILE[k])return Promise.resolve(false);
 return WAIT[k]||(WAIT[k]=loadGLB(FILE[k]).then(g=>{
  const meshes=[],heads={};let meta={};
  g.scene.updateMatrixWorld(true);
  for(const o of g.scene.children){
   if(o.userData.meta)meta=JSON.parse(o.userData.meta);
   else if(/^hhead\d_rig$/.test(o.name))heads[o.name.slice(0,6)]=o;
   else if(o.isMesh){const [mut,bone,mat,tag]=o.name.split('__');meshes.push({mut,bone,mat:mat.replace(/_?\d+$/,''),tag:(tag||'').replace(/_\d+$/,''),geo:unpack(o)})}
  }
  KIT[k]={meshes,heads,meta};ASSETS.rev++;g.parser=null;return true;
 }).catch(()=>{delete WAIT[k];return false}));
}

/* новые файлы хранят координаты короткими числами: место и масштаб лежат в узле */
function unpack(o){
 const g=o.geometry,P=g.attributes.position;
 if(P.array instanceof Float32Array)return g;
 const a=new Float32Array(P.count*3),s=o.scale,t=o.position;
 for(let i=0;i<P.count;i++){a[i*3]=P.getX(i)*s.x+t.x;a[i*3+1]=P.getY(i)*s.y+t.y;a[i*3+2]=P.getZ(i)*s.z+t.z}
 g.setAttribute('position',new THREE.BufferAttribute(a,3));
 const U=g.attributes.uv;
 if(U){const u=new Float32Array(U.count*2);for(let i=0;i<U.count;i++){u[i*2]=U.getX(i)*8;u[i*2+1]=U.getY(i)*8}g.setAttribute('uv',new THREE.BufferAttribute(u,2))}
 g.boundingBox=g.boundingSphere=null;g.computeBoundingSphere();
 return g;
}

/* за какими костями лапы идёт деталь: одна кость или несколько сразу */
function legPart(e){
 if(e.leg!==undefined)return e.leg;const J=e.geo.attributes.skinIndex,W=e.geo.attributes.skinWeight;if(!J||!W)return e.leg=null;
 const sum={};for(let i=0;i<J.count;i++)for(let q=0;q<4;q++){const w=W.getComponent(i,q);if(w>.01)sum[J.getComponent(i,q)]=(sum[J.getComponent(i,q)]||0)+w}
 const b=Object.entries(sum).sort((a,b)=>b[1]-a[1]);return e.leg={many:b.length>1,bone:+b[0][0]};
}

/* ---------- разбор вида ---------- */
const parse=look=>{
 const o={};
 for(const x of (look||'').split(','))if(x){const [id,st]=x.split('@');o[id.replace('.','_')]=st?+st:4}
 return o;
};
/* железо из лаборатории, которое снимается, если на его месте выросла мутация */
const GEAR={             /* слот железа: какие мутации занимают его место */
 capy:{shoulder:/stone_I$|_IVa|garden_III|spring_IIb/,collar:/stone_IVa/,sign0:/stone_II|garden_II|spring_II|_III|_IV|^b[1-4]/,sign1:/stone_II|garden_II|spring_II|_III|_IV|^b[1-4]/,crest:/spring_III|_IV|^h[1246]/},
 owl:{shoulder:/_II|_IV/,collar:/_IVb|storm_IV/,sign0:/shadow_III|shadow_IV|moon_|^h[24]/,sign1:/shadow_IIb/,crest:/storm_IIb|moon_II|_IV|^h[124]/},
 wolverine:{shoulder:/ice_|flesh_|blood_II|blood_IV/,collar:/ice_II|_IV|blood_IIb/,sign0:/blood_|ice_III/,sign1:/_II|_IV/,crest:/ice_IV|flesh_IV|blood_IIb|^h[124]/},
 raccoon:{shoulder:/_III|_IV/,collar:/thief_III|_IV/,sign0:/thief_III|_IV|^h/,sign1:/_III|_IV|^b/,crest:/_IV|^h[124]/},
 badger:{shoulder:/hive_|digger_|rage_III|_IV/,collar:/_IV|digger_II/,sign0:/_IV|digger_III|^h/,sign1:/_II|_IV|^b/,crest:/rage_II|hive_IVb|digger_III|_IV|^h[124]/},
 opossum:{shoulder:/_II|_IV/,collar:/trick_|_IVb/,sign0:/undead_II|plague_IIb|trick_IIb/,sign1:/undead_IV|plague_|trick_|^h[34]/,crest:/undead_IV|plague_IV|^h[124]/},
 hamster:{shoulder:/_I/,collar:/titan_|hoard_II|_IV/,sign0:/reactor_II|titan_IV|hoard_|^b/,sign1:/reactor_I|hoard_I/,crest:/titan_IV|reactor_IV|^h[124]/}
};
const BULK={             /* насколько мутация делает героя крупнее */
 capy:{stone_IVa:.10},owl:{moon_IVa:.06},wolverine:{blood_IVa:.12,ice_IVa:.14,flesh_IVb:.05},raccoon:{tech_IVa:.13},
 badger:{hive_IVa:.10,digger_IVa:.14,rage_IVb:.06},opossum:{undead_IVb:.08},hamster:{titan_I:.06,titan_IVa:.18,reactor_IVa:.06}
};
/* поздняя мутация вырастает на месте ранней: прежняя деталь убирается */
const REPLACED={
 capy:{spring_IVa:['spring_IIa'],garden_IVa:['garden_IIa']},
 owl:{moon_IVa:['moon_IIa'],moon_IVb:['moon_IIb0'],storm_IVa:['storm_IIa','storm_IIIa'],shadow_IVb:[]},
 wolverine:{ice_IVb:['ice_IIIb0']},raccoon:{},badger:{hive_IVa:['hive_IIa'],rage_IVb:['rage_IIa'],digger_IVb:[]},
 opossum:{trick_IVa:['trick_IIa']},hamster:{hoard_IVa:['hoard_IIa'],hoard_I:[]}
};
export function evoSkip(look,key='goose'){
 const L=parse(look),s=new Set();
 if(L.b2b){s.add('shoulder');s.add('collar')}
 if(key!=='goose'){
  if(L.h3b||L.h3a)s.add('sign0');
  for(const [slot,re] of Object.entries(GEAR[key]||{}))if(Object.keys(L).some(m=>re.test(m)))s.add(slot);
  return s;
 }
 if(L.armor_I||L.b2b)s.add('shoulder');
 if(L.armor_IVa||L.hydra_IIIa||L.hydra_IVb||L.b2b)s.add('collar');
 if(L.h3b||L.h3a||L.armor_IIb)s.add('sign0');           /* стальной клюв */
 if(L.armor_IIa||L.dragon_IIIb||L.dragon_IVb)s.add('sign1');   /* лезвия на крыльях */
 if(L.h4a||L.h1a||L.dragon_IIIa||L.dragon_IVb||L.armor_IIb||L.hydra_IVb||L.h2b)s.add('crest');
 return s;
}

/* ---------- материалы ---------- */
let BONE_N=null;
function boneNormal(){                      /* продольные царапины и поры */
 if(BONE_N)return BONE_N;
 const s=128,c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d');
 g.fillStyle='rgb(128,128,255)';g.fillRect(0,0,s,s);
 let seed=17;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 for(let i=0;i<420;i++){
  const x=rnd()*s,y=rnd()*s,l=6+rnd()*30,v=rnd()<.5?90:166;
  g.strokeStyle=`rgba(${v},128,235,.5)`;g.lineWidth=.7+rnd()*1.1;
  g.beginPath();g.moveTo(x,y);g.lineTo(x+(rnd()-.5)*4,y+l);g.stroke();
 }
 for(let i=0;i<90;i++){const x=rnd()*s,y=rnd()*s;g.fillStyle='rgba(110,100,225,.55)';g.fillRect(x,y,1.6,1.6)}
 BONE_N=new THREE.CanvasTexture(c);BONE_N.wrapS=BONE_N.wrapT=THREE.RepeatWrapping;BONE_N.repeat.set(2,1);
 return BONE_N;
}
const MATS={};
const D=THREE.DoubleSide;
const DEF={
 bone:()=>phys({roughness:.5,clearcoat:.12,clearcoatRoughness:.5,normalMap:boneNormal(),ns:.55,side:D}),
 horn:()=>phys({roughness:.42,clearcoat:.3,clearcoatRoughness:.35,normalMap:boneNormal(),ns:.6,side:D}),
 shell:()=>phys({roughness:.42,clearcoat:.35,clearcoatRoughness:.3,normalMap:boneNormal(),ns:.4,side:D}),
 fang:()=>phys({roughness:.22,clearcoat:.6,side:D}),
 quill:()=>std({roughness:.45}),
 rock:()=>std({roughness:.93,flatShading:true}),
 fin:()=>phys({roughness:.5,clearcoat:.25,side:D,vc:.10}),
 membrane:()=>phys({roughness:.5,clearcoat:.15,side:D,vc:.22}),
 plume:()=>std({roughness:.6,side:D,vc:.62}),
 lava:()=>std({roughness:.5,vc:2.4}),
 glow:()=>std({roughness:.4,vc:1.1}),
 glowc:()=>std({roughness:.3,vc:1.8}),
 sac:()=>phys({roughness:.12,clearcoat:1,clearcoatRoughness:.08,transparent:true,opacity:.9,vc:.22}),
 heart:()=>phys({roughness:.35,clearcoat:.6,vc:.9}),
 crystal:()=>phys({roughness:.08,clearcoat:1,flatShading:true,transparent:true,opacity:.93,vc:.42}),
 eye:()=>phys({roughness:.06,clearcoat:1,clearcoatRoughness:.03,vc:.18}),
 metal:()=>phys({roughness:.34,clearcoat:.35,clearcoatRoughness:.3,metalness:.72,side:D}),gold:()=>phys({roughness:.24,metalness:.8,clearcoat:.4,vc:.12,side:D}),
 paint:()=>phys({roughness:.42,clearcoat:.35,metalness:.25,side:D}),cloth:()=>std({roughness:.95,side:D}),bark:()=>std({roughness:.95}),
 honey:()=>phys({roughness:.06,clearcoat:1,transparent:true,opacity:.92,vc:.45,side:D}),amber:()=>phys({roughness:.08,clearcoat:1,vc:.75}),wax:()=>phys({roughness:.5,clearcoat:.2,side:D,vc:.10}),
 fuzz:()=>std({roughness:1}),wing:()=>phys({roughness:.12,clearcoat:.8,transparent:true,opacity:.42,side:D,depthWrite:false,vc:.12}),
 water:()=>phys({roughness:.05,clearcoat:1,transparent:true,opacity:.78,side:D,vc:.18}),ice:()=>phys({roughness:.06,clearcoat:1,flatShading:true,transparent:true,opacity:.84,vc:.16,side:D}),
 snow:()=>std({roughness:.9,flatShading:true,vc:.10}),ghost:()=>std({roughness:.6,transparent:true,opacity:.55,vc:.8,side:D,depthWrite:false}),
 moon:()=>std({roughness:.8,vc:1.0,side:D}),fruit:()=>phys({roughness:.42,clearcoat:.4,vc:.12}),leafg:()=>std({roughness:.7,side:D,vc:.55}),petal:()=>std({roughness:.6,side:D,vc:.30}),
 feath:()=>std({roughness:.72,side:D}),halo:()=>{const m=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:D,fog:false});m.userData={shared:true,evo:1,vc:0};return m},
 bolt:()=>std({roughness:.4,vc:2.6}),glass:()=>phys({roughness:.03,clearcoat:1,transparent:true,opacity:.30,side:D,depthWrite:false}),dark:()=>std({roughness:.9,side:D}),
 lid:()=>phys({roughness:.6,side:D}),lidc:()=>phys({roughness:.6}),
 fur:()=>std({roughness:1,side:D}),leaf:()=>std({roughness:.85,side:D}),
 vine:()=>std({roughness:.8}),reed:()=>std({roughness:1}),
 flesh:()=>phys({roughness:.38,clearcoat:.55,clearcoatRoughness:.25}),
 vein:()=>phys({roughness:.4,clearcoat:.4}),gum:()=>phys({roughness:.3,clearcoat:.7}),
 tongue:()=>phys({roughness:.25,clearcoat:.8}),wart:()=>phys({roughness:.4,clearcoat:.45}),
 headeye:()=>phys({roughness:.12,clearcoat:1,plain:0x050506})
};
function std(o){return make(THREE.MeshStandardMaterial,o)}
function phys(o){return make(THREE.MeshPhysicalMaterial,o)}
function make(M,{vc=0,ns=0,plain=null,...o}){
 const m=new M({vertexColors:plain==null,...o});
 if(plain!=null)m.color.set(plain);
 if(ns)m.normalScale.set(ns,ns);
 m.userData={shared:true,evo:1,vc};
 return m;
}
const evoMat=n=>MATS[n]||(MATS[n]=(DEF[n]||DEF.bone)());

/* ---------- размер детали с уровнем: тянем вершины к точке роста ---------- */
const SIZE=[0,.68,.8,.9,1];
function stageGeo(e,stage){
 if(stage>=4)return e.geo;
 const c=e.cache||(e.cache={});if(c[stage])return c[stage];
 const g=e.geo.clone(),P=g.attributes.position,B=e.geo.attributes._base,k=SIZE[stage];
 const pos=new Float32Array(P.count*3);
 for(let i=0;i<P.count;i++){
  const bx=B.getX(i)*4,by=B.getY(i)*4,bz=B.getZ(i)*4;       /* в файле точка роста сжата: доля от 4 единиц */
  pos[i*3]=bx+(P.getX(i)-bx)*k;pos[i*3+1]=by+(P.getY(i)-by)*k;pos[i*3+2]=bz+(P.getZ(i)-bz)*k;
 }
 g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.deleteAttribute('_base');
 return c[stage]=g;
}

/* ---------- спрайты: огонь, дым, свечение ---------- */
const TEX={};
function tex(kind){
 if(TEX[kind])return TEX[kind];
 const s=64,c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d');
 const rad=(x,y,r,st)=>{const q=g.createRadialGradient(x,y,0,x,y,r);st.forEach(([a,b])=>q.addColorStop(a,b));return q};
 if(kind==='flame'){
  for(const [r,y,a] of [[25,40,.55],[17,42,.8],[9,46,1]]){
   g.save();g.translate(32,y);g.scale(.62,1.25);g.fillStyle=rad(0,0,r,[[0,`rgba(255,255,255,${a})`],[.45,`rgba(255,255,255,${a*.55})`],[1,'rgba(255,255,255,0)']]);g.beginPath();g.arc(0,0,r,0,7);g.fill();g.restore();
  }
 }else{g.fillStyle=rad(32,32,31,kind==='smoke'?[[0,'rgba(255,255,255,.55)'],[.5,'rgba(255,255,255,.25)'],[1,'rgba(255,255,255,0)']]:[[0,'rgba(255,255,255,1)'],[.22,'rgba(255,255,255,.5)'],[1,'rgba(255,255,255,0)']]);g.fillRect(0,0,s,s)}
 return TEX[kind]=new THREE.CanvasTexture(c);
}
function sprite(rig,parent,kind,color,add=true){
 const m=new THREE.SpriteMaterial({map:tex(kind),color,transparent:true,opacity:0,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending});
 const s=new THREE.Sprite(m);s.renderOrder=2;parent.add(s);rig.evo.sprites.push(s);
 return s;
}
/* облачко частиц, которое живёт у точки at: каждая частица — функция от своей фазы 0..1 */
function emitter(rig,parent,at,n,kind,color,add,fn,speed=1){
 const g=new THREE.Group();g.position.copy(at);parent.add(g);
 const list=Array.from({length:n},(_,i)=>({s:sprite(rig,g,kind,color,add),o:i/n,r:(i*.618)%1,q:(i*.387)%1}));
 rig.evo.fx.push((t,st)=>{for(const p of list){const k=(p.o+t*speed*(.8+p.r*.4))%1;fn(p.s,k,p,t,st)}});
 return g;
}
const flameFn=(size,rise,spread=.05)=>(s,k,p,t,st)=>{
 const pw=1+.5*st.power;
 s.position.set((p.r-.5)*spread+Math.sin(t*9+p.o*20)*.012,k*rise*pw,(p.q-.5)*spread);
 const z=size*(1-k*.62)*(.85+.25*Math.sin(t*17+p.r*30))*pw;s.scale.set(z,z*1.35,1);
 s.material.opacity=.85*Math.sin(Math.min(1,k*3+.12)*Math.PI/2)*(1-k)*st.a;
};

/* ---------- посадка деталей ---------- */
const V=a=>new THREE.Vector3(...a),_v=new THREE.Vector3(),_q=new THREE.Quaternion();
const OWN_WING=/^(dragon_IIa|armor_IIa|storm_IIa|storm_IVa|hive_IVb)$/,OWN_TAIL=/^(dragon_IIb|hive_IIb|undead_IIa|trick_IIb|plague_IIb|titan_IIb|reactor_IIb|garden_IIb|moon_IIb0?)$/;
const BACK_ON_SHELL=/^(b2a|b3a|b3b|b4a|b4b)$/;
export function attachEvo(rig,key){
 const kit=KIT[key];if(!kit)return;
 const L=parse(rig.look),E=rig.evo={L,fx:[],sprites:[],heads:[],wings:[],pre:[],pulse:0,geo:[]};
 let skin=null;rig.scene.traverse(o=>{if(o.isSkinnedMesh&&!skin)skin=o});
 if(!skin){rig.evo=null;return}
 const bone={root:rig.scene},inv={root:new THREE.Matrix4()};
 skin.skeleton.bones.forEach((b,i)=>{bone[b.name]=b;inv[b.name]=skin.skeleton.boneInverses[i]});
 E.key=key;E.tags={};
 E.bone=bone;E.inv=inv;
 /* держатель на кости: внутри него координаты те же, что у гуся в позе покоя */
 const holders={};
 const hold=n=>{if(holders[n])return holders[n];const g=new THREE.Group();inv[n].decompose(g.position,g.quaternion,g.scale);bone[n].add(g);return holders[n]=g};
 const want=new Set(Object.keys(L).map(id=>L.b1b&&BACK_ON_SHELL.test(id)?id+'_s':id));
 for(const m in REPLACED[key]||{})if(L[m])for(const x of REPLACED[key][m])want.delete(x);
 if(rig.cut)for(const m of [...want])if(rig.cut.geneWing&&OWN_WING.test(m)||rig.cut.geneTail&&OWN_TAIL.test(m))want.delete(m);   /* пара крыльев и хвост только одни: чужие, если они надеты */
 const stageOf=m=>L[m]||L[m.replace(/_s$/,'')]||4,walks=canWalk(rig);
 for(const e of kit.meshes){
  if(!want.has(e.mut)||rig.cut?.geneTail&&e.bone==='tail'||rig.cut?.geneWing&&/^wing/.test(e.bone))continue;
  /* деталь на лапе идёт за бедром, голенью или стопой: доли записаны в её файле */
  const on=walks&&legPart(e),soft=on&&on.many&&!e.tag,geo=stageGeo(e,stageOf(e.mut)),mt=e.mat==='skin'?skin.material:e.mat==='skinghost'?ghostMat(skin.material):evoMat(e.mat);
  const m=soft?new THREE.SkinnedMesh(geo,mt):new THREE.Mesh(geo,mt);
  m.castShadow=!m.material.transparent&&(m.geometry.index?.count||0)>600;m.receiveShadow=true;m.frustumCulled=false;
  if(soft){skin.parent.add(m);m.bind(skin.skeleton,skin.bindMatrix);continue}
  const h=hold(on?skin.skeleton.bones[on.bone].name:e.bone);
  const pv=kit.meta.piv?.[e.mut+'|'+e.tag];
  if(e.tag&&key!=='goose'){                            /* подвижная часть: своя группа в точке опоры */
   const id=e.mut+'|'+e.tag+'|'+e.bone;let T=E.tags[id];
   if(!T){
    const g=new THREE.Group();T=E.tags[id]={g,tag:e.tag,o:pv||{},base:V(pv?.p||[0,0,0])};
    /* свёрла левой лапы несли точку правой и летали кругом: ось берём у самого сверла */
    if(pv&&/^sp/.test(e.tag)&&pv.ax?.[0]===1){e.geo.computeBoundingBox();e.geo.boundingBox.getCenter(_v);if(Math.abs(_v.z-T.base.z)>.1){T.base.y=_v.y;T.base.z=_v.z}}
    g.position.copy(T.base);h.add(g);
   }
   if(pv){m.position.copy(T.base).negate()}
   T.g.add(m);
  }else if(e.tag==='wL'||e.tag==='wR'){
   const i=e.tag==='wL'?0:1;let w=E.wings[i];
   if(!w){w=E.wings[i]=new THREE.Group();w.position.copy(V(kit.meta.wing[i]));h.add(w)}
   m.position.copy(w.position).negate();w.add(m);
  }else if(e.tag==='hb'||e.mat==='quill'){          /* бьющееся сердце; иглы, встающие дыбом */
   const g=new THREE.Group();e.geo.computeBoundingSphere();
   g.position.copy(e.mat==='quill'?_v.set(-.35,1,0):e.geo.boundingSphere.center);
   m.position.copy(g.position).negate();g.add(m);h.add(g);E[e.mat==='quill'?'quills':'heart']=g;
  }else h.add(m);
  if(rig.cut?.wing&&e.mut==='dragon_IVa'&&e.bone==='body')m.position.y-=.05;   /* шипы садятся на спину, где крыла уже нет */
  if(e.mat==='lidc'){m.visible=false;(E.lids||(E.lids=[])).push({m,ph:e.tag==='e1'?.4:e.tag==='e0'?.13:.75})}
 }
 /* головы гидры */
 const heads=L.hydra_IVa?['hhead1','hhead2']:L.hydra_IIa?['hhead1']:[];
 for(const n of heads){
  const src=kit.heads[n];if(!src)continue;
  const g=skeletonClone(src),h=hold('body'),bs=[];
  g.traverse(o=>{
   if(o.isBone)bs.push(o);
   if(!o.isMesh)return;
   o.frustumCulled=false;o.castShadow=o.receiveShadow=true;
   if(o.name.endsWith('goose')){o.material=skin.material;o.userData.T=new THREE.Matrix4().set(...JSON.parse(src.userData.T).flat())}
   else o.material=evoMat('headeye');
  });
  h.add(g);bs.sort((a,b)=>a.name<b.name?-1:1);
  E.heads.push({bs,rest:bs.map(b=>b.quaternion.clone()),ph:n==='hhead1'?0:2.1});
 }
 /* шея-змея длиннее на треть и извивается */
 if(L.hydra_IIb)for(const [n,ph] of [['neck1',0],['neck2',1.4],['head',2.6]])if(bone[n])E.pre.push({b:bone[n],q:bone[n].quaternion.clone(),p:bone[n].position.clone(),k:n==='neck1'?1:1.36,ph});
 if(key!=='goose'){
  let up=L.b2b?.05*SIZE[L.b2b]:0;for(const m in L)up+=BULK[key]?.[m]||0;
  if(up)rig.scene.scale.multiplyScalar(1+up);
  if(L.shadow_IIIa&&key==='owl')E.lift=.10;
  effectsAll(rig,kit.meta,hold,want,stageOf);
  return;
 }
 /* размер тела */
 const up=(L.dragon_IVa?.12:0)+(L.armor_IVa?.13:0)+(L.b2b?.06*SIZE[L.b2b]:0)+(L.hydra_IVa?.05:0);
 if(up)rig.scene.scale.multiplyScalar(1+up);
 effects(rig,kit.meta,hold);
}
function ghostMat(src){           /* полупрозрачный двойник в цветах самого героя */
 const m=src.clone();m.transparent=true;m.opacity=.40;m.depthWrite=false;m.color.set('#a9d8ff');m.emissive=new THREE.Color('#16323f');m.name='ghostcopy';
 m.userData={shared:false,evo:1,vc:0};return m;
}
/* эффекты остальных героев описаны в самом файле деталей: вид, кость, точка, цвет */
function effectsAll(rig,meta,hold,want,stageOf){
 const E=rig.evo;
 for(const f of meta.fx||[]){
  if(!want.has(f.m)||rig.cut?.geneTail&&f.b==='tail')continue;
  const B=hold(f.b),sz=/^[hb]\d/.test(f.m)?SIZE[stageOf(f.m)]:1,i=f.i||0,P=V(f.p);
  if(f.t==='glow'){const s=sprite(rig,B,'glow',f.c);s.position.copy(P);s.scale.setScalar(f.s*sz);E.fx.push((t,st)=>{s.material.opacity=((f.a||.2)+(f.w||0)*Math.sin(t*(f.f||2)+P.z*5+P.x*3)+(f.pw||.2)*st.power+(f.bar||0)*st.bar+(f.hurt||0)*(1-rig.hp))*st.a})}
  else if(f.t==='heart'){const s=sprite(rig,B,'glow',f.c||'#ff4a35');s.position.copy(P);s.scale.setScalar(f.s);E.heartGlow=s}
  else if(f.t==='flame')emitter(rig,B,P,f.n||6,'flame',f.c||'#ff7a22',true,flameFn(f.s,f.h,f.sp||.05),1.4);
  else if(f.t==='puff'){const d=f.d,k0=f.sz||1;emitter(rig,B,P,f.n||3,'smoke',f.c||'#e8f1f2',false,(s,k,o,t,st)=>{
    const w=Math.max(st.dash,f.on?f.on*(f.adr?.25+.75*st.adr:.55+.25*Math.sin(t*1.3+i)):Math.sin(t*1.7+i*1.9)>.86?.5:0),l=(.18+.42*w)*k0;
    s.position.set(d[0]*k*l*1.4,d[1]*k*l,d[2]*k*l);s.scale.setScalar((.07+.30*k*(.5+w))*k0);s.material.opacity=.6*w*(1-k)*st.a},1.3)}
  else if(f.t==='volcano'){const k0=f.s||1,c0=f.c||'#ff7a22';
   emitter(rig,B,P,5,'smoke','#5b5552',false,(s,k,o,t,st)=>{s.position.set(-.35*k*k+Math.sin(t+o.o*9)*.03,.10+k*.62,(o.r-.5)*.10*k).multiplyScalar(k0);s.scale.setScalar((.12+.42*k)*k0);s.material.opacity=.40*Math.sin(Math.min(1,k*1.1)*Math.PI)*st.a},.35);
   emitter(rig,B,P,8,'glow',c0,true,(s,k,o,t,st)=>{const a=o.o*6.28+o.r*3;s.position.set(Math.cos(a)*.26*k,(1.35*k-1.7*k*k)*(.35+.25*o.q),Math.sin(a)*.26*k).multiplyScalar(k0);s.scale.setScalar(.05*(1-k*.4)*k0);s.material.opacity=(1-k)*st.a*(o.r>.3||st.power?1:.2)},.8);
   const s=sprite(rig,B,'glow',c0);s.position.copy(P);s.scale.setScalar(.42*k0);E.fx.push((t,st)=>{s.material.opacity=(.5+.14*Math.sin(t*5)+.2*st.power)*st.a})}
  else if(f.t==='drip')emitter(rig,B,P,2,'glow',f.c||'#8dff4a',true,(p,k,o,t,st)=>{const q=Math.max(0,(k-.45)/.55);p.position.set(0,-q*q*(f.h||.5),0);p.scale.setScalar((.035+.03*Math.min(1,k*2.2)*(1-q*.5))*(f.s||1));p.material.opacity=(k<.45?k*2:1-q)*st.a},.5+.13*((P.x*7.3+9)%1));
  else if(f.t==='motes'){const r=f.r||.6,H=f.h||.6;emitter(rig,B,P,f.n||8,'glow',f.c||'#ffffff',true,(p,k,o,t,st)=>{const a=o.o*6.28+t*.25,q=r*(.45+.55*o.r);p.position.set(Math.cos(a)*q,H*k,Math.sin(a)*q*.8);p.scale.setScalar(f.s||.05);p.material.opacity=.8*Math.sin(k*Math.PI)*st.a},f.sp||.2)}
  else if(f.t==='mist')emitter(rig,B,P,f.n||8,'smoke',f.c||'#9fb4b8',false,(p,k,o,t,st)=>{const a=o.o*6.28+t*.18,r=f.r||.8;p.position.set(Math.cos(a)*r*(.45+.55*o.r),.03+(f.h||.16)*k,Math.sin(a)*r*.8*(.45+.55*o.q));const z=(f.s||.75)*(1+.6*k);p.scale.set(z,z*.45,1);p.material.opacity=(f.a||.4)*Math.sin(k*Math.PI)*st.a*(1+st.power*.6)},f.sp||.22);
  else if(f.t==='spark')emitter(rig,B,P,f.n||4,'glow',f.c||'#8fdcff',true,(p,k,o,t,st)=>{const a=o.r*6.28+Math.floor(t*1.3+o.o*4)*2.4,q=(f.r||.2)*k;p.position.set(Math.cos(a)*q,Math.sin(a*1.7)*q-.10*k*k,Math.sin(a)*q);p.scale.setScalar((f.s||.045)*(1-k*.5));p.material.opacity=(1-k)*st.a*(Math.sin(t*(f.f||3)+o.o*9+i)>.2||st.power?1:.05)},1.6);
 }
}
/* движение частей: s качается, sp крутится, orb летает вокруг, fl мигает разрядом, hb бьётся, wL/wR машет, bz дрожит */
/* взмах от повадок: у раскрытых крыльев меньше ход вниз, чтобы они не уходили в бок */
const beatOf=rig=>Math.max(-.35,Math.min(.95,(rig.mv?.flap||0)*.8));
const AX={x:[1,0,0],y:[0,1,0],z:[0,0,1]};
function moveTags(rig,E,t,st,act,hit){
 for(const id in E.tags){
  const T=E.tags[id],g=T.g,o=T.o,sp=o.sp||1,ph=o.ph||0;
  switch(T.tag.replace(/\d+$/,'')){
   case 'sw':g.rotation.set(Math.sin(t*1.7*sp+ph)*.10*(o.k||1),Math.sin(t*1.3*sp+ph)*.20*(o.k||1)-act*.45*(o.k||1),Math.sin(t*1.1*sp+ph)*.07*(o.k||1)+act*.30*(o.hit||0));break;
   case 'sp':g.quaternion.setFromAxisAngle(_ax.set(...(AX[o.ax]||o.ax||AX.y)),t*sp*(1+2*st.power)+ph);break;
   case 'orb':g.rotation.y=t*sp+ph;g.position.y=T.base.y+Math.sin(t*2.1+ph*3)*.05;break;
   case 'fl':{const k=Math.sin(t*23+ph*7)+Math.sin(t*37+ph*3)*.8;g.visible=k>(st.power?-.9:.15)&&st.a>0;g.scale.set(1,1+.06*Math.sin(t*61+ph),1);break}
   case 'hb':{const b=Math.pow(Math.max(0,Math.sin(t*(4.4+(rig.hp<.35?4:0)))),6);g.scale.setScalar(1+.20*b);if(E.heartGlow)E.heartGlow.material.opacity=(.18+.42*b)*st.a;break}
   case 'wL':case 'wR':{const k=T.tag[1]==='R'?-1:1,f=Math.sin(t*(o.f||1.9)+ph)*(o.k||.10)+E.pow*.4*Math.sin(t*13)-hit*.25+beatOf(rig);g.rotation.set(k*(-.05-f),k*(.10+(rig.mv?.sweep||0)*.6),0);break}
   case 'bz':g.rotation.set(Math.sin(t*61+ph)*(o.k||.35),0,0);break;
   case 'hv':g.position.y=T.base.y+Math.sin(t*1.5+ph)*.04;g.rotation.y=Math.sin(t*.7+ph)*.10;break;
   case 'bb':{                                       /* диск за спиной поворачивается лицом к зрителю */
    let a=-Math.PI/2-rig.root.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));
    g.rotation.y=a*(o.k||.8);g.position.y=T.base.y+Math.sin(t*1.1+ph)*.03;break}
   case 'pu':g.scale.setScalar(1+.05*Math.sin(t*3+ph)+.10*st.power);break;
   case 'jw':g.rotation.z=(o.k||-.5)*(.18+.12*Math.sin(t*2.3)+.9*Math.max(act,E.pulse));break;
  }
 }
}
function effects(rig,meta,hold){
 const E=rig.evo,L=E.L,sh=!!L.b1b;
 const fire='#ff7a22',gold='#ffb53a';
 if(L.dragon_IIb&&!rig.cut?.geneTail)emitter(rig,hold('tail'),V(meta.flameTail),7,'flame',fire,true,flameFn(.34,.34),1.5);
 if(L.dragon_I){                                     /* жар в горле и искры из клюва */
  const s=sprite(rig,hold('neck1'),'glow',fire);s.position.set(.70,1.36,0);s.scale.set(.6,.75,1);
  E.fx.push((t,st)=>{s.material.opacity=(.20+.08*Math.sin(t*2.6)+.35*st.power)*st.a});
  emitter(rig,hold('head'),V([1.04,1.92,0]),L.dragon_IVa?12:4,'glow',gold,true,(p,k,o,t,st)=>{
   const far=.35+.9*st.power+(L.dragon_IVa?.25:0);
   p.position.set(k*far,(o.r-.35)*.28*k-.10*k*k,(o.q-.5)*.3*k);p.scale.setScalar(.035+.035*o.r+.06*st.power);
   p.material.opacity=(1-k)*st.a*(L.dragon_IVa||Math.sin(t*.9)>.55||st.power?1:0);
  },.9);
 }
 if(L.dragon_IVb){
  for(const [x,y,z,b,sz] of [[-.45,1.02,.22,'body',.30],[-.45,1.02,-.22,'body',.30],[-1.35,1.12,0,'tail',.38],[.42,2.28,0,'head',.26]])
   emitter(rig,hold(b),V([x,y,z]),5,'flame',gold,true,flameFn(sz,.32,.22),1.1);
  const s=sprite(rig,hold('body'),'glow','#ff9a2a');s.position.set(0,1.1,0);s.scale.set(2.9,2.4,1);
  E.fx.push((t,st)=>{s.material.opacity=(.16+.04*Math.sin(t*2)+.25*st.power)*st.a});
 }
 if(L.hydra_IIIa){
  for(const [x,y,b,sz] of [[.70,1.62,'neck2',.42],[.74,1.45,'neck1',.42]]){const s=sprite(rig,hold(b),'glow','#7dff3a');s.position.set(x,y,0);s.scale.setScalar(sz);E.fx.push((t,st)=>{s.material.opacity=(.30+.10*Math.sin(t*3+x*9))*st.a})}
 }
 if(L.hydra_IVb)emitter(rig,rig.root,V([0,.10,0]),9,'smoke','#5fae3c',false,(p,k,o,t,st)=>{
  const a=o.o*6.28+t*.18;p.position.set(Math.cos(a)*(.35+.45*o.r),.03+.16*k,Math.sin(a)*(.35+.45*o.r));p.scale.set(.75+.5*k,.32+.2*k,1);
  p.material.opacity=.42*Math.sin(k*Math.PI)*st.a*(1+st.power);
 },.22);
 if(L.h1b)meta.antennae.forEach((a,i)=>{const s=sprite(rig,hold('head'),'glow','#7dffcf');s.position.set(...a);s.scale.setScalar(.26);E.fx.push((t,st)=>{s.material.opacity=(.45+.35*Math.sin(t*3.4+i*1.6))*st.a});s.userData.grow=i});
 if(L.h3a)meta.drip.forEach((a,i)=>emitter(rig,hold('head'),V(a),2,'glow','#8dff4a',true,(p,k,o,t,st)=>{const f=Math.max(0,(k-.45)/.55);p.position.set(0,-f*f*.55,0);p.scale.setScalar(.035+.03*Math.min(1,k*2.2)*(1-f*.5));p.material.opacity=(k<.45?k*2:1-f)*st.a},.55+.1*i));
 if(L.h2a){const s=sprite(rig,hold('head'),'glow','#ffb13a');s.position.set(.80,2.19,0);s.scale.setScalar(.30);E.fx.push((t,st)=>{s.material.opacity=(.22+.10*Math.sin(t*1.9)+.3*st.power)*st.a})}
 if(L.b3a){const s=sprite(rig,hold('body'),'glow','#58d8ff');s.position.set(.03,sh?1.5:1.42,0);s.scale.setScalar(.85*SIZE[L.b3a]);E.fx.push((t,st)=>{s.material.opacity=(.22+.07*Math.sin(t*1.6)+.25*st.bar)*st.a})}
 if(L.b3b){const s=sprite(rig,hold('body'),'glow','#ff4a35');s.position.set(.05,sh?1.42:1.36,0);s.scale.setScalar(.55);E.heartGlow=s}
 if(L.b4a)(sh?meta.ventsS:meta.vents).forEach(([p,d],i)=>emitter(rig,hold('body'),V(p),3,'smoke','#e8f1f2',false,(s,k,o,t,st)=>{
  const w=Math.max(st.dash,(Math.sin(t*1.7+i*1.9)>.86?.5:0)),L_=.18+.42*w;
  s.position.set(d[0]*k*L_*1.4,d[1]*k*L_,d[2]*k*L_);s.scale.setScalar(.07+.30*k*(.5+w));s.material.opacity=.6*w*(1-k)*st.a;
 },1.6));
 if(L.b4b){
  const c=V(sh?meta.craterS:meta.crater),B=hold('body');
  emitter(rig,B,c,5,'smoke','#5b5552',false,(s,k,o,t,st)=>{s.position.set(-.35*k*k+Math.sin(t+o.o*9)*.03,.10+k*.62,(o.r-.5)*.10*k);s.scale.setScalar(.12+.42*k);s.material.opacity=.40*Math.sin(Math.min(1,k*1.1)*Math.PI)*st.a},.35);
  emitter(rig,B,c,8,'glow',fire,true,(s,k,o,t,st)=>{const a=o.o*6.28+o.r*3;s.position.set(Math.cos(a)*.26*k,(1.35*k-1.7*k*k)*(.35+.25*o.q),Math.sin(a)*.26*k);s.scale.setScalar(.05*(1-k*.4));s.material.opacity=(1-k)*st.a*(o.r>.3||st.power?1:.2)},.8);
  const s=sprite(rig,B,'glow',fire);s.position.copy(c);s.scale.setScalar(.42);E.fx.push((t,st)=>{s.material.opacity=(.5+.14*Math.sin(t*5)+.2*st.power)*st.a});
 }
}

/* ---------- цвет тела ----------
   Для каждой вершины считаем множитель цвета и силу свечения по её месту на гусе в позе покоя
   (x вперёд, y вверх, z вбок; размеры в единицах модели). */
const sm=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const neckX=y=>.44+.10*sm(y,1.3,1.9);
function tintAt(L,x,y,z,o){
 let r=1,g=1,b=1,e=0;
 const mul=(R,G,B,k)=>{r*=1+(R-1)*k;g*=1+(G-1)*k;b*=1+(B-1)*k};
 const beak=sm(x,.80,.88)*sm(y,1.84,1.90),leg=1-sm(y,.40,.50),front=sm(x-neckX(y),-.05,.10);
 const nz=Math.sin(x*21+Math.sin(y*17)*1.6)*Math.sin(y*19+z*23),nz2=Math.sin(x*47+z*31)*Math.sin(y*43-z*37);
 if(L.dragon_I){
  const thr=sm(y,.92,1.22)*(1-sm(y,1.62,1.90))*front*(1-beak);
  mul(1,.42,.14,thr*.85);e=Math.max(e,thr*.60);
  mul(.16,.08,.07,beak*sm(x,.84,1.0));
 }
 if(L.dragon_IIIb){const k=sm(y,.55,.75)*(1-sm(y,1.25,1.42))*(1-beak);const kk=k*Math.max(sm(x,.12,.4),sm(y,.93,1.05));mul(.42,.13,.05,kk*.9);e=Math.max(e,kk*(.36+.18*nz))}
 if(L.dragon_IVa){const bk=Math.max((1-front)*sm(y,1.15,1.3),sm(-x,.05,.75)*sm(y,.62,.78));mul(.30,.10,.07,bk*.92);mul(.34,.16,.12,leg*.8)}
 if(L.dragon_IVb){
  const back=sm(-x,-.25,.75),t=sm(y,.5,1.1);
  mul(1,.62,.16,.95*(1-beak));mul(1,.36,.14,back*.95);mul(.80,.25,.14,sm(-x,.25,.85)*.9);
  mul(1,.52,.18,sm(y,1.95,2.15)*(1-beak)*.8);e=Math.max(e,(.10+.22*back*t+.10*Math.max(0,nz))*(1-leg));
 }
 if(L.armor_I){const k=sm(x,-.35,.1)*sm(y,.5,.62)*(1-sm(y,1.26,1.40));mul(.50,.38,.26,k*.9)}
 if(L.armor_IIa){const k=sm(-x,-.2,.1)*sm(y,.62,.75)*sm(Math.abs(z),.12,.25);mul(.62,.52,.40,k*.8)}
 if(L.armor_IIIa||L.armor_IVa||L.armor_IVb)mul(.86,.82,.76,(1-beak)*(1-leg)*.8);
 if(L.armor_IIIb)mul(.40,.42,.44,leg);
 if(L.armor_IVb){mul(.62,.52,.42,sm(x,.3,.6)*sm(y,.55,.65)*(1-sm(y,1.2,1.3)))}
 if(L.hydra_I){const k=sm(y,1.12,1.38)*(1-beak);mul(.38,.66,.24,sm(nz,.02,.45)*k*.92);mul(.80,1,.70,k*.8)}
 if(L.hydra_IIa||L.hydra_IIb||L.hydra_IVa){mul(.66,.86,.52,(1-beak)*(1-leg)*.85);mul(.34,.56,.22,sm(nz,.15,.6)*(1-beak)*(1-leg)*.8);mul(.50,.62,.22,beak*.75)}
 if(L.hydra_IIb){const rg=.5+.5*Math.sin((y*1.0-x*.25)*46);mul(.30,.50,.20,sm(rg,.55,.8)*sm(y,1.2,1.4)*(1-beak)*.85)}
 if(L.hydra_IIIb){const w=(1-beak)*(1-leg*.4);mul(.34,.52,.20,w*.92);mul(.55,.70,.40,sm(nz2,.1,.7)*w*.7);mul(1.5,1.4,.95,sm(.62-y,0,.14)*sm(y,.40,.5)*.5)}
 if(L.hydra_IIIa){const k=sm(y,1.25,1.42)*(1-sm(y,1.72,1.9))*front;e=Math.max(e,k*.10);mul(.6,1,.4,k*.5)}
 if(L.hydra_IVb){mul(.42,.56,.26,(1-beak)*(1-leg)*.55);mul(.45,.55,.25,leg*.7);mul(.42,.44,.18,beak*.7)}
 if(L.h3b){const k=sm(x,.62,.72)*sm(y,1.88,1.93)*(1-sm(y,2.0,2.05));mul(.55,.12,.10,k*.55)}
 if(L.b2b)mul(.40,.25,.14,sm(y,.50,.7)*(1-sm(y,1.22,1.42))*.9*(1-beak));
 if(L.b4b){const d=Math.hypot(x+.38,z*1.1),k=(1-sm(d,.16,.34))*sm(y,.9,1);mul(.28,.24,.23,k)}
 o[0]=r;o[1]=g;o[2]=b;o[3]=e;
}
const GLOW={fire:'#ff5a14',gold:'#ff8a1e',venom:'#4dff1e'};
const TINTED=new Map(),_o=[1,1,1,0],_d=[0,0,0,0];
const PEN={mul(R,G,B,k){_o[0]*=1+(R-1)*k;_o[1]*=1+(G-1)*k;_o[2]*=1+(B-1)*k},dye(R,G,B,k){if(k<=0)return;k=Math.min(1,k);_d[0]=_d[0]*(1-k)+R*k;_d[1]=_d[1]*(1-k)+G*k;_d[2]=_d[2]*(1-k)+B*k;_d[3]=1-(1-_d[3])*(1-k)},lit(k){if(k>_o[3])_o[3]=k}};
function tinted(geo,mat,look,L,key,hero){
 const k=geo.uuid+'|'+look+'|'+key;
 if(TINTED.has(k))return TINTED.get(k);
 const g=new THREE.BufferGeometry();
 for(const [n,a] of Object.entries(geo.attributes))g.setAttribute(n,a);
 g.setIndex(geo.index);g.boundingSphere=geo.boundingSphere;g.boundingBox=geo.boundingBox;
 const P=geo.attributes.position,arr=new Uint8Array(P.count*4),fn=TINT[hero],dye=fn?new Uint8Array(P.count*4):null;
 for(let i=0;i<P.count;i++){
  _v.fromBufferAttribute(P,i);if(mat)_v.applyMatrix4(mat);
  if(fn){
   const {x,y,z}=_v;_o[0]=_o[1]=_o[2]=1;_o[3]=0;_d.fill(0);
   fn(L,x,y,z,Math.sin(x*14+Math.sin(y*11+z*5)*1.6)*Math.sin(y*13+z*15+x*3),Math.sin(x*43+z*31)*Math.sin(y*39-z*37+x*11),PEN);
   for(let c=0;c<4;c++)dye[i*4+c]=Math.min(255,Math.max(0,(c<3?Math.sqrt(_d[c]):_d[c])*255));
  }else tintAt(L,_v.x,_v.y,_v.z,_o);
  for(let c=0;c<3;c++)arr[i*4+c]=Math.min(255,Math.max(0,_o[c]*170));     /* запас до ×1.5 */
  arr[i*4+3]=Math.min(255,Math.max(0,_o[3]*255));
 }
 g.setAttribute('aTint',new THREE.BufferAttribute(arr,4,true));
 if(dye)g.setAttribute('aDye',new THREE.BufferAttribute(dye,4,true));
 TINTED.set(k,g);return g;
}
/* вызывается после того, как у модели появились свои копии материалов */
export function evoTint(rig){
 const L=rig.evo.L,look=Object.keys(L).filter(k=>/_/.test(k)||/^(h3b|b2b|b4b)$/.test(k)).join(),done=new Set();
 const key=rig.evo.key,path=Object.keys(L).find(k=>/_/.test(k))?.split('_')[0];
 const glow=key!=='goose'?GLOWS[key]?.[path]||GLOW.fire:L.dragon_IVb?GLOW.gold:L.hydra_I?GLOW.venom:GLOW.fire;
 rig.scene.updateMatrixWorld(true);
 const inv=new THREE.Matrix4();
 rig.scene.traverse(o=>{
  if(!o.isMesh)return;
  const m=o.material;
  if(m.userData.vc&&!done.has(m)){done.add(m);selfLit(m,m.userData.vc)}
  if(!/_(meshy|trellis|rodin)$/.test(m.name)||!look)return;
  let M=null;
  if(o.userData.T)M=inv.copy(CONV).multiply(o.userData.T).multiply(CONV_I).invert();
  else if(!o.isSkinnedMesh)M=inv.copy(rig.scene.matrixWorld).invert().multiply(o.matrixWorld);
  o.geometry=tinted(o.geometry,M,look,L,o.name,key==='goose'?'':key);
  if(!done.has(m)){done.add(m);const u=bodyTint(m,glow,key==='goose'?0:MEAN[key]||.15);if(L.blood_IIIb||L.flesh_IIIb){u.base=u.value.clone();(rig.evo.hurt||(rig.evo.hurt=[])).push(u)}if(L.shadow_IVa&&key==='owl'){m.transparent=true;m.opacity=.42;m.side=THREE.FrontSide}}
 });
}
/* матрицы голов посчитаны в осях Blender (z вверх) */
const CONV=new THREE.Matrix4().set(1,0,0,0, 0,0,1,0, 0,-1,0,0, 0,0,0,1),CONV_I=CONV.clone().invert();
function bodyTint(m,color,mean){
 const c={value:new THREE.Color(color)};m.userData.glow=c;return tintProgram(m,c,mean);
}
function tintProgram(m,c,mean){
 m.onBeforeCompile=sh=>{
  sh.uniforms.uEvoGlow=c;
  sh.vertexShader='attribute vec4 aTint;varying vec4 vTint;\n'+(mean?'attribute vec4 aDye;varying vec4 vDye;\n':'')+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vTint=vec4(aTint.rgb*1.5,aTint.a);'+(mean?'vDye=vec4(aDye.rgb*aDye.rgb,aDye.a);':''));
  const dye=mean?`\n { float lu=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=diffuseColor.rgb*(1.-vDye.a)+vDye.rgb*clamp(.35+.65*lu/${mean.toFixed(3)},.35,1.7); }`:'';
  sh.fragmentShader='varying vec4 vTint;uniform vec3 uEvoGlow;\n'+(mean?'varying vec4 vDye;\n':'')+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>'+dye+'\n diffuseColor.rgb*=vTint.rgb;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=uEvoGlow*vTint.a;');
 };
 m.customProgramCacheKey=()=>'evo-body'+mean;m.needsUpdate=true;return c;
}
function selfLit(m,k){
 m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor.rgb*${k.toFixed(2)};`)};
 m.customProgramCacheKey=()=>'evo-lit'+k;m.needsUpdate=true;
}

/* ---------- движение ---------- */
/* до шага анимации возвращаем костям их собственные повороты */
export function evoPre(rig){for(const p of rig.evo.pre)if(p.last){p.b.quaternion.copy(p.last);p.b.position.copy(p.lastP)}}
const _ax=new THREE.Vector3(),_m=new THREE.Matrix4();
function turn(b,inv,ax,a){                 /* повернуть кость вокруг оси мира в позе покоя */
 _ax.set(...ax).transformDirection(inv);b.quaternion.multiply(_q.setFromAxisAngle(_ax,a));
}
export function evoFrame(rig,t,dt,s){
 const E=rig.evo,act=Math.sin(Math.min(1,Math.abs(s.action||0))*Math.PI),hit=s.hit||0;
 E.pulse=Math.max(0,E.pulse-dt*2.6);if(s.echo)E.pulse=1;
 E.pow=Math.max(0,(E.pow||0)-dt*.9);if(s.ultFx)E.pow=1;
 const st={a:s.dead?0:1,power:Math.max(E.pow,s.wind?s.wind*.6:0),dash:Math.max(act,E.pow),bar:s.bar?1:0,adr:Math.min(1,(s.adr??40)/100)};
 for(const f of E.fx)f(t,st);
 if(E.key!=='goose'){
  moveTags(rig,E,t,st,act,hit);
  if(E.lift){if(E.y0==null)E.y0=rig.scene.position.y;rig.scene.position.y=E.y0+(s.dead?0:E.lift+.035*Math.sin(t*1.9))}
  if(E.hurt)for(const c of E.hurt)c.value.copy(c.base).multiplyScalar(.45+1.3*(1-rig.hp)+.3*st.power);
  return;
 }
 E.wings.forEach((w,i)=>{
  const k=i?-1:1,flap=Math.sin(t*1.9)*.10+E.pow*.4*Math.sin(t*13)-hit*.25+beatOf(rig);
  w.rotation.set(k*(-.05-flap),k*(.10+(rig.mv?.sweep||0)*.6),0);
 });
 if(E.quills)E.quills.scale.setScalar(1+.13*Math.max(hit,E.pow*.6));
 if(E.heart){const b=Math.pow(Math.max(0,Math.sin(t*(4.4+(rig.hp<.35?4:0)))),6);E.heart.scale.setScalar(1+.20*b);if(E.heartGlow)E.heartGlow.material.opacity=(.18+.42*b)*st.a}
 for(const l of E.lids||[])l.m.visible=((t*.27+l.ph)%1)<.035;
 for(const p of E.pre){
  (p.last||(p.last=new THREE.Quaternion())).copy(p.b.quaternion);(p.lastP||(p.lastP=new THREE.Vector3())).copy(p.b.position);
  p.b.position.multiplyScalar(p.k);
  const w=1-act*.8;
  turn(p.b,E.inv[p.b.name]?_m.copy(E.inv[p.b.name]):_m.identity(),[0,0,1],Math.sin(t*1.8+p.ph)*.16*w+(p.ph===0?.10:p.ph<2?-.05:-.06));
  turn(p.b,E.inv[p.b.name]?_m:_m.identity(),[1,0,0],Math.sin(t*1.25+p.ph*1.3)*.13*w);
 }
 for(const h of E.heads){
  h.bs.forEach((b,i)=>{
   b.quaternion.copy(h.rest[i]);
   const a=Math.sin(t*(1.3+.2*i)+h.ph+i*.9)*(.07+.03*i),c=Math.sin(t*1.05+h.ph*1.7+i*.7)*.08;
   const peck=Math.max(E.pulse,act*.55)*[.30,.35,.35][i];
   /* у этих костей ось y идёт вдоль шеи: качаем вокруг двух остальных */
   b.quaternion.multiply(_q.setFromAxisAngle(_ax.set(1,0,0),a));
   b.quaternion.multiply(_q.setFromAxisAngle(_ax.set(0,0,1),c));
   if(peck){b.updateWorldMatrix(true,false);const side=_ax.set(0,0,1).transformDirection(_m.copy(rig.scene.matrixWorld)).transformDirection(_m.copy(b.matrixWorld).invert());b.quaternion.multiply(_q.setFromAxisAngle(side,-peck))}
  });
 }
}
export function evoDispose(rig){for(const s of rig.evo.sprites)s.material.dispose()}
export const kitOf=k=>KIT[k];
