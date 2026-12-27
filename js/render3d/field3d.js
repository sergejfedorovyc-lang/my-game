/* ============================================================
   Поле боя в 3D: рельеф, укрытия, ящики, находки, опасные места, погода.
   Где что стоит, решает js/battle/field.js, что происходит — js/battle/wild.js; здесь только картинка.
   Всё рисует код. Телефону легко: земля, камень, дерево и сено — по одному вызову на вид,
   тени укрытий нарисованы на земле один раз при сборке.
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';
import { RING, heightAt } from '../battle/field.js';
import { HOR, PLACES, SHAPE, canvas, cracks, dropPlace, glue, once, panorama, rng, soil, texOf, tuftTex } from './places.js';

const TAU=Math.PI*2,R=46,PAINT=26;                         /* R — радиус неба и дальней земли, PAINT — сколько единиц поля на рисунке земли */
const smooth=t=>t*t*(3-2*t),cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const V=new THREE.Vector3(),N=new THREE.Vector3(),Q=new THREE.Quaternion(),E=new THREE.Euler(),SC=new THREE.Vector3(),M=new THREE.Matrix4(),COL=new THREE.Color(),UP=new THREE.Vector3(0,1,0);
/* край поля: насколько поднимается (или обрывается) земля за кругом; sun — откуда светит солнце */
const RIM=[.55,1.25,2.3,1.7,.5,1.5,-7];
export const SUN=new THREE.Vector3(-.52,1,.5).normalize();

/* ---------- окошко к бойцам ----------
   Всё, что оказалось между камерой и бойцом, становится сеткой: своего зверя видно всегда.
   xy — место бойца на экране в точках, z — его глубина, w — радиус окошка */
export const HOLE={uHole:{value:[new THREE.Vector4(0,0,0,1),new THREE.Vector4(0,0,0,1)]}};
const DITHER=`float fz=1./gl_FragCoord.w,dth=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
 for(int i=0;i<2;i++){vec4 h=uHole[i];vec2 q=(gl_FragCoord.xy-h.xy)/h.w;q.y*=.74;if(fz<h.z&&smoothstep(1.,.62,length(q))*.93>dth)discard;}
 if(smoothstep(4.4,2.6,fz)>dth)discard;`;
export function holed(m,grass=false){
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,HOLE);s.fragmentShader='uniform vec4 uHole[2];\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',DITHER);
  /* у прозрачных краёв травинок цвет чёрный: возвращаем зелёный, иначе вдали трава темнеет */
  if(grass)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=1.15/max(sampledDiffuseColor.a,.3);').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);')};      /* и с изнанки травинка такая же светлая */
 m.customProgramCacheKey=()=>grass?'holeG':'hole';return m;
}

/* ---------- картинки поверхностей: серые, цвет даёт вершина ---------- */
function rockTex(){
 const W=512,c=canvas(W,W),x=c.getContext('2d'),r=rng(911);x.fillStyle='#c9c9c4';x.fillRect(0,0,W,W);
 const wrap=(px,py,q,fn)=>{for(const a of [-W,0,W])for(const b of [-W,0,W])if(px+a>-q&&px+a<W+q&&py+b>-q&&py+b<W+q)fn(px+a,py+b)};
 for(let i=0;i<120;i++){const q=18+r()*70,l=r()<.5?'#8d8c86':'#efeee8';wrap(r()*W,r()*W,q,(a,b)=>{const g=x.createRadialGradient(a,b,0,a,b,q);g.addColorStop(0,l);g.addColorStop(1,l+'00');x.globalAlpha=.10+r()*.10;x.fillStyle=g;x.fillRect(a-q,b-q,q*2,q*2)})}
 for(let i=0;i<4200;i++){x.globalAlpha=.10+r()*.22;x.fillStyle=r()<.55?'#6f6e69':'#fffef8';const q=.7+r()*1.9;x.fillRect(r()*W,r()*W,q,q)}
 x.lineCap='round';for(let i=0;i<26;i++){let X=r()*W,Y=r()*W,a=r()*TAU;const P=[[X,Y]];for(let k=0;k<7;k++){a+=(r()-.5)*1.1;X+=Math.cos(a)*(10+r()*16);Y+=Math.sin(a)*(10+r()*16);P.push([X,Y])}
  for(const [d,l,w,al] of [[1.4,'#ffffff',1.6,.32],[0,'#4c4b47',1.9,.5]])for(const s of [-W,0,W]){x.globalAlpha=al;x.strokeStyle=l;x.lineWidth=w;x.beginPath();P.forEach((q,j)=>x[j?'lineTo':'moveTo'](q[0]+s+d,q[1]+d));x.stroke()}}
 x.globalAlpha=1;const t=texOf(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
function woodTex(){
 const W=512,c=canvas(W,W),x=c.getContext('2d'),r=rng(517);x.fillStyle='#cdc6ba';x.fillRect(0,0,W,W);
 for(let i=0;i<620;i++){const y=r()*W,h=.6+r()*2.4;x.globalAlpha=.10+r()*.26;x.strokeStyle=r()<.62?'#6b6156':'#fff8ea';x.lineWidth=h;for(const s of [-W,0,W]){x.beginPath();x.moveTo(-10,y+s);const k=r()*4;x.bezierCurveTo(W*.3,y+s+k*2-4,W*.7,y+s-k*2+4,W+10,y+s);x.stroke()}}
 for(let i=0;i<9;i++){const a=40+r()*(W-80),b=40+r()*(W-80);for(let k=5;k>0;k--){x.globalAlpha=.28;x.strokeStyle='#5e554b';x.lineWidth=1.6;x.beginPath();x.ellipse(a,b,k*4.4,k*2.1,0,0,TAU);x.stroke()}}
 x.globalAlpha=1;const t=texOf(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
function strawTex(){
 const W=256,c=canvas(W,W),x=c.getContext('2d'),r=rng(77);x.fillStyle='#b9ae92';x.fillRect(0,0,W,W);x.lineCap='round';
 for(let i=0;i<2600;i++){const X=r()*W,Y=r()*W,l=8+r()*24,a=(r()-.5)*.9;x.globalAlpha=.25+r()*.5;x.strokeStyle=r()<.4?'#7f7253':r()<.7?'#efe6cd':'#cfc3a2';x.lineWidth=.8+r()*1.5;for(const s of [-W,0,W]){x.beginPath();x.moveTo(X+s,Y);x.lineTo(X+s+Math.cos(a)*l,Y+Math.sin(a)*l);x.stroke()}}
 x.globalAlpha=1;const t=texOf(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
/* ящик: рама, доски, укосина и железные уголки */
function crateTex(p){
 const W=256,c=canvas(W,W),x=c.getContext('2d'),r=rng(23),snow=p.id==='snow',dark=p.id==='lava'||p.id==='marsh';
 const A=dark?['#7b5c40','#6a4e36','#8d6b4b']:['#b98a55','#a87a48','#c89a64'];
 for(let i=0;i<5;i++){x.fillStyle=A[i%3];x.fillRect(0,i*W/5,W,W/5);for(let k=0;k<26;k++){x.globalAlpha=.12+r()*.2;x.strokeStyle=r()<.6?'#4c3520':'#ffe3b8';x.lineWidth=1+r()*1.6;const y=i*W/5+r()*W/5;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(W*.3,y+4*r()-2,W*.6,y-4*r()+2,W,y);x.stroke()}x.globalAlpha=.75;x.fillStyle='#33220f';x.fillRect(0,i*W/5-2,W,3.5);x.globalAlpha=1}
 const bar=(a,b,w,h,rot=0)=>{x.save();x.translate(a,b);x.rotate(rot);x.fillStyle='#00000055';x.fillRect(-w/2+4,-h/2+5,w,h);x.fillStyle=A[2];x.fillRect(-w/2,-h/2,w,h);x.fillStyle='#ffffff2e';x.fillRect(-w/2,-h/2,w,3);x.fillStyle='#00000038';x.fillRect(-w/2,h/2-4,w,4);for(let k=0;k<9;k++){x.globalAlpha=.25;x.strokeStyle='#5a3d22';x.lineWidth=1.2;const y=-h/2+r()*h;x.beginPath();x.moveTo(-w/2,y);x.lineTo(w/2,y+(r()-.5)*4);x.stroke()}x.globalAlpha=1;x.restore()};
 bar(W/2,W/2,W*1.18,34,-.785);for(const [a,b,w,h] of [[W/2,17,W,34],[W/2,W-17,W,34]])bar(a,b,w,h);bar(17,W/2,W-60,34,Math.PI/2);bar(W-17,W/2,W-60,34,Math.PI/2);
 for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]){x.save();x.translate(a*W,b*W);x.scale(a?-1:1,b?-1:1);x.fillStyle='#4b5254';x.beginPath();x.moveTo(0,0);x.lineTo(46,0);x.lineTo(46,16);x.lineTo(16,46);x.lineTo(0,46);x.fill();x.fillStyle='#c9d0cf';for(const [u,v] of [[10,10],[34,9],[9,34]]){x.beginPath();x.arc(u,v,3.6,0,TAU);x.fill()}x.restore()}
 if(snow){x.fillStyle='#ffffff30';x.fillRect(0,0,W,W)}
 return texOf(c);
}

/* ---------- формы ---------- */
/* накладываем картинку с той стороны, куда смотрит грань: без швов и развёрток */
function boxUV(g,k){
 const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i)),x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(ay>ax&&ay>az){u[i*2]=x*k;u[i*2+1]=z*k}else if(ax>az){u[i*2]=z*k;u[i*2+1]=y*k}else{u[i*2]=x*k;u[i*2+1]=y*k}}
 g.setAttribute('uv',new THREE.BufferAttribute(u,2));return g;
}
/* цвет по вершинам: темнее у земли (тень в углу), top — чем присыпано сверху */
function tint(g,col,{top=null,from=.62,low=.45,h=0,jit=.08,seed=5}={}){
 const p=g.attributes.position,n=g.attributes.normal,c=new Float32Array(p.count*3),a=new THREE.Color(col),t=top&&new THREE.Color(top).multiplyScalar(1.28),r=rng(seed);g.computeBoundingBox();const H=h||g.boundingBox.max.y;
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),k=(low+(1-low)*smooth(cl(y/(H*.55))))*(1-jit/2+jit*r());COL.copy(a).multiplyScalar(k*1.28);
  if(t){const q=smooth(cl((n.getY(i)-from)/.22));COL.lerp(t,q)}
  c[i*3]=COL.r;c[i*3+1]=COL.g;c[i*3+2]=COL.b;
 }
 g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;
}
const flatIdx=g=>{const o=g.index?g.toNonIndexed():g;return o};
/* камень: шар, с которого срезаны плоскости. Грани выходят крупные, рёбра мягкие, как у настоящего валуна */
function stone(sx,h,sz,seed,{cuts=13,deep=.24,det=3,bands=0}={}){
 const g=new THREE.IcosahedronGeometry(1,det),p=g.attributes.position,r=rng(seed*131+7),P=[];
 for(let i=0;i<cuts;i++){N.set(r()*2-1,(r()*2-1)*.8+.1,r()*2-1).normalize();P.push([N.x,N.y,N.z,1-deep*(.35+.65*r())])}
 P.push([0,1,0,.86]);
 for(let i=0;i<p.count;i++){
  V.fromBufferAttribute(p,i);for(const [a,b,c,d] of P){const k=V.x*a+V.y*b+V.z*c-d;if(k>0){V.x-=a*k;V.y-=b*k;V.z-=c*k}}
  let w=1;if(bands){const y=V.y*bands+Math.sin(V.x*2+V.z*3)*.25;w=.9+.14*Math.abs((y%1+1)%1-.5)*2}
  const y=(V.y+.74)/1.6*h;p.setXYZ(i,V.x*sx*1.12*w,Math.max(-.25,y),V.z*sz*1.12*w);
 }
 return smoothed(g);
}
/* общая нормаль у точек, стоящих рядом: икосаэдр в three.js собран из отдельных треугольников */
function smoothed(g){
 g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,m=new Map(),key=i=>Math.round(p.getX(i)*500)+','+Math.round(p.getY(i)*500)+','+Math.round(p.getZ(i)*500);
 for(let i=0;i<p.count;i++){const k=key(i),q=m.get(k)||[0,0,0];q[0]+=n.getX(i);q[1]+=n.getY(i);q[2]+=n.getZ(i);m.set(k,q)}
 for(let i=0;i<p.count;i++){const q=m.get(key(i)),l=Math.hypot(...q)||1;n.setXYZ(i,q[0]/l,q[1]/l,q[2]/l)}
 return g;
}
const cyl=(a,b,h,n=12,open=false)=>new THREE.CylinderGeometry(a,b,h,n,1,open);
const box=(x,y,z)=>new THREE.BoxGeometry(x,y,z);
/* собрать укрытие: возвращает [поверхность, форма] в своих координатах, низ в y = 0 */
function cover(s,p,seed){
 const r=rng(seed*97+13),out=[],add=(m,g)=>out.push([m,g]),id=p.id;
 const rock={farm:'#9a968a',wood:'#8b8d80',steppe:'#c08350',snow:'#8d9ca4',marsh:'#7f8272',lava:'#5a4f4d',peak:'#9d9a8f'}[id],moss={wood:'#6f8a3f',marsh:'#6f7f42',snow:'#f3f8fa',steppe:'#d8a36c',lava:'#443b3a',peak:'#a9ab7c',farm:'#8f9a5a'}[id];
 if(s.kind==='rock'||s.kind==='snowrock'){
  add('rock',tint(stone(s.r,s.h,s.r,seed),rock,{top:moss,from:id==='snow'?.35:id==='wood'||id==='marsh'?.55:.72,seed}));
  for(let i=0;i<2;i++){const a=r()*TAU,q=s.r*(.22+r()*.16);add('rock',tint(stone(q,q*1.1,q,seed+i+31,{det:1}),rock,{top:moss,from:.6,seed:seed+i}).translate(Math.cos(a)*s.r*1.02,-.03,Math.sin(a)*s.r*1.02))}
 }else if(s.kind==='crag'){
  let y=0;const n=3;for(let i=0;i<n;i++){const h=s.h*[.5,.36,.3][i],q=s.r*[1,.86,.68][i];add('rock',tint(stone(q,h,q,seed+i*7,{bands:3.2,deep:.3}).rotateY(r()*3).translate((r()-.5)*.12,y,(r()-.5)*.12),['#b56f41','#c98a56','#d79c66'][i],{top:'#e2b27c',from:.7,low:i?.8:.45,seed}));y+=h*.86}
 }else if(s.kind==='ice'){
  for(const [q,h,x,z] of [[s.r*.82,s.h,0,0],[s.r*.5,s.h*.62,s.r*.6,.2],[s.r*.42,s.h*.45,-s.r*.55,-.35]])add('ice',tint(stone(q,h,q*.85,seed+Math.round(h*9),{cuts:16,deep:.42,det:2}).rotateY(r()*3).translate(x,0,z),'#9fcfe2',{top:'#f2fbff',from:.5,low:.62,jit:.04,seed}));
 }else if(s.kind==='column'){
  const k=[[0,0,1]];for(let i=0;i<6;i++)k.push([Math.cos(i*TAU/6+.3)*s.r*.62,Math.sin(i*TAU/6+.3)*s.r*.62,.42+r()*.5]);
  k.forEach(([x,z,h],i)=>add('rock',tint(boxed(cyl(s.r*.36,s.r*.38,s.h*h,6).rotateY(.3).translate(x,s.h*h/2,z)),i%2?'#5d5355':'#6a5f60',{top:'#8b7d78',from:.8,low:.35,seed:seed+i})));
 }else if(s.kind==='pillar'){
  add('rock',tint(boxed(box(s.r*2.1,.3,s.r*2.1).translate(0,.15,0)),'#a29d8e',{top:'#b9b39f',seed}));add('rock',tint(boxed(cyl(s.r*.95,s.r*.95,.18,18).translate(0,.39,0)),'#b3ad9b',{low:.8,seed}));
  const H=s.h-.48,g=new THREE.CylinderGeometry(s.r*.72,s.r*.82,H,20,3).translate(0,.48+H/2,0),q=g.attributes.position;
  for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),l=Math.hypot(x,z);if(l>.01){const f=1-.05*(1+Math.cos(Math.atan2(z,x)*10));q.setX(i,x*f);q.setZ(i,z*f)}if(q.getY(i)>s.h-.05)q.setY(i,s.h-.05-.28*(x/s.r+1)*(s.h<2.6?1.4:.35))}
  g.computeVertexNormals();add('rock',tint(boxed(g),'#bdb6a3',{top:'#cdc7b2',low:.6,seed}));
  if(s.h>2.6){add('rock',tint(boxed(box(s.r*1.9,.24,s.r*1.9).translate(0,s.h-.06,0)),'#b0a995',{top:'#c7c0aa',low:.9,seed}))}
  else add('rock',tint(stone(.3,.34,.42,seed+3,{det:1}).translate(s.r*1.15,0,.35),'#b3ad9b',{seed}));
 }else if(s.kind==='stump'){
  const g=new THREE.CylinderGeometry(s.r*.74,s.r*1.02,s.h,18,4).translate(0,s.h/2,0),q=g.attributes.position;
  for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),y=q.getY(i),a=Math.atan2(z,x),f=1+.09*Math.sin(a*5+seed)+(1-cl(y/(s.h*.45)))**2*.34*Math.max(0,Math.sin(a*4+seed*2));if(Math.hypot(x,z)>.02){q.setX(i,x*f);q.setZ(i,z*f)}if(y>s.h-.01)q.setY(i,s.h+Math.sin(a*7+seed)*.05)}
  g.computeVertexNormals();add('bark',tint(boxed(g,true),id==='marsh'?'#6c5b45':'#7d6246',{low:.45,seed}));
  add('wood',tint(boxed(cyl(s.r*.7,s.r*.7,.04,18).translate(0,s.h+.01,0)),id==='marsh'?'#a9956f':'#d3ae78',{low:1,seed}));
  for(const k of [.2,.4,.58])add('wood',tint(boxed(new THREE.TorusGeometry(s.r*k,.012,4,22).rotateX(Math.PI/2).translate(.03,s.h+.03,0)),'#8a6a44',{low:1,seed}));
  for(let i=0;i<4;i++){const a=i*TAU/4+r(),l=s.r*(.5+r()*.35);add('bark',tint(boxed(cyl(.05,.17,l,6).rotateZ(-1.2).translate(l*.45,.12,0).rotateY(a).translate(Math.cos(a)*s.r*.8,0,-Math.sin(a)*s.r*.8),true),'#6f573f',{low:.5,seed}))}
  if(id==='wood')add('rock',tint(stone(s.r*.62,.16,s.r*.5,seed+9,{det:1}).translate(.05,s.h-.03,.1),'#7c9a45',{low:.9,seed}));
 }else if(s.kind==='bale'){
  const w=s.r*1.55,q=s.h/2,g=cyl(q,q,w,26).rotateZ(Math.PI/2).translate(0,q-.04,0);add('straw',tint(boxed(g,true),'#dcb45c',{low:.55,seed}));
  for(const x of [-.3,.3])add('straw',tint(boxed(new THREE.TorusGeometry(q*1.005,.022,5,26).rotateY(Math.PI/2).translate(w*x,q-.04,0)),'#8a7a4a',{low:.8,seed}));
  for(const x of [-1,1])for(const k of [.32,.62])add('straw',tint(boxed(new THREE.TorusGeometry(q*k,.03,4,20).rotateY(Math.PI/2).translate(x*w*.503,q-.04,0)),'#b48f45',{low:.8,seed}));
 }else if(s.kind==='stack'){
  const W=s.r*1.02,H=s.h/3,put=(x,y,z,a)=>add('straw',tint(boxed(box(W,H*.96,W*.62).rotateY(a).translate(x,y*H+H*.48,z)),['#dcb65f','#cfa651','#e4c274'][(seed+y+Math.round(x*3)+9)%3],{low:y?.78:.5,h:H,seed:seed+y}));
  put(-W*.5,0,-W*.33,.05);put(W*.5,0,-W*.33,-.04);put(-W*.5,0,W*.33,0);put(W*.5,0,W*.33,.06);put(-W*.36,1,0,1.5);put(W*.36,1,.03,1.62);put(0,2,.02,.12);
 }
 return out;
}
const boxed=(g,side=false)=>{const o=flatIdx(g);if(!side)o.computeVertexNormals();return o};
/* длинное низкое укрытие вдоль своей оси x */
function rowShape(q,p,seed){
 const r=rng(seed*53+3),L=q.len,out=[],add=(m,g)=>out.push([m,g]);
 if(q.kind==='fence'){
  const n=Math.round(L/1.25);for(let i=0;i<=n;i++)add('wood',tint(boxed(box(.17,1.12,.17).rotateY(r()*.2).translate(-L/2+i*L/n,.5,0)),'#a5825a',{low:.5,seed:seed+i,h:1.1}));
  for(const y of [.38,.8])add('wood',tint(boxed(box(L+.2,.16,.07).rotateZ((r()-.5)*.03).translate(0,y,.09)),'#b8946a',{low:.75,seed}));
  for(let i=0;i<n;i++)add('straw',tint(stone(.42,.34,.34,seed+i,{det:1}).translate(-L/2+(i+.5)*L/n,0,(r()-.5)*.3),'#cdab5c',{low:.6,seed}));
 }else if(q.kind==='log'){
  const a=.37,g=new THREE.CylinderGeometry(a*.92,a*1.04,L,16,5).rotateZ(Math.PI/2),v=g.attributes.position;
  for(let i=0;i<v.count;i++){const y=v.getY(i),z=v.getZ(i),x=v.getX(i),l=Math.hypot(y,z);if(l>.05){const f=1+.06*Math.sin(Math.atan2(z,y)*5+x*2.3);v.setY(i,y*f);v.setZ(i,z*f)}}
  g.computeVertexNormals();g.translate(0,a*.9,0);add('bark',tint(boxed(g,true),p.id==='marsh'?'#65543f':'#7a5f44',{top:p.id==='marsh'?'#6c7a45':'#74904a',from:.72,low:.45,seed}));
  for(const x of [-1,1]){add('wood',tint(boxed(cyl(a*.86,a*.86,.03,16).rotateZ(Math.PI/2).translate(x*(L/2+.005),a*.9,0)),'#cda876',{low:.8,seed}));for(const k of [.35,.65])add('wood',tint(boxed(new THREE.TorusGeometry(a*.86*k,.012,4,18).rotateY(Math.PI/2).translate(x*(L/2+.022),a*.9,0)),'#83623e',{low:1,seed}))}
  for(let i=0;i<3;i++){const x=(r()-.5)*L*.7;add('bark',tint(boxed(cyl(.05,.09,.5,6).rotateX((r()-.5)*1.4).translate(x,a*1.9,(r()-.5)*.2),true),'#6d5540',{low:.7,seed}))}
 }else if(q.kind==='ruin'){
  let x=-L/2;while(x<L/2-.15){const w=Math.min(L/2-x,.5+r()*.45);for(let y=0;y<3;y++){if(y===2&&r()<.55)continue;const h=.34;add('rock',tint(boxed(box(w*.97,h*.97,.62).rotateY((r()-.5)*.08).translate(x+w/2,y*h+h/2,(r()-.5)*.06)),['#b0a894','#a59d8a','#bcb49f'][Math.floor(r()*3)],{top:'#b9b58b',low:y?.85:.55,h:h,seed:seed+y}))}x+=w}
 }else{                                                    /* slab и drift: вытянутый камень или сугроб */
  const snow=q.kind==='drift',col=snow?'#dfeaf0':p.id==='lava'?'#594e4c':p.id==='steppe'?'#bd7f4c':'#94928a';
  add('rock',tint(stone(L/2/1.08,.98,.46,seed,{deep:snow?.08:.26,cuts:snow?6:14}),col,{top:snow?'#f8fcfd':p.id==='steppe'?'#dba66f':'#7d706c',from:snow?.2:.7,low:snow?.72:.45,seed}));
 }
 return out;
}
function merge(list){
 let n=0;for(const g of list)n+=g.attributes.position.count;
 const o=new THREE.BufferGeometry();for(const [k,s] of [['position',3],['normal',3],['color',3],['uv',2]]){const a=new Float32Array(n*s);let i=0;for(const g of list){a.set(g.attributes[k].array,i);i+=g.attributes[k].array.length}o.setAttribute(k,new THREE.BufferAttribute(a,s))}
 for(const g of list)g.dispose();return o;
}

/* ---------- рисунок земли: красный — вытоптанная земля, зелёный — свет и тень, синий — лужа ---------- */
const POOLS={mud:0,ice:1,bog:2,lava:3};
const wob=a=>1+.07*Math.sin(a*3+1.3)+.05*Math.sin(a*7+.4)+.03*Math.sin(a*13);
const base={};                                              /* пятна земли без укрытий: одни на лигу */
function baseOf(rank){
 if(base[rank])return base[rank];for(const k in base)delete base[k];
 const n=256,B=base[rank]=new Float32Array(n*n),h=new Float32Array(33*33),r=rng(5*77+rank*13+5);for(let i=0;i<h.length;i++)h[i]=r();
 const noise=(u,v)=>{const a=((u%32)+32)%32,b=((v%32)+32)%32,i=Math.floor(a),j=Math.floor(b),s=smooth(a-i),t=smooth(b-j),q=(i,j)=>h[(j%32)*33+(i%32)];return(q(i,j)*(1-s)+q(i+1,j)*s)*(1-t)+(q(i,j+1)*(1-s)+q(i+1,j+1)*s)*t};
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const X=((i+.5)/n-.5)*PAINT,Z=((j+.5)/n-.5)*PAINT,l=Math.sqrt(X*X+Z*Z);
  B[j*n+i]=(noise(X*.42+9,Z*.42+3)*.6+noise(X*1.1,Z*1.1)*.4-.5)*1.25+.52*smooth(cl(1-Math.abs(l-RING+.35)/1.1))+.34*cl(1-l/RING)}
 return B;
}
function paintOf(F){
 const n=256,c=canvas(n,n),x=c.getContext('2d'),im=x.createImageData(n,n),D=im.data,e=Float32Array.from(baseOf(F.rank)),s=new Float32Array(n*n).fill(1),w=new Float32Array(n*n);
 const sl=.66,sx=-SUN.x/SUN.y*sl,sz=-SUN.z/SUN.y*sl;                                     /* куда и насколько тянется тень на единицу высоты */
 /* каждое укрытие, лужа и пятно трогают только свой кусочек рисунка: так поле собирается без рывка */
 const px=v=>(v/PAINT+.5)*n,near=(x0,x1,z0,z1,fn)=>{const a=Math.max(0,Math.floor(px(x0))),b=Math.min(n-1,Math.ceil(px(x1))),c=Math.max(0,Math.floor(px(z0))),d=Math.min(n-1,Math.ceil(px(z1)));for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)fn(((i+.5)/n-.5)*PAINT,((j+.5)/n-.5)*PAINT,j*n+i)};
 for(const [a,b,q] of [[-4,0,1.7],[4,0,1.7],...F.spots.map(s=>[s.x,s.z,1.1]),...F.balls.map(s=>[s.x,s.z,.8])]){const R=q*1.6;near(a-R,a+R,b-R,b+R,(X,Z,i)=>{e[i]+=.5*smooth(cl(1-Math.sqrt((X-a)**2+(Z-b)**2)/R))})}
 for(const o of F.solids){
  const L=o.h,ex=sx*L,ez=sz*L,m=o.r+.85,LL=(sx*sx+sz*sz)*L;
  near(o.x+Math.min(0,ex)-m,o.x+Math.max(0,ex)+m,o.z+Math.min(0,ez)-m,o.z+Math.max(0,ez)+m,(X,Z,i)=>{
   const dx=X-o.x,dz=Z-o.z,d=Math.sqrt(dx*dx+dz*dz);if(d<o.r+.8)s[i]=Math.min(s[i],.42+.58*smooth(cl((d-o.r*.82)/.85)));
   const t=cl((dx*sx+dz*sz)/LL),q=Math.sqrt((dx-ex*t)**2+(dz-ez*t)**2);if(q<o.r+.3)s[i]=Math.min(s[i],1-.5*smooth(cl((o.r*(1-.12*t)+.16-q)/.36)));
  });
 }
 for(const o of F.pools){const m=o.r*1.35+1.7;near(o.x-m,o.x+m,o.z-m,o.z+m,(X,Z,i)=>{const dx=X-o.x,dz=Z-o.z,d=Math.sqrt(dx*dx+dz*dz);w[i]=Math.max(w[i],cl(.5+(o.r*wob(Math.atan2(dz,dx)+o.x)-d)/1.6));e[i]+=.6*smooth(cl(1-(d-o.r)/.7))})}
 for(let j=0,i=0;j<n;j++)for(let k=0;k<n;k++,i++){const X=((k+.5)/n-.5)*PAINT,Z=((j+.5)/n-.5)*PAINT,q=i*4;D[q]=255*cl(.42+e[i]*.55)*smooth(cl((12.6-Math.sqrt(X*X+Z*Z))/1.2));D[q+1]=255*s[i];D[q+2]=255*w[i];D[q+3]=255}
 x.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;return t;
}
/* высота земли, как она нарисована: в круге — та же, что в расчёте, за кругом поднимается вал или обрывается склон */
export function groundAt(F,x,z){
 const l=Math.hypot(x,z),h=heightAt(F,x,z);if(l<RING+.35)return h;
 const a=Math.atan2(z,x),v=.72+.28*Math.sin(a*3+F.rank)+.18*Math.sin(a*7+1.7),rim=RIM[F.rank],k=smooth(cl((l-RING-.35)/(rim<0?2.6:3.4)));
 return h*(1-k)+rim*v*k+(rim>0?.35*Math.sin(l*.7+a*5)*cl((l-RING-3)/4):0);
}
function groundGeo(F){
 const S=108,rr=[];for(let q=0;q<RING+3.6;q+=.4)rr.push(q);for(const q of [13.4,14.6,16.2,18.5,21.5,26,33,R])rr.push(q);
 const P=[0,groundAt(F,0,0),0],U=[0,0],I=[];
 rr.slice(1).forEach((q,j)=>{for(let i=0;i<S;i++){const a=(i+(j%2)*.5)*TAU/S,x=Math.cos(a)*q,z=Math.sin(a)*q;P.push(x,groundAt(F,x,z),z);U.push(x/2.7,z/2.7)}});
 for(let i=0;i<S;i++)I.push(0,1+(i+1)%S,1+i);
 for(let j=0;j<rr.length-2;j++)for(let i=0;i<S;i++){const a=1+j*S+i,b=1+j*S+(i+1)%S,c=1+(j+1)*S+i,d=1+(j+1)*S+(i+1)%S;if(j%2)I.push(a,b,d,a,d,c);else I.push(a,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;
}
const LIQ=[/* цвет, второй цвет, шероховатость, свечение */['#5a4128','#7a5a38',.28,0],['#a9d3e6','#eef9fd',.09,0],['#26301c','#5b6b34',.12,0],['#d8380a','#ffc02c',.9,1]];
export const FLOW={uTime:{value:0}};
function groundMat(F,p){
 const snow=p.id==='snow',rep=(name,make)=>once(p,'f_'+name,()=>{const q=texOf(make());q.wrapS=q.wrapT=THREE.RepeatWrapping;q.anisotropy=8;return q});
 const m=new THREE.MeshStandardMaterial({map:rep('edge',()=>soil(p.edge,snow||p.crack||p.mesa?'dirt':'grass',4242)),roughness:.95,metalness:0,envMapIntensity:.4});
 const q=LIQ[POOLS[F.pools[0]?.kind]??0],u={tB:{value:rep('earth',()=>{const c=soil(p.earth,'dirt',777);if(p.crack)cracks(c,p.crack,99);return c})},tM:{value:paintOf(F)},uL1:{value:new THREE.Color(q[0])},uL2:{value:new THREE.Color(q[1])},uLR:{value:q[2]},uHot:{value:q[3]},uSat:{value:p.id==='steppe'?.62:.88},uDim:{value:{steppe:.8,snow:.9,marsh:.86,lava:.95,peak:.66}[p.id]||.84},uTime:FLOW.uTime};
 m.userData.paint=u.tM.value;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u);
  s.fragmentShader='uniform sampler2D tB,tM;uniform vec3 uL1,uL2;uniform float uLR,uHot,uTime,uSat,uDim;float gLiq,gLava;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
    vec2 wp=vMapUv*2.7;vec3 mk=texture2D(tM,wp/${PAINT.toFixed(1)}+.5).rgb;
    vec3 a=texture2D(map,vMapUv).rgb,b=texture2D(tB,vMapUv*1.08).rgb;
    a*=.72+.56*texture2D(map,vMapUv*.19+.31).g/max(.05,texture2D(map,vec2(.5),6.).g);b*=.78+.44*texture2D(tB,vMapUv*.23).g/max(.05,texture2D(tB,vec2(.5),6.).g);
    float lum=dot(a,vec3(.4))-dot(b,vec3(.2)),mx=smoothstep(.40,.62,mk.r+lum*.5);
    vec3 g=mix(a,b,mx);g=mix(vec3(dot(g,vec3(.3,.59,.11))),g,uSat)*uDim;
    float n1=texture2D(tB,wp*.13+vec2(uTime*.012,uTime*.007)).g,n2=texture2D(tB,wp*.31-vec2(uTime*.01,uTime*.016)).g,av=max(.04,texture2D(tB,vec2(.5),6.).g);
    gLiq=smoothstep(.485,.515,mk.b+(n2/av-1.)*.02);float deep=smoothstep(.5,.8,mk.b),rim=smoothstep(.43,.49,mk.b)*(1.-gLiq);
    float wav=clamp(n1/av*.75+n2/av*.5-.72,0.,1.);
    vec3 lq=mix(uL1,uL2,uHot>.5?smoothstep(.30,.72,wav):wav*.8*(1.-deep*.45));if(uHot>.5)lq=mix(vec3(.055,.018,.012),lq,smoothstep(.10,.30,wav+.12*(1.-deep)));
    gLava=uHot*gLiq;
    g*=1.-rim*(uHot>.5?.55:.35);
    g=mix(g,lq,gLiq*(uHot>.5?1.:.93));
    diffuseColor.rgb*=g*mix(mix(.34,1.06,mk.g),1.,gLava);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,uLR,gLiq*.95);')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gLava*diffuseColor.rgb*(.62+.16*sin(uTime*1.7+wp.x*2.+wp.y));diffuseColor.rgb*=1.-gLava*.93;totalEmissiveRadiance+=uHot*(1.-gLiq)*smoothstep(.34,.5,mk.b)*vec3(.55,.13,.02)*1.2;');
 };
 m.customProgramCacheKey=()=>'field';return m;
}

/* ---------- за кругом: то же, что вокруг прежней арены, только дальше и по склону ---------- */
const COUNT={pine:46,snowpine:46,rock:26,snowrock:24,boulder:18,bale:10,stump:13,column:20,fence:34,pool:0,tuft:150,dry:110,reed:120};
function around(g,F,p){
 for(const kind of p.props){
  const r=rng(kind.length*7919+p.id.length*31),n=COUNT[kind],grass=kind==='tuft'||kind==='dry'||kind==='reed';if(!n)continue;let geo,mat;
  if(grass){const a=new THREE.PlaneGeometry(1,1).translate(0,.5,0),b=a.clone().rotateY(Math.PI/2);geo=new THREE.BufferGeometry();for(const k of ['position','normal','uv'])geo.setAttribute(k,new THREE.Float32BufferAttribute([...a.attributes[k].array,...b.attributes[k].array],k==='uv'?2:3));geo.setIndex([...a.index.array,...[...b.index.array].map(i=>i+4)]);{const q=geo.attributes.normal;for(let i=0;i<q.count;i++)q.setXYZ(i,0,1,0)}
   mat=new THREE.MeshLambertMaterial({map:once(p,kind,()=>tuftTex(kind)),alphaTest:.45,side:THREE.DoubleSide})}
  else{geo=SHAPE[kind](p);mat=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:kind!=='bale'})}
  holed(mat,grass);
  const m=new THREE.InstancedMesh(geo,mat,n);
  for(let i=0;i<n;i++){
   const far=/pine|boulder|column/.test(kind),a=r()*TAU;let q=far?RING+3.6+r()*9:RING+(kind==='rock'||kind==='snowrock'||kind==='bale'||kind==='stump'?1.5+r()*3:.55+r()*4),s=.8+r()*.6,ry=r()*TAU,x=Math.cos(a)*q,z=Math.sin(a)*q,ok=true;
   if(kind==='fence'){const k=TAU/n,b=i*k,rr=RING+1.35,x2=Math.cos(b+k)*rr,z2=Math.sin(b+k)*rr;x=Math.cos(b)*rr;z=Math.sin(b)*rr;ry=-Math.atan2(z2-z,x2-x);s=1;SC.set(Math.hypot(x2-x,z2-z)/2.62,1.05,1)}
   else if(grass){
    /* треть травы — на самом поле, у камней и у края: сразу видно, что земля живая */
    if(i%3===0){const c=F.solids[Math.floor(r()*F.solids.length)],d=c.r+.12+r()*.45,b=r()*TAU;x=c.x+Math.cos(b)*d;z=c.z+Math.sin(b)*d;ok=Math.hypot(x,z)<RING+2&&!F.pools.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+.3)}
    const d=Math.hypot(x,z)<RING?.62:1;SC.set(s*.62*d,s*(kind==='reed'?1.15:.42)*d,s*.62*d);
   }else SC.set(s*(far?1.15:1),s*(.85+r()*.4)*(far?1.15:1),s*(far?1.15:1));
   if(!ok)SC.setScalar(0);
   const y=groundAt(F,x,z);if(p.id==='peak'&&Math.hypot(x,z)>RING+1)SC.setScalar(0);
   m.setMatrixAt(i,M.compose(V.set(x,y-.03,z),Q.setFromEuler(E.set(0,ry,0)),SC));m.setColorAt(i,COL.setScalar(.84+r()*.26));
  }
  m.frustumCulled=false;m.userData.place=true;g.add(m);
 }
}
/* под вершиной плывут облака */
function cloudSea(p){
 const t=once(p,'f_sea',()=>{const c=canvas(256,256),x=c.getContext('2d'),r=rng(5);x.fillStyle='#e9e4da';x.fillRect(0,0,256,256);for(let i=0;i<110;i++){const a=r()*256,b=r()*256,q=14+r()*34,l=r()<.6?'#ffffff':'#cfd9e0';for(const u of [-256,0,256])for(const v of [-256,0,256]){const g=x.createRadialGradient(a+u,b+v,0,a+u,b+v,q);g.addColorStop(0,l);g.addColorStop(1,l+'00');x.globalAlpha=.4;x.fillStyle=g;x.fillRect(a+u-q,b+v-q,q*2,q*2)}}const q=texOf(c);q.wrapS=q.wrapT=THREE.RepeatWrapping;q.repeat.setScalar(7);return q});
 const m=new THREE.Mesh(new THREE.CircleGeometry(R,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));m.position.y=-3.1;return m;
}

/* ---------- предметы, ящики, грибы, находки ---------- */
function ballGeo(p){
 const id=p.id,k=.42;
 if(id==='farm'){const g=new THREE.SphereGeometry(k,26,14),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),f=1-.10*Math.pow(Math.abs(Math.cos(Math.atan2(z,x)*5)),6);q.setXYZ(i,x*f*1.08,q.getY(i)*.82*(1-.12*Math.max(0,1-Math.hypot(x,z)/.16)),z*f*1.08)}g.computeVertexNormals();
  return merge([boxUV(tint(boxed(g,true),'#d9772a',{low:.62,h:.34,seed:3}),.6),boxUV(tint(boxed(cyl(.035,.07,.16,7).rotateZ(.25).translate(0,.38,0)),'#6d7a3a',{low:.9,seed:2}),1)])}
 if(id==='marsh'){const g=new THREE.CylinderGeometry(.33,.33,.78,18,4),q=g.attributes.position;for(let i=0;i<q.count;i++){const y=q.getY(i),f=1.14-.34*(y/.39)**2*.5;q.setX(i,q.getX(i)*f);q.setZ(i,q.getZ(i)*f)}g.computeVertexNormals();
  return merge([boxUV(tint(boxed(g,true),'#8a6845',{low:.75,seed:3}),1.1),...[-.2,.2].map(y=>boxUV(tint(boxed(new THREE.TorusGeometry(.375,.028,6,22).rotateX(Math.PI/2).translate(0,y,0),true),'#59605f',{low:.9,seed:4}),1))])}
 const col={wood:'#7c7f70',steppe:'#c58a57',snow:'#eef5f8',lava:'#4d4341',peak:'#b7b09c'}[id],g=stone(k*.92,k*2,k*.92,id.length*5,{det:2,deep:id==='snow'?.05:.2,cuts:id==='snow'?5:12}).translate(0,-k,0);
 tint(g,col,{top:id==='wood'?'#7f9a4c':null,low:.72,h:.5,seed:9});
 if(id==='lava'){const q=g.attributes.position,c=g.attributes.color;for(let i=0;i<q.count;i++){const v=cl(-q.getY(i)*2.6-.25+.35*Math.sin(q.getX(i)*9+q.getZ(i)*7));c.setXYZ(i,c.getX(i)*(1-v)+2.6*v,c.getY(i)*(1-v)+.5*v,c.getZ(i)*(1-v)+.07*v)}}
 return boxUV(g,.8);
}
const extrude=(sh,d=.12)=>{const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:3,curveSegments:10});g.center();return g};
function findGeo(kind){
 const s=new THREE.Shape();
 if(kind==='heal'){s.moveTo(0,-.36);s.bezierCurveTo(-.14,-.2,-.42,-.04,-.42,.16);s.bezierCurveTo(-.42,.42,-.1,.44,0,.2);s.bezierCurveTo(.1,.44,.42,.42,.42,.16);s.bezierCurveTo(.42,-.04,.14,-.2,0,-.36)}
 else if(kind==='ult'){[[.08,.46],[-.28,-.06],[-.03,-.06],[-.1,-.46],[.29,.1],[.04,.1],[.16,.46]].forEach((q,i)=>s[i?'lineTo':'moveTo'](...q));s.closePath()}
 else{s.moveTo(-.3,.4);s.quadraticCurveTo(-.02,.36,.1,.1);s.quadraticCurveTo(.18,-.16,.06,-.46);s.quadraticCurveTo(.34,-.2,.36,.1);s.quadraticCurveTo(.36,.36,.08,.44);s.quadraticCurveTo(-.12,.48,-.3,.4)}
 return extrude(s,kind==='might'?.16:.12);
}
export const FIND_COLOR={heal:0x5fd06a,ult:0xffd23e,might:0xff7a5a};
const KINDS=['heal','ult','might'];
function beamTex(){const c=canvas(4,64),x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,'#fff0');g.addColorStop(.7,'#ffffff55');g.addColorStop(1,'#ffffffcc');x.fillStyle=g;x.fillRect(0,0,4,64);return new THREE.CanvasTexture(c)}
/* круг на земле: повторяет рельеф под собой наклоном */
function discMesh(n,geo,mat){const m=new THREE.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.renderOrder=1;for(let i=0;i<n;i++)m.setMatrixAt(i,M.makeScale(0,0,0));return m}
const lay=(color,opacity)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
export function slope(F,x,z,out=N){const e=.35;return out.set(groundAt(F,x-e,z)-groundAt(F,x+e,z),e*2,groundAt(F,x,z-e)-groundAt(F,x,z+e)).normalize()}

/* ---------- собрать поле ---------- */
export function buildField(F){
 const p=PLACES[F.rank],g=new THREE.Group(),u=g.userData={key:F.key,n:F.rank,p,F},shade=[];
 const k=R/26,Hc=15.6*k,sky=new THREE.Mesh(new THREE.CylinderGeometry(R,R,Hc,48,1,true),new THREE.MeshBasicMaterial({map:once(p,'sky',()=>panorama(p)),side:THREE.BackSide,fog:false,toneMapped:false}));
 sky.position.y=Hc/2-Hc*(1-HOR)+(F.rank===6?-1.6:1.1);sky.renderOrder=-5;g.add(sky);
 const lid=new THREE.Mesh(new THREE.CircleGeometry(R,32).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:p.sky[0],fog:false,toneMapped:false}));lid.position.y=sky.position.y+Hc/2-.02;g.add(lid);
 const ground=new THREE.Mesh(groundGeo(F),groundMat(F,p));ground.receiveShadow=true;g.add(ground);
 if(F.rank===6)g.add(cloudSea(p));
 /* укрытия */
 const bag={rock:[],wood:[],bark:[],straw:[],ice:[]};let seed=3;
 const put=(list,x,z,yaw)=>{const y=groundAt(F,x,z);for(const [m,geo] of list){const q=flatIdx(geo);boxUV(q,m==='rock'?.42:m==='straw'?.62:.5);if(m==='bark'){const a=q.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getY(i)*1.5,a.getX(i)*.8)}q.rotateY(yaw).translate(x,y-.05,z);bag[m].push(q)}};
 for(const s of F.solids){seed++;if(s.kind!=='row')put(cover(s,p,seed),s.x,s.z,(seed*2.399)%TAU)}
 for(const q of F.rows){seed++;put(rowShape(q,p,seed),q.x,q.z,q.yaw)}
 const std=(name,o={})=>holed(new THREE.MeshStandardMaterial({map:name,vertexColors:true,roughness:.93,metalness:0,envMapIntensity:.55,...o}));
 const tex={rock:()=>once(p,'f_rock',rockTex),wood:()=>once(p,'f_wood',woodTex),straw:()=>once(p,'f_straw',strawTex)};
 for(const [name,list] of Object.entries(bag)){if(!list.length)continue;const m=new THREE.Mesh(merge(list),std(tex[name==='ice'?'rock':name==='bark'?'wood':name](),name==='ice'?{roughness:.16,envMapIntensity:1.3}:{}));m.receiveShadow=true;m.userData.place=true;g.add(m)}
 around(g,F,p);
 /* ящики и предметы */
 const nC=F.crates.length,nB=F.balls.length;
 const cg=boxed(new THREE.BoxGeometry(.84,.84,.84).translate(0,.42,0));tint(cg,'#ffffff',{low:.55,h:.84,jit:.03,seed:4});
 u.crates=new THREE.InstancedMesh(cg,holed(new THREE.MeshStandardMaterial({map:once(p,'f_crate',()=>crateTex(p)),vertexColors:true,roughness:.85,envMapIntensity:.5})),Math.max(1,nC));u.crates.castShadow=true;
 u.balls=new THREE.InstancedMesh(ballGeo(p),std(p.id==='marsh'?tex.wood():tex.rock(),p.id==='snow'?{roughness:.8}:{}),nB+6);u.balls.castShadow=true;
 u.rings=discMesh(nB,new THREE.RingGeometry(.58,.66,28).rotateX(-Math.PI/2),lay(0xffffff,.42));
 u.blobs=discMesh(nB+nC+6,new THREE.CircleGeometry(.62,20).rotateX(-Math.PI/2),lay(0x0c1410,.3));
 u.pose=[...F.crates.map((c,i)=>({c,yaw:i*1.7,s:1})),...F.balls.map((c,i)=>({c,yaw:i*2.1,s:1}))];
 g.add(u.crates,u.balls,u.rings,u.blobs);for(const m of [u.crates,u.balls])m.frustumCulled=false;
 /* грибы-батуты */
 if(F.pads.length){
  const cap=new THREE.SphereGeometry(.74,24,10,0,TAU,0,Math.PI/2).scale(1,.5,1).translate(0,.2,0),dots=[];for(let i=0;i<9;i++){const a=i*2.4,q=.16+.44*((i*37)%10)/10,y=.2+.37*Math.sqrt(Math.max(0,1-(q/.74)**2));dots.push([new THREE.SphereGeometry(.075+.03*(i%3),8,5).scale(1,.35,1).translate(Math.cos(a)*q,y,Math.sin(a)*q),'#f6efdf',1])}
  const geo=glue([[cap,'#c8412f',.62],[cyl(.3,.38,.3,14).translate(0,.13,0),'#efe3cc',.6],...dots]);
  u.pads=new THREE.InstancedMesh(geo,holed(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45,envMapIntensity:.7})),F.pads.length);u.pads.castShadow=true;u.pads.frustumCulled=false;u.padS=F.pads.map(()=>({n:0,v:0,s:0}));g.add(u.pads);
 }
 /* находки: знак над землёй, круг и столб света, чтобы видеть издалека */
 u.finds={};for(const kind of KINDS){const m=new THREE.InstancedMesh(findGeo(kind),new THREE.MeshStandardMaterial({color:FIND_COLOR[kind],emissive:FIND_COLOR[kind],emissiveIntensity:.35,roughness:.35}),6);m.frustumCulled=false;g.add(m);u.finds[kind]=m}
 u.beams=new THREE.InstancedMesh(new THREE.CylinderGeometry(.42,.5,1,20,1,true).translate(0,.5,0),new THREE.MeshBasicMaterial({map:beamTex(),transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,fog:false}),12);u.beams.frustumCulled=false;u.beams.renderOrder=2;
 u.halo=discMesh(12,new THREE.RingGeometry(.5,.62,32).rotateX(-Math.PI/2),lay(0xffffff,.85));g.add(u.beams,u.halo);
 /* камнепад, газ: круги-предупреждения и то, что падает */
 u.warnF=discMesh(8,new THREE.CircleGeometry(1,30).rotateX(-Math.PI/2),lay(0xf2f0dc,.3));u.warnR=discMesh(8,new THREE.RingGeometry(.93,1,36).rotateX(-Math.PI/2),lay(0xfff6d8,.95));
 if(F.wild?.kind==='rocks'){u.stones=new THREE.InstancedMesh(boxUV(tint(stone(.62,1.2,.62,77,{det:2}),'#b9764a',{low:.7,seed:3}),.5),std(tex.rock()),8);u.stones.frustumCulled=false;u.stones.castShadow=true;g.add(u.stones)}
 g.add(u.warnF,u.warnR);
 /* пыльца, снег, искры; ветер на вершине виден полосами */
 const D=110,pos=new Float32Array(D*3);for(let i=0;i<D;i++){const a=Math.random()*TAU,q=Math.sqrt(Math.random())*(RING+3);pos[i*3]=Math.cos(a)*q;pos[i*3+1]=Math.random()*5;pos[i*3+2]=Math.sin(a)*q}
 const dc=canvas(32,32);{const x=dc.getContext('2d'),q=x.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(1,'#fff0');x.fillStyle=q;x.fillRect(0,0,32,32)}
 const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(pos,3));u.dust=new THREE.Points(dg,new THREE.PointsMaterial({color:p.mote,size:p.fall?.09:.06,map:new THREE.CanvasTexture(dc),transparent:true,opacity:p.fall?.95:.7,depthWrite:false}));u.dust.frustumCulled=false;g.add(u.dust);
 if(F.wild?.kind==='wind'){u.gust=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7,.035),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}),34);u.gust.frustumCulled=false;u.gustP=Array.from({length:34},()=>[Math.random()*20-10,.3+Math.random()*2.6,Math.random()*20-10]);g.add(u.gust)}
 return g;
}
export function dropField(g){if(!g)return;const m=g.children.find(o=>o.material?.userData?.paint)?.material;m?.userData.paint.dispose();dropPlace(g)}

/* ---------- кадр: что сейчас на поле ---------- */
const flatAt=(m,i,F,x,z,s,yaw=0,lift=.05)=>{m.setMatrixAt(i,M.compose(V.set(x,groundAt(F,x,z)+lift,z),Q.setFromUnitVectors(UP,slope(F,x,z)),SC.set(s,1,s)))};
/* рисуются только занятые места набора; пустой набор телефон не трогает */
const none=(m,n)=>{m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true};
export function stirField(g,sp,p,t,dt){
 const u=g.userData,F=u.F;FLOW.uTime.value=t;
 let nb=0,nc=0,bl=0,nr=0;
 for(const q of u.pose){
  const c=(q.c.kindC??=u.pose.indexOf(q)<F.crates.length),live=(c?sp.crates[nc]:sp.balls[nb]);
  q.s+=((live&&!live.off?1:0)-q.s)*(live?.off?1:Math.min(1,dt*9));const y=groundAt(F,q.c.x,q.c.z),s=q.s;
  if(c){u.crates.setMatrixAt(nc,M.compose(V.set(q.c.x,y-.03,q.c.z),Q.setFromEuler(E.set(0,q.yaw,0)),SC.setScalar(Math.max(1e-4,s))));nc++}
  else{
   const l=Math.hypot(q.c.x-p.px,q.c.z-p.pz),hot=l<1.5&&!live?.off;
   u.balls.setMatrixAt(nb,M.compose(V.set(q.c.x,y+.36,q.c.z),Q.setFromEuler(E.set(0,q.yaw,0)),SC.setScalar(Math.max(1e-4,s))));
   flatAt(u.rings,nr,F,q.c.x,q.c.z,s*(hot?1.12+.08*Math.sin(t*9):1));u.rings.setColorAt(nr,COL.set(hot?0xffe27a:0xffffff));nr++;nb++;
  }
  flatAt(u.blobs,bl++,F,q.c.x,q.c.z,s*(c?1.05:.9),0,.03);
 }
 none(u.crates,nc);none(u.rings,nr);if(u.rings.instanceColor)u.rings.instanceColor.needsUpdate=true;
 for(const q of sp.fly.slice(0,6)){
  const y=groundAt(F,q.x,q.z)+.72+(q.toy?Math.sin(Math.min(1,q.t*2.2)*Math.PI)*.35:0);
  u.balls.setMatrixAt(nb++,M.compose(V.set(q.x,y,q.z),Q.setFromAxisAngle(N.set(q.uz,0,-q.ux),q.t*(q.toy?14:20)),SC.setScalar(q.toy?1:.72)));flatAt(u.blobs,bl++,F,q.x,q.z,.7,0,.03);
 }
 none(u.balls,nb);none(u.blobs,bl);
 if(u.pads){F.pads.forEach((c,i)=>{const s=u.padS[i],q=sp.pads[i];if(q.n!==s.n){s.n=q.n;s.s=-.45;s.v=0}s.v+=(-s.s*190-s.v*9)*dt;s.s+=s.v*dt;u.pads.setMatrixAt(i,M.compose(V.set(c.x,groundAt(F,c.x,c.z)-.04,c.z),Q.setFromEuler(E.set(0,i,0)),SC.set(1-s.s*.35,1+s.s,1-s.s*.35)))});u.pads.instanceMatrix.needsUpdate=true}
 const cnt={heal:0,ult:0,might:0};let bm=0;
 for(const i of sp.items){
  if(bm>=12||cnt[i.kind]>=6)continue;
  const y=groundAt(F,i.x,i.z),s=Math.min(1,i.t*4)*(i.small?.62:1)*(i.t>13?.75+.25*Math.sin(t*16):1),m=u.finds[i.kind];
  m.setMatrixAt(cnt[i.kind]++,M.compose(V.set(i.x,y+.72*(i.small?.8:1)+Math.sin(t*3+i.x)*.07+Math.max(0,1-i.t*3)*1.2,i.z),Q.setFromEuler(E.set(0,t*2,0)),SC.setScalar(s)));
  COL.set(FIND_COLOR[i.kind]);u.beams.setMatrixAt(bm,M.compose(V.set(i.x,y,i.z),Q.identity(),SC.set(s,i.small?1.1:3.4,s)));u.beams.setColorAt(bm,COL);
  flatAt(u.halo,bm,F,i.x,i.z,s*(1.05+.08*Math.sin(t*4)));u.halo.setColorAt(bm,COL);bm++;
 }
 for(const k of KINDS)none(u.finds[k],cnt[k]);none(u.beams,bm);none(u.halo,bm);if(u.beams.instanceColor){u.beams.instanceColor.needsUpdate=true;u.halo.instanceColor.needsUpdate=true}
 let w=0;for(const c of sp.falls.slice(0,8)){
  const q=cl(c.t/c.total),gas=c.kind==='gas';COL.set(gas?0xc9e86a:0xfff0c0);
  flatAt(u.warnF,w,F,c.x,c.z,c.r*q);flatAt(u.warnR,w,F,c.x,c.z,c.r);u.warnF.setColorAt(w,COL);u.warnR.setColorAt(w,COL.set(q>.72&&Math.sin(t*30)>0?0xffffff:gas?0xd8f27a:0xffd98a));
  if(u.stones){const h=Math.max(0,1-(c.total-c.t)/.42);u.stones.setMatrixAt(w,M.compose(V.set(c.x,groundAt(F,c.x,c.z)+(1-h*h)*13+.1,c.z),Q.setFromEuler(E.set(t*5,c.x,t*3)),SC.setScalar(h>0?1:1e-4)))}
  w++;
 }
 none(u.warnF,w);none(u.warnR,w);if(u.warnF.instanceColor){u.warnF.instanceColor.needsUpdate=u.warnR.instanceColor.needsUpdate=true}if(u.stones)none(u.stones,w);
 /* воздух */
 const W=sp.wind,blow=W?W.t<W.warn?.25:cl((W.end-W.t)*2):0,a=u.dust.geometry.attributes.position,v=u.p.fall?-.55:u.p.rise?.5:0;
 u.dust.rotation.y=blow?u.dust.rotation.y:u.dust.rotation.y+dt*.03;
 if(v){for(let i=0;i<a.count;i++){let y=a.getY(i)+v*dt*(.7+(i%5)*.15);if(y<0)y=5;else if(y>5)y=0;a.setY(i,y)}a.needsUpdate=true}
 if(u.gust){
  u.gust.material.opacity+=(blow*.5-u.gust.material.opacity)*Math.min(1,dt*5);
  if(W){const yaw=Math.atan2(-W.z,W.x);Q.setFromEuler(E.set(-.5,yaw,0));u.gustP.forEach((q,i)=>{const s=(W.t<W.warn?5:15)*(1+(i%4)*.18);q[0]+=W.x*s*dt;q[2]+=W.z*s*dt;if(q[0]*W.x+q[2]*W.z>11){const k=Math.random()*20-10;q[0]=-W.x*11-W.z*k;q[2]=-W.z*11+W.x*k}u.gust.setMatrixAt(i,M.compose(V.set(...q),Q,SC.set(1,1,1)))});u.gust.instanceMatrix.needsUpdate=true}
 }
}
export function lightField(scene,g,key,hemi){
 const p=g.userData.p;scene.background=null;const c=new THREE.Color(p.sky[2]);
 scene.fog=scene.fog||new THREE.Fog(c,15,46);scene.fog.color.copy(c);scene.fog.near=p.near?14:17;scene.fog.far=p.near?46:50;
 key.color.set(p.sun);key.userData.base=p.sunI;key.intensity=p.sunI;hemi.color.set(p.air[0]);hemi.groundColor.set(p.air[1]);hemi.intensity=p.air[2];
}

/* ---------- опасная зона: сетка, которая ложится на рельеф ----------
   Рисует шейдер: край, заливка до текущего мига и бегущие стрелки. Укрытие обрывает полосу: там жёлтый край */
const ZU=14,ZV=16;
export function zoneMesh(){
 const n=(ZU+1)*(ZV+1),g=new THREE.BufferGeometry(),I=[];g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('q',new THREE.BufferAttribute(new Float32Array(n*4),4));
 for(let i=0;i<ZU;i++)for(let j=0;j<ZV;j++){const a=i*(ZV+1)+j,b=a+ZV+1;I.push(a,b,a+1,b,b+1,a+1)}g.setIndex(I);
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,
  uniforms:{uK:{value:0},uC:{value:new THREE.Color()},uE:{value:new THREE.Color()},uT:{value:0},uKind:{value:0},uHit:{value:0},uA:{value:1}},
  vertexShader:'attribute vec4 q;varying vec4 v;void main(){v=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  /* v: доля пути, расстояние до бокового края, расстояние до дальнего края, пройдено единиц */
  fragmentShader:`varying vec4 v;uniform float uK,uT,uKind,uHit,uA;uniform vec3 uC,uE;
   void main(){float side=min(v.y,v.z),e=1.-smoothstep(.035,.075,side);if(uKind<.5)e=max(e,1.-smoothstep(.035,.075,v.w));
    float f=step(v.x,uK),a=.22+.30*f+.10*smoothstep(uK-.12,uK,v.x)*f;
    if(uKind<1.5){float s=fract((v.w-abs(v.y-v.y)*0.-uT*3.2)*.8);a+=.10*smoothstep(.5,.56,s)*(1.-smoothstep(.8,.86,s));}
    float h=uHit*(1.-smoothstep(.10,.22,v.z));vec3 c=mix(mix(uC,uE,e),vec3(1.,.92,.55),h);gl_FragColor=vec4(c,max(max(a,e*.95),h)*uA);}`}));
 m.frustumCulled=false;m.renderOrder=1;m.visible=false;return m;
}
export function drapeZone(m,F,z,k,hot,t){
 const P=m.geometry.attributes.position,A=m.geometry.attributes.q,c=Math.cos(z.yaw),s=-Math.sin(z.yaw);let n=0;
 for(let i=0;i<=ZU;i++)for(let j=0;j<=ZV;j++){
  const a=i/ZU,b=j/ZV;let x,q,d1,d2,w;
  if(z.kind==='disc'){const an=b*TAU,l=a*z.r;x=z.x+Math.cos(an)*l;q=z.z+Math.sin(an)*l;d1=9;d2=z.r-l;w=l}
  else if(z.kind==='cone'){const an=z.yaw-z.half+2*z.half*b,L=z.rays[Math.round(b*(z.rays.length-1))],l=a*L;x=z.ox+Math.cos(an)*l;q=z.oz-Math.sin(an)*l;d1=Math.min(b,1-b)*2*z.half*Math.max(l,.2);d2=L-l;w=l}
  else{const l=a*z.len,o=(b*2-1)*z.half;x=z.ox+c*l-s*o;q=z.oz+s*l+c*o;d1=z.half-Math.abs(o);d2=z.len-l;w=l}
  P.setXYZ(n,x,groundAt(F,x,q)+.06,q);A.setXYZW(n,a,d1,d2,w);n++;
 }
 P.needsUpdate=A.needsUpdate=true;const u=m.material.uniforms;u.uK.value=k;u.uT.value=t;u.uKind.value=z.kind==='disc'?2:z.kind==='cone'?1:0;u.uHit.value=z.hit?1:0;
 u.uC.value.set(hot?0xf2b52e:0xe0301f);u.uE.value.set(hot?0xffe27a:0xff8a72);u.uA.value=hot?.8+.2*Math.sin(t*26):.92;m.visible=true;
}
/* граница поля: полоса мела по рельефу */
export function chalkGeo(F){
 const n=132,P=[],U=[],I=[];for(let i=0;i<=n;i++){const a=i*TAU/n;for(const q of [RING+.32,RING+.52]){const x=Math.cos(a)*q,z=Math.sin(a)*q;P.push(x,groundAt(F,x,z)+.03,z);U.push(i/6,q>RING+.4?1:0)}if(i<n)I.push(i*2,i*2+2,i*2+1,i*2+1,i*2+2,i*2+3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g;
}
