/* ============================================================
   Геном: чужие гены. С побеждённого зверя выпадает его часть,
   из неё герой пробует взять ген. У каждого зверя восемь
   частей и восемь генов, по одному на место тела (ZONES).

   Ссылка на ген: 'g3c' — зверь 3 (росомаха), место c (когти).
   eff — числа для боя на уровне GENE_MAX, на уровне n умножаются на geneF(n).
   tier: 0 обычная часть, 1 редкая, 2 эпическая, 3 легендарная.
   Тексты: [русский, українська, english].
   ============================================================ */
export const ZONES=[
 {id:'h',n:['Шкура','Шкура','Hide'],tier:0},{id:'j',n:['Пасть','Паща','Jaws'],tier:0},{id:'n',n:['Холка','Загривок','Mane'],tier:0},
 {id:'e',n:['Уши','Вуха','Ears'],tier:1},{id:'c',n:['Когти','Кігті','Claws'],tier:1},{id:'t',n:['Хвост','Хвіст','Tail'],tier:1},
 {id:'a',n:['Лапы','Лапи','Limbs'],tier:2},{id:'g',n:['Глаза','Очі','Eyes'],tier:3}
];
export const RARITY=[
 {n:['обычная','звичайна','common'],color:'#b9c6cf'},{n:['редкая','рідкісна','rare'],color:'#6fb7e9'},
 {n:['эпическая','епічна','epic'],color:'#e8925a'},{n:['легендарная','легендарна','legendary'],color:'#f2c14e'}
];
export const DONORS=[
 { /* 0 */ color:'#f2f0ea',genes:{
  h:{n:['Гусиный пух','Гусячий пух','Goose Down'],part:['Горсть пуха','Жменя пуху','Handful of Down'],eff:{hp:0.029,dotRes:0.07},
   look:['Белые перья пятнами по спине и бокам','Біле пірʼя плямами на спині й боках','White feathers in patches over the back and sides']},
  j:{n:['Зубастый клюв','Зубастий дзьоб','Toothed Beak'],part:['Осколок клюва','Уламок дзьоба','Beak Shard'],eff:{bleed:{p:0.18,t:3},atk:0.021},
   look:['Оранжевый гусиный клюв с зубцами','Помаранчевий гусячий дзьоб із зубцями','An orange goose beak with ridges']},
  n:{n:['Пуховый воротник','Пуховий комір','Down Collar'],part:['Клок с груди','Жмут із грудей','Breast Tuft'],eff:{taken:0.041,hp:0.013},
   look:['Пышный белый воротник вокруг шеи','Пишний білий комір навколо шиї','A fluffy white collar around the neck']},
  e:{n:['Лобная шишка','Лобова гуля','Knob'],part:['Лобная шишка гуся','Лобова гуля гусака','Goose Knob'],eff:{ccRes:0.42,atk:0.086},
   look:['Оранжевая шишка на лбу, как у горбоносых гусей','Помаранчева гуля на лобі, як у горбоносих гусей','An orange knob on the forehead']},
  c:{n:['Перепонки','Перетинки','Webbed Feet'],part:['Перепончатая лапа','Перетинчаста лапа','Webbed Foot'],eff:{eva:2.5,spd:0.04},
   look:['Оранжевые перепончатые ласты на лапах','Помаранчеві перетинчасті ласти на лапах','Orange webbed flippers on the feet']},
  t:{n:['Хвост-веер','Хвіст-віяло','Fan Tail'],part:['Хвостовые перья гуся','Хвостове пірʼя гусака','Goose Tail Feathers'],eff:{parry:0.55,parryWin:0.45},
   look:['Белый веер перьев над хвостом','Біле віяло пірʼя над хвостом','A white fan of feathers above the tail']},
  a:{n:['Гусиные крылья','Гусячі крила','Goose Wings'],part:['Гусиное крыло','Гусяче крило','Goose Wing'],eff:{spd:0.185,ult:0.83},
   look:['Пара белых крыльев из плеч','Пара білих крил із плечей','A pair of white wings from the shoulders']},
  g:{n:['Злой гусиный глаз','Зле гусяче око','Goose Glare'],part:['Глаз гуся','Око гусака','Goose Eye'],eff:{antiheal:0.4,crit:19.2},
   look:['Глаза в оранжевых кольцах, смотрят с угрозой','Очі в помаранчевих кільцях, дивляться з погрозою','Orange-ringed eyes full of menace']}
 }},
 { /* 1 */ color:'#c98b4e',genes:{
  h:{n:['Дублёная шкура','Дублена шкура','Tanned Hide'],part:['Клок шкуры капибары','Клапоть шкури капібари','Capybara Hide'],eff:{hp:0.052},
   look:['Грубая рыжая шерсть пятнами','Груба руда шерсть плямами','Coarse reddish fur in patches']},
  j:{n:['Резцы капибары','Різці капібари','Capybara Incisors'],part:['Резец капибары','Різець капібари','Capybara Incisor'],eff:{pen:0.4,atk:0.041},
   look:['Два больших резца торчат вперёд','Два великі різці стирчать уперед','Two big incisors stick out']},
  n:{n:['Мохнатый загривок','Волохатий загривок','Shaggy Scruff'],part:['Загривок капибары','Загривок капібари','Capybara Scruff'],eff:{regen:0.0031},
   look:['Густая рыжая грива на загривке','Густа руда грива на загривку','A thick reddish mane on the nape']},
  e:{n:['Спокойные ушки','Спокійні вушка','Calm Ears'],part:['Ухо капибары','Вухо капібари','Capybara Ear'],eff:{healParry:0.0124,ccRes:0.5},
   look:['Маленькие круглые ушки над своими','Маленькі круглі вушка над своїми','Small round ears above the own ones']},
  c:{n:['Лапы-ласты','Лапи-ласти','Paddle Paws'],part:['Лапа капибары','Лапа капібари','Capybara Foot'],eff:{taken:0.087},
   look:['Тёмные ступни с толстыми пальцами','Темні ступні з товстими пальцями','Dark feet with thick toes']},
  t:{n:['Мандариновый хвост','Мандариновий хвіст','Tangerine Tail'],part:['Куцый хвост капибары','Куций хвіст капібари','Capybara Stub'],eff:{dotRes:0.24,regen:0.0014},
   look:['Куцый хвостик, на нём ветка с мандаринами','Куций хвостик, на ньому гілка з мандаринами','A stubby tail with a sprig of tangerines']},
  a:{n:['Плечи капибары','Плечі капібари','Capybara Shoulders'],part:['Передняя лапа капибары','Передня лапа капібари','Capybara Foreleg'],eff:{barrier0:0.058,hp:0.055},
   look:['Лишняя пара крепких рыжих лап','Зайва пара міцних рудих лап','An extra pair of sturdy reddish legs']},
  g:{n:['Взгляд дзен','Погляд дзен','Zen Gaze'],part:['Глаз капибары','Око капібари','Capybara Eye'],eff:{barrier:{t:10,v:0.039},regen:0.0032},
   look:['Тёмные спокойные глаза с мягким блеском','Темні спокійні очі з мʼяким блиском','Dark calm eyes with a soft shine']}
 }},
 { /* 2 */ color:'#e0a84a',genes:{
  h:{n:['Пёстрые перья','Рябе пірʼя','Mottled Feathers'],part:['Пёстрое перо','Рябе перо','Mottled Feather'],eff:{eva:5.1},
   look:['Рыже-чёрный совиный узор на спине','Рудо-чорний совиний візерунок на спині','A tawny owl pattern over the back']},
  j:{n:['Крючковатый клюв','Гачкуватий дзьоб','Hooked Beak'],part:['Клюв совы','Дзьоб сови','Owl Beak'],eff:{pen:0.29,crit:4.3},
   look:['Острый тёмный крючок на носу','Гострий темний гачок на носі','A sharp dark hook over the nose']},
  n:{n:['Совиный воротник','Совиний комір','Owl Ruff'],part:['Перья с шеи совы','Пірʼя з шиї сови','Owl Neck Feathers'],eff:{crit:11.3},
   look:['Воротник из пёстрых перьев','Комір із рябого пірʼя','A ruff of mottled feathers']},
  e:{n:['Перьевые кисточки','Пірʼяні китички','Feather Tufts'],part:['Кисточка совы','Китичка сови','Owl Tuft'],eff:{parryWin:0.45,crit:15.7},
   look:['Острые кисточки из перьев над головой','Гострі китички з пірʼя над головою','Sharp feather tufts on the head']},
  c:{n:['Когти-крючья','Кігті-гаки','Talons'],part:['Совиный коготь','Совиний кіготь','Owl Talon'],eff:{bleed:{p:0.2,t:3},critDmg:0.17},
   look:['Длинные чёрные крючья на пальцах','Довгі чорні гаки на пальцях','Long black hooks on the toes']},
  t:{n:['Совиный хвост','Совиний хвіст','Owl Tail'],part:['Рулевое перо совы','Стернове перо сови','Owl Tail Feather'],eff:{spd:0.171},
   look:['Полосатый веер перьев сзади','Смугасте віяло пірʼя ззаду','A barred fan of feathers behind']},
  a:{n:['Совиные крылья','Совині крила','Owl Wings'],part:['Совиное крыло','Совине крило','Owl Wing'],eff:{eva:8.2,first:0.62,atk:0.019},
   look:['Пара больших тёмных крыльев','Пара великих темних крил','A pair of big dark wings']},
  g:{n:['Глаза ночи','Очі ночі','Night Eyes'],part:['Глаз совы','Око сови','Owl Eye'],eff:{critDmg:0.56,crit:14},
   look:['Огромные светящиеся янтарные глаза','Величезні світні бурштинові очі','Huge glowing amber eyes']}
 }},
 { /* 3 */ color:'#c0563c',genes:{
  h:{n:['Бурая шкура','Бура шкура','Brown Hide'],part:['Клок шкуры росомахи','Клапоть шкури росомахи','Wolverine Hide'],eff:{hp:0.048,regen:0.0017},
   look:['Бурая шкура со светлой полосой по боку','Бура шкура зі світлою смугою на боці','Brown fur with a pale side stripe']},
  j:{n:['Клыки росомахи','Ікла росомахи','Wolverine Fangs'],part:['Клык росомахи','Ікло росомахи','Wolverine Fang'],eff:{bleed:{p:0.2,t:3}},
   look:['Длинные клыки сверху и снизу','Довгі ікла зверху й знизу','Long fangs above and below']},
  n:{n:['Холка дыбом','Загривок дибки','Raised Hackles'],part:['Холка росомахи','Загривок росомахи','Wolverine Hackles'],eff:{low:0.29,atk:0.028},
   look:['Тёмная шерсть на загривке стоит дыбом','Темна шерсть на загривку стоїть дибки','Dark hackles standing on end']},
  e:{n:['Рваные уши','Рвані вуха','Torn Ears'],part:['Ухо росомахи','Вухо росомахи','Wolverine Ear'],eff:{regen:0.004},
   look:['Круглые бурые уши с рваным краем','Круглі бурі вуха з рваним краєм','Round brown ears with a torn edge']},
  c:{n:['Когти росомахи','Кігті росомахи','Wolverine Claws'],part:['Коготь росомахи','Кіготь росомахи','Wolverine Claw'],eff:{atk:0.051,bleed:{p:0.18,t:3}},
   look:['Длинные светлые когти на всех лапах','Довгі світлі кігті на всіх лапах','Long pale claws on every foot']},
  t:{n:['Пушистый хвост','Пухнастий хвіст','Bushy Tail'],part:['Хвост росомахи','Хвіст росомахи','Wolverine Tail'],eff:{taken:0.068,hp:0.033},
   look:['Второй хвост: густой и бурый','Другий хвіст: густий і бурий','A second tail, thick and brown']},
  a:{n:['Лапы росомахи','Лапи росомахи','Wolverine Arms'],part:['Лапа росомахи','Лапа росомахи','Wolverine Paw'],eff:{echo:{n:4,m:0.85}},
   look:['Вторая пара лап с когтями, бьёт сама','Друга пара лап із кігтями, бʼє сама','A second pair of clawed paws that strike on their own']},
  g:{n:['Красный взгляд','Червоний погляд','Red Stare'],part:['Глаз росомахи','Око росомахи','Wolverine Eye'],eff:{life:0.019,exec:0.42},
   look:['Глаза горят красным','Очі горять червоним','Eyes burning red']}
 }},
 { /* 4 */ color:'#8fb4c4',genes:{
  h:{n:['Воровская маска','Злодійська маска','Thief Mask'],part:['Клок шкуры енота','Клапоть шкури єнота','Raccoon Hide'],eff:{eva:4.5,gold:0.1},
   look:['Чёрная маска на глазах и серая шерсть','Чорна маска на очах і сіра шерсть','A black mask over the eyes and grey fur']},
  j:{n:['Чуткий нос','Чутливий ніс','Keen Nose'],part:['Нос енота','Ніс єнота','Raccoon Nose'],eff:{loot:0.05,atk:0.07},
   look:['Чёрный блестящий нос и длинные усы','Чорний блискучий ніс і довгі вуса','A shiny black nose and long whiskers']},
  n:{n:['Меховой ворот','Хутряний комір','Fur Collar'],part:['Ворот енота','Комір єнота','Raccoon Collar'],eff:{barrier0:0.028,hp:0.027},
   look:['Серо-белый меховой ворот','Сіро-білий хутряний комір','A grey and white fur collar']},
  e:{n:['Енотьи уши','Єнотові вуха','Raccoon Ears'],part:['Ухо енота','Вухо єнота','Raccoon Ear'],eff:{parry:0.3,parryWin:0.39},
   look:['Большие серые уши с белой каймой','Великі сірі вуха з білою облямівкою','Big grey ears with a white rim']},
  c:{n:['Цепкие пальцы','Чіпкі пальці','Grabby Fingers'],part:['Пальцы енота','Пальці єнота','Raccoon Fingers'],eff:{adrSteal:6.4,slowHit:{c:0.35,t:2.5}},
   look:['Длинные чёрные пальцы на лапах','Довгі чорні пальці на лапах','Long black fingers on the feet']},
  t:{n:['Полосатый хвост','Смугастий хвіст','Ringed Tail'],part:['Хвост енота','Хвіст єнота','Raccoon Tail'],eff:{eva:4.3,adr:0.24},
   look:['Пышный хвост в чёрную полоску','Пишний хвіст у чорну смужку','A bushy tail with black rings']},
  a:{n:['Ловкие лапки','Спритні лапки','Nimble Hands'],part:['Лапка енота','Лапка єнота','Raccoon Hand'],eff:{counter:{c:0.28,m:1},atk:0.106,adrSteal:4.8},
   look:['Вторая пара серых лапок, всё время тянется','Друга пара сірих лапок, увесь час тягнеться','A second pair of grey hands, always reaching']},
  g:{n:['Глаза воришки','Очі злодюжки','Thief Eyes'],part:['Глаз енота','Око єнота','Raccoon Eye'],eff:{adrSteal:8.2,critDmg:0.88},
   look:['Глаза отсвечивают зелёным, как в темноте','Очі відсвічують зеленим, як у темряві','Eyes flash green as in the dark']}
 }},
 { /* 5 */ color:'#d9d6cc',genes:{
  h:{n:['Толстая шкура','Товста шкура','Thick Skin'],part:['Клок шкуры медоеда','Клапоть шкури медоїда','Badger Hide'],eff:{arm:5.4},
   look:['Белый верх и чёрный низ','Білий верх і чорний низ','White above and black below']},
  j:{n:['Челюсти медоеда','Щелепи медоїда','Badger Jaws'],part:['Челюсть медоеда','Щелепа медоїда','Badger Jaw'],eff:{atk:0.089},
   look:['Мощная нижняя челюсть с зубами наружу','Потужна нижня щелепа із зубами назовні','A heavy underbite full of teeth']},
  n:{n:['Белая мантия','Біла мантія','White Mantle'],part:['Мантия медоеда','Мантія медоїда','Badger Mantle'],eff:{arm:3.2,dotRes:0.11},
   look:['Белая густая мантия от головы до спины','Біла густа мантія від голови до спини','A dense white mantle from head to back']},
  e:{n:['Уши-щитки','Вуха-щитки','Shield Ears'],part:['Ухо медоеда','Вухо медоїда','Badger Ear'],eff:{ccRes:0.28,taken:0.076},
   look:['Плотные чёрные валики вместо ушей','Щільні чорні валики замість вух','Dense black ridges for ears']},
  c:{n:['Когти-лопаты','Кігті-лопати','Spade Claws'],part:['Коготь медоеда','Кіготь медоїда','Badger Claw'],eff:{pen:0.4,atk:0.043},
   look:['Широкие когти для рытья','Широкі кігті для риття','Broad digging claws']},
  t:{n:['Хвост щёткой','Хвіст щіткою','Brush Tail'],part:['Хвост медоеда','Хвіст медоїда','Badger Tail'],eff:{low:0.25,arm:2.7},
   look:['Короткий чёрный хвост торчком','Короткий чорний хвіст сторчма','A short black tail held upright']},
  a:{n:['Лапы землекопа','Лапи землекопа','Digger Arms'],part:['Лапа медоеда','Лапа медоїда','Badger Paw'],eff:{stunHit:{c:0.18,t:0.8},atk:0.043},
   look:['Вторая пара чёрных мощных лап','Друга пара чорних потужних лап','A second pair of strong black paws']},
  g:{n:['Бешеный взгляд','Скажений погляд','Mad Stare'],part:['Глаз медоеда','Око медоїда','Badger Eye'],eff:{low:0.45,atk:0.094,ccRes:0.5},
   look:['Белёсые выпученные глаза','Білясті вирячені очі','Pale bulging eyes']}
 }},
 { /* 6 */ color:'#e7b7ad',genes:{
  h:{n:['Седая шерсть','Сива шерсть','Grizzled Fur'],part:['Клок шерсти опоссума','Жмут шерсті опосума','Opossum Fur'],eff:{dotRes:0.12,hp:0.03},
   look:['Лохматая седая шерсть и белая морда','Кошлата сива шерсть і біла морда','Shaggy grizzled fur and a white face']},
  j:{n:['Полсотни зубов','Півсотні зубів','Fifty Teeth'],part:['Зубы опоссума','Зуби опосума','Opossum Teeth'],eff:{poison:{p:0.18,t:4}},
   look:['Оскал с мелкими острыми зубами до ушей','Оскал із дрібними гострими зубами до вух','A grin of tiny sharp teeth up to the ears']},
  n:{n:['Вздыбленная шерсть','Настовбурчена шерсть','Bristling Fur'],part:['Загривок опоссума','Загривок опосума','Opossum Scruff'],eff:{reflect:0.18,hp:0.018},
   look:['Редкая длинная шерсть торчит иглами','Рідка довга шерсть стирчить голками','Long sparse fur sticks out like needles']},
  e:{n:['Голые уши','Голі вуха','Bare Ears'],part:['Ухо опоссума','Вухо опосума','Opossum Ear'],eff:{eva:4.3,dotRes:0.18},
   look:['Тонкие чёрные уши с розовым краем','Тонкі чорні вуха з рожевим краєм','Thin black ears with a pink edge']},
  c:{n:['Хваткие ступни','Чіпкі ступні','Gripping Feet'],part:['Ступня опоссума','Ступня опосума','Opossum Foot'],eff:{slowHit:{c:0.25,t:2.5},poison:{p:0.15,t:4}},
   look:['Розовые пальцы, большой отставлен в сторону','Рожеві пальці, великий відставлений убік','Pink toes with an opposed thumb']},
  t:{n:['Хвост-петля','Хвіст-петля','Loop Tail'],part:['Хвост опоссума','Хвіст опосума','Opossum Tail'],eff:{sting:{t:5,m:1.53}},
   look:['Голый розовый хвост с петлёй, хлещет сам','Голий рожевий хвіст із петлею, хльоскає сам','A bare pink tail with a loop that lashes on its own']},
  a:{n:['Розовые лапки','Рожеві лапки','Pink Hands'],part:['Лапка опоссума','Лапка опосума','Opossum Hand'],eff:{poison:{p:0.21,t:4},hp:0.052},
   look:['Вторая пара лапок с голыми пальцами','Друга пара лапок із голими пальцями','A second pair of bare-fingered hands']},
  g:{n:['Мёртвый взгляд','Мертвий погляд','Dead Stare'],part:['Глаз опоссума','Око опосума','Opossum Eye'],eff:{revive:0.14},
   look:['Чёрные пустые глаза без зрачков','Чорні порожні очі без зіниць','Black empty eyes with no pupils']}
 }},
 { /* 7 */ color:'#f0b04e',genes:{
  h:{n:['Золотой мех','Золоте хутро','Golden Fur'],part:['Клок меха хомяка','Жмут хутра хомʼяка','Hamster Fur'],eff:{hp:0.031,spd:0.033},
   look:['Золотистая спина и белый живот','Золотиста спина й білий живіт','A golden back and a white belly']},
  j:{n:['Щёчные мешки','Защічні мішки','Cheek Pouches'],part:['Щека хомяка','Щока хомʼяка','Hamster Cheek'],eff:{barrier:{t:10,v:0.023}},
   look:['Раздутые пушистые щёки','Роздуті пухнасті щоки','Puffed fluffy cheeks']},
  n:{n:['Золотой загривок','Золотий загривок','Golden Scruff'],part:['Загривок хомяка','Загривок хомʼяка','Hamster Scruff'],eff:{adr:0.31,atk:0.027},
   look:['Короткий рыжий мех валиком','Коротке руде хутро валиком','A roll of short ginger fur']},
  e:{n:['Хомячьи уши','Хомʼячі вуха','Hamster Ears'],part:['Ухо хомяка','Вухо хомʼяка','Hamster Ear'],eff:{spd:0.104,parryWin:0.45},
   look:['Тонкие круглые ушки','Тонкі круглі вушка','Thin round ears']},
  c:{n:['Быстрые лапки','Швидкі лапки','Quick Feet'],part:['Лапка хомяка','Лапка хомʼяка','Hamster Foot'],eff:{spd:0.122},
   look:['Маленькие розовые лапки поверх своих','Маленькі рожеві лапки поверх своїх','Small pink feet over the own ones']},
  t:{n:['Помпон','Помпон','Pompom'],part:['Хвост хомяка','Хвіст хомʼяка','Hamster Tail'],eff:{combo:0.44,atk:0.062},
   look:['Пушистый белый помпон','Пухнастий білий помпон','A fluffy white pompom']},
  a:{n:['Боксёрские лапки','Боксерські лапки','Boxer Hands'],part:['Кулачок хомяка','Кулачок хомʼяка','Hamster Fist'],eff:{echo:{n:4,m:0.6},combo:0.38},
   look:['Вторая пара лапок, молотит без остановки','Друга пара лапок, молотить без упину','A second pair of hands that never stops punching']},
  g:{n:['Глаза-бусины','Очі-намистини','Bead Eyes'],part:['Глаз хомяка','Око хомʼяка','Hamster Eye'],eff:{stunHit:{c:0.17,t:0.8},spd:0.075},
   look:['Большие чёрные бусины с бликом','Великі чорні намистини з відблиском','Big shiny black beads']}
 }},
 { /* 8 */ color:'#ef7a3c',genes:{
  h:{n:['Жаркое перо','Жарке перо','Ember Plumage'],part:['Рыжее перо петуха','Руде перо півня','Rooster Plume'],eff:{spd:0.033,crit:5.6},
   look:['Рыже-золотые перья чешуёй по спине и бокам','Рудо-золоте пірʼя лускою на спині й боках','Red and gold feathers scaled over the back and sides']},
  j:{n:['Острый клюв','Гострий дзьоб','Sharp Beak'],part:['Клюв петуха','Дзьоб півня','Rooster Beak'],eff:{critDmg:0.24,atk:0.042},
   look:['Короткий загнутый клюв и красные серёжки под ним','Короткий загнутий дзьоб і червоні сережки під ним','A short hooked beak with red wattles below']},
  n:{n:['Золотая грива','Золота грива','Golden Hackle'],part:['Перья с шеи петуха','Пірʼя з шиї півня','Rooster Hackle'],eff:{adr:0.31,crit:4},
   look:['Воротник из длинных золотых перьев','Комір із довгого золотого пірʼя','A collar of long golden feathers']},
  e:{n:['Алый гребень','Червоний гребінь','Scarlet Comb'],part:['Гребень петуха','Гребінь півня','Rooster Comb'],eff:{ccRes:0.42,crit:11},
   look:['Высокий красный гребень с зубцами на голове','Високий червоний гребінь із зубцями на голові','A tall red serrated comb on the head']},
  c:{n:['Шпоры','Шпори','Spurs'],part:['Шпора петуха','Шпора півня','Rooster Spur'],eff:{bleed:{p:0.18,t:3},critDmg:0.26},
   look:['Длинные костяные шпоры сзади на лапах','Довгі кістяні шпори ззаду на лапах','Long bone spurs on the back of the legs']},
  t:{n:['Хвост-серпы','Хвіст-серпи','Sickle Tail'],part:['Серп из хвоста петуха','Серп із хвоста півня','Rooster Sickle Feather'],eff:{eva:4.3,adr:0.24},
   look:['Фонтан длинных изогнутых перьев с зелёным отливом','Фонтан довгого вигнутого пірʼя із зеленим відливом','A fountain of long curved feathers with a green sheen']},
  a:{n:['Петушиные крылья','Півнячі крила','Rooster Wings'],part:['Крыло петуха','Крило півня','Rooster Wing'],eff:{echo:{n:4,m:0.6},crit:9},
   look:['Пара коротких рыжих крыльев из плеч','Пара коротких рудих крил із плечей','A pair of short red wings from the shoulders']},
  g:{n:['Взгляд драчуна','Погляд бійця','Brawler Glare'],part:['Глаз петуха','Око півня','Rooster Eye'],eff:{critDmg:0.56,exec:0.40},
   look:['Круглые янтарные глаза в красной коже, не мигают','Круглі бурштинові очі в червоній шкірі, не кліпають','Round amber eyes set in red skin, never blinking']}
 }}
];
export const GENE_MAX=5;
export const geneF=lv=>.4+.12*lv;
/* ---------- попытка взять ген ----------
   ch — шанс, dna — цена попытки, gems — алмазы, их берут только при удаче.
   Неудача сжигает часть и ДНК, зато следующая попытка на этот ген точнее на GENE_PITY. */
export const GENE_TIERS=[
 {ch:60,dna:150,gems:2,gate:1},{ch:45,dna:400,gems:5,gate:2},{ch:35,dna:1000,gems:12,gate:4},{ch:25,dna:2400,gems:25,gate:5}
];
export const GENE_PITY=20,MUTANT_BONUS=25;
/* чтобы перейти на следующую ступень зверя, нужно столько его генов с прошлой */
export const GENE_NEED=[0,2,2,1];
/* уровни 2–5: без риска. ДНК — доля от цены попытки, части — любые этого же зверя */
export const GENE_LV=[null,null,{dna:.8,parts:1,gems:0},{dna:1.2,parts:2,gems:.3},{dna:1.8,parts:3,gems:.4},{dna:2.6,parts:4,gems:.6}];
/* обмен: сколько любых частей зверя отдать за одну нужную */
export const SWAP_PARTS=[2,3,5,8];
/* ---------- добыча ---------- */
/* честный шанс части за победу по лигам: 5%, потом +2% за лигу, в высшей 20%. Гарантии после серии побед нет. */
export const LOOT_CHANCE=[.05,.07,.09,.11,.13,.15,.20];
export const LOOT_MAX=.20;                                /* выше не поднимут ни руны, ни гены */
export const lootWeights=rank=>[60-4*rank,27+rank,9+2*rank,4+rank];
export const mutantChance=mutations=>Math.min(.45,mutations*.04);   /* чем больше мутаций у соперника, тем чаще */
/* ---------- родство: сколько включённых генов одного зверя дают долю его врождённой силы ---------- */
export const KIN=[0,0,.2,.3,.4,.5,.6,.7,.8];
/* ---------- сыворотки: часть можно сварить в расходник для боя (номера из PARTS) ---------- */
export const SERUM=[[0,0,15,3],[1,14,10,10],[2,2,2,2],[4,4,5,5],[8,8,11,11],[6,6,6,6],[9,9,13,13],[7,7,12,12],[17,17,16,18]];
export const SERUM_GOLD=80;
