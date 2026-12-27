/* ============================================================
   Новая часть вместо своей.

   Крылья гуся и совы и хвосты зверей слеплены с телом в одну сетку. Когда на их место вырастает
   мутация или чужая часть, свою убираем: вершины крыла ложатся на гладкий бок, который считается по
   остальному телу, вершины хвоста сходятся в точку под новым хвостом. Сам файл героя не меняется.
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';

/* цвет и рисунок пера на открывшемся боку, размер пера; ось тела: лежачее (гусь) или стоячее (сова) */
const FLANK={
 goose:{c:[.765,.755,.715],c2:[.69,.675,.635],r:.52,n:9,up:false,at:.10,
  /* вдоль оси: живот, спина, полуширина */
  body:[[-1,.72,.84,.13],[-.9,.70,.86,.16],[-.75,.62,.90,.215],[-.6,.53,.955,.27],[-.4,.42,1.05,.335],[-.2,.37,1.145,.385],[0,.38,1.225,.41],[.2,.42,1.265,.425],[.4,.48,1.30,.42],[.6,.6,1.3,.38]],
  /* концы сложенных крыльев лежат на спине до самого хвоста */
  tip:(x,y,z)=>x<-.13&&y>.765+Math.max(0,-x-.4)*.10},
 owl:{c:[.135,.118,.092],c2:[.060,.052,.040],r:.88,tex:[.2661,.3027,.0645,.186],n:9,up:true,at:.10,
  body:[[.16,-.40,.0,.10],[.23,-.43,.10,.20],[.4,-.43,.27,.30],[.6,-.45,.42,.365],[.8,-.455,.56,.41],[1,-.43,.66,.44],[1.2,-.34,.74,.455],[1.4,-.10,.76,.44]],
  tip:(x,y,z)=>x<-.12&&y<.85&&Math.abs(z)>(y<.45?.23:.19)&&!(y<.32&&x>-.34)||x>.08&&x<.38&&Math.abs(z)>.30&&y>.42&&y<1.0
   ||x<-.10&&y>.74&&y<1.34}      /* лопатки: край сложенных крыльев торчал на спине лоскутом с дырой под ним */
};
const sm=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const DONE=new Map();
const copy=geo=>{const g=new THREE.BufferGeometry();for(const [n,a] of Object.entries(geo.attributes))g.setAttribute(n,a);g.setIndex(geo.index);g.boundingSphere=geo.boundingSphere;g.boundingBox=geo.boundingBox;return g};
const weights=(geo,names,re)=>{
 const SI=geo.attributes.skinIndex,SW=geo.attributes.skinWeight,ok=names.map(n=>re.test(n)),w=new Float32Array(SI.count);
 for(let i=0;i<SI.count;i++)for(let q=0;q<4;q++)if(ok[SI.getComponent(i,q)])w[i]+=SW.getComponent(i,q);
 return w;
};
/* вершины, разрезанные швами развёртки, снова считаем одной; соседи берём из треугольников */
function weld(geo){
 const P=geo.attributes.position,n=P.count,id=new Int32Array(n);let c=0,cap=1;while(cap<n*2)cap*=2;
 const T=new Int32Array(cap).fill(-1),K=new Int32Array(n*3);                    /* своя таблица вместо строк-ключей: на телефоне это сотни миллисекунд */
 for(let i=0;i<n;i++){
  const x=Math.round(P.getX(i)*8e3),y=Math.round(P.getY(i)*8e3),z=Math.round(P.getZ(i)*8e3);
  let h=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791))&(cap-1),v;
  while((v=T[h])>=0&&(K[v*3]!==x||K[v*3+1]!==y||K[v*3+2]!==z))h=(h+1)&(cap-1);
  if(v<0){v=T[h]=c++;K[v*3]=x;K[v*3+1]=y;K[v*3+2]=z}
  id[i]=v;
 }
 const nb=Array.from({length:c},()=>[]),I=geo.index,link=(v,u)=>{const l=nb[v];if(!l.includes(u))l.push(u)};
 for(let t=0;t<I.count;t+=3){const a=id[I.getX(t)],b=id[I.getX(t+1)],d=id[I.getX(t+2)];link(a,b);link(a,d);link(b,a);link(b,d);link(d,a);link(d,b)}
 return {id,nb,c};
}

/* ---------- крылья ---------- */
function noWings(geo,names,key){
 const k=key+geo.uuid;if(DONE.has(k))return DONE.get(k);
 const F=FLANK[key],P=geo.attributes.position,N=geo.attributes.normal,n=P.count,w0=weights(geo,names,/^wing/),{id,nb,c}=weld(geo);
 /* область крыла: вес кости крыла, расширенный на кольцо соседей, край мягкий */
 let w=new Float32Array(c);for(let i=0;i<n;i++)w[id[i]]=Math.max(w[id[i]],w0[i]>F.at||F.tip(P.getX(i),P.getY(i),P.getZ(i))?1:0);
 for(let r=0;r<2;r++){const q=w.slice();for(let v=0;v<c;v++)if(!w[v])for(const u of nb[v])if(w[u]){q[v]=1;break}w=q}
 const soft=Float32Array.from(w);
 for(let r=0;r<9;r++){const q=soft.slice();for(let v=0;v<c;v++)if(!w[v]){let s=soft[v],m=1;for(const u of nb[v]){s+=soft[u];m++}q[v]=Math.max(soft[v],s/m)}soft.set(q)}
 /* гладкое тело без крыльев: в каждом сечении вдоль оси овал между линиями спины и живота */
 const U=F.up?i=>P.getY(i):i=>P.getX(i),V=F.up?i=>P.getX(i):i=>P.getY(i),T=F.body,m=T.length;
 const limb=weights(geo,names,/^(leg|foot|arm)/),head=weights(geo,names,/^(head|neck)/);
 for(let i=0;i<n;i++){const v=id[i];soft[v]=Math.min(soft[v],1-sm(limb[i],.2,.7),1-.9*sm(head[i],.35,.95))}
 const cat=(q,k)=>{let j=0;while(j<m-2&&q>T[j+1][0])j++;const t=Math.min(1,Math.max(0,(q-T[j][0])/(T[j+1][0]-T[j][0]))),g=i=>T[Math.min(m-1,Math.max(0,i))][k],a=g(j-1),b=g(j),c=g(j+1),d=g(j+2);return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))};
 const ang=(v,z,u)=>{const lo=cat(u,1),hi=cat(u,2);return Math.atan2(z/cat(u,3),(v-(lo+hi)/2)/((hi-lo)/2))};
 const pt=(t,u,o)=>{const lo=cat(u,1),hi=cat(u,2),v=(lo+hi)/2+(hi-lo)/2*Math.cos(t),z=cat(u,3)*Math.sin(t);return F.up?o.set(v,u,z):o.set(u,v,z)};
 const pos=new Float32Array(n*3),nor=new Float32Array(n*3),bare=new Float32Array(n*3),o=new THREE.Vector3(),p=new THREE.Vector3(),x=new THREE.Vector3(),y=new THREE.Vector3(),z=new THREE.Vector3();
 for(let i=0;i<n;i++){
  p.fromBufferAttribute(P,i);o.fromBufferAttribute(N,i);const s=soft[id[i]];
  if(s>.004){
   const u=Math.max(U(i),T[0][0]+.02),a=ang(V(i),P.getZ(i),u),k=sm(s,0,.9);pt(a,u,x);p.lerp(x,k);
   pt(a+.05,u,x);pt(a-.05,u,y);x.sub(y);pt(a,u+.03,y);pt(a,u-.03,z);y.sub(z);z.crossVectors(x,y).normalize();
   if(z.z*Math.sin(a)+(F.up?z.x:z.y)*Math.cos(a)<0)z.negate();
   o.lerp(z,k).normalize();bare[i*3]=sm(s,.15,.95);bare[i*3+1]=U(i);bare[i*3+2]=((a+2*Math.PI)%(2*Math.PI))*.38;
  }
  p.toArray(pos,i*3);o.toArray(nor,i*3);
 }
 /* слои сложенного крыла выбрасываем, а под дыру кладём ровный кусок бока; он чуть глубже кожи, поэтому шва не видно */
 const I=geo.index,full=i=>soft[id[i]]>.93,idx=[];
 for(let t=0;t<I.count;t+=3){const a=I.getX(t),b=I.getX(t+1),d=I.getX(t+2);if(!(full(a)&&full(b)&&full(d)))idx.push(a,b,d)}
 const NU=30,NA=44,u0=T[0][0],u1=T[m-1][0],cell=(u,a)=>[(u-u0)/(u1-u0)*NU,(a/(2*Math.PI)+1)%1*NA];
 let occ=new Uint8Array(NU*NA);for(let i=0;i<n;i++)if(soft[id[i]]>.6&&U(i)>u0&&U(i)<u1){const [cu,ca]=cell(U(i),ang(V(i),P.getZ(i),U(i)));occ[Math.min(NU-1,cu|0)*NA+(ca|0)%NA]=1}
 for(let r=0;r<2;r++){const q=occ.slice();for(let j=0;j<NU;j++)for(let a=0;a<NA;a++){let c=0;for(const [dj,da] of [[0,1],[0,-1],[1,0],[-1,0]]){const J=j+dj;if(J>=0&&J<NU)c+=occ[J*NA+(a+da+NA)%NA]}if(!occ[j*NA+a]&&c>=1)q[j*NA+a]=1}occ=q}
 const depth=(j,a)=>{let k=2;for(const [r,d] of [[1,0],[2,1]])for(let q=-r;q<r;q++)for(let w=-r;w<r;w++){const J=j+q;if(J<0||J>=NU||!occ[J*NA+(a+w+NA)%NA])k=Math.min(k,d)}return [.055,.022,.004][k]};
 const add={p:[],n:[],b:[]},base=n,W=NA+1;
 for(let j=0;j<=NU;j++)for(let a=0;a<=NA;a++){
  const u=u0+(u1-u0)*j/NU,t=(a/NA-(a>NA/2?1:0))*2*Math.PI;pt(t,u,p);pt(t+.05,u,x);pt(t-.05,u,y);x.sub(y);pt(t,u+.02,y);pt(t,u-.02,z);y.sub(z);z.crossVectors(x,y).normalize();
  if(z.z*Math.sin(t)+(F.up?z.x:z.y)*Math.cos(t)<0)z.negate();p.addScaledVector(z,-depth(j,a%NA));add.p.push(p.x,p.y,p.z);add.n.push(z.x,z.y,z.z);add.b.push(1,u,(a/NA*2*Math.PI)*.38);
 }
 for(let j=0;j<NU;j++)for(let a=0;a<NA;a++)if(occ[j*NA+a]){const q=base+j*W+a,s=F.up?[q,q+1,q+W,q+1,q+W+1,q+W]:[q,q+W,q+1,q+1,q+W,q+W+1];idx.push(...s)}
 const extra=(NU+1)*W,out=copy(geo),body=names.indexOf('body');
 for(const [name,at] of Object.entries(geo.attributes)){
  const k=at.itemSize,A=new at.array.constructor((n+extra)*k);
  if(at.isInterleavedBufferAttribute){for(let i=0;i<n;i++)for(let q=0;q<k;q++)A[i*k+q]=at.data.array[i*at.data.stride+at.offset+q]}else A.set(at.array.subarray(0,n*k));
  out.setAttribute(name,new THREE.BufferAttribute(A,k,at.normalized));
 }
 const SI=out.attributes.skinIndex,SW=out.attributes.skinWeight;
 for(let i=0;i<n;i++)for(let q=0;q<4;q++)if(/^wing/.test(names[SI.getComponent(i,q)]))SI.setComponent(i,q,body);
 /* заплатка гнётся так же, как кожа рядом с ней: иначе при наклоне шеи она вылезает углами */
 const near=[];for(let i=0;i<n;i++)if(soft[id[i]]>.05)near.push(i);
 const used=new Uint8Array(extra);for(const v of idx)if(v>=n)used[v-n]=1;
 for(let i=0;i<extra;i++){if(!used[i]){SI.setXYZW(n+i,body,0,0,0);SW.setXYZW(n+i,1,0,0,0);continue}
  let b=near[0],bd=9;const px=add.p[i*3],py=add.p[i*3+1],pz=add.p[i*3+2];
  for(const v of near){const d=(pos[v*3]-px)**2+(pos[v*3+1]-py)**2+(pos[v*3+2]-pz)**2;if(d<bd){bd=d;b=v}}
  for(let q=0;q<4;q++){SI.setComponent(n+i,q,SI.getComponent(b,q));SW.setComponent(n+i,q,SW.getComponent(b,q))}}
 const join=(A,B)=>{const o=new Float32Array(A.length+B.length);o.set(A);o.set(B,A.length);return new THREE.BufferAttribute(o,3)};
 out.setAttribute('position',join(pos,add.p));out.setAttribute('normal',join(nor,add.n));out.setAttribute('aBare',join(bare,add.b));
 out.setIndex(new THREE.BufferAttribute(new Uint32Array(idx),1));out.computeBoundingSphere();out.computeBoundingBox();
 DONE.set(k,out);return out;
}
/* шейдер: на открывшемся боку вместо текстуры крыла мелкое перо */
export function bareSkin(rig){
 const key=rig.cut?.key||rig.open?.key,F=FLANK[key];if(!F)return;
 const done=new Set();
 rig.scene.traverse(o=>{
  if(!o.isMesh||!o.geometry.attributes.aBare)return;const m=o.material;if(done.has(m))return;done.add(m);
  const prev=m.onBeforeCompile,pk=m.customProgramCacheKey?.()||'',v3=a=>`vec3(${a.map(x=>x.toFixed(3)).join(',')})`;
  m.onBeforeCompile=(sh,r)=>{prev?.call(m,sh,r);
   sh.vertexShader='attribute vec3 aBare;varying vec3 vBare;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vBare=aBare;');
   sh.fragmentShader='varying vec3 vBare;\n'+sh.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
 vec2 bq=vBare.${F.up?'zy':'yz'}*vec2(${(F.n*(F.up?1:.8)).toFixed(1)},${(F.n*(F.up?.8:1)).toFixed(1)});float bRow=floor(bq.${F.up?'y':'x'});
 vec2 bc=${F.up?'vec2(fract(bq.x+.5*mod(bRow,2.))-.5,fract(bq.y))':'vec2(fract(bq.y+.5*mod(bRow,2.))-.5,fract(bq.x))'};
 float bT=bc.y-2.*bc.x*bc.x;if(bT<0.){float bX=abs(bc.x)-.5;bT=bc.y+1.-2.*bX*bX;}float bH=smoothstep(.0,.34,bT);
 diffuseColor.rgb=mix(diffuseColor.rgb,${F.tex?`texture2D(map,abs(mod(vec2(vBare.z,-vBare.y)*${F.tex[3]}/${F.tex[2]},2.)-1.)*${F.tex[2]}+vec2(${F.tex[0]},${F.tex[1]})).rgb*(.72+.42*bH)`:`mix(${v3(F.c2)},${v3(F.c)},.35+.65*bH)*(.98+.02*sin(bc.x*38.))*(1.+${F.up?'.55':'.04'}*sin(vBare.y*17.+3.*sin(vBare.z*13.))*sin(vBare.z*21.+vBare.y*5.))`},smoothstep(0.,.55,vBare.x));`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=mix(roughnessFactor,${F.r},smoothstep(0.,.4,vBare.x));`)
    .replace('#include <aomap_fragment>',THREE.ShaderChunk.aomap_fragment.replace(/float ambientOcclusion = ([^;]+);/,'float ambientOcclusion = mix($1,1.,smoothstep(0.,.25,vBare.x));'))
    .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n if(vBare.x>.3)normal*=faceDirection;\n#endif\n vec3 bareN=normal;')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(mix(normal,bareN,smoothstep(0.,.5,vBare.x)));')};
  m.customProgramCacheKey=()=>pk+'|flank'+key;m.needsUpdate=true;
 });
}

/* хвостовые перья отрезаны вместе с кончиками крыльев: кончики прижимаем к хвосту */
function lowTail(o,scene,key){
 const k='low'+o.geometry.uuid;if(DONE.has(k))return DONE.get(k);
 const M=new THREE.Matrix4().copy(scene.matrixWorld).invert().multiply(o.matrixWorld),I=M.clone().invert(),P=o.geometry.attributes.position,pos=new Float32Array(P.count*3),p=new THREE.Vector3();
 for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).applyMatrix4(M);const top=key==='owl'?.06+Math.max(0,p.x+.9)*.55:.80+Math.max(0,p.x+1)*.25;if(p.y>top){p.y=top+(p.y-top)*.06;if(key==='owl')p.z*=.8}p.applyMatrix4(I).toArray(pos,i*3)}
 const out=copy(o.geometry);out.setAttribute('position',new THREE.BufferAttribute(pos,3));DONE.set(k,out);return out;
}

/* ---------- хвост ---------- */
const STUB={goose:[.10,.45,.03,.4],raccoon:[.05,.80,.03,.4],badger:[.06,.75,.03,.4],opossum:[.05,.60,.03,.4]};     /* сколько остаётся от хвоста и насколько он сужается; у совы и росомахи хвост — часть спины, его не трогаем */
function noTail(geo,names,key,root){
 const k='t'+geo.uuid;if(DONE.has(k))return DONE.get(k);
 const [D,TH,w0,w1]=STUB[key],P=geo.attributes.position,N=geo.attributes.normal,n=P.count,w=weights(geo,names,/^tail/),pos=new Float32Array(n*3),nor=new Float32Array(n*3),p=new THREE.Vector3(),q=new THREE.Vector3(),o=new THREE.Vector3(),{id,c}=weld(geo);
 /* направление хвоста и его средняя линия */
 const far=new THREE.Vector3();let b=0;for(let i=0;i<n;i++)if(w[i]>.7){far.add(p.fromBufferAttribute(P,i));b++}
 if(!b)return geo;const ax=far.divideScalar(b).sub(root).normalize(),B=16,mid=Array.from({length:B},()=>[new THREE.Vector3(),0]);let L=.01;
 for(let i=0;i<n;i++)if(w[i]>.3)L=Math.max(L,p.fromBufferAttribute(P,i).sub(root).dot(ax));
 for(let i=0;i<n;i++)if(w[i]>.3){p.fromBufferAttribute(P,i);const m=mid[Math.round(Math.max(0,q.copy(p).sub(root).dot(ax))/L*(B-1))];m[0].add(p);m[1]++}
 mid.forEach((m,j)=>m[1]?m[0].divideScalar(m[1]):m[0].copy(j?mid[j-1][0]:root));
 for(let i=0;i<n;i++){
  p.fromBufferAttribute(P,i);const s=sm(w[i],w0,w1);
  if(s){
   const t=q.copy(p).sub(root).dot(ax);
   if(t>0){const m=mid[Math.min(B-1,Math.round(t/L*(B-1)))][0];o.copy(p).sub(m);o.addScaledVector(ax,-o.dot(ax)).multiplyScalar(1-TH*sm(t,0,L*.8));o.addScaledVector(ax,D*(1-Math.exp(-t/D)));q.copy(mid[0][0]).sub(root);q.addScaledVector(ax,-q.dot(ax)).add(root);o.add(q);p.lerp(o,s)}
  }
  p.toArray(pos,i*3);
 }
 /* нормали заново только там, где хвост сдвинут */
 const acc=new Float32Array(c*3),I=geo.index,A=new THREE.Vector3(),C=new THREE.Vector3();
 for(let t=0;t<I.count;t+=3){const x=I.getX(t),y=I.getX(t+1),z=I.getX(t+2);if(w[x]<.02&&w[y]<.02&&w[z]<.02)continue;p.fromArray(pos,x*3);A.fromArray(pos,y*3).sub(p);C.fromArray(pos,z*3).sub(p);A.cross(C);for(const v of [x,y,z]){const g=id[v]*3;acc[g]+=A.x;acc[g+1]+=A.y;acc[g+2]+=A.z}}
 for(let i=0;i<n;i++){o.fromBufferAttribute(N,i);const s=sm(w[i],w0,w1*.8);if(s){q.fromArray(acc,id[i]*3).normalize();o.lerp(q,s).normalize()}o.toArray(nor,i*3)}
 const out=copy(geo);out.setAttribute('position',new THREE.BufferAttribute(pos,3));out.setAttribute('normal',new THREE.BufferAttribute(nor,3));DONE.set(k,out);return out;
}

/* какие свои части уступают место: крылья и хвост */
export function cutParts(rig,key){
 const L=rig.look||'',C={key};
 if(key==='goose')C.wing=/dragon\.IIa|dragon\.IVb|armor\.IIa|g[02]a@/.test(L);
 if(key==='owl')C.wing=/storm\.IIa|storm\.IVa|g[02]a@/.test(L);
 C.tail=/hive\.IIb|trick\.IIb|g\dt@/.test(L);C.geneWing=/g[02]a@/.test(L);C.geneTail=/g\dt@/.test(L);
 if(!C.wing&&!C.tail&&!C.geneWing)return;
 rig.cut=C;
 const gone=C.wing?/^wingtip/:/^$/,gone2=C.tail&&STUB[key]?/^tail_tip|^tail_feathers/:/^$/;
 const drop=o=>{for(let i=rig.parts.length-1;i>=0;i--)if(rig.parts[i].obj===o)rig.parts.splice(i,1);o.visible=false;o.removeFromParent()};
 const out=[];rig.scene.traverse(o=>{if(gone.test(o.name)||gone2.test(o.name))out.push(o)});out.forEach(drop);
 if(C.wing){rig.scene.updateMatrixWorld(true);rig.scene.traverse(o=>{if(o.isMesh&&o.name==='tail_feathers')o.geometry=lowTail(o,rig.scene,key)})}
 rig.scene.traverse(o=>{
  if(!o.isSkinnedMesh||o.userData.gene||o.userData.T)return;
  const names=o.skeleton.bones.map(b=>b.name);
  if(!/_(meshy|trellis|rodin)$/.test(o.material.name)){if(C.wing&&/flesh/.test(o.material.name)||C.tail&&/flesh/.test(o.material.name))o.visible=false;return}
  if(C.wing)o.geometry=noWings(o.geometry,names,key);
  if(C.tail&&STUB[key]&&(key!=='goose'||C.wing))o.geometry=noTail(o.geometry,names,key,new THREE.Vector3().setFromMatrixPosition(o.skeleton.boneInverses[names.indexOf('tail')].clone().invert()))
 });
}

/* ---------- раскрытые крылья ----------
   Свои крылья гуся и совы сложены и слиты с боком. Когда герой машет, тело меняется на то же самое, но с гладким
   боком, а из плеч раскрываются крылья с перьями (models/wings.glb). Сложил крылья — снова исходная модель. */
const SHOULDER={goose:[[-.011,1.17,-.25],[-.011,1.17,.25],.92],owl:[[-.10,1.24,-.27],[-.10,1.24,.27],.80]};
export const noWingsTest=noWings;
export function openWings(rig,key,kit){
 const S=SHOULDER[key],fire=key==='goose'&&rig.cut?.wing&&!rig.cut.geneWing&&/dragon\.IVb/.test(rig.look)&&!/dragon\.IIa/.test(rig.look);
 if(!S||rig.cut?.wing&&!fire||!kit)return;
 const O=rig.open={key,shut:[],bare:[],tips:[],wings:[],hide:[],on:false},add=[];
 rig.scene.updateMatrixWorld(true);
 let skin=null;
 rig.scene.traverse(o=>{if(o.isBone&&/^wing_[LR]$/.test(o.name))O.hide.push(o)});                       /* на костях сложенных крыльев висят кончики, снаряжение и перья феникса */
 if(fire)rig.scene.traverse(o=>{if(o.isSkinnedMesh&&!skin)skin=o});       /* у феникса бок уже гладкий: огненные перья сменяются крыльями из огня */
 else rig.scene.traverse(o=>{
  if(!o.isMesh)return;
  if(/^wingtip/.test(o.name))O.tips.push(o);
  else if(o.name==='tail_feathers'){const m=o.clone();m.geometry=lowTail(o,rig.scene,key);add.push([o,m])}
  else if(o.isSkinnedMesh&&/_(meshy|trellis|rodin)$/.test(o.material.name)){
   const m=new THREE.SkinnedMesh(noWings(o.geometry,o.skeleton.bones.map(b=>b.name),key),o.material);
   m.name=o.name;m.position.copy(o.position);m.quaternion.copy(o.quaternion);m.scale.copy(o.scale);m.bind(o.skeleton,o.bindMatrix);add.push([o,m]);
  }
 });
 for(const [o,m] of add){m.visible=false;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;o.parent.add(m);O.shut.push(o);O.bare.push(m)}
 skin=skin||O.shut.find(o=>o.isSkinnedMesh);if(!skin){rig.open=null;return}
 const i=skin.skeleton.bones.findIndex(b=>b.name==='body'),H=new THREE.Group();
 skin.skeleton.boneInverses[i].decompose(H.position,H.quaternion,H.scale);skin.skeleton.bones[i].add(H);
 const mat=wingMat(fire?'fire':key);
 ['L','R'].forEach((n,j)=>{
  const g=new THREE.Group(),m=new THREE.Mesh(fire?flame(kit[key][n]):kit[key][n],mat);g.position.fromArray(S[j]);g.scale.setScalar(S[2]);g.visible=false;
  m.castShadow=m.receiveShadow=true;m.frustumCulled=false;g.add(m);H.add(g);O.wings.push({g,s:S[2],tip:'wingtip_'+n});
 });
}
/* огненное крыло: у плеча золото, к концам перьев красный жар */
const FL=new Map();
function flame(geo){
 if(FL.has(geo))return FL.get(geo);const g=copy(geo),P=geo.attributes.position,a=new Float32Array(P.count*3);
 for(let i=0;i<P.count;i++){const k=sm(Math.hypot(P.getX(i),P.getY(i)),.25,1.25);a[i*3]=1;a[i*3+1]=.62-.50*k;a[i*3+2]=.16-.14*k}
 g.setAttribute('color',new THREE.BufferAttribute(a,3));FL.set(geo,g);return g;
}
const WM={};
const wingMat=key=>WM[key]||(WM[key]=new THREE.MeshStandardMaterial({name:'wing_'+key,roughness:.62,vertexColors:true,side:THREE.DoubleSide,color:key==='owl'?new THREE.Color(.34,.32,.34):new THREE.Color(1,1,1)}));
const GREY=new Map();
function grey(geo){
 if(GREY.has(geo))return GREY.get(geo);const g=copy(geo),C=geo.attributes.color,a=new Float32Array(C.count*3);let m=0;
 const l=i=>.3*C.getX(i)+.55*C.getY(i)+.15*C.getZ(i);for(let i=0;i<C.count;i++)m+=l(i);m/=C.count;
 for(let i=0;i<C.count;i++){const v=.45+.35*l(i)/m;a[i*3]=a[i*3+1]=a[i*3+2]=Math.min(1,v)}
 g.setAttribute('color',new THREE.BufferAttribute(a,3));GREY.set(geo,g);return g;
}
/* крылья того же цвета, что и бок: мутации и чужая шкура красят тело, а перьям достаётся средний цвет бока */
export function tintWings(rig){
 const O=rig.open,m=O?.bare.find(o=>o.isSkinnedMesh);
 if(O?.fire)O.wings[0].g.children[0].material.emissive.set('#5a1c04');
 if(!m)return;
 const A=m.geometry.attributes,B=A.aBare,T=A.aTint,D=A.aDye,G=A.aGene,s=[0,0,0,0,0,0,0,0,0,0,0,0];let n=0;
 if(T||G)for(let i=0;i<B.count;i+=7){if(B.getX(i)<.9)continue;n++;
  for(let k=0;k<3;k++){s[k]+=T?T.getComponent(i,k)*1.5:1;if(D)s[4+k]+=D.getComponent(i,k)**2;if(G)s[8+k]+=G.getComponent(i,k+1)}
  if(D)s[7]+=D.getW(i);if(G)s[11]+=G.getX(i)}
 const w=O.wings[0].g.children[0].material,c=w.color;
 if(n){for(let k=0;k<12;k++)s[k]/=n;
  const mix=(a,b,t)=>a+(b-a)*t,dark=O.key==='owl'?.9:.95,ch=k=>{let v=c.getComponent?.(k)??[c.r,c.g,c.b][k];v*=T?s[k]:1;if(D)v=mix(v,s[4+k]*1.6*dark,s[7]);if(G)v=mix(v,s[8+k]*1.5*dark,s[11]);return v};
  c.setRGB(ch(0),ch(1),ch(2));
  if(s[7]>.35||s[11]>.35)for(const q of O.wings)q.g.children[0].geometry=grey(q.g.children[0].geometry)}      /* перекрашенному телу — перья без своего узора */
 const b=m.material;if(b.transparent){w.transparent=true;w.opacity=b.opacity}
}
/* f: 0 сложены, 1 раскрыты; a: угол взмаха (+ вниз и в стороны), y: отвод вперёд, d: левое ниже правого, big: расправлены во всю длину */
export function poseWings(rig,f,a,y,d=0,big=0){
 const O=rig.open,on=f>.04;
 if(on!==O.on){
  O.on=on;O.shut.forEach((o,i)=>{const p=o.isSkinnedMesh||!rig.parts.some(q=>q.obj===o&&q.off);O.bare[i].visible=on&&p;if(p)o.visible=!on});
  for(const o of O.tips)if(!rig.parts.some(q=>q.obj===o&&q.off))o.visible=!on;
  for(const w of O.wings)w.g.visible=on;for(const h of O.hide)h.visible=!on;
 }
 if(!on)return;
 O.wings.forEach((w,i)=>{
  const k=i?-1:1,c=1-f,torn=rig.parts.some(q=>q.off&&q.obj.name===w.tip)?.72:1;        /* оторванный кончик: крыло короче */
  w.g.rotation.set(-k*((a-k*d)*f+c*.35),k*(y*f+c*.10),c*1.55,'ZYX');
  const L=w.s*(1+.24*big);w.g.scale.set(L*(1-.25*c),L*(1-.45*c)*torn,L*(1-.45*c));
 });
}
