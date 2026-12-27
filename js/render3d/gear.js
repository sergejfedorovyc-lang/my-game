/* ============================================================
   Снаряжение из лаборатории: что появляется на 3D-модели героя
   с уровнями «родной ветки» (LV.1–5) и за звёзды (1–3).

   LV.1 — светящиеся генные кольца на лапах
   LV.2 — ошейник-стабилизатор и наплечник
   LV.3 — первая фирменная деталь героя
   LV.4 — вторая фирменная деталь героя
   LV.5 — аура: кольцо под ногами, парящие частицы, гребень
   ★    — звёзды кружат над головой; на ★★★ металл становится золотым

   Всё это только внешний вид: характеристики считает rules.js.
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';
import { G, mesh, group, mat, plate, glow } from './models.js';
import { shinBand } from './gait.js';

/* подписи для экрана лаборатории */
const COMMON=[
 null,
 ['Светящиеся генные кольца','Світні генні кільця','Glowing gene rings'],
 ['Ошейник-стабилизатор и наплечник','Нашийник-стабілізатор і наплічник','Stabilizer collar and pauldron'],
 null,null,
 ['Аура мутанта и гребень','Аура мутанта і гребінь','Mutant aura and crest']
];
const SIGNATURE=[
 [['Стальной клюв','Сталевий дзьоб','Steel beak'],['Лезвия на крыльях','Леза на крилах','Wing blades']],
 [['Панцирь на спине','Панцир на спині','Back shell'],['Капсула с сывороткой','Капсула з сироваткою','Serum canister']],
 [['Ночной визор','Нічний візор','Night visor'],['Стальные когти','Сталеві кігті','Steel talons']],
 [['Выдвижные когти','Висувні кігті','Retractable claws'],['Шипастые наплечники','Шипасті наплічники','Spiked pauldrons']],
 [['Очки-гаджет','Окуляри-гаджет','Gadget goggles'],['Рюкзак с антенной','Рюкзак з антеною','Antenna backpack']],
 [['Шипастый ошейник','Шипастий нашийник','Spiked collar'],['Бронеплита с шипами','Бронеплита з шипами','Spiked back plate']],
 [['Лезвие на хвосте','Лезо на хвості','Tail blade'],['Костяная маска','Кісткова маска','Bone mask']],
 [['Реактивный ранец','Реактивний ранець','Jetpack'],['Светящиеся защёчные мешки','Світні защічні мішки','Glowing cheek pouches']]
];
/* список улучшений героя: [{lvl, name:[ru,uk,en]}] */
export function gearList(id){
 return [1,2,3,4,5].map(l=>({lvl:l,name:l===3?SIGNATURE[id][0]:l===4?SIGNATURE[id][1]:COMMON[l]}));
}

const METAL='#8f9aa5',DARK='#262c33';

/* когти сидят на стопе и поворачиваются с ней, а не с голенью */
function onFoot(rig,leg){
 const f=rig.scene?.getObjectByName(leg.name.replace('sock_leg','foot'));if(!f||f===leg.parent)return leg;
 rig.scene.updateMatrixWorld(true);const g=new THREE.Group();f.matrixWorld.clone().invert().multiply(leg.matrixWorld).decompose(g.position,g.quaternion,g.scale);f.add(g);return g;
}

/* опорные точки тела для каждого вида (в координатах группы body/head) */
function anchors(rig,d){
 if(rig.glb)return rig.glb;            /* готовые модели: точки сняты с их поверхности в Blender */
 if(d.kind==='goose')return{
  band:{y:-.16,r:.048},collar:{pos:[.49,.3,0],n:[.52,.85,0],r:.145},
  shoulder:{pos:[.12,.26,.28],rot:[-.75,.35,0],s:.13},back:{pos:[-.12,.4,0],rot:[-Math.PI/2,0,0]},
  headTop:[0,.24,0],aura:.75};
 if(d.kind==='owl')return{
  band:{y:-.03,r:.062},collar:{pos:[.06,.42,0],rot:[Math.PI/2,0,0],r:.33},
  shoulder:{pos:[0,.34,.36],rot:[-.5,0,0],s:.13},back:{pos:[-.42,.1,0],rot:[0,-Math.PI/2,0]},
  headTop:[0,.4,0],aura:.7};
 const [bx,by,bz]=d.body,[hx,hy]=d.head;
 return{
  band:{y:-d.legLen*.32,r:.098},collar:{pos:[bx*.66,by*.38+d.neck*.5,0],rot:[0,Math.PI/2,0],r:Math.max(hy*.82,by*.5)},
  shoulder:{pos:[bx*.38,by*.55,bz*.62],rot:[-.65,.15,0],s:Math.min(bx,by)*.24},back:{pos:[-bx*.12,by*.88,0],rot:[-Math.PI/2,0,0]},
  headTop:[0,hy*.95,0],aura:Math.max(.8,bx*1.05),hx,hy,bx,by,bz};
}

/* металлическая полусфера-наплечник; садится на поверхность тела в seat() */
function pauldron(parent,pos,rot,size,accent,spikes=0){
 const g=group(pos,parent,rot);g.userData.plate=size;
 const cap=new THREE.SphereGeometry(1,20,12,0,Math.PI*2,0,Math.PI/2);
 mesh(cap,mat('metal',METAL),[0,0,0],[size*1.3,size*.5,size],[Math.PI/2,0,0],g);
 mesh(cap,mat('metal',DARK),[-size*.25,-size*.12,size*.04],[size*1.05,size*.42,size*.8],[Math.PI/2,0,0],g);
 mesh(new THREE.BoxGeometry(size*1.6,size*.09,size*.04),mat('glow',accent),[0,size*.12,size*.48],[1,1,1],[0,0,0],g);
 for(let i=0;i<spikes;i++)mesh(G.cone,mat('metal','#c9d1d8'),[(i-(spikes-1)/2)*size*.55,0,size*.55],[size*.13,size*.5,size*.13],[Math.PI/2,0,0],g);
 return g;
}
function collar(parent,a,accent,spikes=0){
 const g=group(a.pos,parent,a.rot);
 if(a.n)g.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(...a.n).normalize());
 mesh(G.torus,mat('metal',METAL),[0,0,0],[a.r,a.r,1.1],[0,0,0],g);
 mesh(G.torus,mat('glow',accent),[0,0,0],[a.r*1.04,a.r*1.04,.4],[0,0,0],g);
 for(let i=0;i<spikes;i++){
  const an=i/spikes*Math.PI*2;
  mesh(G.cone,mat('metal','#c9d1d8'),[Math.cos(an)*a.r*1.12,Math.sin(an)*a.r*1.12,0],[a.r*.1,a.r*.32,a.r*.1],[0,0,an-Math.PI/2],g);
 }
 return g;
}
function star5(){
 const s=new THREE.Shape();
 for(let i=0;i<10;i++){const r=i%2?.42:1,a=i/10*Math.PI*2+Math.PI/2;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r)}
 return new THREE.ExtrudeGeometry(s,{depth:.25,bevelEnabled:true,bevelSize:.08,bevelThickness:.08});
}
let STAR=null;

export function addGear(rig,d,accent,lvl,star){
 const A=anchors(rig,d),id=rig.id,body=rig.body,head=rig.head;
 /* LV.1: генные кольца на передних лапах (у птиц на обеих) */
 if(lvl>=1){
  const legs=d.kind==='mammal'?rig.legs.slice(0,2):rig.legs;
  for(const leg of legs){
   const on=shinBand(rig,(leg.name||'').replace('sock_leg_',''));
   if(on){                                                             /* у зверя с коленями кольцо сидит на самой голени */
    const r=on.r*1.13+.006,h=Math.min(.42,r*5);mesh(G.torus,mat('glow',accent),[0,0,0],[r,r,h],[Math.PI/2,0,0],on.g);
    if(lvl>=4)mesh(G.torus,mat('glow',accent),[0,-h*.17,0],[r*.98,r*.98,h*.7],[Math.PI/2,0,0],on.g);
    continue;
   }
   const r=A.band.r;
   mesh(G.torus,mat('glow',accent),[0,A.band.y,0],[r,r,.55],[Math.PI/2,0,0],leg);
   if(lvl>=4)mesh(G.torus,mat('glow',accent),[0,A.band.y-.07,0],[r*.95,r*.95,.4],[Math.PI/2,0,0],leg);
  }
 }
 /* LV.2: ошейник и наплечник */
 if(lvl>=2){
  if(!rig.skip?.has('collar'))collar(A.collar.neck&&rig.neck?rig.neck:body,A.collar,accent,id===5&&lvl>=3?8:0);
  if(!rig.skip?.has('shoulder'))pauldron(body,A.shoulder.pos,A.shoulder.rot,A.shoulder.s,accent,id===3&&lvl>=4?3:0);
 }
 /* LV.3 и LV.4: фирменные детали */
 /* если на этом месте выросла мутация, железка снимается (rig.skip, см. evo3d.js) */
 if(lvl>=3&&!rig.skip?.has('sign0'))signature(rig,d,A,accent,0);
 if(lvl>=4&&!rig.skip?.has('sign1'))signature(rig,d,A,accent,1);
 /* LV.5: аура под ногами, парящие частицы, гребень */
 if(lvl>=5){
  const ring=mesh(G.torus,mat('glow',accent,{transparent:true,opacity:.75}),[0,.02,0],[A.aura,A.aura,.35],[Math.PI/2,0,0],rig.root);
  ring.castShadow=false;
  const orbs=group([0,.9,0],rig.root);
  for(let i=0;i<5;i++){
   const an=i/5*Math.PI*2;
   const o=mesh(G.sphereLo,mat('glow',accent),[Math.cos(an)*A.aura,Math.sin(i*1.7)*.25,Math.sin(an)*A.aura],[.035,.035,.035],[0,0,0],orbs);
   o.castShadow=false;o.userData.keep=true;
  }
  rig.spin.push({obj:orbs,axis:'y',speed:1.1});
  if(!rig.skip?.has('crest')){
  const crest=group(A.headTop,head);
  for(let i=0;i<3;i++)mesh(G.cone,i===1?mat('glow',accent):mat('metal',METAL),[.06-i*.1,-i*.02,0],[.1,.3-i*.05,.03],[0,0,.45+i*.15],crest);
  glow(crest,[0,.06,0],accent,.3,.5);
  }
 }
 /* звёзды: кружат над головой */
 if(star>0){
  if(!STAR)STAR=star5();
  const ring=group([0,0,0],head);
  ring.position.set(A.headTop[0],A.headTop[1]+.2,A.headTop[2]);
  for(let i=0;i<star;i++){
   const an=i/star*Math.PI*2;
   const sg=group([Math.cos(an)*.2,0,Math.sin(an)*.2],ring);
   for(const ry of [0,Math.PI/2]){             /* две скрещённые звезды: видно с любого ракурса */
    const st=mesh(STAR,mat('glow','#f2c14e'),[0,0,0],[.05,.05,.05],[0,ry,0],sg);
    st.castShadow=false;st.userData.keep=true;
   }
   glow(sg,[0,0,0],'#f2c14e',.16,.6);
  }
  rig.spin.push({obj:ring,axis:'y',speed:1.6});
 }
}

function signature(rig,d,A,accent,n){
 const body=rig.body,head=rig.head,id=rig.id;
 const steel=mat('metal','#b7c1ca'),dark=mat('metal',DARK),gl=mat('glow',accent);
 switch(id*2+n){
  case 0:{ /* гусь: стальной клюв */
   const tip=group(A.beak||[.2,-.03,0],head);
   mesh(G.sphere,steel,[.15,.02,0],[.2,.06,.082],[0,0,-.14],tip);
   mesh(G.cone,steel,[.37,-.01,0],[.05,.14,.045],[0,0,-Math.PI/2-.12],tip);
   mesh(new THREE.BoxGeometry(.26,.012,.088),gl,[.18,-.025,0],[1,1,1],[0,0,-.1],tip);
   break;}
  case 1: /* гусь: лезвия на крыльях */
   rig.arms.forEach((w,i)=>{
    const side=i?-1:1;
    mesh(new THREE.BoxGeometry(.72,.05,.04),steel,[-.36,-.14,side*.075],[1,1,1],[0,0,-.32],w);
    mesh(G.cone,steel,[-.74,-.27,side*.075],[.03,.14,.02],[0,0,Math.PI/2+.3],w);
    mesh(new THREE.BoxGeometry(.7,.016,.045),gl,[-.35,-.172,side*.075],[1,1,1],[0,0,-.32],w);
   });
   break;
  case 2: /* капибара: панцирь из трёх пластин вдоль спины */
   for(let i=0;i<3;i++)plate(body,[A.back.pos[0]+(i-1)*A.bx*.42,A.backYs?A.backYs[i]:A.back.pos[1],0],[-Math.PI/2,0,0],A.by*.28,accent);
   break;
  case 3:{ /* капибара: капсула с сывороткой */
   const c=group(A.capsule?[A.capsule[0],A.capsule[1],0]:[-A.bx*.5,A.by*1.05,0],body);c.userData.plate=.12;c.rotation.set(-Math.PI/2,0,0);
   mesh(G.cyl,dark,[0,0,.05],[.13,.04,.13],[Math.PI/2,0,0],c);
   const glass=mesh(G.capsule,mat('glow',accent,{transparent:true,opacity:.65}),[0,0,.13],[.08,.16,.08],[0,0,Math.PI/2],c);
   glass.rotation.set(0,Math.PI/2,0);
   glow(c,[0,0,.15],accent,.5,.45);
   break;}
  case 4:{ /* сова: ночной визор */
   const arc=Math.PI*.62,vg=group(A.visor?A.visor.pos:[0,0,0],head);
   if(A.visor)vg.scale.set(...A.visor.s);        /* у готовой модели визор подогнан под её голову */
   const v=mesh(new THREE.TorusGeometry(.4,.045,10,30,arc),mat('glow',accent,{transparent:true,opacity:.85}),[0,.05,0],[1,.75,1],[Math.PI/2,0,0],vg);
   v.rotation.set(Math.PI/2,0,arc/2);
   mesh(new THREE.TorusGeometry(.405,.02,8,30,arc+.25),dark,[0,.05,0],[1,.75,1],[Math.PI/2,0,arc/2+.125],vg);
   glow(vg,[.42,.05,0],accent,.55,.5);
   break;}
  case 5: /* сова: стальные когти */
   for(const leg of rig.legs.map(l=>onFoot(rig,l)))for(let k=-1;k<=1;k++)mesh(G.cone,steel,[.11,-.22,k*.055],[.022,.15,.022],[0,0,-1.85],leg);
   break;
  case 6: /* росомаха: выдвижные когти на передних лапах */
   for(const leg of rig.legs.slice(0,2).map(l=>onFoot(rig,l)))for(let k=-1;k<=1;k++){
    mesh(G.cone,steel,[.22,-d.legLen-.02,k*.035],[.012,.26,.012],[0,0,-1.68],leg);
   }
   break;
  case 7:{ /* росомаха: второй шипастый наплечник с другой стороны */
   const sp=A.shoulder,g=pauldron(body,[sp.pos[0],sp.pos[1],-sp.pos[2]],[0,0,0],sp.s,accent,3);
   g.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(.15,.6,-.78).normalize());
   break;}
  case 8:{ /* енот: очки-гаджет на лбу */
   const g=group([A.hx*.35,A.hy*.7,0],head);
   for(const side of [1,-1]){
    mesh(G.cyl,dark,[0,0,side*A.hx*.32],[.075,.06,.075],[0,0,Math.PI/2],g);
    mesh(G.cyl,mat('glow',accent),[.032,0,side*A.hx*.32],[.058,.01,.058],[0,0,Math.PI/2],g);
   }
   mesh(G.torus,dark,[-A.hx*.35,-.02,0],[A.hx*.98,A.hy*.5,.4],[Math.PI/2,0,0],g);
   glow(g,[.06,0,0],accent,.4,.4);
   break;}
  case 9:{ /* енот: рюкзак с антенной */
   const g=group([A.back.pos[0]-A.bx*.15,A.back.pos[1],0],body);g.userData.plate=.16;g.rotation.set(-Math.PI/2,0,0);
   mesh(new THREE.BoxGeometry(.34,.26,.18),dark,[0,0,.1],[1,1,1],[0,0,0],g);
   mesh(new THREE.BoxGeometry(.2,.03,.19),gl,[0,.06,.11],[1,1,1],[0,0,0],g);
   mesh(G.cyl,steel,[-.1,0,.42],[.008,.5,.008],[Math.PI/2,0,0],g);
   mesh(G.sphereLo,gl,[-.1,0,.68],[.03,.03,.03],[0,0,0],g);
   glow(g,[-.1,0,.68],accent,.25,.8);
   break;}
  case 10: /* барсук: шипастый ошейник (шипы ставит collar на LV.2+) — плюс светящиеся полосы на морде */
   for(const side of [1,-1])mesh(G.capsule,gl,[A.hx*.4,A.hy*.55,side*.07],[.012,.16,.012],[0,0,Math.PI/2-.15],head);
   break;
  case 11:{ /* барсук: бронеплита с шипами */
   plate(body,A.back.pos,A.back.rot,A.by*.4,accent);
   for(let i=0;i<3;i++)mesh(G.cone,mat('metal','#c9d1d8'),[A.back.pos[0]+(i-1)*.2,A.back.pos[1]+.12,0],[.04,.16,.04],[0,0,0],body);
   break;}
  case 12:{ /* опоссум: лезвие на конце хвоста */
   const tp=rig.tailPart||rig.tail;
   const b=mesh(G.cone,steel,[-.72,.28,0],[.05,.22,.012],[0,0,.6],tp);b.castShadow=true;
   mesh(G.sphereLo,gl,[-.66,.19,0],[.03,.03,.03],[0,0,0],tp);
   break;}
  case 13:{ /* опоссум: костяная маска на морде */
   const sn=A.hx*.7+d.snoutLen*.25;
   mesh(G.sphere,mat('bone'),[sn,-A.hy*.05,0],[d.snout[0]*.95,d.snout[1]*.7,d.snout[2]*1.08],[0,0,-.15],head);
   for(const side of [1,-1])mesh(G.sphereLo,mat('flesh'),[sn+.02,A.hy*.06,side*.07],[.03,.02,.02],[0,0,0],head);
   break;}
  case 14:{ /* хомяк: реактивный ранец */
   const g=group([A.back.pos[0]-A.bx*.1,A.back.pos[1]-.02,0],body);g.userData.plate=.15;g.rotation.set(-Math.PI/2,0,0);
   for(const side of [1,-1]){
    mesh(G.capsule,steel,[0,side*.09,.1],[.07,.12,.07],[0,0,Math.PI/2],g).rotation.set(0,Math.PI/2,0);
    mesh(G.cone,gl,[-.24,side*.09,.1],[.05,.1,.05],[0,0,Math.PI/2],g);
    glow(g,[-.28,side*.09,.1],accent,.3,.7);
   }
   break;}
  case 15: /* хомяк: светящиеся защёчные мешки */
   for(const side of [1,-1]){
    mesh(G.sphere,mat('glow',accent,{transparent:true,opacity:.55}),[A.hx*.38,-A.hy*.38,side*A.hx*.66],[A.hx*.33,A.hy*.3,A.hx*.28],[0,0,0],head);
    glow(head,[A.hx*.42,-A.hy*.38,side*A.hx*.75],accent,.35,.5);
   }
   break;
 }
}
