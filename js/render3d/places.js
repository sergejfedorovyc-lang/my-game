/* ============================================================
   Места: у каждой лиги своё. Одно и то же место видно и за героем на
   главном экране, и в бою. Всё рисует код: небо и дали — одна широкая
   картинка на цилиндре, земля — повторяющаяся плитка, вокруг простые
   предметы одним набором на вид, чтобы телефон рисовал их за пару вызовов.
   Цвет неба у горизонта, туман и дальняя земля совпадают: шва не видно.
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';
import { T } from '../core/i18n.js';

const TAU=Math.PI*2;
/* sky: верх, середина, горизонт; hills: дальние и ближние холмы; earth/edge: круг боя и земля вокруг;
   sun: цвет, сила; air: рассеянный свет сверху и отсвет земли; props: что стоит вокруг */
export const PLACES=[
 {id:'farm',n:['Ферма','Ферма','Farm'],sky:['#6fa9cf','#a9cbd6','#f3e3bf'],hills:['#a9b98d','#7f9a5e'],trees:'#5f7d46',earth:['#8f7250','#7b6043','#a58761'],edge:['#86a04c','#728c3e','#9bb35c'],
  sun:0xfff0d2,sunI:2.7,air:[0xdcecf2,0x6f6545,1.15],glow:[.26,'#fff2cf'],props:['fence','bale','tuft'],mote:0xfff3c4},
 {id:'wood',n:['Лесная поляна','Лісова галявина','Forest clearing'],sky:['#5f95a3','#9cc3b8','#dfe8c6'],hills:['#7fa387','#527a5a'],trees:'#37593f',earth:['#7b6a4a','#69583c','#8f7d5a'],edge:['#5d7f3e','#4c6b33','#73934c'],
  sun:0xfff3cf,sunI:2.5,air:[0xd2ebdf,0x4d5a38,1.1],glow:[.7,'#fbf6cf'],props:['pine','rock','tuft'],mote:0xf4ffc9},
 {id:'steppe',n:['Каньон','Каньйон','Canyon'],sky:['#4f97b8','#a7cbc9','#ffd59a'],hills:['#d79a68','#b3663c'],trees:'',earth:['#a6774f','#8f6340','#ba8a60'],edge:['#a87243','#925f35','#bb8957'],
  sun:0xffe0b0,sunI:2.9,air:[0xe5eef0,0x8a5a34,1.1],glow:[.42,'#fff0c4'],mesa:true,props:['boulder','rock','dry'],mote:0xffe2ab},
 {id:'snow',n:['Снежный перевал','Сніжний перевал','Snow pass'],sky:['#5b93bb','#a5cbe0','#eef4f2'],hills:['#c3d7e0','#93b3c4'],trees:'#5b7f8a',earth:['#aebfc8','#98adb8','#c4d2d8'],edge:['#c3d2d9','#afc1ca','#d9e3e7'],
  sun:0xfff6e4,sunI:2.1,air:[0xd9ecf8,0x8fa5af,.95],glow:[.3,'#ffffff'],peaks:true,props:['snowpine','snowrock'],mote:0xffffff,fall:true},
 {id:'marsh',n:['Туманное болото','Туманне болото','Misty marsh'],sky:['#7fa19a','#b3c6b3','#e6e2bd'],hills:['#94ab93','#6f8b74'],trees:'#506c58',earth:['#6d6a48','#5a583a','#83805a'],edge:['#6b7a45','#586638','#82915a'],
  sun:0xfff0c8,sunI:2.1,air:[0xdde8d6,0x50553a,1.2],glow:[.5,'#fbf3cd'],props:['reed','stump','pool'],mote:0xe9f7b6,near:7},
 {id:'lava',n:['Вулкан','Вулкан','Volcano'],sky:['#33363c','#7d5a4c','#f0a15e'],hills:['#6b4a42','#443436'],trees:'',earth:['#574c49','#463d3b','#6b5e59'],edge:['#3f3a3a','#322e2f','#524a49'],
  sun:0xffd2a0,sunI:2.4,air:[0xd9c3b4,0x6b3a22,1.0],glow:[.55,'#ffd08a'],peaks:true,crack:'#ff7a2a',props:['column','rock'],mote:0xff9a3c,rise:true},
 {id:'peak',n:['Вершина','Вершина','Summit'],sky:['#2f6f9e','#83b7cf','#ffe3b6'],hills:['#f3e7d2','#dcd6cc'],trees:'',earth:['#8f8f86','#7b7b73','#a6a69b'],edge:['#7f8b72','#6d785f','#949f84'],
  sun:0xfff0d0,sunI:2.9,air:[0xdcecf6,0x77725f,1.1],glow:[.62,'#fff6d8'],clouds:true,props:['boulder','rock','tuft'],mote:0xfff6da}
];
export const placeName=n=>T(...PLACES[n%PLACES.length].n);
/* чего беречься на поле каждой лиги (правила: js/battle/field.js и wild.js) */
const RISK=[['лужи замедляют','калюжі сповільнюють','puddles slow you down'],['грибы подбрасывают вверх','гриби підкидають угору','mushrooms launch you up'],['сверху падают камни','згори падає каміння','rocks fall from above'],['лёд скользкий','лід слизький','the ice is slippery'],['топь замедляет и пускает газ','трясовина сповільнює й пускає газ','the bog slows you and leaks gas'],['лава жжёт','лава пече','lava burns'],['ветер сносит, прячься за колонны','вітер зносить, ховайся за колони','wind pushes you, hide behind columns']];
export const riskName=n=>T(...RISK[n%RISK.length]);

/* ---------- кисти ---------- */
export const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
export const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
export const texOf=c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
/* картинки одного места общие у главного экрана и арены; сменилась лига — прежние освобождаем */
const kept=new Map();let keptId='';
export function once(p,name,make){
 if(keptId!==p.id){for(const t of kept.values())t.dispose();kept.clear();keptId=p.id}
 if(!kept.has(name)){const t=make();t.userData.kept=true;kept.set(name,t)}
 return kept.get(name);
}
/* ломаная гряда, сходится на краях картинки */
function ridge(x,W,y,amp,step,rnd,fill,base,sharp=false){
 const n=Math.round(W/step),v=Array.from({length:n},()=>rnd());
 x.beginPath();x.moveTo(0,base);
 for(let i=0;i<=n;i++){
  const a=v[i%n],b=v[(i+1)%n],X=i*step;
  if(!i)x.lineTo(0,y-a*amp);
  if(sharp)x.lineTo(X,y-a*amp);
  else x.quadraticCurveTo(X,y-a*amp,X+step/2,y-(a+b)/2*amp);
 }
 x.lineTo(W,base);x.closePath();x.fillStyle=fill;x.fill();
}
/* небо и дали: горизонт на HOR высоты картинки */
export const HOR=.72;
export function panorama(p){
 const W=2048,H=512,c=canvas(W,H),x=c.getContext('2d'),rnd=rng(p.id.length*977+p.id.charCodeAt(0)),hy=H*HOR;
 const g=x.createLinearGradient(0,0,0,hy);g.addColorStop(0,p.sky[0]);g.addColorStop(.55,p.sky[1]);g.addColorStop(1,p.sky[2]);x.fillStyle=g;x.fillRect(0,0,W,H);
 {const gx=p.glow[0]*W;for(const s of [-W,0,W]){const q=x.createRadialGradient(gx+s,hy*.62,8,gx+s,hy*.62,430);q.addColorStop(0,p.glow[1]);q.addColorStop(.09,p.glow[1]+'cc');q.addColorStop(1,p.glow[1]+'00');x.fillStyle=q;x.fillRect(0,0,W,H)}}
 /* облака: вытянутые мягкие пятна */
 const puff=(cx,cy,r,a,col)=>{for(const s of [-W,0,W]){if(cx+s<-r*2||cx+s>W+r*2)continue;x.save();x.translate(cx+s,cy);x.scale(2.6,1);const q=x.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,col);q.addColorStop(1,col.slice(0,7)+'00');x.globalAlpha=a;x.fillStyle=q;x.fillRect(-r,-r,r*2,r*2);x.restore()}};
 const cc=p.id==='lava'?'#4a3d3d':'#ffffff';
 for(let i=0;i<15;i++){const cx=rnd()*W,cy=40+rnd()*hy*.55,r=22+rnd()*34;for(let k=0;k<5;k++)puff(cx+(rnd()-.5)*150,cy+(rnd()-.5)*16,r*(.6+rnd()*.6),.32,cc)}
 if(p.peaks){ridge(x,W,hy-26,150,128,rnd,p.hills[0],H,true);
  if(p.id==='lava'){x.save();x.translate(W*.55,hy-20);x.fillStyle='#392c2e';x.beginPath();x.moveTo(-190,20);x.lineTo(-46,-172);x.lineTo(46,-168);x.lineTo(200,20);x.fill();const q=x.createRadialGradient(0,-176,4,0,-176,120);q.addColorStop(0,'#ffb057');q.addColorStop(1,'#ffb05700');x.fillStyle=q;x.fillRect(-130,-300,260,240);x.strokeStyle='#ff8a3a';x.lineWidth=5;x.lineCap='round';x.beginPath();x.moveTo(-10,-168);x.lineTo(-26,-110);x.lineTo(-8,-70);x.lineTo(-34,-22);x.moveTo(16,-168);x.lineTo(34,-120);x.lineTo(28,-84);x.stroke();x.restore()}}
 if(p.mesa)for(let i=0;i<13;i++){const X=i*W/13+rnd()*70,w=60+rnd()*120,h=46+rnd()*92,l=x.createLinearGradient(0,hy-h,0,hy);l.addColorStop(0,p.hills[i%2]);l.addColorStop(1,p.sky[2]);for(const s of [0,-W]){x.fillStyle=l;x.beginPath();x.moveTo(X+s,hy+6);x.lineTo(X+s+w*.13,hy-h*.92);x.lineTo(X+s+w*.2,hy-h);x.lineTo(X+s+w*.84,hy-h);x.lineTo(X+s+w,hy+6);x.fill()}}
 if(p.clouds){for(let i=0;i<90;i++)puff(rnd()*W,hy+4-rnd()*46,34+rnd()*40,.55,i%3?'#ffffff':'#ffe9c9')}
 else{ridge(x,W,hy-8,p.peaks?46:64,170.67,rnd,p.hills[0],H);ridge(x,W,hy+2,38,113.78,rnd,p.hills[1],H)}
 /* кромка леса: много острых ёлок или круглых крон одним цветом */
 if(p.trees){x.fillStyle=p.trees;const pine=/wood|snow/.test(p.id);
  for(let i=0;i<(pine?330:230);i++){const X=rnd()*W,h=(pine?22:14)+rnd()*(pine?34:18),y=hy+9;x.globalAlpha=.8+rnd()*.2;for(const s of [0,-W])if(X+s>-40){x.beginPath();if(pine){x.moveTo(X+s-h*.24,y);x.lineTo(X+s,y-h);x.lineTo(X+s+h*.24,y);x.fill()}else{x.ellipse(X+s,y-h*.45,h*.72,h*.62,0,0,TAU);x.fill()}}}x.globalAlpha=1}
 /* дымка у земли: дали уходят в цвет тумана */
 const f=x.createLinearGradient(0,hy-60,0,hy+10);f.addColorStop(0,p.sky[2]+'00');f.addColorStop(1,p.sky[2]+(p.near?'f2':'b8'));x.fillStyle=f;x.fillRect(0,hy-60,W,70);x.fillStyle=p.sky[2];x.fillRect(0,hy+9,W,H);
 const t=texOf(c);t.wrapS=THREE.RepeatWrapping;return t;
}
/* земля: пятна трёх тонов, камешки, травинки. Плитка сходится со всех сторон */
export function soil(tone,kind,seed){
 const W=512,c=canvas(W,W),x=c.getContext('2d'),rnd=rng(seed);x.fillStyle=tone[0];x.fillRect(0,0,W,W);
 const wrap=(px,py,r,fn)=>{for(const a of [-W,0,W])for(const b of [-W,0,W])if(px+a>-r&&px+a<W+r&&py+b>-r&&py+b<W+r)fn(px+a,py+b)};
 for(let i=0;i<90;i++){const r=26+rnd()*70,col=tone[1+(i&1)],al=.10+rnd()*.16;wrap(rnd()*W,rnd()*W,r,(a,b)=>{const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,col);g.addColorStop(1,col+'00');x.globalAlpha=al*2;x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2)})}
 if(kind==='grass')for(let i=0;i<5200;i++){const l=4+rnd()*11,an=-Math.PI/2+(rnd()-.5)*1.5,X=rnd()*W,Y=rnd()*W,q=rnd();x.globalAlpha=.3+rnd()*.45;x.strokeStyle=q<.42?tone[1]:q<.86?tone[2]:'#e9e2a0';x.lineWidth=.8+rnd()*1.1;wrap(X,Y,14,(a,b)=>{x.beginPath();x.moveTo(a,b);x.lineTo(a+Math.cos(an)*l,b+Math.sin(an)*l);x.stroke()})}
 else{
  for(let i=0;i<2600;i++){x.globalAlpha=.16+rnd()*.3;x.fillStyle=tone[1+(rnd()<.5?1:0)];const r=.6+rnd()*1.7;x.fillRect(rnd()*W,rnd()*W,r,r)}
  for(let i=0;i<95;i++){const r=1.8+rnd()*5,X=rnd()*W,Y=rnd()*W,a=rnd()*3;wrap(X,Y,12,(p,q)=>{x.globalAlpha=.5;x.fillStyle='#00000055';x.beginPath();x.ellipse(p+1.5,q+2,r*1.1,r*.75,a,0,TAU);x.fill();x.globalAlpha=.9;x.fillStyle=tone[2];x.beginPath();x.ellipse(p,q,r,r*.7,a,0,TAU);x.fill();x.globalAlpha=.5;x.fillStyle='#ffffff';x.beginPath();x.ellipse(p-r*.2,q-r*.2,r*.5,r*.28,a,0,TAU);x.fill()})}
 }
 x.globalAlpha=1;return c;
}
/* трещины с жаром для вулкана */
export function cracks(c,col,seed){const x=c.getContext('2d'),W=c.width,rnd=rng(seed);x.lineCap='round';for(let i=0;i<9;i++){let X=40+rnd()*(W-80),Y=40+rnd()*(W-80),a=rnd()*TAU;const P=[[X,Y]];for(let k=0;k<5;k++){a+=(rnd()-.5)*1.5;X+=Math.cos(a)*22;Y+=Math.sin(a)*22;P.push([X,Y])}for(const [w,s,al] of [[9,'#1d1514',.75],[4,col,.85],[1.6,'#ffd48a',.95]]){x.globalAlpha=al;x.strokeStyle=s;x.lineWidth=w;x.beginPath();P.forEach((q,j)=>j?x.lineTo(...q):x.moveTo(...q));x.stroke()}}x.globalAlpha=1}
/* мягкий круг: вытоптанная земля переходит в траву неровным краем */
function patch(seed){
 const c=canvas(256,256),x=c.getContext('2d'),rnd=rng(seed);const g=x.createRadialGradient(128,128,70,128,128,122);g.addColorStop(0,'#fff');g.addColorStop(.55,'#d8d8d8');g.addColorStop(1,'#000');x.fillStyle='#000';x.fillRect(0,0,256,256);x.fillStyle=g;x.beginPath();x.arc(128,128,122,0,TAU);x.fill();
 for(let i=0;i<150;i++){const a=rnd()*TAU,r=88+rnd()*34,q=3+rnd()*9;x.globalAlpha=.35;x.fillStyle=rnd()<.5?'#000':'#fff';x.beginPath();x.arc(128+Math.cos(a)*r,128+Math.sin(a)*r,q,0,TAU);x.fill()}
 return new THREE.CanvasTexture(c);
}

/* ---------- предметы ---------- */
const V=new THREE.Vector3(),Q=new THREE.Quaternion(),E=new THREE.Euler(),SC=new THREE.Vector3(),M=new THREE.Matrix4(),COL=new THREE.Color();
/* склеить простые формы в одну и раскрасить по вершинам: светлее сверху, темнее снизу */
export function glue(list){
 const P=[],N=[],C=[];
 for(const [geo,col,dark=.72] of list){
  const g=geo.index?geo.toNonIndexed():geo;g.computeVertexNormals();g.computeBoundingBox();
  const p=g.attributes.position,n=g.attributes.normal,y0=g.boundingBox.min.y,h=Math.max(.001,g.boundingBox.max.y-y0),a=new THREE.Color(col);
  for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));const k=dark+(1-dark)*(p.getY(i)-y0)/h;C.push(a.r*k,a.g*k,a.b*k)}
  g.dispose();
 }
 const o=new THREE.BufferGeometry();for(const [k,v] of [['position',P],['normal',N],['color',C]])o.setAttribute(k,new THREE.Float32BufferAttribute(v,3));return o;
}
export function lump(r,seed,flat=.72){const g=new THREE.IcosahedronGeometry(r,1),p=g.attributes.position,h=new Map(),rnd=rng(seed);for(let i=0;i<p.count;i++){V.fromBufferAttribute(p,i);const k=V.toArray().map(q=>q.toFixed(3)).join();if(!h.has(k))h.set(k,.78+rnd()*.4);V.multiplyScalar(h.get(k));p.setXYZ(i,V.x,Math.max(-r*.3,V.y*flat),V.z)}return g.translate(0,r*.24,0)}
const cone=(r,h,y,n=7)=>new THREE.ConeGeometry(r,h,n,1,true).translate(0,y,0);
export const SHAPE={
 pine:p=>glue([[new THREE.CylinderGeometry(.09,.14,.7,5).translate(0,.35,0),'#5b4632'],[cone(.95,1.5,1.25),'#3f6b45',.5],[cone(.75,1.35,2.05),'#4a7a4d',.55],[cone(.5,1.15,2.8),'#5a8b58',.6]]),
 snowpine:p=>glue([[new THREE.CylinderGeometry(.09,.14,.7,5).translate(0,.35,0),'#5a4a3e'],[cone(.95,1.5,1.25),'#4c7479',.45],[cone(.78,.62,1.72),'#f1f6f6',.8],[cone(.75,1.35,2.05),'#55808a',.5],[cone(.6,.55,2.5),'#f1f6f6',.8],[cone(.5,1.15,2.8),'#f6fafa',.75]]),
 rock:p=>glue([[lump(.42,31),p.id==='lava'?'#5b504e':p.id==='steppe'?'#b67a49':'#8f9086',.55]]),
 snowrock:p=>glue([[lump(.5,41),'#7f8f97',.6],[lump(.42,41,.5).translate(0,.2,0),'#f4f8f8',.85]]),
 boulder:p=>glue([[lump(1.15,53,1.15),p.id==='steppe'?'#c07c48':'#9b9a8e',.5],[lump(.6,67).translate(1.1,0,.4),p.id==='steppe'?'#ac6a3a':'#86867c',.55]]),
 bale:p=>glue([[new THREE.CylinderGeometry(.5,.5,.95,14).rotateZ(Math.PI/2).translate(0,.5,0),'#dcb75f',.6]]),
 stump:p=>glue([[new THREE.CylinderGeometry(.24,.36,.6,8).translate(0,.3,0),'#6a573f',.6],[new THREE.CylinderGeometry(.225,.225,.03,8).translate(0,.615,0),'#c3a878',1],[new THREE.CylinderGeometry(.05,.09,1.7,5).rotateZ(.35).translate(.5,.75,-.3),'#6f5c45',.6]]),
 column:p=>glue([0,1,2,3,4].map(i=>[new THREE.CylinderGeometry(.34,.34,1.1+((i*37)%50)/28,6).translate(Math.cos(i*1.257)*.6*(i?1:0),.55+((i*37)%50)/56,Math.sin(i*1.257)*.6*(i?1:0)),i%2?'#4e4648':'#5c5355',.45])),
 fence:p=>glue([[new THREE.BoxGeometry(.13,1.05,.13).translate(0,.52,0),'#a98a62',.6],[new THREE.BoxGeometry(2.62,.13,.05).translate(1.3,.8,.02),'#bb9a6e',.85],[new THREE.BoxGeometry(2.62,.13,.05).translate(1.3,.42,.02),'#b08f64',.85]]),
 pool:p=>new THREE.CircleGeometry(1,22).rotateX(-Math.PI/2)
};
/* пучки травы: две скрещенные картинки с прозрачностью */
export function tuftTex(kind){
 const c=canvas(128,128),x=c.getContext('2d'),rnd=rng(kind.length*91+7),pal={tuft:['#6f8f3e','#8aa950','#b8c76c'],dry:['#b98a4c','#d8b06c','#9c6f3a'],reed:['#6d7c42','#8d9a56','#b2b273']}[kind];x.lineCap='round';
 for(let i=0;i<(kind==='reed'?15:30);i++){const b=64+(rnd()-.5)*52,h=(kind==='reed'?74:46)+rnd()*44,l=(rnd()-.5)*46;x.strokeStyle=pal[i%3];x.lineWidth=2.2+rnd()*2.6;x.beginPath();x.moveTo(b,128);x.quadraticCurveTo(b+l*.2,128-h*.6,b+l,128-h);x.stroke();if(kind==='reed'&&i%3===0){x.strokeStyle='#6b4a2c';x.lineWidth=8;x.beginPath();x.moveTo(b+l*.86,128-h*.86);x.lineTo(b+l,128-h);x.stroke()}}
 return texOf(c);
}
const COUNT={pine:26,snowpine:26,rock:20,snowrock:16,boulder:8,bale:7,stump:7,column:13,fence:22,pool:6,tuft:64,dry:44,reed:46};
/* r0 — ближе этого ничего не ставим: там дерутся или стоит герой */
function scatter(g,p,r0,back,tall){
 for(const kind of p.props){
  const rnd=rng(kind.length*7919+p.id.length*31),n=COUNT[kind],grass=kind==='tuft'||kind==='dry'||kind==='reed';
  let geo,mat;
  if(grass){const a=new THREE.PlaneGeometry(1,1).translate(0,.5,0),b=a.clone().rotateY(Math.PI/2);geo=new THREE.BufferGeometry();for(const k of ['position','normal','uv'])geo.setAttribute(k,new THREE.Float32BufferAttribute([...a.attributes[k].array,...b.attributes[k].array],k==='uv'?2:3));geo.setIndex([...a.index.array,...[...b.index.array].map(i=>i+4)]);{const q=geo.attributes.normal;for(let i=0;i<q.count;i++)q.setXYZ(i,0,1,0)}
   mat=new THREE.MeshLambertMaterial({map:once(p,kind,()=>tuftTex(kind)),alphaTest:.45,side:THREE.DoubleSide})}
  else{geo=SHAPE[kind](p);mat=kind==='pool'?new THREE.MeshStandardMaterial({color:0x5c7468,roughness:.12,metalness:.35,transparent:true,opacity:.82}):new THREE.MeshLambertMaterial({vertexColors:true,flatShading:kind!=='bale'})}
  const m=new THREE.InstancedMesh(geo,mat,n);
  for(let i=0;i<n;i++){
   const far=/pine|boulder|column/.test(kind),a=back?-Math.PI/2+(rnd()-.5)*2.6:rnd()*TAU;
   let r=far?tall+rnd()*8:r0+(grass?-.55+rnd()*6:.55+rnd()*5),y=0,s=.8+rnd()*.55,ry=rnd()*TAU,px=Math.cos(a)*r,pz=Math.sin(a)*r;
   if(kind==='fence'){const q=r0+(back?2.3:1.5),k=back?Math.PI/n:TAU/n,b=back?-Math.PI+i*k:i*k,b2=b+k,x2=Math.cos(b2)*q,z2=Math.sin(b2)*q;px=Math.cos(b)*q;pz=Math.sin(b)*q;ry=-Math.atan2(z2-pz,x2-px);s=1;SC.set(Math.hypot(x2-px,z2-pz)/2.62,1,1)}
   else if(kind==='pool'){SC.set(s*(1+rnd()),1,s*(.7+rnd()*.5));y=.012}
   else if(grass)SC.set(s*.62,s*(kind==='reed'?1.15:.42),s*.62);
   else SC.set(s,s*(.85+rnd()*.35),s);
   m.setMatrixAt(i,M.compose(V.set(px,y,pz),Q.setFromEuler(E.set(0,ry,0)),SC));
   m.setColorAt(i,COL.setScalar(.86+rnd()*.24));
  }
  m.instanceMatrix.needsUpdate=true;m.userData.place=true;m.frustumCulled=false;g.add(m);
 }
}

/* ---------- собрать место ----------
   arena — круг боя (радиус r0), иначе витрина на главном экране: предметы только позади героя */
export function buildPlace(n,{r0=4.4,back=false,tall=10.4}={}){
 const p=PLACES[n%PLACES.length],g=new THREE.Group();g.userData={n,p};
 const R=26,Hc=15.6,sky=new THREE.Mesh(new THREE.CylinderGeometry(R,R,Hc,48,1,true),new THREE.MeshBasicMaterial({map:once(p,'sky',()=>panorama(p)),side:THREE.BackSide,fog:false,toneMapped:false}));
 sky.position.y=Hc/2-Hc*(1-HOR)+.55;sky.renderOrder=-5;g.add(sky);
 const lid=new THREE.Mesh(new THREE.CircleGeometry(R,32).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:p.sky[0],fog:false,toneMapped:false}));lid.position.y=sky.position.y+Hc/2-.01;g.add(lid);
 const rep=(name,make,k)=>{const t=once(p,name,()=>{const q=texOf(make());q.wrapS=q.wrapT=THREE.RepeatWrapping;q.anisotropy=8;return q}).clone();t.repeat.setScalar(k);return t};      /* копия делит картинку с оригиналом, повтор у неё свой */
 const snow=p.id==='snow',field=new THREE.Mesh(new THREE.CircleGeometry(R,56),new THREE.MeshStandardMaterial({map:rep('edge',()=>soil(p.edge,snow||p.crack||p.mesa?'dirt':'grass',4242),R*2/2.7),roughness:.95,metalness:0,envMapIntensity:.35}));
 field.rotation.x=-Math.PI/2;field.receiveShadow=true;g.add(field);
 const q=r0+.95,yard=new THREE.Mesh(new THREE.CircleGeometry(q,56),new THREE.MeshStandardMaterial({map:rep('earth',()=>{const c=soil(p.earth,'dirt',777);if(p.crack)cracks(c,p.crack,99);return c},q*2/2.5),alphaMap:once(p,'patch',()=>patch(5)),transparent:true,roughness:.93,metalness:0,envMapIntensity:.35,polygonOffset:true,polygonOffsetFactor:-1}));
 yard.rotation.x=-Math.PI/2;yard.position.y=.004;yard.receiveShadow=true;g.add(yard);
 scatter(g,p,r0,back,tall);
 /* пыльца, снег или искры */
 const D=60,pos=new Float32Array(D*3);for(let i=0;i<D;i++){const a=Math.random()*TAU,r=1.2+Math.random()*6;pos[i*3]=Math.cos(a)*r;pos[i*3+1]=Math.random()*4;pos[i*3+2]=Math.sin(a)*r}
 const dc=canvas(32,32);{const x=dc.getContext('2d'),q=x.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(1,'#fff0');x.fillStyle=q;x.fillRect(0,0,32,32)}
 const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const dust=new THREE.Points(dg,new THREE.PointsMaterial({color:p.mote,size:p.fall?.07:.05,map:new THREE.CanvasTexture(dc),transparent:true,opacity:p.fall?.95:.7,depthWrite:false}));g.add(dust);g.userData.dust=dust;
 return g;
}
/* частицы: снег падает, искры вулкана поднимаются, пыльца плывёт */
export function stirPlace(g,t,dt){
 const u=g?.userData;if(!u?.dust)return;u.dust.rotation.y=t*.03;
 const v=u.p.fall?-.55:u.p.rise?.5:0;if(!v)return;
 const a=u.dust.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)+v*dt*(.7+(i%5)*.15);if(y<0)y=4;else if(y>4)y=0;a.setY(i,y)}a.needsUpdate=true;
}
/* свет места: солнце, небо и дымка */
export function lightPlace(scene,g,key,hemi,near=10,far=27){
 const p=g.userData.p;scene.background=null;const c=new THREE.Color(p.sky[2]);
 scene.fog=scene.fog||new THREE.Fog(c,near,far);scene.fog.color.copy(c);scene.fog.near=p.near||near;scene.fog.far=far;
 key.color.set(p.sun);key.userData.base=p.sunI;key.intensity=p.sunI;hemi.color.set(p.air[0]);hemi.groundColor.set(p.air[1]);hemi.intensity=p.air[2];
}
export function dropPlace(g){if(!g)return;g.parent?.remove(g);g.traverse(o=>{o.geometry?.dispose();const m=o.material;if(m){for(const q of [m.map,m.alphaMap])if(q&&!q.userData.kept)q.dispose();m.dispose()}if(o.isInstancedMesh)o.dispose()})}
