import { FRAME, HERO_KEYS, pic, picComing } from './pics.js';
import { armor, claws, curve, ellipse, eye, feather, fur, glow, gradient, metal, scar, shape } from './primitives.js';
import { clamp } from '../core/utils.js';
import { C, G, R } from '../data/colors.js';
import { HEROES } from '../data/heroes.js';


/* ------------------ GOOSE ------------------ */
export function goose(c,t,accent){
 const breath=Math.sin(t*2.25)*1.8;

 for(let j=0;j<2;j++){
  c.save();c.translate(77+j*46,167+(j?0:-3));
  shape(c,'M-7-10C-4 2-8 15-12 20L-24 23L-18 29L-4 28L5 32L16 27L27 27L19 20L6 17L5-9Z',
   gradient(c,0,-10,0,29,['#6b3017','#da7025','#ffb23d','#8f3619']),'#572713',1.4);
  curve(c,[-5,19,4,20,8,26,16,27],'#ffd67c',1);
  curve(c,[0,17,-6,21,-7,25,-16,27],'#743518',1);
  c.restore();
 }

 c.save();c.translate(0,breath);
 for(let j=0;j<5;j++){
  feather(c,66+j*5,111+j*6,47+j*2,12,1.8+j*.1+Math.sin(t*2+j)*.025,
  ['#f2f8ef','#a9bac0','#4e626b']);
 }

 const body='M44 104C62 86 82 83 104 90C125 99 140 87 149 74C162 88 174 119 166 143C157 169 129 181 98 177C68 179 42 160 36 137C32 123 34 113 44 104Z';

 shape(c,body,gradient(c,80,89,103,181,
 ['#aebcc4','#f7fdf4','#d7e6e7','#9bafb8','#4b626c']),'#263d46',1.2);
 fur(c,body,[33,90,138,90],101,['#ffffff','#65838f','#c8dae0'],270,.25);

 for(let row=0;row<3;row++){
  for(let j=0;j<6;j++){
   feather(c,58+j*11,102+row*13+Math.sin(j)*3,
    40-row*5,13,.63+row*.13+Math.sin(t*2+j)*.025,
    ['#f4faf6','#c7d7da','#8197a4']);
  }
 }

 const neck='M112 115C122 96 116 83 114 69C109 47 110 27 129 20C149 13 166 25 168 40C171 54 162 64 151 66C146 79 158 90 164 106C174 129 163 150 144 159C132 152 127 141 112 115Z';

 shape(c,neck,gradient(c,113,47,162,101,
 ['#78919c','#f4fff7','#e9f2f0','#a1b5ba','#566f7a']),'#3a4a54',1.2);
 fur(c,neck,[110,17,62,137],102,['#fff','#728d97','#b6cbd1'],210,-.1);

 shape(c,'M157 40C169 38 175 41 183 44C192 47 205 47 207 54C210 61 193 63 179 61C171 61 161 58 155 54Z',
 gradient(c,173,39,179,63,['#ffdf78','#ffac29','#d95613','#6b281a']),'#793415',1.2);
 shape(c,'M159 53Q181 59 207 54Q199 65 176 64L160 58Z','#a34218');
 curve(c,[159,52,172,55,190,59,207,54],'#5a210d',1.3);
 ellipse(c,177,47,3.2,1.4,'#6a3021',.22);
 curve(c,[161,43,179,42,192,52,202,51],'#ffe692',1.1);
 eye(c,148,38,.85,'#ff982c',t,0);
 curve(c,[133,29,140,28,150,33,156,32],'#52666d',3.8);
 curve(c,[135,28,143,28,149,31,154,31],'#f8ffff',1);
 scar(c,138,50);

 shape(c,'M114 70Q131 81 152 69L157 84Q136 96 117 84Z',
 metal(c,114,69,43,23),'#26313c',1);
 curve(c,[117,76,127,83,142,84,154,77],accent,1.8);
 glow(c,142,82,11,accent);
 armor(c,104,111,.92,accent);
 c.restore();
}
/* ------------------ OWL ------------------ */
export function owl(c,t,accent){
 const b=Math.sin(t*2.1)*1.7;
 const wing=Math.sin(t*2.6)*.055;

 for(let j=0;j<2;j++){
  c.save();c.translate(81+j*41,174);
  shape(c,'M-7-9L5-9L7 7L17 11L20 16L-13 16L-18 11L-6 5Z',
  gradient(c,0,-8,0,18,['#805038','#e2aa54','#89502b']),'#38200f',1);
  claws(c,-13,11,1.05);
  c.restore();
 }

 c.save();c.translate(0,b);
 const body='M53 91C58 63 83 49 109 54C142 49 165 72 168 106C175 142 150 172 115 181C86 184 59 174 49 152C37 134 42 112 53 91Z';
 shape(c,body,gradient(c,65,68,133,183,
 ['#655878','#453a59','#20272d','#171827']),'#131421',1.8);
 fur(c,body,[39,54,134,130],201,['#b4a2c5','#453759','#7e7090'],270,.1);

 for(let j=0;j<7;j++){
  feather(c,69+j*10,98+Math.abs(j-3)*2,66-Math.abs(j-3)*4,14,
  (j-3)*.14,['#c5bbcf','#877793','#362d48']);
 }
 for(let row=0;row<3;row++){
  for(let j=0;j<5;j++){
   feather(c,80+j*12,105+row*15,30,10,(j-2)*.09,
   ['#e9ddcb','#ab9081','#5e5062']);
  }
 }

 for(let side of [-1,1]){
  c.save();c.translate(108+side*44,92);
  c.scale(side,1);c.rotate(wing);
  shape(c,'M0 0C19-11 35 6 37 26C39 53 20 76 7 86C12 62-13 43-10 17Z',
  gradient(c,0,0,35,70,['#75678e','#302a45','#171622']),'#131622',1.5);
  for(let k=0;k<5;k++){
   feather(c,5+k*5,11+k*4,64-k*3,12,-.15+k*.065,
   ['#8b789f','#45395e','#1e252b']);
  }
  c.restore();
 }

 for(let side of [-1,1]){
  c.save();c.translate(109+side*30,42);c.scale(side,1);
  c.rotate(Math.sin(t*2.8+side)*.07);
  shape(c,'M-11 7C3-1 14-17 21-28L19-13L29-21C27-3 24 8 13 19Z',
   gradient(c,0,-20,20,15,['#b9c2c8','#504667','#1a2025']),'#1c1b2e',1);
  c.restore();
 }

 const head='M52 50C62 28 80 19 105 23C135 16 161 30 170 53C180 76 167 101 144 111L110 123L77 111C56 102 43 78 52 50Z';
 shape(c,head,gradient(c,87,24,120,115,
 ['#9c8ba9','#554967','#322943','#584a63']),'#1c2228',1.4);
 fur(c,head,[49,20,125,104],202,['#eee4e8','#1d2327','#b3bcc3'],400,.15);

 for(let side of [-1,1]){
  c.save();c.translate(110,68);c.scale(side,1);
  shape(c,'M0-6C10-31 42-37 53-14C66 10 45 38 12 36L0 23Z',
  gradient(c,3,-25,40,32,['#eee2d4','#93808b','#54465e','#2d273e']),'#242b31',1.5);
  for(let k=0;k<10;k++){
   const a=-1.1+k*.235;
   curve(c,[18,5,30,4,38+Math.cos(a)*10,Math.sin(a)*20,47+Math.cos(a)*5,Math.sin(a)*27],
   '#e5d6c348',.9);
  }
  c.restore();
 }
 eye(c,83,67,1.39,'#ffac20',t,.1,true);
 eye(c,137,67,1.39,'#ffac20',t,.1,true);
 shape(c,'M99 78Q110 70 121 78L110 104Q104 97 99 78Z',
 gradient(c,102,76,118,101,['#ffe38a','#d1842b','#5f331e']),'#462514',1);
 curve(c,[110,77,107,83,111,95,110,101],'#ffefa1',.9);
 curve(c,[59,42,78,41,98,50,108,57],'#232a30',6);
 curve(c,[161,42,140,41,122,50,112,57],'#232a30',6);
 curve(c,[60,39,78,37,94,48,106,51],'#bdacc7',1.7);
 curve(c,[160,39,142,37,126,48,114,51],'#bdacc7',1.7);
 armor(c,109,130,.62,accent);
 c.restore();
}
/* ------------------ MAMMAL MATERIALS ------------------ */
export const MAMMALS={
 1:{
  coat:['#b28350','#99603a','#67402b','#35251e'],
  light:['#dfb47c','#ae794e','#755039'],
  hair:['#f2c790','#5a3423','#bd8a52'],
  body:'M30 117C33 88 49 70 82 69C107 61 141 77 155 102C171 129 164 159 145 174C125 186 72 183 46 171C24 161 18 138 30 117Z',
  head:'M92 56C107 36 138 34 156 44C168 49 172 61 178 70C193 76 205 88 201 103C198 120 175 125 151 122C127 128 104 116 94 103C84 91 78 72 92 56Z',
  ear:[105,48,15],eye:[148,68,.87],nose:[193,94,1.05],
  muzzle:'M142 79C159 67 185 74 197 86C208 98 198 115 181 118C156 124 136 112 137 95Z'
 },
 3:{
  coat:['#77533f','#48362f','#2a2428','#15171d'],
  light:['#d4a979','#8d6549','#49362d'],
  hair:['#bb9569','#130e12','#99745c'],
  body:'M20 119L28 102L23 98L40 80L38 74L60 66C82 53 117 62 133 76L157 88L165 116C179 144 159 169 139 179L81 183L44 174L31 155L24 159L24 140L16 144Z',
  head:'M75 66L82 43L98 47C108 31 138 31 156 44L173 43L171 57L181 70L177 74C196 78 205 89 199 105L188 112L185 120L164 119L154 128L131 127L114 132L100 119L91 122L87 108L76 104L81 93L70 86Z',
  ear:[98,43,17],eye:[145,68,.92],nose:[191,91,1],
  muzzle:'M139 82C153 73 180 75 193 86L198 100Q187 119 159 115L146 121L134 110Z'
 },
 4:{
  coat:['#9ba5aa','#606c77','#35414d','#1b232c'],
  light:['#e7eee7','#a6afb0','#6b777d'],
  hair:['#e9f3f0','#283238','#88959c'],
  body:'M40 109C49 84 62 67 88 68C123 60 149 77 156 110C173 137 153 170 128 178L90 183L54 175C28 158 27 133 40 109Z',
  head:'M67 62Q75 39 102 35Q129 23 157 39L173 57L184 74L178 91L188 99L168 106L160 119L136 121L114 128L92 117L76 111L80 103L62 97L70 88L61 76Z',
  ear:[94,39,21],eye:[143,69,.93],nose:[172,93,.93],
  muzzle:'M112 87Q130 74 153 78Q177 80 179 95Q175 111 149 116Q121 120 111 105Z'
 },
 5:{
  coat:['#514b47','#292b2d','#17191c','#0c1016'],
  light:['#e1dfd3','#adada5','#625f60'],
  hair:['#a6a49f','#070b0e','#51555a'],
  body:'M22 121C22 89 41 65 75 62C105 54 143 65 161 97C182 127 158 168 136 177L78 183C46 182 17 162 22 121Z',
  head:'M83 57C100 36 130 30 153 41L171 58L181 77Q201 80 205 96Q204 113 183 120L148 123L130 130L103 119L88 104L80 105L83 88L73 76Z',
  ear:[96,52,13],eye:[146,71,.89],nose:[195,94,1.02],
  muzzle:'M136 87Q164 69 190 84Q211 98 192 112Q173 124 148 116L133 110Z'
 },
 6:{
  coat:['#b9b4af','#89878a','#4f5057','#272c37'],
  light:['#fff0dc','#d1bdb0','#998b89'],
  hair:['#e8e1dd','#4c4953','#a4a0a1'],
  body:'M37 113C44 81 67 67 94 72Q143 66 160 112Q172 140 143 171L93 181L52 175Q25 155 37 113Z',
  head:'M76 64Q91 40 111 38Q137 34 155 55L171 74L198 90Q216 100 198 112L169 117L150 127L120 127Q90 121 83 99L75 99L79 84L68 76Z',
  ear:[98,38,23],eye:[139,71,.96],nose:[203,101,.8],
  muzzle:'M125 76Q145 65 162 75L203 96Q212 108 187 114L160 120Q131 123 123 100Z'
 },
 7:{
  coat:['#efbd6d','#cd843c','#925126','#542d1e'],
  light:['#ffebbe','#e9c28b','#ae7a48'],
  hair:['#ffdd91','#8a451f','#f4bc6b'],
  body:'M48 105C55 80 74 66 101 66C133 58 160 79 169 109C184 136 165 174 136 182C102 193 60 183 44 163C32 145 36 124 48 105Z',
  head:'M50 79C52 52 76 31 107 32C136 25 159 38 170 59C178 69 190 83 183 100C183 122 163 134 142 132C123 141 85 137 64 125C42 118 35 97 50 79Z',
  ear:[78,41,24],eye:[143,70,1.12],nose:[167,94,.76],
  muzzle:'M112 84Q130 71 148 82Q163 76 175 89Q190 109 169 123Q149 135 127 122Q106 111 112 84Z'
 }
};
export function ear(c,x,y,r,t,id,far=false){
 const m=MAMMALS[id];
 c.save();c.translate(x,y);
 c.rotate((far?.2:-.28)+Math.sin(t*2.4+id)*.065+
 Math.pow(Math.max(0,Math.sin(t*2.7+id)),18)*.17);
 c.scale(r/20,r/20);
 const d=id===4
 ?'M-19 7Q-26-15-12-23Q4-23 19-2L12 16L-9 17Z'
 :'M-17 12C-27-6-20-25-5-26C11-29 26-13 17 7L11 17Q-6 24-17 12Z';
 shape(c,d,gradient(c,-15,-24,20,18,m.coat),'#19171b',1.5);
 shape(c,'M-12 6C-18-8-11-19-3-18Q14-18 12 1L4 12Q-7 16-12 6Z',
 gradient(c,-8,-17,8,12,id===6||id===7
 ?['#f9b0aa','#ad626f','#573c48']:['#956d69','#563c42','#281f26']));
 curve(c,[-13,2,-16,-10,-10,-18,0,-18],'#ffffff60',1);
 for(let j=0;j<5;j++){
  curve(c,[-13+j*5,8,-11+j*5,5,-8+j*4,8,-6+j*4,13],m.hair[0]+'99',.8);
 }
 c.restore();
}
export function paw(c,x,y,r,id,front=false){
 const m=MAMMALS[id];
 c.save();c.translate(x,y);c.scale(r,r);
 shape(c,'M-17-30C-16-15-23-4-16 6Q-12 13 6 11L24 10Q33 6 26-2L11-9L12-29Z',
 gradient(c,-10,-25,7,12,m.coat),'#171b20',1.2);
 shape(c,'M-12 0Q0-4 17-3Q27-2 26 5Q14 11-11 8Z',
 gradient(c,0,-4,0,10,m.light));
 for(let j=0;j<3;j++){
  curve(c,[-6+j*9,0,-2+j*9,3,-5+j*9,7,-6+j*9,8],'#36251f',.8);
 }
 if([3,5,4].includes(id))claws(c,-6,5,front?.93:.7);
 else{
  for(let j=0;j<3;j++)
   curve(c,[-5+j*8,6,-3+j*8,8,-2+j*8,10,1+j*8,10],'#dfd6bf',1.1);
 }
 c.restore();
}
export function drawTail(c,id,t){
 c.save();
 c.translate(54,133);
 c.rotate(Math.sin(t*1.6)*.07);
 if(id===4){
  const d='M10 6C-6 10-28-2-33-23C-41-49-19-63-30-81C-50-100-66-62-57-29C-51 1-35 30-1 34C22 35 32 19 10 6Z';
  shape(c,d,gradient(c,-52,-63,0,32,['#222c37','#89969b','#414b55']),'#111820',1.3);
  c.save();c.clip(new Path2D(d));
  for(let j=0;j<5;j++){
   curve(c,[-70,-65+j*23,-50,-85+j*23,-23,-50+j*23,-8,-63+j*23],'#19232e',12);
  }
  c.restore();
  curve(c,[-54,-77,-58,-45,-53,-15,-35,4],'#d6e0db66',1.5);
 }else if(id===6){
  curve(c,[5,16,-29,37,-61,14,-49,-17,-40,-44,-19,-37,-23,-19],'#5c3b4b',10);
  curve(c,[5,16,-29,37,-61,14,-49,-17,-40,-44,-19,-37,-23,-19],'#c08792',7);
  curve(c,[5,13,-29,34,-58,12,-46,-17,-39,-38,-22,-35,-23,-19],'#f5bec1',1.1);
 }else if(id===3||id===5){
  shape(c,'M3 15Q-28 23-39-8L-46-3Q-54-26-40-40L-37-35Q-20-52-11-27L-14-24Q-4-10 14-9Z',
  gradient(c,-49,-38,12,20,MAMMALS[id].coat),'#17171b',1.3);
  for(let j=0;j<14;j++){
   curve(c,[-36+j*2,-27,-43+j*2,-15,-31+j*2,-1,-20+j*2,6],'#b5a28c45',1);
  }
 }
 c.restore();
}
export function mammal(c,id,t,accent){
 const m=MAMMALS[id],b=Math.sin(t*2.2+id)*1.8;
 drawTail(c,id,t);
 paw(c,62,177,.92,id);
 paw(c,136,177,.92,id);

 c.save();c.translate(0,b);
 shape(c,m.body,gradient(c,56,66,115,185,m.coat),'#11151b',1.8);
 fur(c,m.body,[18,58,165,130],300+id,m.hair,550,.13);

 const belly='M70 111Q89 92 117 103Q148 117 143 146Q136 171 108 179Q72 181 61 154Q54 129 70 111Z';
 shape(c,belly,gradient(c,75,104,126,180,m.light));
 fur(c,belly,[56,100,90,80],400+id,m.hair,170,-.09);

 if(id===5||id===3){
  shape(c,'M24 115Q24 73 67 64Q98 54 137 76L132 91Q100 76 76 82L80 88L60 86L63 92L47 96L50 103Z',
   gradient(c,26,64,137,94,m.light),'#655b50',.7);
 }
 if(id===7){
  for(let j=0;j<3;j++){
   curve(c,[62+j*12,79,52+j*12,97,51+j*12,109,55+j*12,120],'#7b3b1d88',5);
  }
 }
 armor(c,73,118,id===7?.77:.95,accent);

 const [ex,ey,er]=m.ear;
 ear(c,ex+43,ey+1,er*.77,t+.9,id,true);

 c.save();
 c.translate(119,105);
 c.rotate(Math.sin(t*1.35+id)*.018);
 c.translate(-119,-105);

 shape(c,m.head,gradient(c,95,34,156,126,m.coat),'#1a1920',1.6);
 fur(c,m.head,[39,28,169,112],500+id,m.hair,460,.22);
 ear(c,ex,ey,er,t,id);

 if(id===4){
  shape(c,'M74 61Q96 53 118 66L133 60Q157 49 175 62L183 76L168 90L148 92L130 82Q108 94 88 88L71 77Z',
  gradient(c,100,53,116,94,['#27313d','#090e16','#1a202a']),'#0b121a',1);
  shape(c,'M107 41Q121 37 132 39L128 64L137 82L122 92L114 68Z',
   gradient(c,110,40,129,88,m.light));
  eye(c,102,71,.77,'#6bd5ff',t,id);
  curve(c,[77,59,91,54,106,58,116,64],'#edf1e6',2);
  curve(c,[135,58,149,51,166,53,173,62],'#e0e9e4',2);
 }
 if(id===5){
  shape(c,'M80 65Q97 34 130 35Q159 33 175 63L159 55L162 62L141 54L140 61L120 54L111 62L101 58L90 71Z',
  gradient(c,110,35,122,68,m.light));
  curve(c,[80,65,106,43,146,44,167,57],'#f1ecdf66',1.2);
 }
 if(id===3){
  shape(c,'M82 72L103 56L114 63L132 46L144 55L160 49L167 60L152 57L133 67L124 63L108 76Z',
  gradient(c,85,48,166,77,m.light));
  curve(c,[100,90,112,81,122,95,132,95],'#b88e57',3.5);
 }
 if(id===6){
  shape(c,'M94 65Q125 51 147 60L173 78L187 92L158 110L132 124L107 111L91 89Z',
   gradient(c,116,58,151,122,m.light));
  curve(c,[112,57,108,72,114,92,126,100],'#5e5556',3);
 }
 if(id===7){
  shape(c,'M91 39Q105 29 122 34L116 53L123 66L106 75L94 61Z',
   gradient(c,99,31,116,75,m.light));
  const cheek='M54 84Q66 66 88 73Q112 81 116 101Q116 123 96 131Q69 130 55 117Q43 98 54 84Z';
  shape(c,cheek,gradient(c,60,74,100,130,m.light));
  fur(c,cheek,[47,70,70,63],607,m.hair,130,-.5);
  eye(c,90,68,.92,'#d68626',t,id);
 }

 shape(c,m.muzzle,gradient(c,135,75,180,121,m.light),'#241a1844',.7);
 fur(c,m.muzzle,[108,70,100,55],610+id,m.hair,130,.6);

 const [ix,iy,is]=m.eye;
 const eyeColor=id===3?G:id===5?R:id===4?'#76d9ff':id===6?'#ff8a6b':'#eba745';
 eye(c,ix,iy,is,eyeColor,t,id);
 if(id!==4&&id!==7){
  curve(c,[ix-13,iy-9,ix-7,iy-12,ix+5,iy-7,ix+10,iy-6],
    id===1?'#5c3928':'#20191b',3.4);
 }
 if(id===3||id===5){
  glow(c,ix,iy,12,eyeColor);
  scar(c,ix-13,iy+11);
 }

 const [nx,ny,ns]=m.nose;
 c.save();c.translate(nx,ny);c.scale(ns,ns);
 const noseColor=id===6||id===7?
 ['#ffacac','#c46676','#703b49']:['#637078','#222b31','#090e13'];
 shape(c,'M-12-5C-7-11 6-10 12-4Q15 1 8 6L2 10L-5 8L-13 2Z',
 gradient(c,-3,-10,5,10,noseColor),'#20171b',.9);
 ellipse(c,-5,0,3,1.8,'#16121b',.25);
 ellipse(c,7,0,2.5,1.5,'#16121b',-.3);
 curve(c,[-9,-5,-5,-8,2,-8,7,-5],'#ffffff77',1.1);
 c.restore();

 curve(c,[nx-3,ny+8,nx-9,ny+14,nx-20,ny+15,nx-29,ny+12],
 '#38222a',1.4);

 if([3,5,6].includes(id)){
  shape(c,`M${nx-27} ${ny+12}q5 1 10 0l-4 12q-4-2-6-12Z`,
  gradient(c,0,ny+12,0,ny+25,['#fff9e0','#a5a49b']),'#595550',.5);
 }
 if(id===7){
  shape(c,'M151 107L161 106L161 119L152 118Z','#fff5d7','#6d5446',.6);
  curve(c,[156,107,155,111,156,116,156,118],'#978775',.7);
 }

 for(let j=0;j<4;j++){
  const y=ny+5+j*3;
  ellipse(c,nx-24-j*2,y,1,.75,'#49323399');
  curve(c,[nx-23,y,nx-12,y-2,201,y+j,213,y-7+j*5],
   '#fff8e575',.65);
 }
 c.restore();

 c.restore();

 paw(c,86,185,1.04,id,true);
 paw(c,147,181,.98,id,true);

 if(id===7){
  armor(c,139,143,.61,accent);
  c.save();c.translate(157,145);c.rotate(-.13);
  shape(c,'M0-8L30-8L38-3L38 6L0 7Z',metal(c,0,-8,38,16),'#637681',.8);
  for(let k=0;k<3;k++){
   shape(c,`M27 ${-9+k*6}h19v4H27Z`,metal(c,25,-10,25,15));
  }
  curve(c,[5,-5,16,-6,21,-5,26,-5],accent,1);
  c.restore();
 }
}
export function fighter(c,id,x,y,scale,t,options={}){
 const{
  flip=false,donor=-1,power=false,hit=0,action=0,dead=false,
  focus=0,wind=0,vel=0,skin=0
 }=options;
 /* готовая картинка героя вместо рисованной фигуры: без видеокарты игра показывает тех же зверей, что и в 3D */
 const im=pic(id,true);
 if(im){
  const F=FRAME[HERO_KEYS[id]],k=F.side*97*scale,dir=flip?-1:1;
  c.save();c.translate(x,y);
  if(power){glow(c,0,-70*scale,95*scale,C)}
  ellipse(c,0,0,62*scale,8*scale,'#0009');
  c.scale(dir*(1+action*.05),1+Math.sin(t*3)*.008-hit*.05);
  c.rotate(dead?-1.2:action*.12-wind*.10-hit*.08+clamp(vel*.0006,-.1,.1));
  c.translate(action*14*scale-wind*8*scale,0);
  const px=-F.at[0]*k,py=-(1-F.at[1])*k;
  c.drawImage(im,px,py,k,k);
  if(hit>.02){c.globalAlpha=Math.min(.6,hit*.6);c.globalCompositeOperation='lighter';c.drawImage(im,px,py,k,k)}
  c.restore();return;
 }
 if(picComing(id,true)){ellipse(c,x,y,62*scale,8*scale,'#0009');return}
 let accent=power?C:donor>=0?HEROES[donor].color:HEROES[id].color;
 if(skin===1)accent='#ff8a5c';

 c.save();
 c.translate(x,y);
 c.scale((flip?-1:1)*scale,scale);
 c.rotate(dead?-.8:action*.09);
 c.translate(-110,-199);
 c.lineJoin='round';c.lineCap='round';
 if(skin===2){try{c.filter='hue-rotate(96deg) saturate(1.35) brightness(1.04)'}catch{}}

 if(donor>=0||power){
  const colors=[HEROES[id].color,accent];
  for(let k=0;k<2;k++){
   const phase=t*1.6+k*Math.PI;
   glow(c,110+Math.cos(phase)*39,103+Math.sin(phase)*29,99,colors[k]);
   c.save();c.translate(110,112);c.rotate(phase);
   c.beginPath();c.ellipse(0,0,94,65,.4,.1,2.35);
   c.strokeStyle=colors[k]+'88';c.lineWidth=1.6;c.stroke();
   c.restore();
  }
 }

 c.shadowColor='#0009';c.shadowBlur=7;
 ellipse(c,109,197,78,8,'#0009');
 c.shadowBlur=0;

 c.save();
 /* --- animation layer: anticipation, squash & stretch, lean --- */
 const lean=clamp(vel*.0009,-.12,.12);
 const back=wind>0?wind*11:0;
 const stretch=clamp(Math.abs(vel)*.00055,0,.12)+back*.012;
 const squash=1-stretch*.55;
 c.translate(110,180);
 c.scale(1+squash,1+stretch);
 c.rotate(lean);
 c.translate(-110,-180);
 if(back)c.translate(-back*(flip?-1:1),0);
 c.translate(0,Math.sin(t*2.2)*.9);

 const look=focus!==0?{dx:focus*.045,dy:focus*.012}:null;
 if(look){c.translate(110,120);c.transform(1,0,look.dx,1,0,0);c.translate(-110,-120)}

 if(id===0||id===8)goose(c,t,accent);
 else if(id===2)owl(c,t,accent);
 else mammal(c,id,t,accent);

 c.restore();

 /* --- secondary motion: speed streaks / afterimage while moving --- */
 if(Math.abs(vel)>140){
  const dir=Math.sign(vel);
  c.globalAlpha=clamp(Math.abs(vel)/900,.05,.3);
  for(let j=0;j<4;j++){
   const off=28+j*26;
   curve(c,[110-dir*off,118,40-dir*off,150,180-dir*off,170,110-dir*off,186],
    accent,2.2);
  }
  c.globalAlpha=1;
 }

 if(donor>=0){
  c.save();c.translate(58,119);
  c.rotate(Math.sin(t*1.5)*.12);
  shape(c,'M-12-10L-3-17L12-11L16 3L5 15L-11 10L-17-2Z',
  '#0d1924',accent,1.7);
  curve(c,[-8,-6,-2,-6,-1,7,8,7],accent,1.6);
  curve(c,[-8,7,-1,7,1,-6,8,-6],HEROES[id].color,1.6);
  glow(c,0,0,18,accent);
  c.restore();
 }
 if(power){
  for(let j=0;j<10;j++){
   const a=j*2.4+t*3;
   glow(c,110+Math.cos(a)*82,112+Math.sin(a)*78,11,C);
  }
 }
 if(hit>0){
  c.globalAlpha=hit*.55;
  c.globalCompositeOperation='screen';
  glow(c,118,110,115,'#ff3152');
  c.globalCompositeOperation='source-over';
  c.globalAlpha=clamp(hit*1.6,0,1)*.35;
  ellipse(c,110,120,92,86,'#fff6f0');
 }
 c.restore();
}
