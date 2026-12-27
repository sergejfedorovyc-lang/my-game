/* ============================================================
   Чужие гены на 3D-модели.

   Гены приходят в той же строке вида, что и мутации: 'g3c@5' — росомаха, когти, уровень 5.
   Части лежат в models/genes.glb: уши, хвосты, лапы, клюв вырезаны у самих зверей, остальное
   вылеплено (скрипты в ~/kit). Каждая часть приведена к размеру 1 и своей точке роста, поэтому
   одна и та же садится на любого героя: места на теле сняты заранее (geneAnchors.js).
   Шкура красит само тело: рисунок считается по месту на теле, текстуры не меняются.
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';
import { loadGLB } from './glb.js';
import { ANCHORS } from './geneAnchors.js';
import { ASSETS } from './models.js';

export let KIT=null;let WAIT=null;
export const geneReady=()=>!!KIT;
export const geneAsset=()=>WAIT||(WAIT=loadGLB('models/genes.glb').then(g=>{
 KIT={};let map=null;
 g.scene.traverse(o=>{if(!o.isMesh)return;const [id,part,mat]=o.name.split('__');if(o.material.map)map=o.material.map;(KIT[id]||(KIT[id]=[])).push({part,mat,geo:o.geometry})});
 KIT.map=map;ASSETS.rev++;g.parser=null;return true;
}).catch(()=>{WAIT=null;return false}));

const RE=/^g(\d)([hjnectag])@(\d)$/;
export const hasGenes=look=>/(^|,)g\d[hjnectag]@/.test(look||'');
export const onlyEvo=look=>(look||'').split(',').filter(x=>x&&!RE.test(x)).join(',');
export function parseGenes(look){const o={};for(const x of (look||'').split(',')){const m=RE.exec(x);if(m)o[m[2]]={d:+m[1],lv:+m[3]}}return o}

/* ---------- материалы ---------- */
const D=THREE.DoubleSide,MATS={};
const DEF={
 tex:()=>new THREE.MeshStandardMaterial({roughness:.8,map:KIT.map,side:D,envMapIntensity:1.5}),
 fur:()=>new THREE.MeshStandardMaterial({roughness:.95,vertexColors:true,side:D}),
 feather:()=>new THREE.MeshStandardMaterial({roughness:.62,vertexColors:true,side:D}),
 leaf:()=>new THREE.MeshStandardMaterial({roughness:.6,vertexColors:true,side:D}),
 gloss:()=>new THREE.MeshPhysicalMaterial({roughness:.32,clearcoat:.55,clearcoatRoughness:.25,vertexColors:true,side:D}),
 eye:()=>new THREE.MeshPhysicalMaterial({roughness:.06,clearcoat:1,clearcoatRoughness:.03,vertexColors:true}),
 eyelit:()=>lit(new THREE.MeshPhysicalMaterial({roughness:.1,clearcoat:1,clearcoatRoughness:.03,vertexColors:true}),1.5)
};
function lit(m,k){
 m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor.rgb*${k.toFixed(2)};`)};
 m.customProgramCacheKey=()=>'gene-lit';m.userData.lit=k;return m;
}
export const matOf=n=>MATS[n]||(MATS[n]=Object.assign(DEF[n](),{name:'gene_'+n}));

/* ---------- размеры ---------- */
const SIZE=lv=>.74+.065*Math.min(5,lv);                                   /* уровень 5 — почти во всю величину и чуть больше */
const EAR=[.56,.90,1.25,.80,.86,.74,.84,.86];                            /* относительный размер ушей донора */
const TAIL=[.36,.62,.40,.62,.82,.46,.72,.42],TAILH=[1,.95,.85,.95,.85,.85,.80,.72];
const FOOT=[1.55,1.45,1.35,1.12,1.6,1.12,1.5,1.75],WING=[.92,.88,.86,.86,.86,.74,.76,.62];
const BIPED={0:.62,2:.60,4:.58};
const MOUTH=[-.35,-.62,-.75,-.45,-.55,-.62,-.55,-.55];

const _m=new THREE.Matrix4(),_a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3(),_q=new THREE.Quaternion();
const vec=a=>new THREE.Vector3(a[0],a[1],a[2]);
/* поворот части: куда смотрит её «верх» и куда «вперёд» */
function basis(up,fwd){
 _b.copy(up).normalize();_a.copy(fwd).addScaledVector(_b,-_b.dot(fwd));if(_a.lengthSq()<1e-4)_a.set(1,0,0);_a.normalize();_c.crossVectors(_a,_b);
 return new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(_a,_b,_c));
}

export function attachGenes(rig){
 const G=parseGenes(rig.look),A=ANCHORS[rig.id];
 if(!KIT||!A||!Object.keys(G).length)return;
 let skin=null;rig.scene.traverse(o=>{if(o.isSkinnedMesh&&!skin&&o.skeleton)skin=o});
 if(!skin)return;
 const bone={},inv={},bi={};skin.skeleton.bones.forEach((b,i)=>{bone[b.name]=b;inv[b.name]=skin.skeleton.boneInverses[i];bi[b.name]=i});
 const E=rig.gen={G,skin,bone,inv,move:[],pulse:0,hits:0};
 const holders={};
 const hold=n=>{if(!bone[n])n='body';if(holders[n])return holders[n];const g=new THREE.Group();inv[n].decompose(g.position,g.quaternion,g.scale);bone[n].add(g);return holders[n]=g};
 /* посадить часть id (или только её сторону part) */
 const put=(id,part,bn,pos,quat,s,opt={})=>{
  const list=(KIT[id]||[]).filter(e=>!part||e.part===part);if(!list.length)return null;
  const g=new THREE.Group();g.position.copy(pos);g.quaternion.copy(quat);if(typeof s==='number')g.scale.setScalar(s);else g.scale.copy(s);
  for(const e of list){const m=new THREE.Mesh(e.geo,matOf(opt.mat||e.mat));m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;g.add(m)}
  hold(bn).add(g);if(opt.move)E.move.push({g,q:quat.clone(),s:g.scale.clone(),...opt.move});
  return g;
 };
 const yaw=A.j[1],fwd=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),right=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)),UP=new THREE.Vector3(0,1,0);
 for(const [z,{d,lv}] of Object.entries(G)){
  const k=SIZE(lv);
  if(z==='e'){
   if(d!==0)hideEars(rig,A);
   if(d===0){const [p,n,b]=A.e[2];put('e0',null,b,vec(p),basis(vec(n),fwd),A.es*EAR[0]*k)}
   else A.e.slice(0,2).forEach(([p,n,b],i)=>put('e'+d,i?'R':'L',b,vec(p),basis(vec(n),fwd.clone().addScaledVector(right,(i?1:-1)*.25)),A.es*EAR[d]*k,{move:{kind:'ear',i}}));
  }else if(z==='t'){
   const [p,n,b]=A.t,up=d===0||d===2||d===5?.55:d===4?.15:d===6?-.15:.2,back=vec(n);back.y=.42+up;back.normalize().negate();
   put('t'+d,null,b,vec(p),basis(UP,back).multiply(new THREE.Quaternion()),TAIL[d]*TAILH[rig.id]*k*1.15,{move:{kind:'tail',amp:d===6||d===4?.22:.12}}).quaternion.copy(tailQuat(back));
   const mv=E.move[E.move.length-1];mv.q.copy(tailQuat(back));
  }else if(z==='a'){
   if(d===0||d===2)A.w.forEach(([p,n,b],i)=>put('a'+d,i?'R':'L',b,vec(p),new THREE.Quaternion(),WING[rig.id]*(d===2?1.06:1)*k,{move:{kind:'wing',i}}));
   else A.l.forEach(([p,n,b],i)=>{
    const bp=BIPED[rig.id],pos=vec(p);
    if(bp)put('a'+d,i?'R':'L',b,pos,_q.setFromEuler(new THREE.Euler((i?-1:1)*.22,(i?-1:1)*.12,1.0)).clone(),bp*k*1.05,{move:{kind:'arm',i}});
    else put('a'+d,i?'R':'L',b,pos,_q.setFromEuler(new THREE.Euler((i?-1:1)*.20,0,.10)).clone(),pos.y*1.03,{move:{kind:'leg',i}}).scale.multiply(_a.set(.70+.3*k,1,.70+.3*k)),E.move[E.move.length-1].s.copy(hold(b).children[hold(b).children.length-1].scale);
   });
  }else if(z==='c'){
   for(const [p,rx,rz,b] of A.c){const s=rx*FOOT[d]*(.72+.28*k),right_=p[2]>0;put('c'+d,null,bone[b]?b:b.replace('foot','leg'),vec(p),new THREE.Quaternion(),new THREE.Vector3(s,s,right_?s:-s))}
  }else if(z==='j')jaws(put,A,rig.id,d,k,yaw,fwd,right);
  else if(z==='g')eyes(rig,E,hold,A,d,k);
  else if(z==='n')mane(rig,E,A,d,k,bi);
 }
}
/* у хвоста «назад» — это −x части */
function tailQuat(xDir){const x=xDir.clone().normalize(),z=new THREE.Vector3(0,0,1),y=new THREE.Vector3().crossVectors(z,x).normalize();return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))}

function jaws(put,A,id,d,k,yaw,fwd,right){
 const [c,,w,h,L]=A.j,base=vec(c),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw),my=MOUTH[id]*h;
 const at=(x,y,z)=>base.clone().addScaledVector(fwd,x).addScaledVector(right,z).add(_a.set(0,y,0));
 const flip=q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI)),b='head';
 const tooth=(x,y,z,s,up,lean=0)=>put('fang',null,b,at(x,y,z),(up?flip:q).clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),(up?1:-1)*lean*Math.sign(z))),s*k);
 if(d===0){const f=.82+.18*k;if(id===1)put('j0',null,b,at(L*.25,.02,0),q,new THREE.Vector3(.36*f,.46*f,w*4.2*f));else put('j0',null,b,at(.01,0,0),q,new THREE.Vector3(Math.max(L*1.75,.20)*f,Math.min(h*3.3,w*3.6)*f,w*4.4*f))}
 else if(d===1)put('j1',null,b,at(L*(id===0?.82:.90),my,0),q,Math.max(w*.95,.085)*k*1.15);
 else if(d===2)put('j2',null,b,at(L*.45,h*(id===1?.15:.30),0),q,Math.max(w*1.35,.12)*k*1.1);
 else if(d===3){const s=Math.min(.135,Math.max(h*1.15,.10));for(const e of [1,-1]){tooth(L*.72,my+.10*h,e*w*.62,s*1.15,false,.10);tooth(L*.84,my-.12*h,e*w*.42,s*.75,true,.08);tooth(L*.95,my+.08*h,e*w*.26,s*.42,false)}}
 else if(d===4)put('j4',null,b,at(L*.98,h*(id===1?.25:.12),0),q,Math.max(w*.72,.062)*k*1.15);
 else if(d===5){const s=Math.min(.12,Math.max(h*1.05,.095));for(const e of [1,-1]){tooth(L*.80,my-.22*h,e*w*.60,s*1.2,true,.12);tooth(L*.92,my-.18*h,e*w*.30,s*.62,true);tooth(L*.58,my-.18*h,e*w*.80,s*.62,true,.1)}}
 else if(d===6){const s=Math.min(.06,Math.max(h*.42,.045));for(const e of [1,-1])for(let i=0;i<5;i++){const t=i/4;tooth(L*(1-.95*t),my+.08*h,e*w*(.18+.78*Math.sqrt(t)),s*(i===1?1.7:1),false,.08);tooth(L*(.95-.90*t),my-.16*h,e*w*(.12+.80*Math.sqrt(t)),s*(i===1?1.3:.85),true,.08)}}
 else if(d===7)for(const e of [1,-1]){const s=Math.max(w*1.05,.10)*k*1.05;put('j7',e>0?'R':'L',b,at(L*.05,my*.55,e*(w*.75+s*.32)),q,s)}
}

/* ---------- свои уши ----------
   Чужие уши встают на место своих, поэтому свои убираем. У капибары и совы это отдельные детали, у остальных ухо
   слито с телом: его вершины ложатся на гладкую кость черепа (квадрика снята заранее), а цвет берут у меха вокруг. */
const BARE=new Map();
function bare(geo,A,id){
 const key=geo.uuid;if(BARE.has(key))return BARE.get(key);
 const g=new THREE.BufferGeometry();for(const [n,a] of Object.entries(geo.attributes))g.setAttribute(n,a);g.setIndex(geo.index);g.boundingSphere=geo.boundingSphere;g.boundingBox=geo.boundingBox;
 const P=geo.attributes.position,N=geo.attributes.normal,n=P.count,pos=new Float32Array(n*3),nor=new Float32Array(n*3),ear=new Uint8Array(n*4),p=new THREE.Vector3(),q=new THREE.Vector3(),v=new THREE.Vector3();
 for(let i=0;i<n;i++){p.fromBufferAttribute(P,i).toArray(pos,i*3);p.fromBufferAttribute(N,i).toArray(nor,i*3)}
 for(const [b0,n0,x0,k,t0,r,S] of A.o){
  const b=vec(b0),nn=vec(n0),x=vec(x0),y=new THREE.Vector3().crossVectors(nn,x),ax=vec(t0).sub(b),L=ax.lengthSq(),R=r*1.05;
  const H=(u,w)=>k[0]+k[1]*u+k[2]*w+k[3]*u*u+k[4]*u*w+k[5]*w*w;
  for(let i=0;i<n;i++){
   p.fromBufferAttribute(P,i).sub(b);if(p.lengthSq()>.12)continue;
   const c=Math.min(1.15,Math.max(id===2?-1.3:0,p.dot(ax)/L)),D=q.copy(p).addScaledVector(ax,-c).length();if(D>r)continue;
   let u=p.dot(x),w=p.dot(y),h=p.dot(nn);if(h<-.12)continue;const dh=h-H(u,w);if(Math.abs(dh)<.004)continue;
   const m=Math.min(1,(Math.abs(dh)-.004)/.010),ro=Math.hypot(u,w);let U=u,W_=w;if(ro>R){U*=R/ro;W_*=R/ro}
   const h2=H(U,W_)-.002;U=u+(U-u)*m;W_=w+(W_-w)*m;h+=(h2-h)*m;
   v.copy(b).addScaledVector(x,U).addScaledVector(y,W_).addScaledVector(nn,h).toArray(pos,i*3);
   v.copy(nn).addScaledVector(x,-(k[1]+2*k[3]*U+k[4]*W_)).addScaledVector(y,-(k[2]+k[4]*U+2*k[5]*W_)).normalize().toArray(nor,i*3);
   let s=0,cr=0,cg=0,cb=0;for(const [a,e,f,g_,b_] of S){const z=1/((U-a)**2+(W_-e)**2+2e-4)**1.5;s+=z;cr+=f*z;cg+=g_*z;cb+=b_*z}
   const f_=Math.abs(Math.sin(U*190+Math.sin(W_*130)*2)),j=id===2?.35+f_*1.1:.90+.2*f_;ear[i*4]=m*255;ear[i*4+1]=Math.sqrt(Math.min(1,cr/s*j))*255;ear[i*4+2]=Math.sqrt(Math.min(1,cg/s*j))*255;ear[i*4+3]=Math.sqrt(Math.min(1,cb/s*j))*255;   /* вес первым: у сеток без этого поля он 0 */
  }
 }
 g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('aEar',new THREE.BufferAttribute(ear,4,true));
 BARE.set(key,g);return g;
}
function hideEars(rig,A){
 rig.scene.traverse(o=>{if(o.isMesh&&/^(ear|tuft)_[LR]/.test(o.name))o.visible=false;else if(A.o&&o.isSkinnedMesh&&/_body/.test(o.name)&&!o.geometry.attributes.aEar)o.geometry=bare(o.geometry,A,rig.id)});
}

/* ---------- глаза ---------- */
export const EYE=[
 {r:1.35,ring:[[0,'#050505'],[.46,'#050505'],[.50,'#2b1206'],[.62,'#ff8a14'],[1.0,'#ff7a08'],[1.15,'#7a2a04'],[3.2,'#3a1808']]},
 {r:1.30,ring:[[0,'#0a0503'],[.70,'#120805'],[.95,'#3a1c0c'],[1.15,'#1a0c06'],[3.2,'#120805']]},
 {r:1.85,lit:.9,ring:[[0,'#020202'],[.42,'#020202'],[.48,'#ff9d10'],[.95,'#ffc21e'],[1.12,'#a85404'],[3.2,'#1a0e05']]},
 {r:1.35,lit:1.6,ring:[[0,'#1a0000'],[.20,'#2a0000'],[.34,'#ff2a12'],[.9,'#e01205'],[1.15,'#4a0400'],[3.2,'#180200']]},
 {r:1.35,lit:1.1,ring:[[0,'#04140a'],[.30,'#0a2a14'],[.45,'#6dffb0'],[.9,'#2ad47c'],[1.15,'#0a3a20'],[3.2,'#06140c']]},
 {r:1.55,ring:[[0,'#101010'],[.16,'#101010'],[.22,'#cfd2cc'],[.8,'#e9e8df'],[1.2,'#d8cfc0'],[1.5,'#a86a5a'],[3.2,'#7a3a30']]},
 {r:1.45,ring:[[0,'#010101'],[3.2,'#020202']]},
 {r:1.60,ring:[[0,'#060302'],[.9,'#0a0503'],[1.2,'#1c0e06'],[3.2,'#0a0503']]}
];
const EGEO={};
export function eyeGeo(d){
 if(EGEO[d])return EGEO[d];
 const g=new THREE.SphereGeometry(1,22,18).rotateZ(-Math.PI/2),P=g.attributes.position,c=new Float32Array(P.count*3),R=EYE[d].ring,a=new THREE.Color(),b=new THREE.Color();
 /* полюс сферы смотрит вперёд: кольца радужки ложатся ровно */
 for(let i=0;i<P.count;i++){const an=Math.acos(Math.min(1,Math.max(-1,P.getX(i))));let j=0;while(j<R.length-2&&an>R[j+1][0])j++;const t=Math.min(1,Math.max(0,(an-R[j][0])/(R[j+1][0]-R[j][0])));a.set(R[j][1]).lerp(b.set(R[j+1][1]),t);a.toArray(c,i*3)}
 g.setAttribute('color',new THREE.BufferAttribute(c,3));g.deleteAttribute('uv');
 return EGEO[d]=g;
}
const SHINE=new THREE.SphereGeometry(.17,8,6);
function eyes(rig,E,hold,A,d,k){
 const S=EYE[d];E.eyes=[];
 for(const [p,r,n] of A.g){
  const g=new THREE.Group();g.position.copy(vec(p));g.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),vec(n).normalize());g.scale.setScalar(r*S.r*(.86+.14*k));
  const m=new THREE.Mesh(eyeGeo(d),matOf(S.lit?'eyelit':'eye'));m.frustumCulled=false;g.add(m);
  if(!S.lit||d===2){const s=new THREE.Mesh(SHINE,MATS.shine||(MATS.shine=new THREE.MeshBasicMaterial({color:0xffffff})));s.position.set(.90,.40,.18);g.add(s)}
  if(S.lit){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:S.ring[3][1],transparent:true,opacity:.35*S.lit,depthWrite:false,blending:THREE.AdditiveBlending}));s.position.set(1.05,0,0);s.scale.setScalar(4.2);g.add(s);(E.glow||(E.glow=[])).push({m:s.material,o:.32*S.lit})}
  hold('head').add(g);E.eyes.push(g);
 }
 /* свои глаза гуся и капибары прячем: чужие садятся на их место */
 for(const e of rig.eyes)e.visible=false;
}
let GLOW=null;
function glowTex(){
 if(GLOW)return GLOW;const s=64,c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,31);
 q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.25,'rgba(255,255,255,.45)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,s,s);return GLOW=new THREE.CanvasTexture(c);
}

/* ---------- холка и воротник: пучки по шее и спине, гнутся вместе с телом ---------- */
export const MANE=[ /* пучок, цвета, длина, ширина, насколько торчит, полоска на пере */
 {t:'tuftf',c:['#fbf8f1','#efece4','#d9dce0'],l:.20,w:1.25,lift:.35},
 {t:'tuftu',c:['#8a4f26','#a8642f','#5e3418'],l:.22,w:1.25,lift:.30},
 {t:'tuftf',c:['#a8712f','#6b4218','#d0a358','#2a1c12'],l:.21,w:1.1,lift:.45},
 {t:'tuftu',c:['#2c1a12','#3d2619','#1c110c'],l:.24,w:1.05,lift:1.25},
 {t:'tuftu',c:['#8d959a','#e2e5e4','#4b5258'],l:.20,w:1.35,lift:.55},
 {t:'tuftu',c:['#f1efe6','#dcd8cc','#fbf9f2'],l:.24,w:1.4,lift:.25},
 {t:'tuftu',c:['#e6e1d8','#8c8680','#b9b2aa'],l:.30,w:.62,lift:1.1},
 {t:'tuftu',c:['#e8a24c','#c97c2c','#f6cf8e'],l:.15,w:1.5,lift:.75}
];
const MCACHE={};
function mane(rig,E,A,d,k,bi){
 const key=rig.id+'|'+d+'|'+k.toFixed(3);let geo=MCACHE[key];
 if(!geo){
  const S=MANE[d],src=KIT[S.t][0].geo,P=src.attributes.position,C=src.attributes.color,N=P.count,I=src.index,list=A.n,T=list.length;
  const pos=new Float32Array(N*T*3),col=new Uint8Array(N*T*4),si=new Uint8Array(N*T*4),sw=new Float32Array(N*T*4),idx=new Uint16Array(I.count*T);
  const body=Math.pow(A.H,.55)*.92,c=new THREE.Color(),v=new THREE.Vector3(),M=new THREE.Matrix4(),x=new THREE.Vector3(),y=new THREE.Vector3(),z=new THREE.Vector3();
  let sd=7+d*13;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  list.forEach(([p,n,dn,sz,row,wt],t)=>{
   x.set(...n).normalize();y.set(...dn).negate();const lift=S.lift*(row===2?1.15:1)*(.8+.4*rnd());y.addScaledVector(x,-lift).normalize();   /* кончик пучка — вдоль −y */
   z.crossVectors(x,y).normalize();x.crossVectors(y,z).normalize();
   const l=S.l*body*k*sz*1.12;M.makeBasis(x.multiplyScalar(l),y.multiplyScalar(l),z.multiplyScalar(l*S.w)).setPosition(p[0],p[1],p[2]);
   c.set(S.c[Math.floor(rnd()*S.c.length)]).convertLinearToSRGB();const tn=.88+.2*rnd();
   for(let i=0;i<N;i++){const o=t*N+i;v.fromBufferAttribute(P,i).applyMatrix4(M).toArray(pos,o*3);
    const g=C.getX(i)*tn;c.set(S.c[(t*7+d)%S.c.length]);let R=c.r*g,G_=c.g*g,B=c.b*g;
    if(d===2&&P.getY(i)<-.55&&P.getY(i)>-.85){R*=.22;G_*=.2;B*=.2}
    col[o*4]=Math.min(255,R*255);col[o*4+1]=Math.min(255,G_*255);col[o*4+2]=Math.min(255,B*255);col[o*4+3]=255;
    wt.forEach(([b,w],q)=>{si[o*4+q]=bi[b]??0;sw[o*4+q]=w});let s=0;for(let q=0;q<4;q++)s+=sw[o*4+q];for(let q=0;q<4;q++)sw[o*4+q]/=s||1}
   for(let i=0;i<I.count;i++)idx[t*I.count+i]=I.getX(i)+t*N;
  });
  geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,4,true));geo.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));geo.setIndex(new THREE.BufferAttribute(idx,1));geo.computeVertexNormals();MCACHE[key]=geo;
 }
 const m=new THREE.SkinnedMesh(geo,matOf(MANE[d].t==='tuftf'?'feather':'fur'));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.userData.gene=1;
 E.skin.parent.add(m);m.bind(E.skin.skeleton,E.skin.bindMatrix);
}

/* ---------- шкура ----------
   Для каждой вершины тела: сколько чужой шкуры (0..1) и её цвет. Мелкий рисунок своей текстуры остаётся. */
const sm=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const nz=(x,y,z)=>.5+.25*Math.sin(x*2.1+Math.sin(y*2.7+1.3)*1.4+z*.6)+.25*Math.sin(z*2.9-y*1.7+Math.sin(x*3.3+z*1.9)*1.2);
/* средняя яркость своей текстуры: по ней чужой цвет ложится ровно и на белого гуся, и на чёрного медоеда */
const LUM=[.80,.045,.075,.075,.30,.10,.36,.38];
const mixc=(o,a,b,t)=>{o[1]=a[0]+(b[0]-a[0])*t;o[2]=a[1]+(b[1]-a[1])*t;o[3]=a[2]+(b[2]-a[2])*t};
const lin=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};
export const HC=[['#f7f4ec','#b9bfc6'],['#a5622c','#5a3014'],['#b07a34','#1d130c'],['#3a2115','#c9a878'],['#8c9499','#15181b'],['#efece2','#0e0f11'],['#cfc8bd','#7d766f'],['#e79a3c','#fdf0da']].map(p=>p.map(lin));
export function hideAt(d,cov,u,v,w,x,y,z,o){
 /* u — вдоль тела 0 хвост … 1 грудь, v — высота на туловище 0 живот … 1 спина, w — вес туловища (без головы и лап) */
 const [a,b]=HC[d];let m=0;
 const blot=nz(x*3.1+d*3,y*3.3,z*3.3),fine=nz(x*17,y*19,z*18);
 if(d===0){const row=.5+.5*Math.sin(x*46+Math.sin(z*30)*1.2+y*8);m=sm(blot+.35*v,.78-.30*cov,.88-.30*cov)*sm(v,.12,.4);mixc(o,a,b,.75*sm(row,.62,.95))}
 else if(d===1){m=sm(blot+.25*v,.72-.30*cov,.90-.30*cov);mixc(o,a,b,sm(fine,.45,.85))}
 else if(d===2){const bar=.5+.5*Math.sin(x*40+nz(x*6,y*7,z*7)*5);m=sm(v,.34-.15*cov,.62-.15*cov);mixc(o,a,b,sm(bar,.55,.8))}
 else if(d===3){const band=sm(Math.abs(v-.60-.12*Math.sin(u*3.1)),.17,.09)*sm(u,.0,.12)*(1-sm(u,.80,.95));m=sm(v,.10,.28)*(.6+.4*cov);mixc(o,a,b,band)}
 else if(d===4){m=sm(v,.15,.35)*(.55+.4*cov);mixc(o,a,b,sm(nz(x*9,y*9,z*8)+.3*v,.70,.98))}
 else if(d===5){const edge=v-.52-.05*Math.sin(x*9);m=.65+.35*cov;mixc(o,a,b,1-sm(edge,-.03,.04))}
 else if(d===6){m=sm(blot+.5*v,.55-.2*cov,.85-.2*cov);mixc(o,a,b,sm(nz(x*22,y*7,z*22),.45,.8))}
 else{m=.55+.45*cov;mixc(o,a,b,1-sm(v+.10*Math.sin(x*8),.34,.46))}
 o[0]=m*w;
}
const HIDDEN=new Map();
function hidden(geo,id,d,lv,skel){
 const key=geo.uuid+'|'+id+'|'+d+'|'+lv;if(HIDDEN.has(key))return HIDDEN.get(key);
 const g=new THREE.BufferGeometry();for(const [n,a] of Object.entries(geo.attributes))g.setAttribute(n,a);
 g.setIndex(geo.index);g.boundingSphere=geo.boundingSphere;g.boundingBox=geo.boundingBox;
 const P=geo.attributes.position,SI=geo.attributes.skinIndex,SW=geo.attributes.skinWeight,names=skel?skel.bones.map(b=>b.name):null,A=ANCHORS[id],n=P.count,arr=new Uint8Array(n*4),o=[0,0,0,0];
 const wOf=names?names.map(b=>/^(body|tail)/.test(b)?1:/^neck/.test(b)?(id===2?.25:.75):/^wing/.test(b)?.85:/^(leg|shin|arm)/.test(b)||id>0&&/^foot/.test(b)?.35:0):null;
 const hOf=names?names.map(b=>/^(head|jaw|neck2)$/.test(b)?1:0):null;
 /* границы туловища по высоте в каждом сечении вдоль тела */
 let x0=9,x1=-9;const B=24,lo=new Float32Array(B).fill(9),hi=new Float32Array(B).fill(-9),W=new Float32Array(n),HW=new Float32Array(n);
 for(let i=0;i<n;i++){let w=0,hw=0;if(names)for(let q=0;q<4;q++){const s=SW.getComponent(i,q);if(s){const b=SI.getComponent(i,q);w+=wOf[b]*s;hw+=hOf[b]*s}}else w=1;W[i]=w;HW[i]=hw;if(w>.7){const x=P.getX(i);x0=Math.min(x0,x);x1=Math.max(x1,x)}}
 /* сова и енот стоят столбиком: у них «спина» сзади, а не сверху */
 const up=id===2||id===4,U=up?i=>P.getY(i):i=>P.getX(i),T=up?i=>-P.getX(i):i=>P.getY(i);
 if(up){x0=9;x1=-9;for(let i=0;i<n;i++)if(W[i]>.7){const y=U(i);x0=Math.min(x0,y);x1=Math.max(x1,y)}}
 const bin=x=>Math.min(B-1,Math.max(0,Math.floor((x-x0)/(x1-x0)*B)));
 for(let i=0;i<n;i++)if(W[i]>.7){const b=bin(U(i)),y=T(i);lo[b]=Math.min(lo[b],y);hi[b]=Math.max(hi[b],y)}
 for(let pass=0;pass<3;pass++)for(let b=1;b<B-1;b++){lo[b]=(lo[b-1]+lo[b]*2+lo[b+1])/4;hi[b]=(hi[b-1]+hi[b]*2+hi[b+1])/4}
 const cov=Math.min(1,(lv-1)/4),c=[.70,.80,.88,.94,1][Math.min(5,lv)-1]||1,ey=A.g,yaw=A.j[1],cy=Math.cos(yaw),sy=Math.sin(yaw);
 for(let i=0;i<n;i++){
  const x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=U(i),b=bin(a);hideAt(d,cov,(a-x0)/(x1-x0),Math.min(1.1,Math.max(-.1,(T(i)-lo[b])/(hi[b]-lo[b]+.001))),W[i],x,y,z,o);
  let m=o[0];
  if(HW[i]>.4){
   if(d===4){let k=0;for(const [p,r] of ey){const dx=x-p[0],dy=(y-p[1])*1.5+.15*Math.abs(z-A.hc[2]),dz=z-p[2];k=Math.max(k,1-sm(Math.hypot(dx*.8,dy,dz)/(r*3.2),.72,1.0))}if(k>.01){m=k*HW[i];o[1]=.008;o[2]=.009;o[3]=.011}}        /* маска енота */
   if(d===6){const f=(x-A.j[0][0])*cy-(z-A.j[0][2])*sy,k=sm(f,-.16,.02)*HW[i]*.9*(id===0?0:1);if(k>m){m=k;o[1]=.86;o[2]=.82;o[3]=.78}}                  /* белая морда опоссума */
   if(d===5&&id!==0){const k=sm(y,A.hc[1]+.02,A.hc[1]+.07)*HW[i];if(k>m){m=k;o[1]=.84;o[2]=.82;o[3]=.74}}
  }
  arr[i*4]=Math.min(255,Math.max(0,m*c*255));arr[i*4+1]=Math.min(255,o[1]*255);arr[i*4+2]=Math.min(255,o[2]*255);arr[i*4+3]=Math.min(255,o[3]*255);
 }
 g.setAttribute('aGene',new THREE.BufferAttribute(arr,4,true));HIDDEN.set(key,g);return g;
}
/* вызывается, когда у модели уже свои копии материалов, и после перекраски мутаций */
export function geneTint(rig){
 const E=rig.gen;
 const done=new Set();
 rig.scene.traverse(o=>{
  if(!o.isMesh)return;const m=o.material;
  if(m.userData.lit&&!done.has(m)){done.add(m);lit(m,m.userData.lit)}
  if(o.geometry.attributes.aEar&&m.map&&!m.userData.bare){m.userData.bare=1;const prev=m.onBeforeCompile,pk=m.customProgramCacheKey?.()||'';
   m.onBeforeCompile=(sh,r)=>{prev?.call(m,sh,r);
    sh.vertexShader='attribute vec4 aEar;varying vec4 vEar;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vEar=aEar;');
    sh.fragmentShader='varying vec4 vEar;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vEar.yzw*vEar.yzw,vEar.x);')
     .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n if(vEar.x>.3)normal*=faceDirection;\n#endif\n vec3 earN=normal;')
     .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(mix(normal,earN,vEar.x));')};
   m.customProgramCacheKey=()=>pk+'|ear';m.needsUpdate=true}
  const h=E.G.h;if(!h||!o.isSkinnedMesh||o.userData.gene||!/_(body)$|goose_body|_body/.test(o.name)&&o!==E.skin&&!/feathers|wingtip|tuft|tail_|ear_/.test(o.name))return;
  if(!m.map)return;
  o.geometry=hidden(o.geometry,rig.id,h.d,h.lv,o.skeleton);
  if(done.has(m))return;done.add(m);
  const prev=m.onBeforeCompile,pk=m.customProgramCacheKey?.()||'',L=LUM[rig.id].toFixed(3);
  m.onBeforeCompile=(sh,r)=>{prev?.call(m,sh,r);
   sh.vertexShader='attribute vec4 aGene;varying vec4 vGene;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGene=aGene;');
   sh.fragmentShader='varying vec4 vGene;\n'+sh.fragmentShader.replace('#include <normal_fragment_begin>',`float gL=dot(diffuseColor.rgb,vec3(.3,.59,.11));float gK=clamp(sqrt(gL/${L}),.42,1.35);
 diffuseColor.rgb=mix(diffuseColor.rgb,vGene.yzw*gK,vGene.x);\n#include <normal_fragment_begin>`)};
  m.customProgramCacheKey=()=>pk+'|gene'+L;m.needsUpdate=true;
 });
}

/* ---------- движение ---------- */
const _e=new THREE.Euler();
export function geneFrame(rig,t,dt,s){
 const E=rig.gen,act=Math.sin(Math.min(1,Math.abs(s.action||0))*Math.PI),hit=s.hit||0,walk=Math.min(1,Math.abs(s.vel||0)/60);
 E.pow=Math.max(0,(E.pow||0)-dt*.9);if(s.ultFx)E.pow=1;
 for(const m of E.move){
  const k=m.i?-1:1;let x=0,y=0,z=0;
  if(m.kind==='wing'){const f=Math.sin(t*2.1)*.10+E.pow*.4*Math.sin(t*13)-hit*.2+Math.max(-.35,Math.min(1.15,(rig.mv?.flap||0)*.9));x=-k*(.10+f);y=k*(.12+(rig.mv?.sweep||0)*.6)}
  else if(m.kind==='tail'){y=Math.sin(t*2.3)*m.amp;z=Math.sin(t*1.7+1)*m.amp*.5+act*.25}
  else if(m.kind==='ear'){z=-hit*.5+Math.sin(t*1.3+k)*.04;x=Math.pow(Math.max(0,Math.sin(t*.9+k*2)),24)*.25*k}
  else if(m.kind==='arm'){z=Math.sin(t*2.4+k)*.08+act*(m.i?.7:.45)+Math.pow(Math.max(0,Math.sin(t*1.1+k)),12)*.35+(rig.mv?.arm?.[m.i]||0)*.5}
  else if(m.kind==='leg'){if(m.steps)continue;m.g.scale.copy(m.s);z=walk*Math.sin(t*15+(m.i?Math.PI:0))*.45+(rig.mv?.arm?.[m.i]||0)}
  m.g.quaternion.copy(m.q).multiply(_q.setFromEuler(_e.set(x,y,z)));
 }
 const bl=((t+rig.seed)*.31)%1;if(E.eyes)for(const e of E.eyes)e.scale.y=e.scale.x*(bl<.035?.12:1);
 if(E.glow)for(const g of E.glow)g.m.opacity=s.dead?0:g.o*(.85+.2*Math.sin(t*2.7))+.3*E.pow;
}
export function geneDispose(rig){for(const g of rig.gen.glow||[])g.m.dispose()}
