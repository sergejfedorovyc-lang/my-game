/* ============================================================
   Поле боя: большой круг с холмами, укрытиями и опасными местами.
   Здесь только места и числа, без картинки (её рисует js/render3d/field3d.js),
   поэтому бои на этом поле можно считать тысячами.

   У каждой лиги две раскладки и их зеркала. Записана одна половина, вторая повёрнута на полкруга:
   у обоих бойцов поле одинаковое. Единица длины — половина роста гуся.
   ============================================================ */
import { clamp } from '../core/utils.js';

export const RING=9;                      /* радиус поля, раньше было 3,6 */
export const GIRTH=.5;                    /* ближе этого к укрытию боец не подходит */
export const START=4;                     /* где стоят бойцы в начале: по обе стороны от середины */
const TAU=Math.PI*2,smooth=t=>t*t*(3-2*t);

/* ---------- раскладки ----------
   S — укрытия [вид, x, z, радиус, высота]; L — низкие длинные [вид, x, z, поворот в градусах, длина];
   M — холмы [x, z, радиус, высота]; P — места на земле [вид, x, z, радиус];
   B — предметы, которые от удара летят во врага; C — ящики; U — грибы-батуты; I — где появляются находки.
   S1, M1, P1, I1 — то же в середине поля, без второй половины. */
const PLAN=[
 [ /* ферма: рулоны сена, изгороди, лужи */
  {S:[['bale',-1.3,3.5,.9,1.6],['bale',-6.1,-3.7,.9,1.6],['stack',-5.7,4.9,1.15,2.1]],L:[['fence',-3.3,-5.6,25,2.6]],M:[[-3.4,7.2,2.7,.75]],P:[['mud',-2.2,-2.6,1.25]],B:[[-3.5,1.7],[-.9,-5.2]],C:[[-7.4,.6],[-3,6.2]],I:[[-.4,6.4],[-5.6,-6.1]],I1:[[0,0]]},
  {S:[['stack',-2.6,-3.3,1.15,2.1],['bale',-6.7,2.9,.9,1.6]],S1:[['bale',0,0,.95,1.6]],L:[['fence',-2.6,5,-20,2.6],['fence',-5.7,-6,60,2]],M:[[-6.6,-1.8,2.3,.65]],P:[['mud',-1.4,2.4,1]],B:[[-4.4,2],[-1.2,-6.6]],C:[[-7.3,-4.2],[-.5,7.4]],I:[[-4.6,5.9],[-.6,-4.7]]}
 ],
 [ /* лес: мшистые камни, поваленные стволы, пни и грибы-батуты */
  {S:[['rock',-1.6,-3.5,1.05,1.6],['stump',-5.9,3.2,.75,1.4],['rock',-6.7,-3.6,.85,1.3]],L:[['log',-2.3,4.7,-28,3]],M:[[-4,-6.6,2.6,.95],[-7,6.2,2.3,.6]],B:[[-3.2,1.9],[-3.7,-1.9]],C:[[-7.6,-.4],[-.6,7.4]],U:[[-.9,2.1],[-4.8,-5]],I:[[-5,5.7],[-1.3,-6.4]],I1:[[0,0]]},
  {S:[['rock',-5.6,-3.4,1.1,1.7],['stump',-2.6,3.1,.75,1.4]],S1:[['rock',0,0,1.15,1.8]],L:[['log',-1.4,-4.9,35,3],['log',-6.3,4.4,70,2.4]],M:[[-3.4,6.9,2.7,1]],B:[[-4.5,1.9],[-2.5,-1.7]],C:[[-7.7,-1],[-.2,5.6]],U:[[-6.6,-5.7],[-3.4,-3.2]],I:[[-4.2,5],[-3.6,-7]]}
 ],
 [ /* каньон: столбы песчаника и камнепад */
  {S:[['crag',-1.9,-3.5,1.05,2.7],['rock',-5.9,3.4,1.05,1.6],['crag',-6.6,-4.3,.85,2.3]],L:[['slab',-1.7,5.2,12,2.3]],M:[[-3.9,6.9,2.7,1.15],[-7,.2,1.9,.7]],B:[[-3.3,2],[-3.9,-2.1],[-.8,-6.5]],C:[[-7.6,-2],[-4.2,-6.8]],I:[[-3.8,5.2],[-1.2,-5.4]],I1:[[0,0]]},
  {S:[['rock',-3.3,4,1,1.5],['crag',-6.2,-3.3,1,2.6]],S1:[['crag',0,0,1.05,2.9]],L:[['slab',-2,-3.9,-35,2.3]],M:[[-6.7,3.8,2.6,1.2],[-2.2,-7,2.3,.9]],B:[[-2.4,1.5],[-4.6,-1.9]],C:[[-7.6,.6],[-.6,6.8]],I:[[-4.7,-6.1],[-.6,4.3]]}
 ],
 [ /* снег: каток, ледяные глыбы, снежки */
  {S:[['ice',-2.7,3.7,.9,1.9],['snowrock',-6.3,-3.3,1.05,1.6],['ice',-5.7,4.7,.7,1.5]],L:[['drift',-2.2,-5.7,18,2.6]],M:[[-6.6,-6,2.6,1],[-7,2,1.9,.7]],P:[['ice',-1.3,-1.4,1.9]],P1:[['ice',0,0,2.1]],B:[[-4.1,1.8],[-4,-2.1]],C:[[-7.7,-.6],[-.3,6.7]],I:[[-3.6,5.9],[-4.4,-4.2]],I1:[[0,0]]},
  {S:[['snowrock',-2,-3.7,1,1.6],['ice',-6.2,-2.9,.85,1.8]],S1:[['ice',0,0,.95,2]],L:[['drift',-6.1,4.9,60,2.6]],M:[[-3.3,6.9,2.7,1.1]],P:[['ice',-3,2.6,1.7],['ice',-1,3.6,1.5]],B:[[-4.6,-1.7],[-.9,-6.3]],C:[[-7.7,1.6],[-5,-6]],I:[[-1.8,4.8],[-3.9,-5.9]]}
 ],
 [ /* болото: топь, пни, ядовитые пузыри */
  {S:[['stump',-2,-3.4,.8,1.6],['rock',-6.4,3.1,.95,1.4],['stump',-6,-4.6,.75,1.5]],L:[['log',-2.2,4.1,30,3]],M:[[-4.2,6.9,2.5,.8],[-7,-.7,1.9,.55]],P:[['bog',-4.6,-2.2,1.45],['bog',-1.4,1.7,1.2]],B:[[-3.4,1.9],[-.7,-5.7]],C:[[-7.7,1.2],[-3.4,-6.7]],I:[[-4.3,5.2],[-3.9,-4.7]],I1:[[0,0]]},
  {S:[['rock',-5.7,-3.4,1,1.5],['stump',-3,3.4,.8,1.6]],S1:[['stump',0,0,.95,1.8]],L:[['log',-1.9,-4.4,-30,3]],M:[[-6.7,3.6,2.5,.85]],P:[['bog',-1.2,5.6,1.6],['bog',-3.4,-2,1.15]],B:[[-4.5,1.7],[-1.7,2]],C:[[-7.7,-.6],[-4.7,-6.5]],I:[[-5,5.6],[-1.4,-6.6]]}
 ],
 [ /* вулкан: озёра лавы и базальтовые столбы */
  {S:[['column',-1.9,3.7,.95,2.3],['column',-6.4,-3.5,.95,2.4],['rock',-6,4.4,.9,1.4]],L:[['slab',-1.9,-5.9,20,2.3]],M:[[-3.8,7,2.5,1],[-7.1,.6,1.9,.8]],P:[['lava',-2.6,-2.9,1.35],['lava',-3.8,1.9,.9]],B:[[-5.2,-1.2],[-.9,-4.3]],C:[[-7.6,-1.8],[-.5,6.9]],I:[[-3.7,5.1],[-4.6,-5.4]],I1:[[0,0]]},
  {S:[['column',-2.3,-3.5,1,2.5],['rock',-5.8,3.5,1,1.5]],S1:[['column',0,0,.95,2.5]],L:[['slab',-5.5,-5.8,45,2.1]],M:[[-3.5,6.8,2.4,1.05],[-7,-2.1,1.9,.8]],P:[['lava',-1.9,3.1,1.35],['lava',-4.6,-2.4,.85]],B:[[-4.5,1.7],[-.7,-6.2]],C:[[-7.7,.6],[-3.2,-6.9]],I:[[-3.8,4.9],[-1.2,-5]]}
 ],
 [ /* вершина: старые колонны, крутые холмы, порывы ветра */
  {S:[['pillar',-1.8,-3.3,.7,3],['rock',-6.2,3.3,1,1.6],['pillar',-6.1,-3.8,.7,2.2]],L:[['ruin',-2.1,4.3,-18,2.9]],M:[[-4.1,6.9,2.7,1.35],[-3.6,-6.9,2.2,1]],B:[[-3.3,1.8],[-4,-1.8]],C:[[-7.7,-.6],[-.4,6.8]],I:[[-4.5,5],[-1.4,-5.6]],I1:[[0,0]]},
  {S:[['pillar',-3.1,3.3,.7,3],['rock',-5.9,-3.3,1.05,1.7]],S1:[['pillar',0,0,.8,3.2]],L:[['ruin',-1.7,-4.5,30,2.9]],M:[[-6.7,3.7,2.6,1.4],[-3.7,-7.1,2.1,.9]],B:[[-4.5,1.7],[-2.2,-1.5]],C:[[-7.7,.3],[-.6,6.6]],I:[[-3.9,5.4],[-4.4,-5.3]]}
 ]
];
/* как поле живёт само по себе: камни сверху, пузыри газа, ветер; every — через сколько секунд */
export const WILD=[null,null,{kind:'rocks',every:10,first:9,n:3},null,{kind:'gas',every:9,first:8,n:3},null,{kind:'wind',every:11,first:9}];
const ROUGH=[.06,.09,.1,.07,.07,.08,.1];                 /* мелкие неровности земли */
const POOL={mud:-.1,ice:-.16,bog:-.16,lava:-.2};          /* насколько ниже земли лежит лужа */

/* ---------- собрать поле ---------- */
const made=new Map();
export const layoutOf=(rank,seed)=>{const n=Math.abs(Math.floor(Number(seed)||0));return{rank:clamp(rank|0,0,6),plan:n%2,flip:(n>>1)%2}};
export function field(rank,seed){
 const {plan,flip}=layoutOf(rank,seed),r=clamp(rank|0,0,6),key=r+'|'+plan+'|'+flip;
 if(!made.has(key))made.set(key,make(PLAN[r][plan],r,key,flip?-1:1));
 return made.get(key);
}
function make(p,rank,key,fz){
 const F={key,rank,wild:WILD[rank],solids:[],mounds:[],pools:[],balls:[],crates:[],pads:[],spots:[],rows:[]};
 const both=(list,fn)=>{for(const a of list||[]){fn(a,1);fn(a,-1)}},one=(list,fn)=>{for(const a of list||[])fn(a,1)};
 const solid=(a,k)=>F.solids.push({kind:a[0],x:a[1]*k,z:a[2]*k*fz,r:a[3],h:a[4]});
 both(p.S,solid);one(p.S1,solid);
 both(p.L,(a,k)=>{                                        /* длинное укрытие — цепочка кругов */
  const an=a[3]*Math.PI/180,c=Math.cos(an),s=Math.sin(an)*fz,r=.36,n=Math.max(2,Math.round((a[4]-r*2)/.5)+1),row={kind:a[0],x:a[1]*k,z:a[2]*k*fz,yaw:Math.atan2(-s*k,c*k),len:a[4],h:.95};
  F.rows.push(row);
  for(let i=0;i<n;i++){const d=(i/(n-1)-.5)*(a[4]-r*2);F.solids.push({kind:'row',x:row.x+c*k*d,z:row.z+s*k*d,r,h:.95,row})}
 });
 const mound=(a,k)=>F.mounds.push({x:a[0]*k,z:a[1]*k*fz,r:a[2],h:a[3]});both(p.M,mound);one(p.M1,mound);
 const pool=(a,k)=>F.pools.push({kind:a[0],x:a[1]*k,z:a[2]*k*fz,r:a[3]});both(p.P,pool);one(p.P1,pool);
 const at=l=>(a,k)=>l.push({x:a[0]*k,z:a[1]*k*fz});
 both(p.B,at(F.balls));both(p.C,at(F.crates));both(p.U,at(F.pads));both(p.I,at(F.spots));one(p.I1,at(F.spots));
 F.rough=ROUGH[rank];
 F.lava=F.pools.filter(q=>q.kind==='lava');
 graph(F);
 return F;
}

/* ---------- рельеф ---------- */
export function hillAt(F,x,z){
 let h=0;for(const m of F.mounds){const d=Math.hypot(x-m.x,z-m.z);if(d<m.r)h+=m.h*smooth(clamp((m.r-d)/(m.r*.66),0,1))}
 return h;
}
export function heightAt(F,x,z){
 let h=hillAt(F,x,z)+F.rough*(Math.sin(x*.83+1.7)*Math.cos(z*.71)+.6*Math.sin(x*1.7-z*1.3));
 for(const q of F.pools){const d=Math.hypot(x-q.x,z-q.z);if(d<q.r*1.5){const w=smooth(clamp((q.r*1.5-d)/(q.r*.5),0,1));h=h*(1-w)+POOL[q.kind]*w}}
 return h;
}
/* что под лапами: '' или вид лужи */
export function poolAt(F,x,z){for(const q of F.pools)if((x-q.x)**2+(z-q.z)**2<(q.r*.94)**2)return q.kind;return ''}

/* ---------- лучи и столкновения ----------
   Луч из точки (x, z) в сторону (ux, uz): до какого круга из list он дойдёт первым */
export function ray(list,x,z,ux,uz,len,R){
 let best=len,hit=null;
 for(const s of list){
  if(s.off)continue;
  const dx=s.x-x,dz=s.z-z,t=dx*ux+dz*uz;if(t<=0)continue;
  const q=(s.r+R)**2-(dx*dx+dz*dz-t*t);if(q<=0)continue;
  const d=Math.max(0,t-Math.sqrt(q));if(d<best){best=d;hit=s}
 }
 return{d:best,hit};
}
export function clear(list,x,z,tx,tz,R){
 const dx=tx-x,dz=tz-z,l=Math.hypot(dx,dz);if(l<1e-4)return true;
 return !ray(list,x,z,dx/l,dz/l,l,R).hit;
}
/* вытолкнуть бойца из укрытий; возвращает последнее, в которое он упёрся */
export function pushOut(list,f,R=GIRTH){
 let hit=null;
 for(let k=0;k<3;k++){
  let any=false;
  for(const s of list){
   if(s.off)continue;
   const dx=f.px-s.x,dz=f.pz-s.z,m=s.r+R,q=dx*dx+dz*dz;if(q>=m*m)continue;
   const d=Math.sqrt(q);if(d>1e-4){f.px=s.x+dx/d*m;f.pz=s.z+dz/d*m}else f.px=s.x+m;
   hit=s;any=true;
  }
  if(!any)break;
 }
 return hit;
}

/* ---------- дорога в обход ----------
   Точки вокруг каждого укрытия и озера лавы; расстояния между ними считаются один раз на раскладку */
const AVOID=.25;
const walls=F=>F.walls||(F.walls=[...F.solids,...F.lava.map(q=>({x:q.x,z:q.z,r:q.r+AVOID-GIRTH+.1,lava:true}))]);
function graph(F){
 const W=walls(F),N=[];
 for(const s of W){
  const m=s.r+GIRTH,rr=m+.17,k=Math.max(6,Math.ceil(Math.PI/Math.acos((m+.04)/rr)));
  for(let i=0;i<k;i++){const x=s.x+Math.cos(i*TAU/k)*rr,z=s.z+Math.sin(i*TAU/k)*rr;
   if(Math.hypot(x,z)>RING-.15||W.some(o=>o!==s&&Math.hypot(o.x-x,o.z-z)<o.r+GIRTH+.03)||N.some(n=>Math.hypot(n.x-x,n.z-z)<.35))continue;
   N.push({x,z})}
 }
 const n=N.length,D=new Float32Array(n*n).fill(1e9);
 for(let i=0;i<n;i++){D[i*n+i]=0;for(let j=i+1;j<n;j++)if(clear(W,N[i].x,N[i].z,N[j].x,N[j].z,GIRTH+.01))D[i*n+j]=D[j*n+i]=Math.hypot(N[i].x-N[j].x,N[i].z-N[j].z)}
 for(let k=0;k<n;k++)for(let i=0;i<n;i++){const a=D[i*n+k];if(a<1e8)for(let j=0;j<n;j++){const d=a+D[k*n+j];if(d<D[i*n+j])D[i*n+j]=d}}
 F.nodes=N;F.dist=D;
}
/* куда бежать прямо сейчас, чтобы добраться до (tx, tz); l — длина всей дороги */
export function wayTo(F,x,z,tx,tz){
 const near=W=>W.filter(s=>{const m=s.r+GIRTH-.08;return(s.x-x)**2+(s.z-z)**2>m*m&&(s.x-tx)**2+(s.z-tz)**2>m*m});
 const W=near(walls(F)),R=GIRTH-.08,l=Math.hypot(tx-x,tz-z);
 if(clear(W,x,z,tx,tz,R))return{x:tx,z:tz,l};
 const N=F.nodes,n=N.length,A=[],B=[];
 for(let i=0;i<n;i++){const a=N[i];if(clear(W,x,z,a.x,a.z,R))A.push([i,Math.hypot(a.x-x,a.z-z)]);if(clear(W,a.x,a.z,tx,tz,R))B.push([i,Math.hypot(a.x-tx,a.z-tz)])}
 let best=1e8,go=null;
 for(const [i,a] of A)for(const [j,c] of B){const d=a+F.dist[i*n+j]+c;if(d<best){best=d;go=i}}
 return go===null?{x:tx,z:tz,l:l+6,lost:true}:{x:N[go].x,z:N[go].z,l:best};
}
/* для проверок: все раскладки сразу */
export const allFields=()=>PLAN.flatMap((a,r)=>a.flatMap((_,p)=>[0,1].map(f=>field(r,p+f*2))));
