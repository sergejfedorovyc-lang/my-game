/* ============================================================
   Походка: герой идёт лапами, а не скользит.

   Лапа, на которую зверь опирается, стоит на одном и том же месте земли, пока её не поднимут. Когда её поднять и
   куда поставить, решает пройденный путь, а не часы: медленно идёт — шаги редкие, бежит — частые и длинные, стоит —
   лапы стоят. Место новой опоры берётся с запасом вперёд по ходу, поэтому назад, боком и по дуге выходит само.
   Дальше бедро, голень и стопа (кости leg_*, shin_*, foot_* в файле модели) сгибаются так, чтобы достать до опоры.

   У каждого зверя свой порядок лап, доля опоры и раскачка тела: гусь переваливается, сова скачет, капибара и росомаха
   переходят с шага на рысь и в галоп, хомяк семенит, петух вышагивает, высоко поднимая лапы, енот идёт на двух ногах, опоссум ступает почти наискось.
   Только картинка: на место бойца, урон и дальность удара походка не влияет.

   Оси модели: x вперёд, y вверх, z вправо. Места опор хранятся в координатах поля.
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';

const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion(),PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos,abs=Math.abs,hypot=Math.hypot;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sm=(x,a,b)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)};
const wrap=a=>{a=(a+PI)%TAU;return(a<0?a+TAU:a)-PI},fr=x=>x-Math.floor(x),ease=dt=>k=>1-Math.exp(-dt*k);
const Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);

/* ---------- как ходит каждый ----------
   o — когда в круге шага лапа касается земли (0..1), в порядке лап L; b — какую часть круга она стоит;
   ways: ходы по скорости (v — с какой скорости ход полный); reach — путь опоры под телом (рост героя 1,4–1,9);
   f — кругов в секунду на медленном ходу и самое частое; up — высота подъёма лапы; low — насколько приседает на ходу;
   roll, sway, yaw, bob, pitch — раскачка тела; toe — как свисает стопа в воздухе; heel — отрыв пятки */
const QUAD=['BL','BR','FL','FR'],WALK=[0,.5,.25,.75],DIAG=[0,.5,.40,.90],TROT=[0,.5,.5,0];
export const GAIT=[
 /* гусь: вразвалку, корпус над опорной лапой; быстрее — бежит, вытянув шею и раскрыв крылья */
 {L:['L','R'],reach:.50,f:[1.25,4.1],up:[.085,.105],low:[.025,.045],toe:.85,heel:.75,
  ways:[{v:1.2,o:[0,.5],b:.64,roll:.115,sway:.050,yaw:.085,bob:.016,pitch:0},{v:2.7,o:[0,.5],b:.50,roll:.085,sway:.034,yaw:.10,bob:.030,pitch:0},{v:4.4,o:[0,.5],b:.40,roll:.050,sway:.018,yaw:.09,bob:.045,pitch:0}]},
 /* капибара: шаг «задняя, передняя той же стороны», рысь, галоп */
 {L:QUAD,reach:.56,f:[1.05,3.4],up:[.075,.115],low:[.015,.035],toe:.75,heel:.55,
  ways:[{v:1.1,o:WALK,b:.66,roll:.030,sway:.018,yaw:.035,bob:.010,pitch:.008},{v:2.6,o:TROT,b:.47,roll:.018,sway:.006,yaw:.02,bob:.026,pitch:.010},{v:4.1,o:[0,.13,.42,.56],b:.36,roll:.02,sway:0,yaw:.02,bob:.050,pitch:.105}]},
 /* сова: по земле ходит коротко и низко, быстрее — скачет обеими лапами, помогая крыльями */
 {L:['L','R'],reach:.46,f:[1.35,3.3],up:[.08,.10],low:[.02,.03],toe:.40,heel:.50,
  ways:[{v:1.2,o:[0,.5],b:.62,roll:.105,sway:.045,yaw:.10,bob:.018,pitch:0},{v:2.5,o:[0,.36],b:.45,roll:.06,sway:.02,yaw:.06,bob:.050,pitch:.02},{v:3.6,o:[0,.10],b:.36,roll:.025,sway:0,yaw:.03,bob:.115,pitch:.075}]},
 /* росомаха: шаг, потом свой косой скок (перекидывает вес с плеча на плечо), потом галоп */
 {L:QUAD,reach:.62,f:[1.0,3.3],up:[.08,.115],low:[.02,.04],toe:.75,heel:.50,
  ways:[{v:1.2,o:WALK,b:.65,roll:.040,sway:.026,yaw:.05,bob:.012,pitch:.012},{v:2.5,o:[0,.20,.46,.66],b:.46,roll:.035,sway:.012,yaw:.045,bob:.038,pitch:.062},{v:4.2,o:[0,.12,.44,.56],b:.35,roll:.02,sway:0,yaw:.02,bob:.058,pitch:.115}]},
 /* енот: на двух ногах, вразвалку, колени согнуты, руки качаются навстречу */
 {L:['BL','BR'],reach:.60,f:[1.05,3.5],up:[.08,.11],low:[.035,.055],toe:.50,heel:.80,
  ways:[{v:1.2,o:[0,.5],b:.63,roll:.075,sway:.045,yaw:.08,bob:.018,pitch:0},{v:2.8,o:[0,.5],b:.48,roll:.050,sway:.026,yaw:.11,bob:.034,pitch:0},{v:4.4,o:[0,.5],b:.38,roll:.035,sway:.014,yaw:.12,bob:.048,pitch:0}]},
 /* медоед: деловая трусца вперевалку, хвост вверх; в рывке галоп */
 {L:QUAD,reach:.50,f:[1.2,3.8],up:[.065,.095],low:[.015,.03],toe:.75,heel:.50,
  ways:[{v:1.1,o:WALK,b:.64,roll:.050,sway:.024,yaw:.055,bob:.010,pitch:.008},{v:2.3,o:TROT,b:.50,roll:.055,sway:.014,yaw:.05,bob:.024,pitch:.008},{v:4.6,o:[0,.14,.45,.58],b:.37,roll:.025,sway:0,yaw:.02,bob:.046,pitch:.100}]},
 /* опоссум: ступает почти наискось, задом виляет, хвост балансирует; галопа не любит, быстро бежит рысью */
 {L:QUAD,reach:.42,f:[1.35,4.2],up:[.055,.085],low:[.01,.02],toe:.70,heel:.50,
  ways:[{v:1.1,o:DIAG,b:.65,roll:.050,sway:.026,yaw:.075,bob:.008,pitch:.006},{v:2.6,o:TROT,b:.49,roll:.040,sway:.014,yaw:.06,bob:.020,pitch:.006},{v:5.2,o:[0,.10,.46,.56],b:.38,roll:.025,sway:0,yaw:.03,bob:.045,pitch:.090}]},
 /* хомяк: семенит, лап почти не видно; быстрее — мелкие прыжки */
 {L:QUAD,reach:.38,f:[1.8,5.4],up:[.05,.075],low:[.005,.015],toe:.70,heel:.45,
  ways:[{v:1.0,o:DIAG,b:.60,roll:.035,sway:.014,yaw:.05,bob:.008,pitch:.008},{v:2.4,o:TROT,b:.48,roll:.025,sway:.008,yaw:.04,bob:.018,pitch:.010},{v:4.4,o:[0,.06,.42,.52],b:.36,roll:.015,sway:0,yaw:.02,bob:.052,pitch:.095}]},
 /* петух: высоко поднимает лапу и ставит её точно под собой, голова держится на месте и догоняет рывком; быстрее — бежит, пригнув грудь */
 {L:['L','R'],reach:.56,f:[1.15,4.4],up:[.135,.125],low:[.010,.035],toe:1.05,heel:.70,
  ways:[{v:1.2,o:[0,.5],b:.60,roll:.050,sway:.026,yaw:.060,bob:.018,pitch:0},{v:2.7,o:[0,.5],b:.47,roll:.040,sway:.018,yaw:.075,bob:.034,pitch:0},{v:4.6,o:[0,.5],b:.37,roll:.030,sway:.010,yaw:.07,bob:.052,pitch:0}]}
];

/* ---------- размеры лап ----------
   Снимаются один раз со скелета в позе покоя; подошва записана в файле модели (sock_body.legs) */
const RIGS=new WeakMap();
function anatomy(rig){
 let A=RIGS.get(rig);if(A!==undefined)return A;
 A=null;const G=GAIT[rig.id],info=rig.scene?.getObjectByName('sock_body')?.userData?.legs,sk=rig.scene?.getObjectByProperty('isSkinnedMesh',true)?.skeleton;
 if(G&&info&&sk){
  const J=JSON.parse(info),bone={},rest={};sk.bones.forEach((b,i)=>{bone[b.name]=b;rest[b.name]=sk.boneInverses[i]});
  const at=n=>{const m=rest[n].clone().invert(),p=V(),q=Q();m.decompose(p,q,V());return{p,q}};
  if(G.L.every(k=>J[k]&&bone['shin_'+k]&&bone['foot_'+k])){
   let cx=0,cz=0;
   A={G,bone,root:bone.root,rootRest:at('root'),legs:G.L.map(k=>{
    const h=at('leg_'+k),n=at('shin_'+k),a=at('foot_'+k),s=J[k],len=s.x[1]-s.x[0],z=(s.z[0]+s.z[1])/2;
    /* опорная точка: подушечка, вокруг неё стопа перекатывается с пятки на носок */
    const P=new THREE.Vector3(s.x[0]+len*.62,s.y,z),toe=new THREE.Vector3(s.x[1]-len*.03,s.y,z),heel=new THREE.Vector3(s.x[0]+len*.05,s.y,z);
    const t1=n.p.clone().sub(h.p),t2=a.p.clone().sub(n.p),line=a.p.clone().sub(h.p).normalize(),pole=t1.clone().addScaledVector(line,-t1.dot(line)).normalize(),nor=t1.clone().cross(t2).normalize();
    cx+=P.x/G.L.length;cz+=P.z/G.L.length;
    return{k,H:h.p,K:n.p,A:a.p,qH:h.q,qK:n.q,qA:a.q,P,l1:t1.length(),l2:t2.length(),t1:t1.normalize(),t2:t2.normalize(),pole,nor,side:0,
     fwd:toe.clone().sub(P),up:a.p.clone().sub(toe),fwdH:heel.clone().sub(P),upH:a.p.clone().sub(heel),leg:bone['leg_'+k],shin:bone['shin_'+k],paw:bone['foot_'+k],shinP:bone['shin_'+k].position.clone(),pawP:bone['foot_'+k].position.clone()};
   }),c:new THREE.Vector3(cx,0,cz)};
   for(const l of A.legs)if(!l.extra){l.side=Math.sign(l.P.z-cz)||1;l.fore=l.P.x>cx?1:-1}
   /* лишняя пара лап из чужих генов: она цельная, поэтому поворачивается от бока к своей опоре и чуть вытягивается */
   if(G.L.length===4)for(const m of rig.gen?.move||[])if(m.kind==='leg'){
    let len=0;for(const o of m.g.children){o.geometry.computeBoundingBox();len=Math.max(len,-o.geometry.boundingBox.min.y)}len*=m.s.y;
    const p=m.g.position.clone(),d=new THREE.Vector3(0,-1,0).applyQuaternion(m.q),P=p.clone().addScaledVector(d,len);P.y=0;
    const side=Math.sign(P.z-cz)||1;A.legs.push({k:'X'+m.i,extra:m,p,d,len,P,side,fore:0,b:side<0?0:1,f:side<0?2:3});
   }
   
  }
 }
 RIGS.set(rig,A);return A;
}
export const canWalk=rig=>!!anatomy(rig);
/* место для кольца на голени: середина и толщина сняты с самой лапы, кольцо идёт за голенью */
export function shinBand(rig,k){
 const A=anatomy(rig),b=A&&JSON.parse(rig.scene.getObjectByName('sock_body').userData.legs)[k]?.band;if(!b)return null;
 const shin=A.bone['shin_'+k],sk=rig.scene.getObjectByProperty('isSkinnedMesh',true).skeleton,g=new THREE.Group();
 _m.compose(_a.set(b[0],b[1],b[2]),_q.setFromUnitVectors(Y,_b.set(-b[3],-b[4],-b[5]).normalize()),_c.set(1,1,1)).premultiply(sk.boneInverses[sk.bones.indexOf(shin)]);
 _m.decompose(g.position,g.quaternion,g.scale);shin.add(g);return{g,r:b[6]};
}

/* ---------- состояние ----------
   Числа живут в rig.mv.g: когда модель пересобирают посреди боя, зверь продолжает с того же шага */
const fresh=A=>({init:false,x:0,z:0,y:0,psi:0,vx:0,vz:0,v:0,w:0,ph:0,go:0,turn:0,off:0,way:0,plant:1,drop:0,air:0,slip:0,acc:0,o:A.legs.map((_,i)=>A.G.ways[0].o[i]??.25),
 body:{y:0,z:0,roll:0,pitch:0,yaw:0,sp:0,sr:0,sy:0},
 legs:A.legs.map(()=>({on:true,u:1,done:false,skip:0,x:0,y:0,z:0,psi:0,tilt:0,fx:0,fy:0,fz:0,fpsi:0,ft:0,fly:0,nx:0,ny:1,nz:0,w:1,held:0,d:0}))});

/* между соседними ходами всё меняется плавно; порядок лап едет по кругу кратчайшей дорогой */
function wayAt(G,v,out){
 const W=G.ways;let i=0;while(i<W.length-2&&v>W[i+1].v)i++;
 const a=W[i],b=W[i+1],t=sm(v,mix(a.v,b.v,.18),mix(a.v,b.v,.82));
 for(const k of ['b','roll','sway','yaw','bob','pitch'])out[k]=mix(a[k],b[k],t);
 out.i=i+t;out.o=a.o.map((x,j)=>x+(fr(b.o[j]-x+.5)-.5)*t);return out;
}
const FAST=10.5,_w={o:[]},_p=V(),_a=V(),_b=V(),_c=V(),_d=V(),_t=V(),_h=V(),_n=V(),_q=Q(),_q2=Q(),_q3=Q(),_m=new THREE.Matrix4(),_m2=new THREE.Matrix4(),_mi=new THREE.Matrix4(),_s=V();

/* ---------- куда ступить ----------
   Вызывается до позы тела. s.ground(x,z) — высота земли, s.slip — под лапами лёд.
   Возвращает раскачку тела; её добавляет moves.js. */
export function gaitPlan(rig,s,dt,M,air=false){
 const A=anatomy(rig);if(!A||!s.ground)return null;
 const G=A.G,g=M.g&&M.g.legs.length===A.legs.length?M.g:(M.g=fresh(A)),k=ease(dt);
 rig.scene.updateWorldMatrix(true,false);
 const E=rig.scene.matrixWorld.elements,S=hypot(E[0],E[1],E[2]),X=E[12],Yh=E[13],Zw=E[14],face=Math.atan2(-E[2],E[0]);
 const gy=s.ground;g.S=S;
 /* первый кадр или бойца перенесли: лапы ставим под него */
 const jump=!g.init||hypot(X-g.x,Zw-g.z)>1.6;
 if(jump){g.init=true;g.x=X;g.z=Zw;g.psi=face;g.vx=g.vz=g.v=g.w=0;g.off=0;g.go=0;g.drop=0;g.plant=1}
 const dx=X-g.x,dz=Zw-g.z,raw=dt>0?hypot(dx,dz)/dt:0;
 if(dt>0){const q=k(raw>g.v?26:15);g.vx+=(dx/dt-g.vx)*q;g.vz+=(dz/dt-g.vz)*q}
 g.x=X;g.z=Zw;g.y=gy(X,Zw);
 const was=g.v;g.v=hypot(g.vx,g.vz);if(dt>0)g.acc+=((g.v-was)/dt-g.acc)*k(8);
 const v=g.v,moving=v>.22;
 /* идёт боком — корпус поворачивается по ходу, голова смотрит на врага; в ударе и замахе — ровно на врага */
 const busy=(s.action||0)>.05||(s.wind||0)>.05||(s.heavy||0)>.05||s.stun>0||s.dead||s.won;
 let want=0;
 if(moving&&!busy){const rel=wrap(Math.atan2(-g.vz,g.vx)-face),back=abs(rel)>PI*.56;g.back=back;want=(back?wrap(rel-PI)*.72:rel)*sm(v,.4,1.4);want=cl(want,-.80,.80)}
 g.off+=(want-g.off)*k(busy?16:7);
 const psi=face+g.off,turn=dt>0?wrap(psi-g.psi)/dt:0;g.psi=psi;g.w+=(turn-g.w)*k(14);
 /* в воздухе: прыжок, перелёт, уклонение */
 const airY=Math.max(0,Yh-g.y-.02),hop=airY>.10||air;g.air+=((hop?1:0)-g.air)*k(hop?24:16);
 g.slip+=((s.slip?1:0)-g.slip)*k(6);
 const glide=g.slip*sm(-g.acc,.4,2.5);                       /* на льду тормозит: лапы врозь и едет */
 g.glide=glide;
 /* ход по скорости; боком и назад — без галопа */
 const straight=moving?cl(cos(wrap(Math.atan2(-g.vz,g.vx)-psi))):1,vg=Math.min(v,mix(G.ways[1].v,99,sm(straight,.80,.95)));
 g.way+=(vg-g.way)*k(7);const w=wayAt(G,g.way,_w);
 A.legs.forEach((l,i)=>{if(l.extra)w.o[i]=w.o[l.b]+fr(w.o[l.f]-w.o[l.b])/2});              /* средняя лапа ступает между задней и передней */
 for(let i=0;i<g.o.length;i++)g.o[i]+=(fr(w.o[i]-g.o[i]+.5)-.5)*k(6);
 /* сколько кругов в секунду: опора не длиннее, чем достаёт лапа */
 const cs=abs(straight),R=G.reach*S/.88*mix(.62,1,cs)*(1-.25*g.slip),ve=v*(1-.55*g.slip);
 let b=w.b,f=Math.max(G.f[0]+.32*v,ve*b/R);if(f>G.f[1]*(1+.35*g.slip)){f=G.f[1]*(1+.35*g.slip);b=cl(R*f/Math.max(ve,.01),.13,b)}
 /* стоит: шагает, только если тело ушло или повернулось */
 const tol=.055*S/.88;let need=0;
 const c=cos(psi),sn=-sin(psi),wide=1+.22*g.slip;
 A.legs.forEach((l,i)=>{
  const q=g.legs[i],hx=l.P.x*S,hz=(A.c.z+(l.P.z-A.c.z)*wide)*S;q.hx=X+hx*c-hz*sn;q.hz=Zw+hx*sn+hz*c;          /* дом лапы сейчас */
  if(jump){q.x=q.hx;q.z=q.hz;q.y=gy(q.x,q.z);q.psi=psi;q.on=true;q.u=1;q.d=0;land(q,gy)}
  if(s.dance)return;
  q.e=hypot(q.x-q.hx,q.z-q.hz);if(!q.on||q.e>tol||abs(wrap(q.psi-psi))>.30)need=Math.max(need,1+q.e/tol*.1);
 });
 if(s.dance)return stomp(A,g,s,face,k,gy);
 if(!moving){b=Math.max(b,G.L.length===2?.62:.70);f=need?cl(1.9+abs(g.w)*.45+need*.25,0,G.f[1]):0}
 if(hop){b=Math.min(b,.35)}
 g.f=f;g.b=b;g.go+=((moving?sm(v,.2,1.1):0)*(1-g.air)*(1-glide*.8)-g.go)*k(9);
 g.turn+=((!moving&&need?1:0)-g.turn)*k(9);
 const before=g.ph;g.ph=fr(g.ph+f*dt);
 /* тронулся с места: первой идёт та лапа, что сильнее отстала */
 if((moving||need)&&!g.live){let bi=0,bd=-9;A.legs.forEach((l,i)=>{const q=g.legs[i],d=moving?((q.hx-q.x)*g.vx+(q.hz-q.z)*g.vz)/v-(l.fore>0?.02:0):q.e;if(d>bd+1e-3){bd=d;bi=i}});g.ph=fr(g.o[bi]+b)}
 g.live=moving||!!need;
 const Tst=b/Math.max(f,.01),Tsw=(1-b)/Math.max(f,.01),rate=f/Math.max(.05,1-b);let down=0;for(const q of g.legs)if(q.on)down++;
 A.legs.forEach((l,i)=>{
  const q=g.legs[i],ph=fr(g.ph-g.o[i]+q.d);q.d*=1-k(2.5);
  if(q.on){
   /* опора стоит; на льду понемногу едет вместе с телом */
   if(g.slip>.01){const e=g.slip*mix(.30,1,glide);q.x+=g.vx*dt*e;q.z+=g.vz*dt*e;q.y=gy(q.x,q.z)}
   if(ph<b)q.done=false;
   const lag=q.e,far=lag>R*.80+tol,due=ph>=b&&!q.done&&f>0&&(moving||lag>tol||abs(wrap(q.psi-psi))>.30);
   if(hop||due||far&&(down>1||v>2.2)){
    q.on=false;q.u=0;q.fx=q.x;q.fy=q.y;q.fz=q.z;q.fpsi=q.psi;q.ft=q.tilt;down--;
    if(!due&&!hop){q.d+=fr(b-ph);if(q.d>.5)q.d-=1}                          /* сорвалась раньше срока: круг этой лапы сдвигается */
   }
  }
  if(!q.on){
   const up=ph>=b?(ph-b)/(1-b):ph<.25?1.05:0;q.u=Math.min(1,q.u+dt*rate*cl(1+3*(up-q.u),.6,2.2));
   /* взлетел: лапа из того места, где была, подтягивается под тело и ждёт земли */
   if(hop){if(!q.fly){q.fly=1;q.fx=q.x;q.fy=gy(q.x,q.z);q.fz=q.z;q.fpsi=q.psi;q.ft=q.tilt;q.u=0}q.u=Math.min(q.u,.52);q.fx+=g.vx*dt;q.fz+=g.vz*dt}else q.fly=0;
   /* цель: дом лапы к моменту касания плюс половина будущей опоры по ходу */
   const T=(1-q.u)*Math.min(Tsw,.32),lead=T+Math.min(Tst,R/Math.max(v,.01))*.5,a=g.w*Math.min(T+Tst*.3,.22),ca=cos(a),sa=sin(a);
   let hx=q.hx-X,hz=q.hz-Zw;[hx,hz]=[hx*ca+hz*sa,hz*ca-hx*sa];
   let tx=X+hx+g.vx*lead,tz=Zw+hz+g.vz*lead;
   /* лапа не ставится за среднюю линию: ноги не перекрещиваются */
   const lz=-(tx-X-g.vx*T)*sn+(tz-Zw-g.vz*T)*c,mid=A.c.z*S,home=(l.P.z-A.c.z)*S,min=home*.30;
   if((lz-mid)*l.side<min*l.side){const e=mid+min-lz;tx-=sn*e;tz+=c*e}
   for(let n=0;n<3&&abs(gy(tx,tz)-g.y)>.34*S/.88;n++){tx+=(q.hx-tx)*.4+(X-q.hx)*.15;tz+=(q.hz-tz)*.4+(Zw-q.hz)*.15}
   const e=q.u,h=e*e*e*(e*(e*6-15)+10);let nx=mix(q.fx,tx,h)-q.x-g.vx*dt,nz=mix(q.fz,tz,h)-q.z-g.vz*dt;const go=hypot(nx,nz),lim=FAST*S*dt;if(go>lim){nx*=lim/go;nz*=lim/go}   /* быстрее, чем может мышца, лапа не летит */
   q.x+=nx+g.vx*dt;q.z+=nz+g.vz*dt;q.psi=q.fpsi+wrap(psi+a-q.fpsi)*sm(e,0,.9);
   const y0=mix(q.fy,gy(tx,tz),h),lift=mix(G.up[0],G.up[1],sm(v,1,4))*S/.88*(moving?1:.75);
   q.y=Math.max(y0,gy(q.x,q.z))+lift*Math.pow(sin(PI*Math.pow(e,1.1)),.9)+airY*(hop?1:g.air);q.k=e;
   if(hop){q.nx-=q.nx*k(12);q.nz-=q.nz*k(12);q.ny=Math.sqrt(Math.max(.2,1-q.nx*q.nx-q.nz*q.nz))}else land(q,gy);
   if(q.u>=1&&!hop){q.on=true;q.done=ph>=b;q.y=gy(q.x,q.z);q.psi=psi;land(q,gy);down++}
  }
 });
 return sway(A,g,G,w,b,k,s);
}
/* ---------- танец ----------
   Лапы поднимает не путь, а музыка: s.dance.feet говорит, какая лапа и насколько сейчас в воздухе. Стоящая лапа держит
   своё место, даже когда гусь поворачивается; переставляется она только с шагом */
function stomp(A,g,s,face,k,gy){
 const D=s.dance,S=g.S,c=cos(face),sn=-sin(face),B=g.body;
 g.v=g.vx=g.vz=g.w=g.way=g.glide=0;g.off+=(0-g.off)*k(12);g.psi=face;g.go+=(0-g.go)*k(9);g.turn=0;g.live=false;g.air+=(0-g.air)*k(12);
 A.legs.forEach((l,i)=>{
  const q=g.legs[i],F=D.feet[(l.extra?i+1:i)%2],hx=l.P.x*S,hz=(A.c.z+(l.P.z-A.c.z)*D.wide)*S,x=g.x+hx*c-hz*sn,z=g.z+hx*sn+hz*c;
  if(F.up>.004){
   if(!q.dan){q.dan=1;q.on=false;q.fx=q.x;q.fz=q.z;q.fpsi=q.psi;q.ft=q.tilt}
   const h=sm(F.u,0,.85);q.x=mix(q.fx,x,h);q.z=mix(q.fz,z,h);q.psi=q.fpsi+wrap(face-q.fpsi)*h;q.y=gy(q.x,q.z)+F.up*S/.88;q.k=.5*Math.min(1,F.up*8);land(q,gy);
  }else{
   if(q.dan||!q.on){q.dan=0;q.on=true;q.u=1;q.d=0;q.done=false;if(hypot(q.x-x,q.z-z)<.12){q.x=x;q.z=z;q.psi=face}land(q,gy)}
   q.y=gy(q.x,q.z);
  }
  q.hx=q.x;q.hz=q.z;
 });
 const e=k(34);for(const n of ['y','z','roll','yaw'])B[n]+=(D[n]-B[n])*e;B.pitch*=1-e;for(const n of ['sp','sr','sy'])B[n]*=1-k(4);
 return B;
}
/* наклон земли под лапой */
function land(q,gy){const e=.12,nx=gy(q.x-e,q.z)-gy(q.x+e,q.z),nz=gy(q.x,q.z-e)-gy(q.x,q.z+e),l=hypot(nx,e*2,nz);q.nx=nx/l;q.ny=e*2/l;q.nz=nz/l}

/* ---------- раскачка тела ----------
   Считается от тех же лап: вес над опорной, самый низ — посередине опоры на бегу и самый верх — на шаге */
function sway(A,g,G,w,b,k,s){
 const B=g.body,two=G.L.length===2,go=g.go,t=g.ph*TAU,run=sm(w.i,.35,1.1);
 /* середина опоры первой лапы: φ = o0 + b/2 */
 const m0=(g.o[0]+b/2)*TAU,side=A.legs[0].side;
 const wave=cos(t-m0),step=cos(2*(t-m0));
 /* скок и галоп: одна волна на круг — толчок задними, полёт, приём на передние */
 const lope=two?sm(w.i,1.2,2):sm(w.i,G===GAIT[3]?.25:1.05,G===GAIT[3]?.9:1.9);
 const push=(g.o[0]+b*.55)*TAU,q=cos(t-push);
 const bob=(mix(step,-step,run)*(1-lope)+(two?-cos(t-m0-.3):-cos(t-push-1.1))*lope)*w.bob;
 const stretch=mix(G.low[0],G.low[1],run);
 const to=(n,x,r)=>{B[n]+=(x-B[n])*k(r)};
 to('y',(bob-stretch)*go-g.turn*G.low[0]*.6-g.glide*.05,30);
 to('z',side*wave*w.sway*go*(1-lope),30);
 to('roll',(side*wave*w.roll*(1-lope*.6)+(g.slip>.05?sin(t*1.7+g.x*3)*.07*g.slip:0))*go,30);
 to('yaw',-side*sin(t-m0)*w.yaw*go,30);
 to('pitch',(two?q*w.pitch*lope:cos(t-push-.3)*w.pitch*mix(.6,1,lope))*go,30);
 /* склон: держатель наклоняет зверя не до конца, остальное добирает тело, чтобы бок шёл вдоль земли */
 let F=0,K=0,Lf=0,Rt=0,xf=0,xk=0,all=0;const n=A.legs.length;
 A.legs.forEach((l,i)=>{const q=g.legs[i],y=s.ground(q.hx,q.hz);all+=y;if(l.fore>0){F+=y;xf+=l.P.x}else if(l.fore<0){K+=y;xk+=l.P.x}if(l.side>0)Rt+=y;else Lf+=y});
 const rest=a=>a-cl(a,-.4,.4)*.75,S=g.S,h=n/2,wide=abs(A.legs[0].P.z-A.legs[1].P.z)*S;let sp=0,sr=0;
 if(!two)sp=rest(Math.atan2((F-K)/2,(xf-xk)/2*S));if(wide>.1)sr=rest(Math.atan2((Rt-Lf)/h,wide));
 to('sp',cl(sp,-.55,.55)*(1-g.air),10);to('sr',cl(sr,-.45,.45)*(two?.35:.8)*(1-g.air),10);to('sy',cl((all/n-g.y)/S,-.2,.2)*(1-g.air),12);
 return B;
}

/* ---------- кости лап ----------
   Вызывается, когда поза тела готова. lift[i] — насколько лапа занята другим (бьёт, умывается, герой встал):
   0 — держит землю, 1 — остаётся как в движении */
const rootM=new THREE.Matrix4();
export function gaitLegs(rig,s,dt,M,touch,free){
 const A=anatomy(rig),g=M.g;if(!A||!g?.init||!s.ground)return;
 const k=ease(dt),r=A.root;r.updateMatrix();rootM.copy(r.matrix);for(let p=r.parent;p&&p!==rig.scene;p=p.parent){p.updateMatrix();rootM.premultiply(p.matrix)}
 rig.scene.updateWorldMatrix(true,false);const W=rig.scene.matrixWorld;_mi.copy(W).invert();W.decompose(_p,_q,_s);const S=_s.x,qw=_q.clone().invert();
 rootM.decompose(_p,_q2,_s);const qr=_q2.clone(),qrI=_q2.clone().invert();rig.legsQ=qr;
 const spin=_q3.copy(qr).multiply(A.rootRest.q.clone().invert()).clone();               /* насколько тело повёрнуто против покоя */
 /* приседает, если какой-то опоре не хватает длины; на подскоке клипа не мешаем */
 let lack=0;const L=A.legs,jobs=[];
 for(let i=0;i<L.length;i++){
  const l=L[i],q=g.legs[i],fw=cl(l.extra?sm(abs(M.arm?.[l.extra.i]||0),.16,.55):free?.[l.k]||0),want=(1-fw)*(s.dead?0:1);q.w+=(want-q.w)*k(want<q.w?18:12);if(q.w<.004)q.w=0;
  if(l.extra||!q.w&&(s.dead||M.spin<.34)){jobs.push(null);continue}
  if(!q.w){jobs.push({l,q,h:_h.clone(),T:null,Q:null});continue}
  /* бедро сейчас, в координатах модели */
  _h.copy(l.leg.position).applyMatrix4(rootM);
  /* перекат: опора позади — пятка отрывается */
  const back=((q.hx-q.x)*cos(g.psi)+(q.hz-q.z)*-sin(g.psi))/g.S;let tilt;
  if(q.on){const st=sm(back,.02,.30)*A.G.heel;q.tilt=st*g.go}
  else{const u=q.k||0,run=sm(g.way,1.4,3);q.tilt=mix(q.ft,mix(-.22,-.04,run),sm(u,.05,.95))+A.G.toe*Math.pow(sin(PI*cl(u*1.05)),1.3)*mix(.75,1,run)}
  tilt=q.tilt;
  const psi=wrap(q.psi-Math.atan2(-W.elements[2],W.elements[0]));
  _t.set(q.x,q.y,q.z).applyMatrix4(_mi);                                                 /* подушечка */
  let T=null;
  footQ(q,psi,0,qw,_q);const hl=tilt<0;_t.add(_a.copy(hl?l.fwdH:l.fwd).applyQuaternion(_q));     /* носок, а если он поднят — пятка */
  for(let n=0;n<5;n++){
   footQ(q,psi,tilt,qw,_q);T=_d.copy(hl?l.upH:l.up).applyQuaternion(_q).add(_t);                   /* где должна быть лодыжка */
   const D=T.distanceTo(_h),L12=l.l1+l.l2;
   if(!q.on){const near=L12*.74-D;if(near<=0||tilt<=.02)break;tilt=Math.max(.02,tilt-cl(near*3,.05,.35));continue}   /* в воздухе лапу не поджимаем к самому боку: пятка ниже, колено не вылезает */
   const over=D-L12*.985;if(over<=0||tilt>1.05)break;tilt+=cl(over*3.2,.06,.35);
  }
  const over=T.distanceTo(_h)-(l.l1+l.l2)*1.0;if(q.on&&over>0){const dy=_h.y-T.y,d=T.distanceTo(_h);lack=Math.max(lack,Math.min(.16,over*d/Math.max(dy,.12)))}
  jobs.push({l,q,h:_h.clone(),T:T.clone(),Q:_q.clone(),fw});
 }
 g.drop+=((s.dead?0:lack)-g.drop)*k(lack>g.drop?22:9);
 if(g.drop>.0015){touch(r);_a.set(0,-g.drop,0).applyQuaternion(_q2.copy(parentQ(r,rig)).invert());r.position.add(_a);r.updateMatrix();rootM.copy(r.matrix);for(let p=r.parent;p&&p!==rig.scene;p=p.parent)rootM.premultiply(p.matrix)}
 for(const j of jobs){if(!j)continue;
  const {l,q}=j,w=sm(q.w,0,1),h=j.h;h.copy(l.leg.position).applyMatrix4(rootM);let T=j.T,Qf=j.Q;
  if(w<.999){                                                                     /* лапа возвращается к шагу из удара: смешиваем места */
   l.leg.updateMatrix();l.shin.updateMatrix();l.paw.updateMatrix();_m.multiplyMatrices(rootM,l.leg.matrix).multiply(l.shin.matrix).multiply(l.paw.matrix);_m.decompose(_a,_q,_s);
   const y=l.qA.clone().invert();_q.multiply(y);T=T?T.clone().lerp(_a,1-w):_a.clone();Qf=Qf?Qf.clone().slerp(_q,1-w):_q.clone();
   /* бьёт или возвращается, а под лапой холм: ниже земли она не опускается */
   if(!s.dead){_b.copy(T).applyMatrix4(W);const low=s.ground(_b.x,_b.z)+l.A.y*S*.85;if(_b.y<low){_b.y=low;T.copy(_b).applyMatrix4(_mi)}else if(!w)continue}else if(!w)continue;
  }
  touch(l.leg);touch(l.shin);touch(l.paw);
  const max=(l.l1+l.l2)*.998;let d=_a.copy(T).sub(h).length(),st=1;
  if(d>max){st=Math.min(1.10,d/max);if(d>max*st){T=T.clone().sub(h).multiplyScalar(max*st/d).add(h);d=max*st}}
  _a.copy(T).sub(h);d=Math.max(d,abs(l.l1-l.l2)*1.04+.01);
  const l1=l.l1*st,l2=l.l2*st;_a.normalize();                                     /* к лодыжке */
  _b.copy(l.pole).applyQuaternion(spin);_b.addScaledVector(_a,-_b.dot(_a)).normalize();
  const ca=cl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),sa=Math.sqrt(1-ca*ca);
  _c.copy(_a).multiplyScalar(ca).addScaledVector(_b,sa).normalize();                /* бедро */
  _n.copy(h).addScaledVector(_c,l1);_d.copy(T).sub(_n).normalize();                 /* голень */
  const nn=V().crossVectors(_c,_d);if(nn.lengthSq()<1e-6)nn.copy(l.nor).applyQuaternion(spin);nn.normalize();
  const q1=turn(l.t1,l.nor,_c,nn,Q()).multiply(l.qH),q2=turn(l.t2,l.nor,_d,nn,Q()).multiply(l.qK),q3=Qf.clone().multiply(l.qA);
  l.leg.quaternion.copy(qrI).multiply(q1);l.shin.quaternion.copy(q1).invert().multiply(q2);l.paw.quaternion.copy(q2).invert().multiply(q3);
  l.shin.position.copy(l.shinP).multiplyScalar(st);l.paw.position.copy(l.pawP).multiplyScalar(st);
 }
 for(let i=0;i<L.length;i++)if(L[i].extra)extraLeg(rig,L[i],g.legs[i],M.arm?.[L[i].extra.i]||0);
}

/* цельная лапа из генов: от места на боку к опоре */
function extraLeg(rig,l,q,arm){
 const m=l.extra;if(!q.w||!m.g.parent)return;
 _m.copy(m.g.parent.matrix);for(let p=m.g.parent.parent;p&&p!==rig.scene;p=p.parent){p.updateMatrix();_m.premultiply(p.matrix)}
 _t.set(q.x,q.y,q.z).applyMatrix4(_mi).applyMatrix4(_m2.copy(_m).invert()).sub(l.p);const d=_t.length();if(d<.05)return;
 const w=sm(q.w,0,1);_q2.setFromUnitVectors(l.d,_t.multiplyScalar(1/d)).multiply(m.q);
 _q.setFromAxisAngle(Z,arm).premultiply(m.q).slerp(_q2,w);m.g.quaternion.copy(_q);m.g.scale.copy(m.s);m.g.scale.y=m.s.y*mix(1,cl(d/l.len,.72,1.15),w);m.steps=true;
}
/* поворот стопы: куда смотрит, наклон земли, отрыв пятки */
function footQ(q,psi,tilt,qw,out){
 out.setFromAxisAngle(Z,-tilt);_q2.setFromAxisAngle(Y,psi);out.premultiply(_q2);
 if(q.ny<.9995){_n.set(q.nx,q.ny,q.nz).normalize().applyQuaternion(qw);_q2.setFromUnitVectors(Y,_n);out.premultiply(_q2)}
 else{_n.set(0,1,0).applyQuaternion(qw);_q2.setFromUnitVectors(Y,_n);out.premultiply(_q2)}   /* тело наклонено, а стопа лежит на земле */
 return out;
}
const M1=new THREE.Matrix4(),M2=new THREE.Matrix4(),v3=V();
function turn(a,n,a2,n2,out){M1.makeBasis(a,n,v3.crossVectors(a,n));M2.makeBasis(a2,n2,v3.crossVectors(a2,n2));return out.setFromRotationMatrix(M2.multiply(M1.transpose()))}
const pq=Q();function parentQ(b,rig){pq.identity();for(let p=b.parent;p&&p!==rig.scene;p=p.parent)pq.premultiply(p.quaternion);return pq}
