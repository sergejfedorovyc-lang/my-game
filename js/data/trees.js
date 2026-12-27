/* ============================================================
   Древо эволюции: направления остальных героев (гусь в evolution.js).
   Формат тот же: I → II a/b → III a/b → IV a/b, IV меняет ульту.
   ============================================================ */
export const HERO_TREES=[
 { /* 1: капибара */
  paths:[
   {id:'stone',color:'#a9b1b8',n:['Капибара-Гора','Капібара-Гора','Mountain Capybara'],role:['Не сдвинуть с места','Не зрушити з місця','Impossible to budge'],steps:[
    [{id:'I',n:['Каменная корка','Камʼяна кірка','Stone Crust'],eff:{taken:.065,hp:.025},look:['Бока покрыты серыми каменными пластинами','Боки вкриті сірими камʼяними пластинами','Grey stone plates cover the sides']}],
    [{id:'IIa',n:['Гора на спине','Гора на спині','Mountain Back'],eff:{hp:.09},look:['На спине настоящая скала со снежной вершиной','На спині справжня скеля зі сніговою вершиною','A real crag with a snowy peak on the back']},
     {id:'IIb',n:['Скальные кулаки','Скельні кулаки','Boulder Fists'],eff:{atk:.06,stunHit:{c:.06,t:.8}},look:['Передние лапы вдвое толще, из булыжников','Передні лапи вдвічі товщі, з каміння','Front legs twice as thick, made of boulders']}],
    [{id:'IIIa',n:['Мшистый плащ','Моховий плащ','Mossy Cloak'],eff:{regen:.003,hp:.015},look:['По камням ползёт мох и мелкие цветы','По каменю повзе мох і дрібні квіти','Moss and tiny flowers creep over the stone']},
     {id:'IIIb',n:['Кристальные жилы','Кристальні жили','Crystal Veins'],eff:{reflect:.145,hp:.065},look:['Из трещин растут янтарные кристаллы','З тріщин ростуть бурштинові кристали','Amber crystals grow from the cracks']}],
    [{id:'IVa',n:['Живая гора','Жива гора','Living Mountain'],eff:{arm:5.5,hp:.095},look:['Крупнее, скалы на плечах, глаза светятся','Більша, скелі на плечах, очі світяться','Bigger, crags on the shoulders, glowing eyes'],
      ult:{fx:'ult_vanish',n:['Стать горой','Стати горою','Become a Mountain'],d:['1,6 с неуязвимости','1,6 с невразливості','1.6s of invulnerability']}},
     {id:'IVb',n:['Землетряс','Землетрус','Earthquake'],eff:{atk:.155,pen:.22},look:['От лап по полу бегут трещины','Від лап по підлозі біжать тріщини','Cracks run across the floor from its feet'],
      ult:{fx:'ult_stun',n:['Разлом','Розлом','Rift'],d:['оглушает на 1,3 с','оглушує на 1,3 с','stuns for 1.3s']}}]
   ]},
   {id:'garden',color:'#7fd66b',n:['Дзен-сад','Дзен-сад','Zen Garden'],role:['Лечится прямо в бою','Лікується просто в бою','Heals right in the fight'],steps:[
    [{id:'I',n:['Цветущий мех','Квітуче хутро','Blooming Fur'],eff:{regen:.0025},look:['В шерсти распускаются мелкие белые цветы','У шерсті розпускаються дрібні білі квіти','Small white flowers bloom in the fur']}],
    [{id:'IIa',n:['Дерево на спине','Дерево на спині','Tree on the Back'],eff:{barrier:{t:11,v:.02}},look:['Из спины растёт кривое дерево с листвой','Зі спини росте криве дерево з листям','A crooked leafy tree grows from the back']},
     {id:'IIb',n:['Лоза-хвост','Лоза-хвіст','Vine Tail'],eff:{slowHit:{c:.35,t:2.5},atk:.07},look:['Вырастает хвост-лоза с листьями (своего хвоста у капибары нет)','Виростає хвіст-лоза з листям, свого хвоста в капібари немає','A leafy vine grows as the tail capybaras never had']}],
    [{id:'IIIa',n:['Целебный сок','Цілющий сік','Healing Sap'],eff:{healParry:.004,hp:.02},look:['По шерсти текут светящиеся янтарные капли','По шерсті течуть бурштинові краплі, що світяться','Glowing amber drops run down the fur']},
     {id:'IIIb',n:['Ядовитые грибы','Отруйні гриби','Poison Mushrooms'],eff:{poison:{p:.18,t:4},atk:.03},look:['Бока усеяны красными грибами','Боки всіяні червоними грибами','Red mushrooms dot the sides']}],
    [{id:'IVa',n:['Древо жизни','Дерево життя','Tree of Life'],eff:{revive:.11},look:['Дерево вырастает в крону над головой, листья светятся','Дерево виростає в крону над головою, листя світиться','The tree grows a crown overhead with glowing leaves'],
      ult:{fx:'ult_heal',n:['Сезон цветения','Сезон цвітіння','Blooming Season'],d:['лечит 8% здоровья','лікує 8% здоровʼя','heals 8% health']}},
     {id:'IVb',n:['Грибной король','Грибний король','Mushroom King'],eff:{poison:{p:.17,t:4},life:.05},look:['Огромная шляпка гриба вместо короны, летят споры','Величезна шапка гриба замість корони, літають спори','A huge mushroom cap for a crown, spores drifting around'],
      ult:{fx:'ult_poison',n:['Облако спор','Хмара спор','Spore Cloud'],d:['сильный яд на 6 с','сильна отрута на 6 с','strong venom for 6s']}}]
   ]},
   {id:'spring',color:'#ff8a3c',n:['Горячий источник','Гаряче джерело','Hot Spring'],role:['Пар, жар и терпение','Пара, жар і терпіння','Steam, heat and patience'],steps:[
    [{id:'I',n:['Кипящая кровь','Кипляча кров','Boiling Blood'],eff:{burn:{p:.22,t:3}},look:['Из ушей и ноздрей идёт пар, кожа розовеет','З вух і ніздрів іде пара, шкіра рожевіє','Steam rises from the ears and nose, the skin turns pink']}],
    [{id:'IIa',n:['Гейзеры на спине','Гейзери на спині','Back Geysers'],eff:{counter:{c:.18,m:.7},atk:.07},look:['Три каменных гейзера бьют паром','Три камʼяні гейзери бʼють парою','Three stone geysers blast steam']},
     {id:'IIb',n:['Раскалённые бока','Розпечені боки','Red-hot Sides'],eff:{reflect:.145,hp:.06},look:['Бока светятся как угли','Боки світяться, як жарини','The sides glow like embers']}],
    [{id:'IIIa',n:['Пар из ушей','Пара з вух','Steaming Ears'],eff:{adr:.36,atk:.055},look:['Чем полнее ульта, тем гуще пар','Що повніша ульта, то густіша пара','The fuller the ultimate, the thicker the steam']},
     {id:'IIIb',n:['Мандарин на голове','Мандарин на голові','Tangerine on the Head'],eff:{ccRes:.5,regen:.003},look:['На голове мандарин, он не падает даже от удара','На голові мандарин, він не падає навіть від удару','A tangerine sits on the head and never falls off']}],
    [{id:'IVa',n:['Вулканокапибара','Вулканокапібара','Volcano Capybara'],eff:{burn:{p:.16,t:3},atk:.07},look:['Спина раскалывается, внутри лава','Спина розколюється, всередині лава','The back splits open, lava inside'],
      ult:{fx:'ult_burn',n:['Извержение','Виверження','Eruption'],d:['сильно поджигает на 5 с','сильно підпалює на 5 с','sets the enemy ablaze for 5s']}},
     {id:'IVb',n:['Хозяин источника','Господар джерела','Master of the Spring'],eff:{regen:.003,hp:.055},look:['Вокруг каменная ванна с горячей водой, она ходит вместе с ним','Навколо камʼяна ванна з гарячою водою, вона ходить разом із ним','A stone tub of hot water walks along with it'],
      ult:{fx:'ult_slow',n:['Банный день','Банний день','Bath Day'],d:['замедляет на 4 с','сповільнює на 4 с','slows for 4s']}}]
   ]}
  ]},
 { /* 2: сова */
  paths:[
   {id:'shadow',color:'#8f9aa6',n:['Сова-Тень','Сова-Тінь','Shadow Owl'],role:['Уклонение и удар из темноты','Ухилення й удар із темряви','Evasion and strikes from the dark'],steps:[
    [{id:'I',n:['Дымчатые перья','Димчасте пірʼя','Smoky Feathers'],eff:{eva:11.5},look:['Края крыльев растворяются в тёмный дым','Краї крил розчиняються в темному диму','The wing edges dissolve into dark smoke']}],
    [{id:'IIa',n:['Плащ из тени','Плащ із тіні','Cloak of Shadow'],eff:{first:1,atk:.14},look:['За спиной рваный плащ из чёрных перьев','За спиною рваний плащ із чорного пірʼя','A ragged cloak of black feathers behind the back']},
     {id:'IIb',n:['Когти-серпы','Кігті-серпи','Sickle Claws'],eff:{bleed:{p:.44,t:3},atk:.065},look:['Когти втрое длиннее и загнуты серпом','Кігті втричі довші й загнуті серпом','Claws three times longer, curved like sickles']}],
    [{id:'IIIa',n:['Бесшумный полёт','Безшумний політ','Silent Flight'],eff:{spd:.19,eva:7.5},look:['Сова парит над полом','Сова ширяє над підлогою','The owl hovers above the floor']},
     {id:'IIIb',n:['Слабое место','Слабке місце','Weak Spot'],eff:{pen:.51,atk:.1},look:['Глаза сужаются в щели и горят красным','Очі звужуються в щілини й горять червоним','The eyes narrow to slits and burn red']}],
    [{id:'IVa',n:['Сова-Призрак','Сова-Привид','Ghost Owl'],eff:{eva:3.5,life:.03},look:['Наполовину прозрачная, внутри видны кости','Наполовину прозора, всередині видно кістки','Half transparent, bones visible inside'],
      ult:{fx:'ult_vanish',n:['Исчезнуть','Зникнути','Vanish'],d:['1,6 с неуязвимости','1,6 с невразливості','1.6s of invulnerability']}},
     {id:'IVb',n:['Жнец','Жнець','Reaper'],eff:{exec:.58,atk:.26},look:['Череп вместо маски лица, на крыльях косы','Череп замість маски обличчя, на крилах коси','A skull for a face, scythes on the wings'],
      ult:{fx:'ult_exec',n:['Жатва','Жнива','Harvest'],d:['вдвое сильнее по раненому врагу','удвічі сильніша по пораненому ворогу','twice as strong against a wounded enemy']}}]
   ]},
   {id:'storm',color:'#6fd2ff',n:['Грозовая сова','Грозова сова','Storm Owl'],role:['Молнии и скорость','Блискавки й швидкість','Lightning and speed'],steps:[
    [{id:'I',n:['Заряженные перья','Заряджене пірʼя','Charged Feathers'],eff:{stunHit:{c:.14,t:.8},atk:.08},look:['Между перьями проскакивают голубые искры','Між пірʼям проскакують блакитні іскри','Blue sparks jump between the feathers']}],
    [{id:'IIa',n:['Грозовые крылья','Грозові крила','Storm Wings'],eff:{spd:.2,atk:.05},look:['Вместо сложенных крыльев вырастают новые, широко раскрытые','Замість складених крил виростають нові, широко розкриті','New wings grow in place of the folded ones, spread wide']},
     {id:'IIb',n:['Громоотводы','Громовідводи','Lightning Rods'],eff:{adr:.73,atk:.085},look:['Кисточки на голове превращаются в медные рога','Китиці на голові стають мідними рогами','The ear tufts become copper horns']}],
    [{id:'IIIa',n:['Цепной разряд','Ланцюговий розряд','Chain Discharge'],eff:{echo:{n:4,m:1.15}},look:['Вдоль крыльев бьёт молния, она повторяет удар','Уздовж крил бʼє блискавка, вона повторює удар','Lightning along the wings repeats the strike']},
     {id:'IIIb',n:['Статический пух','Статичний пух','Static Fluff'],eff:{reflect:.29,slowHit:{c:.35,t:2.5},hp:.085},look:['Перья встали дыбом, сова круглая и искрит','Пірʼя стало дибки, сова кругла й іскрить','Feathers stand on end, the owl is round and sparking']}],
    [{id:'IVa',n:['Громовая сова','Громова сова','Thunder Owl'],eff:{atk:.19,crit:14},look:['Крылья из чистых молний, глаза белые','Крила з чистих блискавок, очі білі','Wings of pure lightning, white eyes'],
      ult:{fx:'ult_stun',n:['Удар молнии','Удар блискавки','Lightning Strike'],d:['оглушает на 1,3 с','оглушує на 1,3 с','stuns for 1.3s']}},
     {id:'IVb',n:['Око бури','Око бурі','Eye of the Storm'],eff:{spd:.175,barrier:{t:11,v:.085}},look:['Вокруг кружит кольцо из туч','Навколо кружляє кільце з хмар','A ring of clouds circles around'],
      ult:{fx:'ult_hits',n:['Шторм','Шторм','Tempest'],d:['шесть быстрых ударов вместо одного','шість швидких ударів замість одного','six quick strikes instead of one']}}]
   ]},
   {id:'moon',color:'#e6e9ef',n:['Лунный оракул','Місячний оракул','Moon Oracle'],role:['Криты и предвидение','Крити й передбачення','Crits and foresight'],steps:[
    [{id:'I',n:['Лунные глаза','Місячні очі','Moon Eyes'],eff:{crit:14.5},look:['Глаза светятся серебром','Очі світяться сріблом','The eyes glow silver']}],
    [{id:'IIa',n:['Нимб полумесяца','Німб півмісяця','Crescent Halo'],eff:{critDmg:.58,atk:.06},look:['За головой висит светящийся полумесяц','За головою висить сяйливий півмісяць','A glowing crescent hangs behind the head']},
     {id:'IIb',n:['Серебряный хвост','Срібний хвіст','Silver Tail'],eff:{parryWin:.4,parry:.61},look:['Длинный хвост из серебряных перьев, как у павлина','Довгий хвіст зі срібного пірʼя, як у павича','A long silver tail like a peacock\'s']}],
    [{id:'IIIa',n:['Холодный свет','Холодне світло','Cold Light'],eff:{slowHit:{c:.35,t:2.5},atk:.15},look:['Перья отливают инеем','Пірʼя відливає інеєм','The feathers shimmer with frost']},
     {id:'IIIb',n:['Предвидение','Передбачення','Foresight'],eff:{counter:{c:.36,m:1.45},atk:.16},look:['Третий глаз, вокруг головы кружат руны','Третє око, навколо голови кружляють руни','A third eye, runes circle the head']}],
    [{id:'IVa',n:['Полнолуние','Повня','Full Moon'],eff:{crit:14.5,critDmg:.58,atk:.1},look:['За спиной полный лунный диск','За спиною повний місячний диск','A full moon disc behind the back'],
      ult:{fx:'ult_crit',n:['Лунный луч','Місячний промінь','Moonbeam'],d:['всегда крит','завжди крит','always crits']}},
     {id:'IVb',n:['Затмение','Затемнення','Eclipse'],eff:{taken:.13,antiheal:.5,atk:.12},look:['Чёрный диск со светящимся краем, перья темнеют','Чорний диск із сяйливим краєм, пірʼя темніє','A black disc with a glowing rim, feathers darken'],
      ult:{fx:'ult_slow',n:['Тьма','Темрява','Darkness'],d:['замедляет на 4 с','сповільнює на 4 с','slows for 4s']}}]
   ]}
  ]},
 { /* 3: росомаха */
  paths:[
   {id:'blood',color:'#e0493f',n:['Кровавый вожак','Кривавий ватажок','Blood Alpha'],role:['Кровотечение и добивание','Кровотеча й добивання','Bleeding and finishing blows'],steps:[
    [{id:'I',n:['Рваные когти','Рвані кігті','Ragged Claws'],eff:{bleed:{p:.25,t:3},atk:.015},look:['Когти длиннее вдвое, на лапах красные полосы','Кігті вдвічі довші, на лапах червоні смуги','Claws twice as long, red stripes on the paws']}],
    [{id:'IIa',n:['Клинки на предплечьях','Клинки на передпліччях','Forearm Blades'],eff:{echo:{n:5,m:.75}},look:['Из предплечий растут костяные лезвия','З передпліч ростуть кістяні леза','Bone blades grow from the forearms']},
     {id:'IIb',n:['Красная грива','Червона грива','Red Mane'],eff:{life:.025},look:['По хребту встаёт длинная багровая грива','Уздовж хребта стає довга багряна грива','A long crimson mane rises along the spine']}],
    [{id:'IIIa',n:['Запах крови','Запах крові','Scent of Blood'],eff:{exec:.34,atk:.09},look:['Глаза горят красным','Очі горять червоним','The eyes burn red']},
     {id:'IIIb',n:['Жажда','Жага','Thirst'],eff:{low:.34,atk:.065},look:['Чем меньше здоровья, тем ярче светятся раны','Рани світяться дедалі яскравіше, коли здоровʼя мало','Wounds glow brighter as health drops']}],
    [{id:'IVa',n:['Вожак стаи','Ватажок зграї','Pack Leader'],eff:{atk:.19,bleed:{p:.32,t:3}},look:['Череп врага на плече, сам крупнее','Череп ворога на плечі, сам більший','An enemy skull on the shoulder, bigger body'],
      ult:{fx:'ult_bleed',n:['Загнать добычу','Загнати здобич','Run Down the Prey'],d:['сильное кровотечение на 5 с','сильна кровотеча на 5 с','heavy bleeding for 5s']}},
     {id:'IVb',n:['Вечно голодный','Вічно голодний','Ever Hungry'],eff:{life:.055,spd:.075},look:['Огромная пасть, клыки до груди','Величезна паща, ікла до грудей','A huge maw, fangs down to the chest'],
      ult:{fx:'ult_leech',n:['Сожрать','Зжерти','Devour'],d:['лечит на восьмую часть урона','лікує на восьму частину шкоди','heals an eighth of the damage']}}]
   ]},
   {id:'ice',color:'#a8def2',n:['Росомаха-Йети','Росомаха-Єті','Yeti Wolverine'],role:['Холод и замедление','Холод і сповільнення','Cold and slowing'],steps:[
    [{id:'I',n:['Морозный мех','Морозне хутро','Frosty Fur'],eff:{slowHit:{c:.35,t:2.5},atk:.06},look:['Кончики шерсти белеют, изо рта идёт пар','Кінчики шерсті біліють, з рота йде пара','Fur tips whiten, breath turns to steam']}],
    [{id:'IIa',n:['Ледяные шипы','Крижані шипи','Ice Spikes'],eff:{reflect:.17,hp:.065},look:['Вдоль спины растут прозрачные ледяные шипы','Уздовж спини ростуть прозорі крижані шипи','Clear ice spikes grow along the back']},
     {id:'IIb',n:['Снежный горб','Сніговий горб','Snow Hump'],eff:{hp:.085,arm:2.5},look:['Горб из снега и густой белой шерсти','Горб зі снігу й густої білої шерсті','A hump of snow and thick white fur']}],
    [{id:'IIIa',n:['Обморожение','Обмороження','Frostbite'],eff:{pen:.29,slowHit:{c:.35,t:2.5},atk:.03},look:['Когти изо льда','Кігті з льоду','Claws made of ice']},
     {id:'IIIb',n:['Ледяной панцирь','Крижаний панцир','Ice Armor'],eff:{barrier:{t:11,v:.04}},look:['Грудь закрывает глыба льда','Груди закриває брила льоду','A block of ice covers the chest']}],
    [{id:'IVa',n:['Йети','Єті','Yeti'],eff:{hp:.12,atk:.09},look:['Весь белый и косматый, крупнее, с рогами','Весь білий і кошлатий, більший, з рогами','All white and shaggy, bigger, with horns'],
      ult:{fx:'ult_slow',n:['Лавина','Лавина','Avalanche'],d:['замедляет на 4 с','сповільнює на 4 с','slows for 4s']}},
     {id:'IVb',n:['Ледяной клык','Крижане ікло','Ice Fang'],eff:{stunHit:{c:.08,t:.8},crit:8.5,atk:.105},look:['Два клыка-сосульки до земли','Два ікла-бурульки до землі','Two icicle fangs down to the ground'],
      ult:{fx:'ult_stun',n:['Заморозка','Заморозка','Deep Freeze'],d:['оглушает на 1,3 с','оглушує на 1,3 с','stuns for 1.3s']}}]
   ]},
   {id:'flesh',color:'#ff9a5a',n:['Бессмертная плоть','Безсмертна плоть','Undying Flesh'],role:['Затягивает любые раны','Затягує будь-які рани','Closes any wound'],steps:[
    [{id:'I',n:['Кипящие клетки','Киплячі клітини','Boiling Cells'],eff:{regen:.003},look:['Под кожей ходят светящиеся бугры','Під шкірою ходять сяйливі горби','Glowing bumps move under the skin']}],
    [{id:'IIa',n:['Вторая пасть','Друга паща','Second Maw'],eff:{sting:{t:4,m:.45},life:.015},look:['На загривке открывается ещё одна пасть и кусает сама','На загривку відкривається ще одна паща й кусає сама','Another mouth opens on the scruff and bites on its own']},
     {id:'IIb',n:['Костяные пластины','Кістяні пластини','Bone Plates'],eff:{arm:6.5,hp:.045},look:['Рёбра прорастают наружу и смыкаются','Ребра проростають назовні й змикаються','Ribs grow outward and close up']}],
    [{id:'IIIa',n:['Запасная лапа','Запасна лапа','Spare Paw'],eff:{barrier0:.07,spd:.015},look:['Из плеча растёт третья передняя лапа','З плеча росте третя передня лапа','A third front paw grows from the shoulder']},
     {id:'IIIb',n:['Мутная кровь','Каламутна кров','Murky Blood'],eff:{poison:{p:.21,t:4},atk:.04},look:['Из ран течёт зелёная светящаяся кровь','З ран тече зелена сяйлива кров','Glowing green blood runs from the wounds']}],
    [{id:'IVa',n:['Неубиваемый','Невбивний','Unkillable'],eff:{revive:.12,regen:.001},look:['Половина тела заново отрастает: свежая розовая шкура','Половина тіла наново відростає: свіжа рожева шкура','Half the body regrows with fresh pink hide'],
      ult:{fx:'ult_heal',n:['Перерождение','Переродження','Rebirth'],d:['лечит 8% здоровья','лікує 8% здоровʼя','heals 8% health']}},
     {id:'IVb',n:['Химера','Химера','Chimera'],eff:{echo:{n:4,m:.75},hp:.045},look:['На плече вторая голова, поменьше','На плечі друга голова, трохи менша','A smaller second head on the shoulder'],
      ult:{fx:'ult_hits',n:['Все пасти','Усі пащі','All the Maws'],d:['шесть быстрых ударов вместо одного','шість швидких ударів замість одного','six quick strikes instead of one']}}]
   ]}
  ]},
 { /* 4: енот */
  paths:[
   {id:'thief',color:'#ffd34e',n:['Король воров','Король злодіїв','King of Thieves'],role:['Крадёт и ускользает','Краде й вислизає','Steals and slips away'],steps:[
    [{id:'I',n:['Быстрые пальцы','Швидкі пальці','Quick Fingers'],eff:{spd:.145},look:['На пальцах и хвосте блестят краденые кольца','На пальцях і хвості блищать крадені кільця','Stolen rings shine on the fingers and tail']}],
    [{id:'IIa',n:['Второй хвост: карманник','Другий хвіст: кишеньковий злодій','Second Tail: Pickpocket'],eff:{adrSteal:8},look:['Второй хвост с крючком на конце, тянет вещи у врага','Другий хвіст із гаком на кінці, тягне речі у ворога','A second tail with a hook that grabs the enemy\'s things']},
     {id:'IIb',n:['Второй хвост: балансир','Другий хвіст: балансир','Second Tail: Balancer'],eff:{eva:8,crit:6},look:['Второй хвост пушистее, енот держит им равновесие','Другий хвіст пухнастіший, єнот тримає на ньому рівновагу','A fluffier second tail for balance']}],
    [{id:'IIIa',n:['Маска на всё лицо','Маска на все обличчя','Full Mask'],eff:{first:1,crit:11.5,atk:.025},look:['Чёрная маска расползается до плеч','Чорна маска розповзається до плечей','The black mask spreads to the shoulders']},
     {id:'IIIb',n:['Карманы под шкурой','Кишені під шкурою','Hidden Pockets'],eff:{barrier0:.1},look:['Бока набиты краденым, торчат монеты и ложки','Боки набиті краденим, стирчать монети й ложки','Sides stuffed with loot, coins and spoons sticking out']}],
    [{id:'IVa',n:['Король воров','Король злодіїв','King of Thieves'],eff:{atk:.11,adrSteal:8},look:['Корона набекрень и цепи с ключами','Корона набакир і ланцюги з ключами','A tilted crown and chains of keys'],
      ult:{fx:'ult_steal',n:['Ограбление века','Пограбування століття','Heist of the Century'],d:['крадёт усиления и половину ульты врага','краде підсилення й половину ульти ворога','steals buffs and half of the enemy ultimate']}},
     {id:'IVb',n:['Ночной акробат','Нічний акробат','Night Acrobat'],eff:{eva:6.5,counter:{c:.22,m:1},hp:.06},look:['Чёрный плащ, глаза горят жёлтым','Чорний плащ, очі горять жовтим','A black cape, eyes burning yellow'],
      ult:{fx:'ult_vanish',n:['Сальто','Сальто','Somersault'],d:['1,6 с неуязвимости','1,6 с невразливості','1.6s of invulnerability']}}]
   ]},
   {id:'tech',color:'#6fd2ff',n:['Безумный механик','Божевільний механік','Mad Mechanic'],role:['Хлам, разряды и бомбы','Мотлох, розряди й бомби','Junk, sparks and bombs'],steps:[
    [{id:'I',n:['Искрящие лапы','Іскристі лапи','Sparking Paws'],eff:{stunHit:{c:.11,t:.8},atk:.06},look:['Лапы обмотаны проводами, между пальцами разряд','Лапи обмотані дротами, між пальцями розряд','Paws wrapped in wires with sparks between the fingers']}],
    [{id:'IIa',n:['Второй хвост: катушка','Другий хвіст: котушка','Second Tail: Coil'],eff:{adr:.53,atk:.065},look:['Второй хвост, кольца на нём медные и гудят','Другий хвіст, кільця на ньому мідні й гудуть','A second tail with humming copper rings']},
     {id:'IIb',n:['Второй хвост: рука','Другий хвіст: рука','Second Tail: Hand'],eff:{echo:{n:5,m:.95}},look:['На конце второго хвоста железная рука','На кінці другого хвоста залізна рука','An iron hand at the end of the second tail']}],
    [{id:'IIIa',n:['Броня со свалки','Броня зі звалища','Scrapyard Armor'],eff:{arm:8.5,hp:.07},look:['Крышка бака, дорожный знак и болты по бокам','Кришка бака, дорожній знак і болти з боків','A bin lid, a road sign and bolts on the sides']},
     {id:'IIIb',n:['Бомба-ловушка','Бомба-пастка','Bomb Trap'],eff:{counter:{c:.26,m:1.05},atk:.115},look:['На поясе связка консервных бомб','На поясі вʼязка бомб із консервів','A belt of tin-can bombs']}],
    [{id:'IVa',n:['Мусорный титан','Сміттєвий титан','Trash Titan'],eff:{hp:.135,arm:8.5},look:['Весь в железе и крупнее, одна лапа из труб','Увесь у залізі й більший, одна лапа з труб','Covered in iron and bigger, one arm made of pipes'],
      ult:{fx:'ult_stun',n:['Обвал','Обвал','Collapse'],d:['оглушает на 1,3 с','оглушує на 1,3 с','stuns for 1.3s']}},
     {id:'IVb',n:['Громовой механик','Громовий механік','Thunder Mechanic'],eff:{adr:.43,atk:.17},look:['Обе катушки бьют дугой над головой','Дві котушки бʼють дугою над головою','Two coils arc above the head'],
      ult:{fx:'ult_hits',n:['Короткое замыкание','Коротке замикання','Short Circuit'],d:['шесть быстрых ударов вместо одного','шість швидких ударів замість одного','six quick strikes instead of one']}}]
   ]},
   {id:'trash',color:'#a3d94f',n:['Царь свалки','Цар звалища','Dump Tsar'],role:['Яд, жир и живучесть','Отрута, жир і живучість','Venom, fat and toughness'],steps:[
    [{id:'I',n:['Токсичная диета','Токсична дієта','Toxic Diet'],eff:{poison:{p:.26,t:4}},look:['Белая шерсть становится ядовито-жёлтой','Біла шерсть стає отруйно-жовтою','White fur turns toxic yellow']}],
    [{id:'IIa',n:['Второй хвост: гнилой','Другий хвіст: гнилий','Second Tail: Rotten'],eff:{poison:{p:.26,t:4},atk:.03},look:['Второй хвост облезлый, с него капает слизь','Другий хвіст облізлий, з нього капає слиз','A mangy second tail dripping slime']},
     {id:'IIb',n:['Второй хвост: плеть','Другий хвіст: батіг','Second Tail: Whip'],eff:{combo:.37,atk:.09},look:['Второй хвост длиннее первого и бьёт следом','Другий хвіст довший за перший і бʼє слідом','A second tail longer than the first that lashes after it']}],
    [{id:'IIIa',n:['Всеядность','Всеїдність','Eats Anything'],eff:{life:.03},look:['Во рту железные зубы','У роті залізні зуби','Iron teeth in the mouth']},
     {id:'IIIb',n:['Запас на зиму','Запас на зиму','Winter Reserve'],eff:{hp:.135},look:['Огромный полосатый живот','Величезний смугастий живіт','A huge striped belly']}],
    [{id:'IVa',n:['Двухвостый демон','Двохвостий демон','Two-tailed Demon'],eff:{atk:.17,burn:{p:.17,t:3}},look:['Оба хвоста горят зелёным огнём, рога из вилок','Обидва хвости горять зеленим вогнем, роги з виделок','Both tails burn with green fire, horns made of forks'],
      ult:{fx:'ult_burn',n:['Два хвоста огня','Два хвости вогню','Two Tails of Fire'],d:['сильно поджигает на 5 с','сильно підпалює на 5 с','sets the enemy ablaze for 5s']}},
     {id:'IVb',n:['Чумной енот','Чумний єнот','Plague Raccoon'],eff:{antiheal:.5,poison:{p:.26,t:4},atk:.04},look:['Вокруг летают мухи, на спине мешок с отходами','Навколо літають мухи, на спині мішок із відходами','Flies all around, a sack of waste on the back'],
      ult:{fx:'ult_poison',n:['Прорыв трубы','Прорив труби','Burst Pipe'],d:['сильный яд на 6 с','сильна отрута на 6 с','strong venom for 6s']}}]
   ]}
  ]},
 { /* 5: медоед */
  paths:[
   {id:'rage',color:'#ff6b42',n:['Берсерк','Берсерк','Berserker'],role:['Чем больнее, тем злее','Що болючіше, то зліший','The more it hurts, the angrier it gets'],steps:[
    [{id:'I',n:['Красная пелена','Червона пелена','Red Haze'],eff:{low:.26,atk:.03},look:['Белая полоса на спине наливается красным','Біла смуга на спині наливається червоним','The white stripe on the back turns red']}],
    [{id:'IIa',n:['Рога ярости','Роги люті','Horns of Rage'],eff:{atk:.1},look:['Короткие толстые рога, как у быка','Короткі товсті роги, як у бика','Short thick horns like a bull\'s']},
     {id:'IIb',n:['Горящая грива','Палаюча грива','Burning Mane'],eff:{burn:{p:.24,t:3},atk:.03},look:['Белая полоса превращается в полосу огня','Біла смуга стає смугою вогню','The white stripe becomes a line of fire']}],
    [{id:'IIIa',n:['Не чувствует боли','Не відчуває болю','Feels No Pain'],eff:{ccRes:.6,taken:.07,hp:.03},look:['В шкуре торчат сломанные стрелы и зубы','У шкурі стирчать зламані стріли й зуби','Broken arrows and teeth stick out of the hide']},
     {id:'IIIb',n:['Бешеный ритм','Шалений ритм','Frenzied Rhythm'],eff:{combo:.28,spd:.11},look:['На плечах и спине вздулись вены, они светятся','На плечах і спині надулися вени, вони світяться','Glowing veins bulge on the shoulders and back']}],
    [{id:'IVa',n:['Неубиваемый медоед','Невбивний медоїд','Unkillable Badger'],eff:{low:.14,regen:.0015},look:['Весь в шрамах, один глаз светится','Увесь у шрамах, одне око світиться','Covered in scars, one eye glowing'],
      ult:{fx:'ult_vanish',n:['Не сегодня','Не сьогодні','Not Today'],d:['1,6 с неуязвимости','1,6 с невразливості','1.6s of invulnerability']}},
     {id:'IVb',n:['Красный демон','Червоний демон','Red Demon'],eff:{atk:.03,life:.015},look:['Шкура чёрно-красная, рога вдвое длиннее','Шкура чорно-червона, роги вдвічі довші','Black and red hide, horns twice as long'],
      ult:{fx:'ult_leech',n:['Красная вспышка','Червоний спалах','Red Flash'],d:['лечит на восьмую часть урона','лікує на восьму частину шкоди','heals an eighth of the damage']}}]
   ]},
   {id:'hive',color:'#ffc53d',n:['Пчелиный король','Бджолиний король','Bee King'],role:['Рой дерётся за него','Рій бʼється за нього','A swarm fights for him'],steps:[
    [{id:'I',n:['Медовая шкура','Медова шкура','Honey Hide'],eff:{slowHit:{c:.35,t:2.5},atk:.055},look:['По шерсти стекает густой мёд','По шерсті стікає густий мед','Thick honey runs down the fur']}],
    [{id:'IIa',n:['Соты на спине','Соти на спині','Honeycomb Back'],eff:{barrier:{t:11,v:.03}},look:['Половину спины закрывают золотые соты','Половину спини закривають золоті соти','Golden honeycomb covers half the back']},
     {id:'IIb',n:['Осиное жало','Осине жало','Wasp Sting'],eff:{poison:{p:.2,t:4},atk:.025},look:['Вместо хвоста полосатое брюшко с жалом','Замість хвоста смугасте черевце з жалом','A striped abdomen with a sting instead of a tail']}],
    [{id:'IIIa',n:['Рой','Рій','Swarm'],eff:{sting:{t:4,m:1.1},atk:.045},look:['Вокруг летают двенадцать пчёл и жалят сами','Навколо літають дванадцять бджіл і жалять самі','Twelve bees fly around and sting on their own']},
     {id:'IIIb',n:['Сладкая кровь','Солодка кров','Sweet Blood'],eff:{regen:.003,hp:.015},look:['Из ран течёт мёд и затягивает их','З ран тече мед і затягує їх','Honey flows from the wounds and seals them']}],
    [{id:'IVa',n:['Живой улей','Живий вулик','Living Hive'],eff:{barrier:{t:10,v:.045},regen:.0022},look:['Соты по всему телу, сам крупнее и гудит','Соти по всьому тілу, сам більший і гуде','Honeycomb all over the body, bigger and buzzing'],
      ult:{fx:'ult_heal',n:['Матка зовёт','Матка кличе','The Queen Calls'],d:['лечит 8% здоровья','лікує 8% здоровʼя','heals 8% health']}},
     {id:'IVb',n:['Король шершней','Король шершнів','Hornet King'],eff:{spd:.11,sting:{t:4,m:1.1},atk:.03},look:['Прозрачные крылья и чёрная корона','Прозорі крила й чорна корона','Clear wings and a black crown'],
      ult:{fx:'ult_hits',n:['Туча жал','Туча жал','Cloud of Stings'],d:['шесть быстрых ударов вместо одного','шість швидких ударів замість одного','six quick strikes instead of one']}}]
   ]},
   {id:'digger',color:'#c79a62',n:['Подземный танк','Підземний танк','Underground Tank'],role:['Пробивает броню','Пробиває броню','Pierces armor'],steps:[
    [{id:'I',n:['Дублёная шкура','Дублена шкура','Tanned Hide'],eff:{arm:6.5,hp:.025},look:['Шкура в складках, толстая, как у носорога','Шкура у складках, товста, як у носорога','Folded hide as thick as a rhino\'s']}],
    [{id:'IIa',n:['Когти-буры','Кігті-бури','Drill Claws'],eff:{pen:.28,atk:.05},look:['Передние когти закручены в буры','Передні кігті закручені в бури','Front claws twisted into drills']},
     {id:'IIb',n:['Броневые кольца','Броньові кільця','Armor Rings'],eff:{taken:.07,hp:.05},look:['Спина в сегментах, как у броненосца','Спина в сегментах, як у броненосця','A segmented back like an armadillo\'s']}],
    [{id:'IIIa',n:['Подкоп','Підкоп','Burrow'],eff:{first:1,eva:6.5,hp:.02},look:['На спине и лапах земля и камни из-под земли','На спині й лапах земля та каміння з-під землі','Soil and stones from underground on the back and paws']},
     {id:'IIIb',n:['Каменный лоб','Камʼяний лоб','Stone Brow'],eff:{parry:.37,arm:2},look:['Лоб в каменной плите','Лоб у камʼяній плиті','A stone slab on the forehead']}],
    [{id:'IVa',n:['Живой танк','Живий танк','Living Tank'],eff:{hp:.105,taken:.07},look:['Крупнее, броня вложена слоями до хвоста','Більший, броня вкладена шарами до хвоста','Bigger, layered armor down to the tail'],
      ult:{fx:'ult_barrier',n:['Наезд','Наїзд','Run Over'],d:['даёт щит на 8% здоровья','дає щит на 8% здоровʼя','grants a shield worth 8% health']}},
     {id:'IVb',n:['Бурильщик','Бурильник','Driller'],eff:{pen:.28,atk:.115},look:['Нос превращается в большой бур','Ніс перетворюється на великий бур','The nose turns into a big drill'],
      ult:{fx:'ult_pierce',n:['Насквозь','Наскрізь','Right Through'],d:['пробивает всю броню','пробиває всю броню','ignores all armor']}}]
   ]}
  ]},
 { /* 6: опоссум */
  paths:[
   {id:'undead',color:'#e8dfc6',n:['Восставший','Воскреслий','The Risen'],role:['Смерть его не берёт','Смерть його не бере','Death cannot keep him'],steps:[
    [{id:'I',n:['Мёртвая хватка','Мертва хватка','Death Grip'],eff:{reviveUp:.12},look:['Глаза мутнеют, на лапах видны кости','Очі мутніють, на лапах видно кістки','Clouded eyes, bones showing on the paws']}],
    [{id:'IIa',n:['Костяной хвост','Кістяний хвіст','Bone Tail'],eff:{pen:.28,atk:.045},look:['Хвост без кожи, из одних позвонков, острый','Хвіст без шкіри, із самих хребців, гострий','A skinless tail of sharp vertebrae']},
     {id:'IIb',n:['Рёбра наружу','Ребра назовні','Ribs Out'],eff:{reflect:.16,hp:.065},look:['Рёбра раскрываются по бокам, как капкан','Ребра розкриваються з боків, як капкан','Ribs open at the sides like a trap']}],
    [{id:'IIIa',n:['Второе дыхание','Друге дихання','Second Wind'],eff:{low:.32,atk:.065},look:['В груди загорается зелёный огонь','У грудях спалахує зелений вогонь','A green fire lights up in the chest']},
     {id:'IIIb',n:['Могильный холод','Могильний холод','Grave Chill'],eff:{slowHit:{c:.35,t:2.5},atk:.085},look:['За ним стелется туман','За ним стелиться туман','Mist creeps behind him']}],
    [{id:'IVa',n:['Король мёртвых','Король мертвих','King of the Dead'],eff:{revive:.05},look:['Корона из костей, умирает и встаёт ещё раз','Корона з кісток, помирає і встає ще раз','A crown of bones, dies and rises once more'],
      ult:{fx:'ult_heal',n:['Встать!','Встати!','Rise!'],d:['лечит 8% здоровья','лікує 8% здоровʼя','heals 8% health']}},
     {id:'IVb',n:['Костяной страж','Кістяний страж','Bone Guard'],eff:{arm:6.5,atk:.145},look:['Костяные доспехи на всём теле','Кістяні обладунки на всьому тілі','Bone armor over the whole body'],
      ult:{fx:'ult_stun',n:['Костяной капкан','Кістяний капкан','Bone Trap'],d:['оглушает на 1,3 с','оглушує на 1,3 с','stuns for 1.3s']}}]
   ]},
   {id:'plague',color:'#a3d94f',n:['Чумной','Чумний','The Plagued'],role:['Травит и ждёт','Труїть і чекає','Poisons and waits'],steps:[
    [{id:'I',n:['Гнилой укус','Гнилий укус','Rotten Bite'],eff:{poison:{p:.2,t:4}},look:['Зубы зеленеют, из пасти капает','Зуби зеленіють, з пащі капає','Green teeth, dripping mouth']}],
    [{id:'IIa',n:['Ядовитые мешки','Отруйні мішки','Venom Sacs'],eff:{counter:{c:.2,m:.8},atk:.08},look:['По бокам висят мешки с ядом','З боків висять мішки з отрутою','Venom sacs hang at the sides']},
     {id:'IIb',n:['Крысиный хвост-шприц','Хвіст-шприц','Syringe Tail'],eff:{poison:{p:.2,t:4},atk:.025},look:['На конце хвоста игла с зелёной колбой','На кінці хвоста голка із зеленою колбою','A needle with a green vial at the tail tip']}],
    [{id:'IIIa',n:['Липкая слюна','Липка слина','Sticky Drool'],eff:{slowHit:{c:.35,t:2.5},atk:.085},look:['Слюна тянется нитями','Слина тягнеться нитками','Drool stretches in strings']},
     {id:'IIIb',n:['Привычка к яду','Звичка до отрути','Used to Venom'],eff:{dotRes:.4,regen:.0015},look:['Шерсть клочьями, кожа зеленоватая','Шерсть клаптями, шкіра зеленкувата','Patchy fur, greenish skin']}],
    [{id:'IVa',n:['Лекарь-вредитель','Лікар-шкідник','Plague Doctor'],eff:{life:.03,poison:{p:.05,t:4}},look:['Костяная маска с длинным клювом и колбы на поясе','Кістяна маска з довгим дзьобом і колби на поясі','A bone mask with a long beak and vials on the belt'],
      ult:{fx:'ult_leech',n:['Прививка','Щеплення','Vaccination'],d:['лечит на восьмую часть урона','лікує на восьму частину шкоди','heals an eighth of the damage']}},
     {id:'IVb',n:['Рассадник','Розсадник','Breeding Ground'],eff:{antiheal:.5,poison:{p:.2,t:4}},look:['Грибы и язвы по всей спине, облако мух','Гриби й виразки по всій спині, хмара мух','Mushrooms and sores all over the back, a cloud of flies'],
      ult:{fx:'ult_poison',n:['Эпидемия','Епідемія','Epidemic'],d:['сильный яд на 6 с','сильна отрута на 6 с','strong venom for 6s']}}]
   ]},
   {id:'trick',color:'#ff8a6b',n:['Обманщик','Обманник','Trickster'],role:['Дурит и бьёт семьёй','Дурить і бʼє родиною','Fools you and fights as a family'],steps:[
    [{id:'I',n:['Ложный выпад','Хибний випад','False Lunge'],eff:{eva:6.5},look:['Клоунский нос и яркий воротник','Клоунський ніс і яскравий комір','A clown nose and a bright ruff']}],
    [{id:'IIa',n:['Детёныши на спине','Дитинчата на спині','Babies on the Back'],eff:{echo:{n:4,m:.6}},look:['Четыре маленьких опоссума сидят на спине и кусаются','Четверо маленьких опосумів сидять на спині й кусаються','Four little opossums ride on the back and bite']},
     {id:'IIb',n:['Хвост-рука','Хвіст-рука','Tail Hand'],eff:{adrSteal:8},look:['Хвост длиннее и хватает врага за лапу','Хвіст довший і хапає ворога за лапу','A longer tail that grabs the enemy\'s leg']}],
    [{id:'IIIa',n:['Жуткая улыбка','Моторошна усмішка','Creepy Smile'],eff:{stunHit:{c:.08,t:.8},atk:.075},look:['Улыбка до ушей, пятьдесят зубов','Усмішка до вух, пʼятдесят зубів','A grin from ear to ear, fifty teeth']},
     {id:'IIIb',n:['Прикинуться мёртвым','Прикинутися мертвим','Play Dead'],eff:{barrier:{t:11,v:.035}},look:['Глаза-крестики: кажется мёртвым, и удар проходит мимо','Очі-хрестики: здається мертвим, і удар минає його','Cross eyes: looks dead, so blows miss']}],
    [{id:'IVa',n:['Большая семья','Велика родина','Big Family'],eff:{echo:{n:4,m:.5},hp:.02},look:['Детёнышей восемь','Дитинчат восьмеро','Eight babies'],
      ult:{fx:'ult_hits',n:['Фас!','Фас!','Sic \'em!'],d:['шесть быстрых ударов вместо одного','шість швидких ударів замість одного','six quick strikes instead of one']}},
     {id:'IVb',n:['Мастер иллюзий','Майстер ілюзій','Master of Illusions'],eff:{eva:5.5,crit:5.5},look:['Рядом стоит полупрозрачный двойник','Поруч стоїть напівпрозорий двійник','A half-transparent double stands beside'],
      ult:{fx:'ult_vanish',n:['Не та цель','Не та ціль','Wrong Target'],d:['1,6 с неуязвимости','1,6 с невразливості','1.6s of invulnerability']}}]
   ]}
  ]},
 { /* 7: хомяк */
  paths:[
   {id:'reactor',color:'#8ef06a',n:['Хомяк-Реактор','Хомʼяк-Реактор','Reactor Hamster'],role:['Копит заряд и взрывается','Копить заряд і вибухає','Builds up charge and explodes'],steps:[
    [{id:'I',n:['Светящиеся щёки','Сяйливі щоки','Glowing Cheeks'],eff:{adr:.55,atk:.04},look:['Щёки просвечивают зелёным','Щоки просвічують зеленим','The cheeks shine green']}],
    [{id:'IIa',n:['Стержни на спине','Стрижні на спині','Back Rods'],eff:{adr:.52,atk:.07},look:['Из спины торчат четыре светящихся стержня','Зі спини стирчать чотири сяйливі стрижні','Four glowing rods stick out of the back']},
     {id:'IIb',n:['Хвост-запал','Хвіст-запал','Fuse Tail'],eff:{burn:{p:.33,t:3},atk:.04},look:['Вырастает длинный хвост, на конце горит искра','Виростає довгий хвіст, на кінці горить іскра','A long tail grows with a burning spark at the end']}],
    [{id:'IIIa',n:['Перегрев','Перегрів','Overheat'],eff:{low:.44,atk:.09},look:['Шерсть светится, от неё идёт пар','Шерсть світиться, від неї йде пара','The fur glows and steams']},
     {id:'IIIb',n:['Свинцовая шкурка','Свинцева шкурка','Lead Coat'],eff:{arm:9,hp:.07},look:['Серые свинцовые накладки со знаком опасности','Сірі свинцеві накладки зі знаком небезпеки','Grey lead plates with a hazard sign']}],
    [{id:'IVa',n:['Ядерный хомяк','Ядерний хомʼяк','Nuclear Hamster'],eff:{ult:.6,atk:.17},look:['В боку прозрачный реактор, внутри крутится ядро','На боці прозорий реактор, усередині крутиться ядро','A clear reactor in the side with a spinning core'],
      ult:{fx:'ult_burn',n:['Критическая масса','Критична маса','Critical Mass'],d:['сильно поджигает на 5 с','сильно підпалює на 5 с','sets the enemy ablaze for 5s']}},
     {id:'IVb',n:['Сверхновая','Наднова','Supernova'],eff:{burn:{p:.33,t:3},crit:11,atk:.04},look:['Шерсть горит белым светом','Шерсть горить білим світлом','The fur burns with white light'],
      ult:{fx:'ult_stun',n:['Вспышка','Спалах','Flash'],d:['оглушает на 1,3 с','оглушує на 1,3 с','stuns for 1.3s']}}]
   ]},
   {id:'titan',color:'#ff8a3c',n:['Хомозавр','Хомозавр','Hamsaurus'],role:['Маленький, но гора мышц','Маленький, але гора мʼязів','Small but a mountain of muscle'],steps:[
    [{id:'I',n:['Гора мышц','Гора мʼязів','Mountain of Muscle'],eff:{atk:.11},look:['Плечи и грудь вздулись мышцами','Плечі й груди надулися мʼязами','Shoulders and chest bulge with muscle']}],
    [{id:'IIa',n:['Кулаки-наковальни','Кулаки-ковадла','Anvil Fists'],eff:{stunHit:{c:.11,t:.8},atk:.09},look:['На передних лапах каменные кулаки больше головы','На передніх лапах камʼяні кулаки, більші за голову','Stone fists on the front paws, bigger than the head']},
     {id:'IIb',n:['Хвост ящера','Хвіст ящера','Lizard Tail'],eff:{counter:{c:.28,m:1.1},atk:.11},look:['Толстый чешуйчатый хвост с шипами','Товстий лускатий хвіст із шипами','A thick scaly tail with spikes']}],
    [{id:'IIIa',n:['Чешуя под мехом','Луска під хутром','Scales under Fur'],eff:{taken:.1,hp:.075},look:['Мех местами сменяется чешуёй','Хутро місцями змінюється лускою','Fur gives way to scales in places']},
     {id:'IIIb',n:['Стероидная ярость','Стероїдна лють','Steroid Rage'],eff:{combo:.39,atk:.11},look:['Вены светятся, пар из ноздрей','Вени світяться, пара з ніздрів','Glowing veins, steam from the nose']}],
    [{id:'IVa',n:['Хомозавр','Хомозавр','Hamsaurus'],eff:{hp:.145,atk:.09},look:['Крупнее на 25%, гребень и клыки ящера','Більший на чверть, гребінь і ікла ящера','A quarter bigger, with a lizard\'s crest and fangs'],
      ult:{fx:'ult_stun',n:['Рык','Рик','Roar'],d:['оглушает на 1,3 с','оглушує на 1,3 с','stuns for 1.3s']}},
     {id:'IVb',n:['Тайфун кулаков','Тайфун кулаків','Typhoon of Fists'],eff:{spd:.145,echo:{n:5,m:1}},look:['Ещё две лапы молотят вместе с первыми','Ще дві лапи молотять разом із першими','Two more arms pound along with the first'],
      ult:{fx:'ult_hits',n:['Тысяча кулаков','Тисяча кулаків','Thousand Fists'],d:['шесть быстрых ударов вместо одного','шість швидких ударів замість одного','six quick strikes instead of one']}}]
   ]},
   {id:'hoard',color:'#ffd34e',n:['Запасливый','Запасливий','The Hoarder'],role:['Полные щёки патронов','Повні щоки набоїв','Cheeks full of ammo'],steps:[
    [{id:'I',n:['Бездонные щёки','Бездонні щоки','Bottomless Cheeks'],eff:{barrier0:.075},look:['Щёки надуты до плеч','Щоки надуті до плечей','Cheeks puffed out to the shoulders']}],
    [{id:'IIa',n:['Щёки-пушки','Щоки-гармати','Cannon Cheeks'],eff:{echo:{n:4,m:.8}},look:['Из щёк торчат два ствола и стреляют орехами','Зі щік стирчать два стволи й стріляють горіхами','Two barrels in the cheeks shoot nuts']},
     {id:'IIb',n:['Ореховая броня','Горіхова броня','Nut Armor'],eff:{arm:9,reflect:.21},look:['Тело закрывают половинки грецких орехов','Тіло закривають половинки волоських горіхів','Walnut halves cover the body']}],
    [{id:'IIIa',n:['Перекус','Перекус','Snack'],eff:{healParry:.017},look:['На спине запас семечек, после блока грызёт их','На спині запас насіння, після блоку гризе його','A stock of seeds on the back to gnaw after a block']},
     {id:'IIIb',n:['Тяжёлый снаряд','Важкий снаряд','Heavy Shell'],eff:{critDmg:.44,crit:5.5},look:['Третий ствол на спине, калибром с арбуз','Третій ствол на спині, найтовщий','A third barrel on the back, the thickest']}],
    [{id:'IVa',n:['Хомяк-Арсенал','Хомʼяк-Арсенал','Arsenal Hamster'],eff:{sting:{t:4,m:1.55},atk:.175},look:['Шесть стволов по кругу, пояс с семечками','Шість стволів по колу, пояс із насінням','Six barrels in a circle, a belt of seeds'],
      ult:{fx:'ult_hits',n:['Полный залп','Повний залп','Full Salvo'],d:['шесть быстрых ударов вместо одного','шість швидких ударів замість одного','six quick strikes instead of one']}},
     {id:'IVb',n:['Хранитель запасов','Хранитель запасів','Keeper of the Stash'],eff:{barrier:{t:9,v:.07},hp:.06},look:['Дверь сейфа на боку, за спиной большой мешок','Дверцята сейфа на боці, за спиною великий мішок','A safe door on the side, a big sack on the back'],
      ult:{fx:'ult_barrier',n:['Глухая оборона','Глуха оборона','Solid Defense'],d:['даёт щит на 8% здоровья','дає щит на 8% здоровʼя','grants a shield worth 8% health']}}]
   ]}
  ]},
 { /* 8: петух */
  paths:[
   {id:'sun',color:'#ffc23a',n:['Солнечный петух','Сонячний півень','Sun Rooster'],role:['Криты и жар','Крити й жар','Crits and heat'],steps:[
    [{id:'I',n:['Золотые перья','Золоте пірʼя','Golden Feathers'],eff:{crit:14.5},look:['Шея и спина отливают чистым золотом','Шия й спина відливають чистим золотом','The neck and back shine like pure gold']}],
    [{id:'IIa',n:['Венец лучей','Вінець променів','Crown of Rays'],eff:{critDmg:.58,atk:.06},look:['Вместо гребня корона из солнечных лучей','Замість гребеня корона із сонячних променів','A crown of sun rays in place of the comb']},
     {id:'IIb',n:['Хвост-комета','Хвіст-комета','Comet Tail'],eff:{adr:.73,atk:.085},look:['Вместо хвоста длинный пылающий шлейф','Замість хвоста довгий палаючий шлейф','A long blazing train in place of the tail']}],
    [{id:'IIIa',n:['Слепящий блеск','Сліпучий блиск','Blinding Shine'],eff:{slowHit:{c:.35,t:2.5},atk:.15},look:['Перья сияют, вокруг кружат искры света','Пірʼя сяє, навколо кружляють іскри світла','The feathers glow, sparks of light circle around']},
     {id:'IIIb',n:['Раскалённые шпоры','Розпечені шпори','Red-hot Spurs'],eff:{burn:{p:.33,t:3},atk:.08},look:['Шпоры втрое длиннее и светятся от жара','Шпори втричі довші й світяться від жару','Spurs three times longer, glowing with heat']}],
    [{id:'IVa',n:['Петух-Солнце','Півень-Сонце','Sun King Rooster'],eff:{crit:14.5,critDmg:.58,atk:.1},look:['За спиной встаёт сияющее солнце','За спиною сходить сяйливе сонце','A blazing sun rises behind the back'],
      ult:{fx:'ult_pierce',n:['Полдень','Полудень','High Noon'],d:['пробивает всю броню','пробиває всю броню','ignores all armor']}},
     {id:'IVb',n:['Жар-птица','Жар-птиця','Firebird'],eff:{burn:{p:.33,t:3},atk:.17},look:['Крылья из живого огня, перья тлеют','Крила з живого вогню, пірʼя тліє','Wings of living fire, smouldering feathers'],
      ult:{fx:'ult_burn',n:['Жаркое утро','Спекотний ранок','Burning Morning'],d:['сильно поджигает на 5 с','сильно підпалює на 5 с','sets the enemy ablaze for 5s']}}]
   ]},
   {id:'snake',color:'#9ccc5a',n:['Василиск','Василіск','Basilisk'],role:['Яд и каменный взгляд','Отрута й камʼяний погляд','Venom and a stony stare'],steps:[
    [{id:'I',n:['Змеиная шея','Зміїна шия','Snake Neck'],eff:{poison:{p:.36,t:4}},look:['На шее проступает зелёная чешуя, язык раздвоен','На шиї проступає зелена луска, язик роздвоєний','Green scales on the neck and a forked tongue']}],
    [{id:'IIa',n:['Хвост-змея','Хвіст-змія','Serpent Tail'],eff:{sting:{t:5,m:1.5},atk:.06},look:['Вместо хвоста живая змея, она кусает сама','Замість хвоста жива змія, вона кусає сама','A living snake in place of the tail, it bites by itself']},
     {id:'IIb',n:['Кожистые крылья','Шкірясті крила','Leathery Wings'],eff:{spd:.2,atk:.05},look:['Вместо перьев широкие перепонки с когтями','Замість пірʼя широкі перетинки з кігтями','Wide clawed membranes in place of feathers']}],
    [{id:'IIIa',n:['Каменящий взгляд','Камʼянистий погляд','Petrifying Gaze'],eff:{stunHit:{c:.14,t:.8},atk:.08},look:['Глаза горят жёлтым, вокруг них каменная корка','Очі горять жовтим, навколо них камʼяна кірка','The eyes burn yellow in a crust of stone']},
     {id:'IIIb',n:['Чешуя василиска','Луска василіска','Basilisk Scales'],eff:{taken:.13,dotRes:.3,hp:.06},look:['Бока и спину закрывают крупные зелёные щитки','Боки й спину закривають великі зелені щитки','Large green scutes cover the sides and back']}],
    [{id:'IVa',n:['Кокатрис','Кокатрис','Cockatrice'],eff:{poison:{p:.36,t:4},atk:.17},look:['Крупнее, гребень шипов до хвоста, из клюва капает яд','Більший, гребінь шипів до хвоста, з дзьоба капає отрута','Bigger, a crest of spines to the tail, venom dripping from the beak'],
      ult:{fx:'ult_poison',n:['Ядовитый плевок','Отруйний плювок','Venom Spit'],d:['сильный яд на 6 с','сильна отрута на 6 с','strong venom for 6s']}},
     {id:'IVb',n:['Царь-Василиск','Цар-Василіск','Basilisk King'],eff:{antiheal:.5,stunHit:{c:.1,t:.8},atk:.12},look:['Каменная корона, лапы и хвост обратились в камень','Камʼяна корона, лапи й хвіст стали каменем','A crown of stone, legs and tail turned to rock'],
      ult:{fx:'ult_stun',n:['Обратить в камень','Обернути на камінь','Turn to Stone'],d:['оглушает на 1,3 с','оглушує на 1,3 с','stuns for 1.3s']}}]
   ]},
   {id:'blade',color:'#c3ccd4',n:['Петух-Клинок','Півень-Клинок','Blade Rooster'],role:['Сталь и кровь','Сталь і кров','Steel and blood'],steps:[
    [{id:'I',n:['Стальные перья','Сталеве пірʼя','Steel Feathers'],eff:{bleed:{p:.44,t:3},atk:.065},look:['Края крыльев из заточенных стальных перьев','Краї крил із заточеного сталевого пірʼя','Wing edges of sharpened steel feathers']}],
    [{id:'IIa',n:['Крылья-клинки','Крила-клинки','Blade Wings'],eff:{echo:{n:4,m:1.15}},look:['Вместо крыльев два веера мечей','Замість крил два віяла мечів','Two fans of swords in place of the wings']},
     {id:'IIb',n:['Гребень-пила','Гребінь-пила','Saw Comb'],eff:{pen:.51,atk:.1},look:['Вместо гребня вращается круглая пила','Замість гребеня обертається кругла пила','A spinning saw blade in place of the comb']}],
    [{id:'IIIa',n:['Шпоры-сабли','Шпори-шаблі','Sabre Spurs'],eff:{critDmg:.58,atk:.06},look:['Шпоры длинные и загнуты, как сабли','Шпори довгі й загнуті, як шаблі','Spurs long and curved like sabres']},
     {id:'IIIb',n:['Стальная грива','Сталева грива','Steel Mane'],eff:{counter:{c:.36,m:1.45},atk:.16},look:['Вокруг шеи воротник из стальных игл','Навколо шиї комір зі сталевих голок','A collar of steel needles around the neck']}],
    [{id:'IVa',n:['Петух-Гладиатор','Півень-Гладіатор','Gladiator Rooster'],eff:{crit:14,atk:.19},look:['Крупнее, хвост раскрыт веером длинных мечей','Більший, хвіст розкритий віялом довгих мечів','Bigger, the tail spread into a fan of long swords'],
      ult:{fx:'ult_bleed',n:['Сто порезов','Сто порізів','Hundred Cuts'],d:['сильное кровотечение на 5 с','сильна кровотеча на 5 с','heavy bleeding for 5s']}},
     {id:'IVb',n:['Железный петух','Залізний півень','Iron Rooster'],eff:{spd:.175,barrier:{t:11,v:.085}},look:['Весь из полированной стали, внутри горит печь','Увесь із полірованої сталі, всередині горить піч','All polished steel with a furnace burning inside'],
      ult:{fx:'ult_hits',n:['Стальной вихрь','Сталевий вихор','Steel Whirl'],d:['шесть быстрых ударов вместо одного','шість швидких ударів замість одного','six quick strikes instead of one']}}]
   ]}
  ]}
];
