export const PARTS=[
 {n:['Гусиная лапка','Гусяча лапка','Goose Foot'],q:35,donor:0,price:150,
 d:['+15% скорости на 9 сек.','+15% швидкості на 9 сек.','+15% speed for 9s.']},
 {n:['Кусок толстой шкуры','Шматок товстої шкіри','Thick Hide'],q:40,donor:1,price:180,
 d:['−30% урона, +15% отражения на 8 сек.','−30% шкоди, +15% відбиття на 8 сек.','−30% damage, +15% reflection for 8s.']},
 {n:['Маховое перо','Махове перо','Flight Feather'],q:35,donor:2,price:160,
 d:['+25% уворота и мгновенный отскок.','+25% ухилення та миттєвий відскок.','+25% evasion and instant retreat.']},
 {n:['Громкая гортань','Гучна гортань','Sonic Larynx'],q:12,donor:0,price:350,
 d:['Прерывает удар и вызывает страх.','Перериває удар і викликає страх.','Interrupts an attack and inflicts fear.']},
 {n:['Кровь регенерата','Кров регенерата','Regenerator Blood'],q:15,donor:3,price:420,
 d:['Лечит 4% здоровья в секунду, 5 сек.','Лікує 4% здоровʼя за секунду, 5 сек.','Heals 4% health per second for 5s.']},
 {n:['Когти Росомахи','Пазурі Росомахи','Wolverine Claws'],q:5,donor:3,price:900,
 d:['Тройной удар и кровотечение на 5 сек.','Потрійний удар і кровотеча на 5 сек.','Triple strike and a 5s bleed.']},
 {n:['Клык берсерка','Ікло берсерка','Berserker Fang'],q:4,donor:5,price:1100,
 d:['Неуязвимость на 2.5 сек.','Невразливість на 2.5 сек.','2.5 seconds of invulnerability.']},
 {n:['Ядерное семечко','Ядерне насіння','Nuclear Seed'],q:3,donor:7,price:1450,
 d:['5 ударов с оглушением.','5 ударів з оглушенням.','Five-hit stunning burst.']},
 {n:['Маска Клептомана','Маска Клептомана','Thief Mask'],q:10,donor:4,price:550,
 d:['Кража усиления и замедление.','Крадіжка підсилення й уповільнення.','Steal a buff and slow the enemy.']},
 {n:['Ядовитая железа','Отруйна залоза','Venom Gland'],q:8,donor:6,price:650,
 d:['Яд на 6 сек. и лечение.','Отрута на 6 сек. та лікування.','Six-second poison and healing.']},
 {n:['Живой панцирь','Живий панцир','Living Shell'],q:6,donor:1,price:780,
 d:['Барьер 1.5 сек., −30% урона, отбрасывает врага.','Барʼєр 1.5 сек., −30% шкоди, відкидає ворога.','1.5s barrier, −30% damage, knocks back.']},
 {n:['Зеркальный ген','Дзеркальний ген','Mirror Gene'],q:5,donor:4,price:980,
 d:['3.5 сек.: следующий удар врага не ранит и возвращает ему 60%.','3.5 сек.: наступний удар ворога не ранить і повертає йому 60%.','3.5s: the next enemy strike does no harm and returns 60%.']},
 {n:['Разрядник','Розрядник','Discharger'],q:3,donor:7,price:1250,
 d:['Оглушает врага на 0.9 сек. и бьёт на 40% атаки.','Оглушує ворога на 0.9 сек. і бʼє на 40% атаки.','Stuns the enemy for 0.9s and hits for 40% attack.']},
 {n:['Паразит','Паразит','Parasite'],q:6,donor:6,price:700,
 d:['Крадёт 8% здоровья врага, лечит на столько же и травит.','Краде 8% здоровʼя ворога, лікує на стільки ж і травить.','Steals 8% enemy health, heals and poisons.']},
 {n:['Морозная железа','Морозна залоза','Frost Gland'],q:6,donor:1,price:760,
 d:['−32% скорости врага на 4 сек., его следующий удар позже.','−32% швидкості ворога на 4 сек., його наступний удар пізніше.','−32% enemy speed for 4s, their next strike comes later.']},
 {n:['Перегрузка','Перевантаження','Overclock'],q:4,donor:0,price:1050,
 d:['Удар, блок, парирование и уклонение снова готовы. +15% скорости на 5 сек.','Удар, блок, парирування й ухиляння знову готові. +15% швидкості на 5 сек.','Attack, block, parry and dodge are ready again. +15% speed for 5s.']}
];
/* главный эффект зверя: им срабатывают старые гибридные сыворотки */
export const DROP=[[0,3,15],[1,10,14],[2],[4,5],[8,11],[6],[9,13],[7,12]];
export const NATIVE_COST=[200,450,900,1800,3500];
export const DNA_COST=[40,80,150,260,400];
/* ---------- economy / progression constants ---------- */
export const MAX_CHARGES=99;
export const PART_MAX_LEVEL=3;
export const PART_LVL_COST=[180,420,900];
/* заряды ×1.5, эффект ×1.25, цена ×1.08: выше нельзя, иначе улучшить и продать ботам выгоднее, чем драться */
export const PART_LVL_MULT=[1.5,1.25,1.08];
export const PART_LVL_EFFECT=[1,1.22,1.35,1.5];
export const ASCEND_COST=[2500,6000,12000];
export const ASCEND_DNA=[300,700,1400];
export const ENERGY_STEP=15*60*1000;
export const ENERGY_CAP=15;
/* почём игрок продаёт сыворотки: доля оценки. Боты сами начинают торги с 55%, поэтому перепродажа не даёт прибыли */
export const MIN_LIST_FACTOR=.3;
export const MAX_LIST_FACTOR=.6;
