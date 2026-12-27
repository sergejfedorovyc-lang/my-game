/* ---------- руны; набор (SYNERGIES) — руна зверя и герой этой породы или его ген, см. runeSets в genome.js ---------- */
export const RUNES=[
 {id:'blood',donor:0,color:'#ff5b5b',price:600,
  n:['Кровавый контур','Кривавий контур','Blood Circuit'],
  d:['+6% урона и −10% лечения врага','+6% шкоди та −10% лікування ворога','+6% damage, −10% enemy healing']},
 {id:'ice',donor:1,color:'#7fe9ff',price:650,
  n:['Ледяная кромка','Крижана крайка','Frozen Edge'],
  d:['−8% получаемого урона','−8% отриманої шкоди','−8% damage taken']},
 {id:'wind',donor:2,color:'#9fd0ff',price:700,
  n:['Ветер крыльев','Вітер крил','Wind of Wings'],
  d:['+8% уворота и +6% скорости перезарядки','+8% ухилення та +6% швидкості перезарядки','+8% evasion and +6% cooldown speed']},
 {id:'iron',donor:3,color:'#b8c7d6',price:800,
  n:['Железный узел','Залізний вузол','Iron Knot'],
  d:['Все кровотечения сильнее на 16%','Усі кровотечі сильніші на 16%','All bleeding 16% stronger']},
 {id:'luck',donor:4,color:'#ffd76a',price:900,
  n:['Купюра вора','Купюра злодія','Thief Note'],
  d:['+20% золота за бой','+20% золота за бій','+20% battle gold']},
 {id:'rage',donor:5,color:'#ff7a45',price:1000,
  n:['Сердце берсерка','Серце берсерка','Berserker Heart'],
  d:['+45% урона, когда здоровья меньше 30%','+45% шкоди, коли здоровʼя менше 30%','+45% damage below 30% health']},
 {id:'plague',donor:6,color:'#a3ff44',price:1100,
  n:['Чумная нить','Чумна нить','Plague Thread'],
  d:['Ваш яд сильнее на 18%','Ваша отрута сильніша на 18%','Your poison is 18% stronger']},
 {id:'core',donor:7,color:'#ffe066',price:1300,
  n:['Ядрышко','Ядерце','Tiny Core'],
  d:['Каждые 5 сек. добивание: +25% к следующему удару','Кожні 5 сек. добивання: +25% до наступного удару','Every 5s wind-up: +25% next strike']},
 {id:'dawn',donor:8,color:'#ffb54a',price:1200,
  n:['Первый луч','Перший промінь','First Light'],
  d:['Ульта копится на 15% быстрее','Ульта накопичується на 15% швидше','Ultimate charges 15% faster']}
];
export const RUNE_BY_ID=Object.fromEntries(RUNES.map(r=>[r.id,r]));
export const SYNERGIES=[
 {donor:0,need:2,bonus:'blood',n:['Кровопускание','Кровопускання','Bloodletting'],d:['Кровотечения сильнее ещё на 25%','Кровотечі сильніші ще на 25%','Bleeding another 25% stronger']},
 {donor:1,need:2,bonus:'ice',n:['Панцирь','Панцир','Carapace'],d:['10% урона отражается в атакующего','10% шкоди відбивається в нападника','10% damage reflected']},
 {donor:2,need:2,bonus:'wind',n:['Скольжение','Ковзання','Glide'],d:['Первый удар боя всегда критический','Перший удар бою завжди критичний','First strike always crits']},
 {donor:3,need:2,bonus:'iron',n:['Регенерация','Регенерація','Regeneration'],d:['Лечит понемногу весь бой','Лікує потроху весь бій','Heals a little all fight long']},
 {donor:4,need:2,bonus:'luck',n:['Двойная добыча','Подвійний видобуток','Double Loot'],d:['+3% к шансу добычи','+3% до шансу здобичі','+3% loot chance']},
 {donor:5,need:2,bonus:'rage',n:['Ярость','Лють','Fury'],d:['Сердце берсерка бьётся уже при 45% здоровья','Серце берсерка бʼється вже при 45% здоровʼя','Berserker Heart kicks in at 45% health']},
 {donor:6,need:2,bonus:'plague',n:['Чума','Чума','Plague'],d:['Отравленный почти не лечится, яд дольше на 2 сек.','Отруєний майже не лікується, отрута довша на 2 сек.','Poisoned foes barely heal, poison lasts 2s longer']},
 {donor:7,need:2,bonus:'core',n:['Цепная реакция','Ланцюгова реакція','Chain Reaction'],d:['Каждый 3-й удар повторяется на 45%','Кожен 3-й удар повторюється на 45%','Every 3rd hit repeats at 45%']},
 {donor:8,need:2,bonus:'dawn',n:['Рассвет','Світанок','Daybreak'],d:['Каждый крит добавляет ещё 3% ульты','Кожен крит додає ще 3% ульти','Every crit adds 3% more ultimate']}
];
/* ---------- visual variants (skins) — pure recolours, no new art ---------- */
export const SKIN_NAMES=[['Природный','Природний','Natural'],['Дикий','Дикий','Feral'],['Токсичный','Токсичний','Toxic']];
export const SKIN_SHIFT=[
 ()=>null,
 (c,n)=>n(c,335,-14,0),
 (c,n)=>n(c,96,8,0)
];
export const SKIN_PRICE=12;
