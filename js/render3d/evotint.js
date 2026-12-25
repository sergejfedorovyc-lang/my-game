/* ============================================================
   Перекраска шкуры под мутации для героев 1–7 (гусь описан в evo3d.js).
   Для каждой вершины модели в позе покоя: x вперёд, y вверх, z вбок.
   A.mul(r,g,b,k)  множитель цвета            A.dye(r,g,b,k)  новый цвет меха, рисунок шерсти остаётся
   A.lit(k)        собственное свечение        n1, n2         крупная и мелкая рябь −1..1
   ============================================================ */
const sm=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const ball=(x,y,z,X,Y,Z,r)=>1-sm(Math.hypot(x-X,y-Y,z-Z),r*.55,r);
/* средняя яркость шкуры: от неё считаем рисунок при перекраске */
export const MEAN={capy:.16,owl:.12,wolverine:.045,raccoon:.13,badger:.10,opossum:.24,hamster:.30};
export const GLOWS={
 capy:{stone:'#ffb03a',garden:'#a8f04a',spring:'#ff5a14'},
 owl:{shadow:'#ff2a1a',storm:'#58c8ff',moon:'#cfe4ff'},
 wolverine:{blood:'#ff2412',ice:'#9fe6ff',flesh:'#7dff3a'},
 raccoon:{thief:'#ffc62a',tech:'#6ad0ff',trash:'#8dff2a'},
 badger:{rage:'#ff3a14',hive:'#ffab1e',digger:'#ffb03a'},
 opossum:{undead:'#5dffa0',plague:'#a6ff2a',trick:'#ffd23a'},
 hamster:{reactor:'#7dff3a',titan:'#ff4a1a',hoard:'#ffb03a'}
};
export const TINT={
 capy(L,x,y,z,n1,n2,A){
  const az=Math.abs(z),leg=1-sm(y,.42,.58),head=sm(x,.38,.50)*sm(y,1.0,1.12),body=(1-head)*(1-leg),eye=ball(x,y,az,.71,1.46,.155,.05);
  if(L.stone_I)A.dye(.21,.22,.23,body*(.55+.35*n1)*.8);
  if(L.stone_IIb)A.dye(.22,.23,.24,(1-sm(y,.5,.7))*sm(x,.0,.12)*.95);
  if(L.stone_IIIa)A.dye(.12,.22,.05,body*sm(y,.95,1.25)*.75);
  if(L.stone_IIIb)A.lit(body*sm(Math.sin(x*19+y*13+Math.sin(y*17)*1.2),.95,1)*.7);
  if(L.stone_IVa){A.dye(.20,.21,.22,.75);A.lit(eye)}
  if(L.stone_IVb){A.dye(.13,.12,.12,.6*(1-head));A.lit((1-sm(y,.08,.40))*sm(Math.sin(y*41+x*17+Math.sin(z*30)),.8,1)*.7)}
  if(L.garden_IIIb)A.mul(.75,.85,.6,body*.6);
  if(L.garden_IVa){A.dye(.22,.33,.08,body*sm(y,.8,1.25)*.6);A.lit(eye*.8)}
  if(L.garden_IVb)A.dye(.42,.36,.24,.45);
  if(L.spring_I){A.mul(1.45,.80,.70,.75);A.dye(.75,.25,.18,.22*(1-leg))}
  if(L.spring_IIb){const k=body*sm(az,.18,.34)*(1-sm(y,1.02,1.2));A.mul(.22,.16,.14,k*.9);A.lit(k*sm(n1+.35*n2,-.1,.7)*.75)}
  if(L.spring_IVa){A.dye(.045,.035,.032,(1-head*.35)*.92);A.lit(body*sm(n1*n2,.25,.5)*.35+eye)}
  if(L.spring_IVb)A.mul(.75,.72,.72,(1-sm(y,.35,.55))*.8);
  if(L.b2b)A.mul(.45,.32,.22,body*.8);
 },
 owl(L,x,y,z,n1,n2,A){
  const az=Math.abs(z),face=sm(x,.55,.68)*sm(y,1.38,1.46),wing=sm(az,.25,.34)*(1-sm(y,1.36,1.5)),leg=1-sm(y,.24,.36),eye=ball(x,y,az,.73,1.66,.13,.085),head=sm(y,1.42,1.52);
  if(L.shadow_I){A.dye(.030,.032,.036,(1-face)*(.55+.35*wing));A.mul(.4,.4,.42,wing*.8)}
  if(L.shadow_IIIb||L.shadow_IVb){A.mul(.12,.05,.05,ball(x,y,az,.73,1.66,.13,.15));A.lit(eye*(1-sm(Math.abs(y-1.665+(az-.13)*.35),.012,.032))*1.2)}
  if(L.shadow_IVa){A.dye(.42,.62,.66,.9);A.lit(eye)}
  if(L.shadow_IVb)A.dye(.022,.020,.022,(1-face)*.75);
  if(L.storm_I){A.dye(.055,.085,.13,(1-face)*.62);A.lit((1-face)*(1-leg)*sm(n2,.55,.95)*.16)}
  if(L.storm_IIIb)A.dye(.20,.27,.35,(1-face)*.65);
  if(L.storm_IVa){A.dye(.10,.22,.34,wing*.9);A.lit(wing*(.28+.25*n2)+eye*1.2)}
  if(L.storm_IVb)A.dye(.06,.075,.095,(1-face)*.7);
  if(L.moon_I){A.lit(eye*1.1);A.dye(.30,.34,.40,.25)}
  if(L.moon_IIIa)A.dye(.60,.72,.80,(.55+.35*sm(n1,-.3,.6))*(1-eye));
  if(L.moon_IVa)A.dye(.72,.76,.80,.70*(1-eye));
  if(L.moon_IVb)A.dye(.020,.021,.026,.90*(1-eye));
  if(L.b2b)A.mul(.5,.38,.28,(1-head)*(1-leg)*.8);
 },
 wolverine(L,x,y,z,n1,n2,A){
  const az=Math.abs(z),head=sm(x,.62,.78)*sm(y,.82,.95),leg=1-sm(y,.38,.52),eye=ball(x,y,az,1.08,1.12,.10,.06),body=(1-head)*(1-leg);
  if(L.blood_I)A.dye(.42,.025,.015,(1-sm(y,.02,.34))*sm(Math.sin(y*46+x*6),-.1,.5)*.9);
  if(L.blood_IIb)A.dye(.26,.012,.012,body*sm(y,.88,1.08)*.8);
  if(L.blood_IIIa)A.lit(eye*1.3);
  if(L.blood_IIIb)A.lit(body*sm(y,.55,.7)*sm(Math.sin(x*15+y*21)*Math.sin(y*7-x*5+az*3),.72,.95)*.7);
  if(L.blood_IVa){A.dye(.030,.020,.018,.7*(1-head));A.lit(eye)}
  if(L.blood_IVb){A.dye(.20,.018,.014,.62);A.lit(eye)}
  if(L.ice_I)A.dye(.72,.82,.90,(.18+.55*sm(n1+.5*n2,-.1,.7))*(1-eye));
  if(L.ice_IIb)A.dye(.86,.92,.96,body*sm(y,.72,1.0)*.85);
  if(L.ice_IIIb)A.dye(.60,.76,.86,sm(x,.3,.55)*(1-head)*.6);
  if(L.ice_IVa){A.dye(.88,.92,.95,.94*(1-eye)*(1-.75*sm(x,1.14,1.22)));A.lit(eye)}
  if(L.ice_IVb){A.dye(.34,.50,.62,.62*(1-eye));A.lit(eye*.8)}
  if(L.flesh_I)A.lit(body*sm(y,.72,.9)*sm(n1,.35,.85)*.16);
  if(L.flesh_IIb)A.mul(.7,.6,.55,body*.6);
  if(L.flesh_IIIb)A.lit(body*sm(y,.55,.7)*sm(Math.sin(x*13-y*19)*Math.sin(y*9+x*4+az*4),.70,.92)*.6);
  if(L.flesh_IVa){const k=sm(.13-x+.05*Math.sin(Math.atan2(z,y-.8)*5),-.02,.04);A.dye(.50,.14,.09,k*.95);A.mul(.80,.62,.55,k*sm(n1,.1,.6)*.6)}
  if(L.flesh_IVb)A.dye(.17,.11,.10,body*.5);
  if(L.b2b)A.mul(1.5,1.1,.8,body*.6);
 },
 raccoon(L,x,y,z,n1,n2,A){
  const head=sm(y,1.22,1.36),leg=1-sm(y,.30,.45),hand=sm(x,.42,.50)*(1-sm(y,.56,.64))*sm(y,.36,.42),eye=Math.max(ball(x,y,z,.80,1.53,.22,.045),ball(x,y,z,.80,1.53,0,.045)),tail=sm(-x,.35,.5),body=(1-head)*(1-leg)*(1-tail),belly=body*sm(x,.05,.25)*(1-hand);
  if(L.thief_IIIa)A.dye(.012,.012,.014,Math.max(head*sm(x,.45,.62)*(1-sm(y,1.62,1.74))*(1-eye),sm(y,1.0,1.2)*(1-sm(y,1.4,1.5)))*.95);
  if(L.thief_IVa)A.dye(.33,.20,.07,body*.4);
  if(L.thief_IVb){A.dye(.030,.032,.038,(1-eye)*.78);A.lit(eye*1.3)}
  if(L.tech_I)A.lit(hand*sm(n2,.3,.8)*.4);
  if(L.tech_IIIa||L.tech_IVa)A.dye(.13,.115,.10,body*.6);
  if(L.tech_IVa)A.lit(eye);
  if(L.tech_IVb){A.dye(.09,.12,.16,.45);A.lit(eye+body*sm(Math.sin(y*33+x*9),.94,1)*.5)}
  if(L.trash_I)A.dye(.62,.68,.04,Math.max(belly,head*sm(x,.62,.74)*(1-sm(y,1.44,1.5)),head*sm(y,1.56,1.62)*sm(x,.55,.68))*.85);
  if(L.trash_IIa)A.mul(.72,.80,.45,(1-head)*.7);
  if(L.trash_IIb)A.mul(.8,.85,.6,(1-head)*.5);
  if(L.trash_IVa){A.dye(.045,.060,.022,(1-eye)*.75);A.lit(eye*1.2+tail*.05)}
  if(L.trash_IVb){A.dye(.24,.30,.07,.60*(1-eye));A.lit(eye*.8+body*sm(n1,.6,.9)*.2)}
  if(L.b2b)A.mul(.6,.45,.32,body*.8);
 },
 badger(L,x,y,z,n1,n2,A){
  const az=Math.abs(z),head=sm(x,.68,.80)*sm(y,.56,.68),leg=1-sm(y,.28,.40),eye=ball(x,y,az,1.03,.82,.12,.05),body=(1-head)*(1-leg);
  const top=sm(y,.80,.90)*(1-leg);                       /* белая мантия */
  if(L.rage_I){A.dye(.62,.035,.015,top*.9);A.lit(top*(.10+.10*n1))}
  if(L.rage_IIb){A.dye(.85,.16,.02,top*.9);A.lit(top*(.35+.2*n1))}
  if(L.rage_IIIb)A.lit((1-leg)*sm(Math.abs(Math.sin(x*11+Math.sin(y*17)*1.5+z*6)*Math.sin(y*13-x*5)),0,.06)<.5?.34*(1-leg)*sm(y,.4,.6):0);
  if(L.rage_IVa){A.dye(.30,.10,.07,.35);A.lit(z<0?eye*1.4:0)}
  if(L.rage_IVb){A.dye(.36,.012,.008,(1-eye)*sm(n1+.4*n2,-.5,.5)*.92);A.dye(.02,.012,.012,(1-top)*.45);A.lit(eye*1.3)}
  if(L.hive_I)A.dye(.62,.30,.035,Math.max(top,.45)*.80);
  if(L.hive_IVa)A.dye(.60,.31,.04,.55);
  if(L.hive_IVb){A.dye(.72,.30,.02,(1-head)*sm(Math.sin(x*15),-.15,.15)*.9);A.dye(.018,.014,.012,(1-head)*(1-sm(Math.sin(x*15),-.15,.15))*.9);A.lit(eye)}
  if(L.digger_I)A.dye(.20,.185,.17,(1-head*.5)*.85);
  if(L.digger_IIIa)A.dye(.16,.095,.045,Math.max(leg,.35)*.75);
  if(L.digger_IVa){A.dye(.15,.15,.145,.65);A.lit(eye)}
  if(L.digger_IVb){A.dye(.19,.13,.07,.5);A.lit(eye*.8)}
  if(L.b2b)A.mul(.7,.5,.35,body*.7);
 },
 opossum(L,x,y,z,n1,n2,A){
  const head=sm(x,.70,.82)*sm(y,.48,.58),leg=1-sm(y,.26,.38),eye=Math.max(ball(x,y,z,1.03,.81,0,.05),ball(x,y,z,1.03,.81,-.19,.05)),tail=sm(-x,.70,.82),body=(1-head)*(1-leg)*(1-tail);
  if(L.undead_I){A.dye(.30,.34,.31,.55);A.lit(eye*.9)}
  if(L.undead_IIIa)A.lit(body*sm(x,.15,.45)*(1-sm(y,.5,.8))*.30);
  if(L.undead_IIIb)A.dye(.34,.44,.47,.45);
  if(L.undead_IVa){A.dye(.12,.15,.14,.62*(1-eye));A.lit(eye*1.2)}
  if(L.undead_IVb){A.dye(.075,.085,.082,.72*(1-eye));A.lit(eye*1.2)}
  if(L.plague_I)A.dye(.40,.52,.10,(sm(x,.95,1.12)*head*.6+.18));
  if(L.plague_IIIb)A.dye(.34,.44,.12,sm(n1+.4*n2,-.05,.25)*.85);
  if(L.plague_IVa)A.dye(.055,.050,.045,(1-head)*.72);
  if(L.plague_IVb){A.dye(.24,.30,.09,.65);A.lit(body*sm(n1,.6,.9)*.3+eye)}
  if(L.trick_I)A.mul(1.2,1.12,.95,.4);
  if(L.trick_IIIa)A.dye(.42,.02,.02,ball(x,y,z,1.12,.66,-.12,.12)*0);
  if(L.trick_IVb){A.dye(.09,.11,.20,(1-head)*.55);A.lit(eye)}
  if(L.b2b)A.mul(.55,.42,.32,body*.8);
 },
 hamster(L,x,y,z,n1,n2,A){
  const az=Math.abs(z),head=sm(x,.34,.46),leg=1-sm(y,.12,.20),eye=ball(x,y,az,.73,.79,.13,.06),cheek=ball(x,y,az,.66,.62,.22,.25),body=(1-head)*(1-leg);
  if(L.reactor_I){A.dye(.45,.95,.18,cheek*.8);A.lit(cheek*.55)}
  if(L.reactor_IIIa){A.dye(.72,.62,.10,.45);A.lit((1-eye)*(.14+.10*n1))}
  if(L.reactor_IIIb)A.mul(.7,.72,.74,body*.7);
  if(L.reactor_IVa){A.dye(.34,.50,.12,.45*(1-eye));A.lit(eye+cheek*.3)}
  if(L.reactor_IVb){A.dye(1,1,.82,.92*(1-eye));A.lit((1-eye)*(.30+.08*n1))}
  if(L.titan_I)A.mul(.90,.72,.62,sm(x,.0,.3)*(1-head)*.6);
  if(L.titan_IIIa)A.dye(.13,.24,.07,sm(n1+.3*n2,0,.25)*(1-eye)*(1-.6*head)*.9);
  if(L.titan_IIIb)A.dye(.62,.17,.09,(1-head*.4)*.5);
  if(L.titan_IVa){A.dye(.12,.22,.06,.82*(1-eye));A.lit(eye)}
  if(L.titan_IVb){A.dye(.48,.14,.06,.5*(1-eye));A.lit(eye*.8)}
  if(L.hoard_IIb)A.mul(.7,.55,.42,body*.7);
  if(L.hoard_IVa)A.dye(.16,.18,.09,body*.55);
  if(L.hoard_IVb)A.dye(.42,.27,.08,.35);
  if(L.b2b)A.mul(.5,.35,.24,body*.8);
 }
};
