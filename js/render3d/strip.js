/* ============================================================
   Новая часть вместо своей.

   Крылья гуся и совы и хвосты зверей слеплены с телом в одну сетку. Когда на их место вырастает
   мутация или чужая часть, свою убираем: вершины крыла ложатся на гладкий бок, который считается по
   остальному телу, вершины хвоста сходятся в точку под новым хвостом. Сам файл героя не меняется.
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';

/* цвет и рисунок пера на открывшемся боку, размер пера; ось тела: лежачее (гусь) или стоячее (сова) */
const FLANK={
 goose:{c:[.86,.86,.84],c2:[.76,.77,.77],n:9,up:false,at:.10,
  /* вдоль оси: живот, спина, полуширина */
  body:[[-1,.72,.84,.13],[-.9,.70,.86,.16],[-.75,.62,.90,.215],[-.6,.53,.955,.27],[-.4,.42,1.05,.335],[-.2,.37,1.145,.385],[0,.38,1.225,.41],[.2,.42,1.265,.425],[.4,.48,1.30,.42],[.6,.6,1.3,.38]],
  /* концы сложенных крыльев лежат на спине до самого хвоста */
  tip:(x,y,z)=>x<-.13&&y>.765+Math.max(0,-x-.4)*.10},
 owl:{c:[.150,.125,.098],c2:[.070,.058,.046],n:9,up:true,at:.10,
  body:[[.16,-.40,.0,.10],[.23,-.43,.10,.20],[.4,-.43,.27,.30],[.6,-.45,.42,.365],[.8,-.455,.56,.41],[1,-.43,.66,.44],[1.2,-.34,.74,.455],[1.4,-.10,.76,.44]],
  tip:(x,y,z)=>x<-.12&&y<.85&&Math.abs(z)>(y<.45?.23:.19)&&!(y<.32&&x>-.34)||x>.08&&x<.38&&Math.abs(z)>.30&&y>.42&&y<1.0}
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
 const P=geo.attributes.position,n=P.count,id=new Int32Array(n),M=new Map();let c=0;
 for(let i=0;i<n;i++){const k=Math.round(P.getX(i)*8e3)+'_'+Math.round(P.getY(i)*8e3)+'_'+Math.round(P.getZ(i)*8e3);let v=M.get(k);if(v===undefined)M.set(k,v=c++);id[i]=v}
 const nb=Array.from({length:c},()=>new Set()),I=geo.index;
 for(let t=0;t<I.count;t+=3){const a=id[I.getX(t)],b=id[I.getX(t+1)],d=id[I.getX(t+2)];nb[a].add(b).add(d);nb[b].add(a).add(d);nb[d].add(a).add(b)}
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
 for(let i=n;i<n+extra;i++){SI.setXYZW(i,body,0,0,0);SW.setXYZW(i,1,0,0,0)}
 const join=(A,B)=>{const o=new Float32Array(A.length+B.length);o.set(A);o.set(B,A.length);return new THREE.BufferAttribute(o,3)};
 out.setAttribute('position',join(pos,add.p));out.setAttribute('normal',join(nor,add.n));out.setAttribute('aBare',join(bare,add.b));
 out.setIndex(new THREE.BufferAttribute(new Uint32Array(idx),1));out.computeBoundingSphere();out.computeBoundingBox();
 DONE.set(k,out);return out;
}
/* шейдер: на открывшемся боку вместо текстуры крыла мелкое перо */
export function bareSkin(rig){
 const F=FLANK[rig.cut?.key];if(!F)return;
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
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(${v3(F.c2)},${v3(F.c)},.35+.65*bH)*(.98+.02*sin(bc.x*38.))*(1.+${F.up?'.55':'.04'}*sin(vBare.y*17.+3.*sin(vBare.z*13.))*sin(vBare.z*21.+vBare.y*5.)),vBare.x);`)
    .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n if(vBare.x>.3)normal*=faceDirection;\n#endif\n vec3 bareN=normal;')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(mix(normal,bareN,vBare.x));')};
  m.customProgramCacheKey=()=>pk+'|flank'+rig.cut.key;m.needsUpdate=true;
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
