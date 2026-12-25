import { T } from '../core/i18n.js';
import { C, Y } from './colors.js';

export const names=[
 ['Боевой Гусь','Бойовий Гусак','War Goose'],
 ['Дзен-Капибара','Дзен-Капібара','Zen Capybara'],
 ['Ночная Сова','Нічна Сова','Night Owl'],
 ['Росомаха-Мутант','Росомаха-Мутант','Mutant Wolverine'],
 ['Енот-Клептоман','Єнот-Клептоман','Thief Raccoon'],
 ['Медоед-Берсерк','Медоїд-Берсерк','Berserker'],
 ['Опоссум-Притворщик','Опосум-Удаванчик','Trickster Opossum'],
 ['Боевой Хомяк','Бойовий Хомʼяк','Combat Hamster']
];
export const shortNames=[
 ['Гусь','Гусак','Goose'],['Капибара','Капібара','Capybara'],
 ['Сова','Сова','Owl'],['Росомаха','Росомаха','Wolverine'],
 ['Енот','Єнот','Raccoon'],['Медоед','Медоїд','Badger'],
 ['Опоссум','Опосум','Opossum'],['Хомяк','Хомʼяк','Hamster']
];
export const HEROES=[
 {hp:950,atk:85,arm:12,spd:1.1,eva:8,crit:15,league:0,cost:0,color:'#92f6d0'},
 {hp:1450,atk:55,arm:28,spd:.75,eva:2,crit:5,league:0,cost:0,color:'#e8b36b'},
 {hp:780,atk:105,arm:8,spd:1.25,eva:22,crit:25,league:0,cost:0,color:'#e0b25a'},
 {hp:1050,atk:92,arm:15,spd:1.15,eva:9,crit:18,league:1,cost:1800,color:'#51ff6e'},
 {hp:880,atk:78,arm:14,spd:1.3,eva:18,crit:15,league:1,cost:1600,color:'#69d6ff'},
 {hp:1120,atk:95,arm:20,spd:1,eva:7,crit:20,league:2,cost:3200,color:'#ff6b42'},
 {hp:840,atk:88,arm:10,spd:1.15,eva:16,crit:18,league:2,cost:2900,color:'#ff8a6b'},
 {hp:820,atk:62,arm:10,spd:1.55,eva:17,crit:13,league:3,cost:5200,color:'#ffd34e'}
];
export const passives=[
 ['Шипение: кровотечение и подавление лечения. Контрит Капибару.',
 'Шипіння: кровотеча й пригнічення лікування. Контрить Капібару.',
 'Hiss: bleeding and healing suppression. Counters Capybara.'],
 ['Каменная кожа: отражение урона, броня и лечение. Контрит Сову.',
 'Камʼяна шкіра: відбиття шкоди, броня та лікування. Контрить Сову.',
 'Stone skin: reflection, armor and healing. Counters Owl.'],
 ['Ночной охотник: усиленные криты и уклонение против Гуся.',
 'Нічний мисливець: посилені крити й ухилення проти Гусака.',
 'Night hunter: enhanced criticals and evasion against Goose.'],
 ['Регенерация от недостающего HP и рваные раны.',
 'Регенерація від втраченого HP і рвані рани.',
 'Missing-health regeneration and bleeding wounds.'],
 ['Кража усилений и энергии врага. +20% золота.',
 'Крадіжка підсилень та енергії. +20% золота.',
 'Steals enemy buffs and energy. +20% gold.'],
 ['Ярость при потере HP. Бессмертие на 2.5 сек.',
 'Лють при втраті HP. Безсмертя на 2.5 сек.',
 'Rage at low health. 2.5 seconds of immortality.'],
 ['Одно воскрешение с 35% HP и ядовитым облаком.',
 'Одне воскресіння з 35% HP та отруйною хмарою.',
 'One resurrection at 35% HP with a toxic cloud.'],
 ['Серия из 3–5 ударов с оглушением.',
 'Серія з 3–5 ударів з оглушенням.',
 'A stunning burst of 3–5 strikes.']
];
export const nameOf=i=>T(...names[i]);
export const short=i=>T(...shortNames[i]);
export const passive=i=>T(...passives[i]);
export const LEAGUE_COLORS=['#d19263','#c0d1e0',Y,C,'#ff9a4d','#7be08a','#ff5b5b'];
