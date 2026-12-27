/* ============================================================
   Древо эволюции: какие бывают мутации, что дают и сколько стоят.
   Здесь направления гуся, у остальных семи героев они в trees.js.

   Направление (TREES): I → II a/b → III a/b → IV a/b, IV меняет ульту.
   Части тела (BODY): общие для всех героев, 4 ступени по 2 варианта, LV.1–10.
   eff — числа для боя (engine.js), у частей тела указаны для LV.10.
   Тексты: [русский, українська, english].
   ============================================================ */
import { HERO_TREES } from './trees.js';
export const TREES=[
 { /* 0: гусь */
  paths:[
   {id:'dragon',color:'#ff8a3c',n:['Дракогусь','Дракогусак','Dragoose'],role:['Огонь и быстрый урон','Вогонь і швидка шкода','Fire and fast damage'],steps:[
    [{id:'I',n:['Огненный зоб','Вогняне воло','Fire Crop'],eff:{burn:{p:.3,t:3}},look:['Горло светится изнутри, клюв темнеет к кончику','Горло світиться зсередини, дзьоб темніє до кінчика','The throat glows from within, the beak darkens to the tip']}],
    [{id:'IIa',n:['Крылья дракона','Крила дракона','Dragon Wings'],eff:{spd:.135,ult:.39},look:['Вместо обычных крыльев вырастают огромные кожистые','Замість звичайних крил виростають величезні шкірясті','Huge leathery wings grow in place of the old ones']},
     {id:'IIb',n:['Хвост-факел','Хвіст-смолоскип','Torch Tail'],eff:{burn:{p:.20,t:3},atk:.05},look:['Хвост длиннее, на конце горит пламя','Хвіст довший, на кінці горить полумʼя','A longer tail with a flame at the tip']}],
    [{id:'IIIa',n:['Рога-угли','Роги-жарини','Ember Horns'],eff:{crit:10,critDmg:.23},look:['Два чёрных рога с тлеющими трещинами','Два чорні роги з тліючими тріщинами','Two black horns with smouldering cracks']},
     {id:'IIIb',n:['Раскалённая чешуя','Розпечена луска','Molten Scales'],eff:{reflect:.15,arm:8,hp:.02},look:['Тёмная чешуя, между пластинами жар','Темна луска, між пластинами жар','Dark scales with heat between them']}],
    [{id:'IVa',n:['Гусь-Дракон','Гусак-Дракон','Goose Dragon'],eff:{atk:.16,ult:.4},look:['Крупнее, гребень по шее, искры из клюва','Більший, гребінь по шиї, іскри з дзьоба','Bigger, a crest down the neck, sparks from the beak'],
      ult:{fx:'ult_burn',n:['Драконий выдох','Подих дракона','Dragon Breath'],d:['сильно поджигает на 5 с','сильно підпалює на 5 с','sets the enemy ablaze for 5s']}},
     {id:'IVb',n:['Гусь-Феникс','Гусак-Фенікс','Goose Phoenix'],eff:{revive:.03},look:['Золотые огненные перья, один раз за бой восстаёт из огня','Золоте вогняне пірʼя, раз за бій постає з вогню','Golden fiery feathers, rises from the flames once a fight'],
      ult:{fx:'ult_burnheal',n:['Огненный круг','Вогняне коло','Circle of Fire'],d:['поджигает и лечит 5% здоровья','підпалює й лікує 5% здоровʼя','burns and heals 5% health']}}]
   ]},
   {id:'armor',color:'#c8cfd6',n:['Бронегусь','Бронегусак','Armor Goose'],role:['Броня и удар в ответ','Броня й удар у відповідь','Armor and hitting back'],steps:[
    [{id:'I',n:['Костяные перья','Кістяне пірʼя','Bone Feathers'],eff:{arm:5.5,hp:.055},look:['Перья на груди и плечах становятся костяными пластинами','Пірʼя на грудях і плечах стає кістяними пластинами','Chest and shoulder feathers turn into bone plates']}],
    [{id:'IIa',n:['Крылья-щиты','Крила-щити','Shield Wings'],eff:{barrier0:.085},look:['Вместо крыльев вырастают два костяных щита','Замість крил виростають два кістяні щити','Two bone shields grow in place of the wings']},
     {id:'IIb',n:['Гребень-таран','Гребінь-таран','Ram Crest'],eff:{first:1,atk:.095},look:['Острый костяной клин от клюва до затылка','Гострий кістяний клин від дзьоба до потилиці','A sharp bone wedge from beak to nape']}],
    [{id:'IIIa',n:['Шипы на боках','Шипи на боках','Side Spikes'],eff:{reflect:.16,hp:.09},look:['Два ряда шипов вдоль тела','Два ряди шипів уздовж тіла','Two rows of spikes along the body']},
     {id:'IIIb',n:['Каменные лапы','Камʼяні лапи','Stone Feet'],eff:{taken:.09,ccRes:.6,hp:.04},look:['Лапы толстые и каменные','Лапи товсті й камʼяні','Thick legs of stone']}],
    [{id:'IVa',n:['Гусь-Крепость','Гусак-Фортеця','Goose Fortress'],eff:{barrier:{t:9,v:.042},hp:.055},look:['Башня из костяных колец вокруг шеи, сам крупнее','Вежа з кістяних кілець навколо шиї, сам більший','A tower of bone rings around the neck, bigger body'],
      ult:{fx:'ult_barrier',n:['Стальной строй','Сталевий стрій','Steel Rank'],d:['даёт щит на 8% здоровья','дає щит на 8% здоровʼя','grants a shield worth 8% health']}},
     {id:'IVb',n:['Гусь-Таран','Гусак-Таран','Goose Ram'],eff:{atk:.145,parry:.39},look:['Рога вперёд, грудь клином','Роги вперед, груди клином','Horns forward, wedge-shaped chest'],
      ult:{fx:'ult_stun',n:['Снос стены','Знесення стіни','Wallbreaker'],d:['оглушает на 1,3 с','оглушує на 1,3 с','stuns for 1.3s']}}]
   ]},
   {id:'hydra',color:'#7fd66b',n:['Гидрогусь','Гідрогусак','Hydra Goose'],role:['Много голов и яд','Багато голів і отрута','Many heads and venom'],steps:[
    [{id:'I',n:['Раздвоенный язык','Роздвоєний язик','Forked Tongue'],eff:{poison:{p:.25,t:4}},look:['Змеиный язык, на шее проступает зелёный узор','Зміїний язик, на шиї проступає зелений візерунок','A snake tongue and a green pattern on the neck']}],
    [{id:'IIa',n:['Вторая голова','Друга голова','Second Head'],eff:{echo:{n:4,m:.9}},look:['Рядом вырастает вторая шея с головой','Поруч виростає друга шия з головою','A second neck and head grow alongside']},
     {id:'IIb',n:['Шея-змея','Шия-змія','Snake Neck'],eff:{eva:6,critDmg:.29},look:['Шея длиннее на треть и всё время извивается','Шия довша на третину й весь час звивається','The neck is a third longer and keeps writhing']}],
    [{id:'IIIa',n:['Ядовитый зоб','Отруйне воло','Venom Crop'],eff:{poison:{p:.25,t:4},atk:.045},look:['Под клювом надуваются светящиеся зелёные мешки','Під дзьобом надуваються світні зелені мішки','Glowing green sacs swell under the beak']},
     {id:'IIIb',n:['Болотная кожа','Болотяна шкіра','Swamp Skin'],eff:{regen:.004,hp:.02},look:['Влажная зелёная кожа с наростами','Волога зелена шкіра з наростами','Wet green skin with warts']}],
    [{id:'IVa',n:['Трёхглавая гидра','Триголова гідра','Three-headed Hydra'],eff:{echo:{n:3,m:1}},look:['Три головы, все смотрят в разные стороны','Три голови, усі дивляться в різні боки','Three heads looking in different directions'],
      ult:{fx:'ult_hits',n:['Шесть клевков','Шість клювань','Six Pecks'],d:['шесть быстрых ударов вместо одного','шість швидких ударів замість одного','six quick strikes instead of one']}},
     {id:'IVb',n:['Царь болот','Цар боліт','Swamp King'],eff:{antiheal:.5,poison:{p:.13,t:4},hp:.08},look:['Корона из камыша и рогов, вокруг ног зелёный туман','Корона з очерету й рогів, навколо ніг зелений туман','A crown of reeds and horns, green mist at the feet'],
      ult:{fx:'ult_poison',n:['Болотный туман','Болотяний туман','Swamp Mist'],d:['сильный яд на 6 с','сильна отрута на 6 с','strong venom for 6s']}}]
   ]}
  ]},
 ...HERO_TREES
];
/* части тела: пока открыты голова и спина; крылья и хвост появятся следующими */
export const BODY=[
 {id:'head',n:['Голова','Голова','Head'],tiers:[
  [{id:'h1a',n:['Бараньи рога','Баранячі роги','Ram Horns'],eff:{first:.65,atk:.03},look:['Закрученные рога по бокам головы','Закручені роги з боків голови','Curled horns at the sides of the head']},
   {id:'h1b',n:['Усики-радар','Вусики-радар','Radar Antennae'],eff:{parryWin:.4,eva:3},look:['Два тонких усика со светящимися кончиками','Два тонкі вусики зі світними кінчиками','Two thin antennae with glowing tips']}],
  [{id:'h2a',n:['Третий глаз','Третє око','Third Eye'],eff:{crit:5,critDmg:.08},look:['Светящийся глаз посреди лба','Світне око посеред лоба','A glowing eye in the forehead']},
   {id:'h2b',n:['Костяной лоб','Кістяний лоб','Bone Brow'],eff:{taken:.055,ccRes:.35},look:['Толстая костяная пластина на лбу','Товста кістяна пластина на лобі','A thick bone plate on the forehead']}],
  [{id:'h3a',n:['Ядовитые клыки','Отруйні ікла','Venom Fangs'],eff:{poison:{p:.19,t:4}},look:['Длинные клыки, с них капает яд','Довгі ікла, з них капає отрута','Long fangs dripping venom']},
   {id:'h3b',n:['Кошмарная пасть','Жахлива паща','Nightmare Maw'],eff:{life:.015},look:['Ряды зубов вдоль клюва и растянутая улыбка','Ряди зубів уздовж дзьоба й розтягнута усмішка','Rows of teeth along the beak and a stretched grin']}],
  [{id:'h4a',n:['Корона из рогов','Корона з рогів','Horn Crown'],eff:{exec:.37,atk:.055},look:['Кольцо чёрных рогов вокруг головы','Кільце чорних рогів навколо голови','A ring of black horns around the head']},
   {id:'h4b',n:['Гроздь глаз','Гроно очей','Eye Cluster'],eff:{eva:4.5,crit:4.5},look:['По четыре лишних глаза с каждой стороны','По чотири зайві ока з кожного боку','Four extra eyes on each side']}]
 ]},
 {id:'back',n:['Спина','Спина','Back'],tiers:[
  [{id:'b1a',n:['Иглы дикобраза','Голки дикобраза','Porcupine Quills'],eff:{reflect:.2},look:['Полосатые иглы веером, при ударе встают дыбом','Смугасті голки віялом, при ударі стають дибки','Striped quills that bristle when hit']},
   {id:'b1b',n:['Черепаший панцирь','Черепаховий панцир','Turtle Shell'],eff:{arm:5.5},look:['Выпуклый костяной панцирь','Опуклий кістяний панцир','A domed bone shell']}],
  [{id:'b2a',n:['Гребень ящера','Гребінь ящера','Lizard Crest'],eff:{regen:.002},look:['Зубчатый гребень вдоль всей спины','Зубчастий гребінь уздовж усієї спини','A jagged crest along the whole back']},
   {id:'b2b',n:['Шкура мамонта','Шкура мамонта','Mammoth Hide'],eff:{hp:.06},look:['Герой крупнее, по бокам свисает длинная шерсть','Герой більший, з боків звисає довга шерсть','Bigger hero with long fur hanging at the sides']}],
  [{id:'b3a',n:['Кристаллы','Кристали','Crystals'],eff:{barrier:{t:11,v:.025}},look:['Голубые кристаллы на хребте','Блакитні кристали на хребті','Blue crystals along the spine']},
   {id:'b3b',n:['Запасное сердце','Запасне серце','Spare Heart'],eff:{low:.17,regen:.0015},look:['Прозрачный мешок, внутри бьётся светящееся сердце','Прозорий мішок, усередині бʼється світне серце','A clear sac with a glowing heart beating inside']}],
  [{id:'b4a',n:['Живые сопла','Живі сопла','Living Vents'],eff:{spd:.095,adr:.2},look:['Четыре мясистых сопла, при рывке выпускают пар','Чотири мʼясисті сопла, під час ривка випускають пару','Four fleshy vents that puff steam on a dash']},
   {id:'b4b',n:['Вулкан на спине','Вулкан на спині','Back Volcano'],eff:{burn:{p:.29,t:3}},look:['Маленький кратер с лавой, дымит и плюётся искрами','Маленький кратер із лавою, димить і плюється іскрами','A small lava crater that smokes and spits sparks']}]
 ]}
];
/* ---------- цены и условия ----------
   Обычные мутации берут много золота и чуть-чуть ДНК: ДНК нужна для древа генома. */
export const PATH_COST=[{gold:400,dna:10,tr:0},{gold:2000,dna:50,tr:2},{gold:8000,dna:200,tr:4},{gold:24000,dna:600,tr:8}];
export const PATH_GATE=[1,2,4,5];
export const BODY_OPEN=[{gold:300,dna:10},{gold:900,dna:25},{gold:2100,dna:60},{gold:4500,dna:130}];
export const BODY_GATE=[1,2,3,5];
export const BODY_MAX=10;
export function bodyCost(tier,lvl){
 const o=BODY_OPEN[tier];if(lvl<=1)return{...o,tr:0};
 const f=.2*Math.pow(lvl,.9);
 return{gold:Math.round(o.gold*f/10)*10,dna:Math.round(o.dna*f/5)*5,tr:0};
}
export const RESET_REFUND=.8,RESET_REFUND_AD=.9,SWITCH_COST=.25;
/* ---------- лестница соперников: во сколько раз враг сильнее базового героя ---------- */
export const FOE_LADDER=[[0,1.15],[150,1.6],[300,2.1],[600,2.9],[1000,4.1],[1500,6.1],[2100,8.7],[2800,12],[3600,17],[4600,24],[6500,38],[9000,60],[13000,100]];
/* обратно: при каком рейтинге соперник сильнее в k раз */
export function mmrOfK(k){
 const L=FOE_LADDER;if(k<=L[0][1])return 0;
 for(let i=1;i<L.length;i++){
  const [a,x]=L[i-1],[b,y]=L[i];
  if(k<y)return a+(b-a)*(Math.log(k)-Math.log(x))/(Math.log(y)-Math.log(x));
 }
 return L[L.length-1][0];
}
export function foeK(mmr){
 const L=FOE_LADDER;
 for(let i=1;i<L.length;i++){
  const [a,x]=L[i-1],[b,y]=L[i];
  if(mmr<b)return Math.exp(Math.log(x)+(Math.log(y)-Math.log(x))*(mmr-a)/(b-a));
 }
 return L[L.length-1][1];
}
