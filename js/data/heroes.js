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
 ['Боевой Хомяк','Бойовий Хомʼяк','Combat Hamster'],
 ['Петух-Забияка','Півень-Забіяка','Brawler Rooster']
];
export const shortNames=[
 ['Гусь','Гусак','Goose'],['Капибара','Капібара','Capybara'],
 ['Сова','Сова','Owl'],['Росомаха','Росомаха','Wolverine'],
 ['Енот','Єнот','Raccoon'],['Медоед','Медоїд','Badger'],
 ['Опоссум','Опосум','Opossum'],['Хомяк','Хомʼяк','Hamster'],
 ['Петух','Півень','Rooster']
];
/* соперник той же породы, что и герой игрока */
export const rivals=[
 ['Чужой гусь','Чужий гусак','Rival Goose'],['Чужая капибара','Чужа капібара','Rival Capybara'],
 ['Чужая сова','Чужа сова','Rival Owl'],['Чужая росомаха','Чужа росомаха','Rival Wolverine'],
 ['Чужой енот','Чужий єнот','Rival Raccoon'],['Чужой медоед','Чужий медоїд','Rival Badger'],
 ['Чужой опоссум','Чужий опосум','Rival Opossum'],['Чужой хомяк','Чужий хомʼяк','Rival Hamster'],
 ['Чужой петух','Чужий півень','Rival Rooster']
];
export const HEROES=[
 {hp:990,atk:85,arm:12,spd:1.1,eva:8,crit:15,league:0,cost:0,color:'#9fd0b4'},
 {hp:1165,atk:76,arm:28,spd:.75,eva:2,crit:5,league:0,cost:0,color:'#d8a468'},
 {hp:845,atk:105,arm:8,spd:1.25,eva:22,crit:25,league:0,cost:0,color:'#d9b36a'},
 {hp:915,atk:70,arm:15,spd:1.15,eva:9,crit:18,league:1,cost:1800,color:'#9cc46a'},
 {hp:875,atk:78,arm:14,spd:1.3,eva:18,crit:15,league:1,cost:1600,color:'#8fb7c9'},
 {hp:890,atk:66,arm:20,spd:1,eva:7,crit:20,league:2,cost:3200,color:'#dd8257'},
 {hp:740,atk:70,arm:10,spd:1.15,eva:16,crit:18,league:3,cost:2900,color:'#dba08c'},
 {hp:860,atk:67,arm:10,spd:1.55,eva:17,crit:13,league:4,cost:5200,color:'#e6c163'},
 {hp:845,atk:105,arm:8,spd:1.25,eva:22,crit:25,league:0,cost:0,color:'#ef7a3c'}
];
export const passives=[
 ['Шипение: кровотечение и подавление лечения. Хорош против Капибары.',
 'Шипіння: кровотеча й пригнічення лікування. Добрий проти Капібари.',
 'Hiss: bleeding and healing suppression. Counters Capybara.'],
 ['Каменная кожа: отражение урона, броня и лечение. Хорош против Петуха.',
 'Камʼяна шкіра: відбиття шкоди, броня та лікування. Добрий проти Півня.',
 'Stone skin: reflection, armor and healing. Counters Rooster.'],
 ['Ночной охотник: криты сильнее, а от Гуся легче уклоняться.',
 'Нічний мисливець: крити сильніші, а від Гусака легше ухилятися.',
 'Night hunter: stronger criticals and easier dodging against Goose.'],
 ['Чем меньше здоровья, тем быстрее лечится. Удары оставляют рваные раны.',
 'Що менше здоровʼя, то швидше лікується. Удари лишають рвані рани.',
 'The lower the health, the faster it heals. Hits leave bleeding wounds.'],
 ['Кража усилений и энергии врага. +20% золота.',
 'Крадіжка підсилень та енергії. +20% золота.',
 'Steals enemy buffs and energy. +20% gold.'],
 ['Чем меньше здоровья, тем сильнее удары. Раз за бой бессмертен 5,5 сек.',
 'Що менше здоровʼя, то сильніші удари. Раз за бій безсмертний 5,5 сек.',
 'The lower the health, the harder it hits. Immortal for 5.5 seconds once a fight.'],
 ['Раз за бой притворяется мёртвым и встаёт с 35% здоровья в ядовитом облаке.',
 'Раз за бій прикидається мертвим і встає з 35% здоровʼя в отруйній хмарі.',
 'Plays dead once a fight and rises with 35% health in a toxic cloud.'],
 ['Серия из 3–5 ударов с оглушением.',
 'Серія з 3–5 ударів з оглушенням.',
 'A stunning burst of 3–5 strikes.'],
 ['Шпоры: каждый третий удар двойной и ранит до крови, криты сильнее. Хорош против Гуся.',
 'Шпори: кожен третій удар подвійний і ранить до крові, крити сильніші. Добрий проти Гусака.',
 'Spurs: every third hit strikes twice and draws blood, stronger crits. Counters Goose.']
];
export const nameOf=i=>T(...names[i]);
export const short=i=>T(...shortNames[i]);
export const passive=i=>T(...passives[i]);
export const LEAGUE_COLORS=['#d19263','#c0d1e0',Y,C,'#e8925a','#8fc47a','#f0644b'];
