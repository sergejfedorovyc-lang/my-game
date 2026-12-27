import { mountArt } from '../art/capsule.js';
import { T } from '../core/i18n.js';
import { shape } from '../core/shape.js';
import { icon } from '../core/icons.js';
import { LAB, S, prevSave, save } from '../core/save.js';
import { canFull, uid, user, username } from '../core/telegram.js';
import { $, esc, fmt, DEBUG } from '../core/utils.js';
import { PLAY, inPlay } from '../data/cast.js';
import { C, G, R, Y } from '../data/colors.js';
import { HEROES, LEAGUE_COLORS, nameOf, passive, short } from '../data/heroes.js';
import { ASCEND_COST, ASCEND_DNA, DNA_COST, ENERGY_CAP, NATIVE_COST, PARTS } from '../data/parts.js';
import { RUNES, RUNE_BY_ID, SKIN_NAMES, SKIN_PRICE, SYNERGIES } from '../data/runes.js';
import { BOT_NAMES, dailyReady, energyLeft, energyText } from '../game/progress.js';
import { LEAGUES, available, energyPrice, getItem, hasSlot, league, leagueName, partName, partPrice, skinOwned } from '../game/rules.js';
import { evoCount, evoName, evoUlt, heroStats, pathOf } from '../game/evo.js';
import { gateText, genomeOpen, isOpen, nextGoal } from '../game/goals.js';
import { btn, modal, segment, statBar } from './dom.js';
import { gearList } from '../render3d/gear.js';
import { placeName, riskName } from '../render3d/places.js';
import { footer, header, leagueK, updateHeader } from './header.js';
import { battle, evoTab, marketTab, page, rankTab } from './state.js';
import { thumb } from './thumbs.js';
import { treeView } from './tree.js';
import { genomeTab } from './genome.js';
import { active, hybridName, kinship, runeSets } from '../game/genome.js';
import { LOOT_CHANCE } from '../data/genes.js';
import { getRenderer, use3D } from '../render3d/scenes.js';
import { GFX, gfxNow } from '../render3d/quality.js';
import { report3D } from '../render3d/why.js';
import { ULTS } from '../battle/engine.js';
export const VERSION='6.5';
/* сводка для снимка экрана: что с 3D на этом телефоне */
export function check3D(){
 modal(T('Проверка 3D','Перевірка 3D','3D check'),`<div class="rep3d">${[[T('Версия игры','Версія гри','Game version'),VERSION],...report3D(getRenderer()?.getContext())].map(([a,b])=>`<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>
 <p class="note mt-3">${T('Если герои не объёмные, сделай снимок этого окна: по нему видно причину.','Якщо герої не обʼємні, зроби знімок цього вікна: на ньому видно причину.','If the heroes are not in 3D, take a screenshot of this window: it shows the reason.')}</p>`);
}
/* строка под выбором качества: что сейчас на экране */
function gfxNote(){
 const q=gfxNow(),n=[T('высокое','висока','high'),T('среднее','середня','medium'),T('экономное','економна','light')];
 return T('Сейчас: дома ','Зараз: вдома ','Now: home ')+n[q.home]+T(', в бою ',', у бою ',', fight ')+n[q.fight]+'. '+(GFX.indexOf(S.gfx)<1
  ?T('Игра сама снижает чёткость, если телефон не успевает, и возвращает её, когда может.','Гра сама знижує чіткість, якщо телефон не встигає, і повертає її, коли може.','The game lowers sharpness when the phone cannot keep up and brings it back when it can.')
  :T('Уровень закреплён. Если картинка дёргается, выбери «Авто».','Рівень закріплено. Якщо картинка смикається, вибери «Авто».','The level is fixed. If the picture stutters, pick Auto.'));
}

/* звери в ряд: имя видно у выбранного, у остальных уровень или замок */
export function heroRoster(){
 return `<div class="roster ${PLAY.length<5?'few':''}" id="roster">
 ${PLAY.map(i=>`<button class="portrait ${S.selected===i?'selected':''} ${available(i)?'':'locked'}"
 data-a="selectHero" data-v="${i}" aria-label="${nameOf(i)}">
 <canvas data-hero="${i}"></canvas>${available(i)?(S.native[i]?`<b class="lv">${S.native[i]}</b>`:''):`<span class="lock">${icon('lock',15)}</span>`}</button>`).join('')}</div>`;
}
const STATS=()=>[
 ['hp',T('Здоровье','Здоровʼя','Health'),x=>fmt(x.hp),(a,b)=>fmt(a.hp-b.hp)],
 ['atk',T('Урон','Шкода','Damage'),x=>fmt(x.atk),(a,b)=>fmt(a.atk-b.atk)],
 ['arm',T('Броня','Броня','Armor'),x=>num(x.arm)+'%',(a,b)=>num(a.arm-b.arm)],
 ['spd',T('Скорость','Швидкість','Speed'),x=>num(x.spd,2),(a,b)=>num(a.spd-b.spd,2)],
 ['eva',T('Уклонение','Ухилення','Evasion'),x=>num(x.eva)+'%',(a,b)=>num(a.eva-b.eva)],
 ['crit',T('Крит','Крит','Crit'),x=>num(x.crit)+'%',(a,b)=>num(a.crit-b.crit)]
];
const num=(v,d=1)=>{const s=String(+(+v).toFixed(d));return S.lang==='en'?s:s.replace('.',',')};
export function stats(i,preview=false){
 const lv=S.native[i],h=heroStats(i,lv),next=preview&&lv<5?heroStats(i,lv+1):null;
 return `<div class="stats">${STATS().map(([k,n,val,up])=>{
  const d=next?up(next,h):'';
  return `<div class="stat"><span>${n}</span><b>${val(h)}</b>${d&&d!=='0'?`<span class="up">+${d}</span>`:''}</div>`}).join('')}</div>`;
}
export function mutationSlots(){
 return `<div class="slots">${[0,1].map(i=>{
 const p=getItem(S.slots[i]),open=hasSlot(i);
 return `<button class="slot ${p&&open?'filled':''}" data-a="slot" data-v="${i}">
 ${icon(!open?'lock':p?'flask':'plus',24,p&&open?G:'#9db1ab')}
 <span class="grow">${!open?`${T('Второй слот','Другий слот','Second slot')}<br><span class="cyan">20 ${icon('gem',14,C)}</span>`:
 p?`${partName(p)}<br><span class="tiny muted">${T('хватит на','вистачить на','uses left:')} ${p.q}</span>`:
 `${T('Пусто','Порожньо','Empty')}<br><span class="tiny muted">${T('Выбрать сыворотку','Вибрати сироватку','Pick a serum')}</span>`}</span></button>`;
 }).join('')}</div>`;
}
/* ---------- главный экран: зверь на своём месте лиги, снизу герои, цель и кнопка боя. Ничего не прокручивается ---------- */
/* лёжа сцена занимает весь экран, а справа поверх неё лежит панель: герой стоит в свободной части */
export const dock=()=>shape.W<700?272:shape.H>=620?380:318;      /* то же число, что --dock в css/wide.css */
export const heroTitle=i=>evoName(i)||hybridName(i)||nameOf(i);
const goalPic=g=>g.ref?thumb(g.hero,g.ref):g.gem?icon('gem',30,C):`<canvas data-hero="${g.hero}" style="width:100%;height:100%"></canvas>`;
export function goalView(g=nextGoal()){
 if(!g)return'';
 return `<button class="goal ${g.ready?'ready':''}" data-a="${g.a}" data-v="${g.v}">
 <span class="gp">${goalPic(g)}</span>
 <span class="grow"><b>${g.title}</b><span class="tiny">${g.text}</span><span class="bar" style="display:block"><i style="width:${Math.round(Math.max(.03,g.k)*100)}%${g.ready?'':';background:'+Y}"></i></span></span>
 ${icon('right',20,'#9db1ab')}</button>`;
}
export function homeView(){
 const i=S.selected,tree=pathOf(i),h=heroStats(i,S.native[i]),star=S.ascend[i]||0,tasks=S.contracts.some(c=>!c.claimed&&c.done>=c.need);
 return `
 <div id="stage" ${shape.wide?`data-top="46" data-bottom="${shape.H>430?90:46}" data-right="${dock()}" style="--dock:${dock()}px"`:'data-top="58" data-bottom="126"'}>
  <canvas id="capsuleCanvas"></canvas><div class="fx-layer"></div>
  <button class="hop l" data-a="heroStep" data-v="-1" aria-label="${T('Предыдущий зверь','Попередній звір','Previous animal')}">${icon('left',30)}</button>
  <button class="hop r" data-a="heroStep" data-v="1" aria-label="${T('Следующий зверь','Наступний звір','Next animal')}">${icon('right',30)}</button>
  <div class="side">
   <button data-a="daily" aria-label="${T('Награда дня','Нагорода дня','Daily reward')}">${icon('calendar',25,Y)}${dailyReady()?'<i class="dot"></i>':''}</button>
   ${isOpen('tasks')?`<button data-a="tasks" aria-label="${T('Задания','Завдання','Tasks')}">${icon('target',25)}${tasks?'<i class="dot"></i>':''}</button>`:''}
   ${isOpen('kit')?`<button data-a="kit" aria-label="${T('Рюкзак','Рюкзак','Backpack')}">${icon('chest',25)}</button>`:''}
  </div>
  <div class="plate">
   <div class="tags"><span>${S.native[i]?`${T('Уровень','Рівень','Level')} ${S.native[i]}`:T('Новичок','Новачок','Rookie')}</span>${star?`<span class="gold">${icon('star',15,Y).repeat(star)}</span>`:''}${tree?`<span><i class="pip" style="background:${tree.color}"></i>${T(...tree.role)}</span>`:''}</div>
   <h1>${heroTitle(i)}</h1>
   <button class="facts" data-a="heroInfo" data-v="${i}"><span>${icon('heart',18,'#ff8a72')}${fmt(h.hp)}</span><span>${icon('claw',18,Y)}${fmt(h.atk)}</span><span>${icon('shield',18,'#8cc6ec')}${num(h.arm,0)}%</span><em><u>${T('Подробнее','Докладніше','Details')}</u> ${icon('right',14)}</em></button>
  </div>
 </div>
 <div class="dock">
  ${heroRoster()}
  ${goalView()}
  <button class="fight-btn" data-a="fight"><span class="where">${placeName(league())}</span>${T('В бой','У бій','Fight')}
  <span class="en"><span><span id="hdrEnergy">${energyText()}</span> ${icon('energy',16)}</span><span id="hdrEnergyT" class="en-t">${energyLeft()}</span></span></button>
 </div>`;
}
/* ---------- всё о звере ---------- */
export function heroInfo(i){
 const on=active(i),kin=Object.entries(kinship(i)).sort((a,b)=>b[1]-a[1]),u=evoUlt(i),row=(ic,c,t,d)=>`<div class="kit"><span class="ic">${icon(ic,24,c)}</span><span class="grow"><b class="block">${t}</b><span class="tiny muted block mt-1">${d}</span></span></div>`;
 modal(heroTitle(i),`
 <div class="card">${stats(i,true)}
 ${S.native[i]<5?`<p class="tiny green mt-3">${T('Зелёным показано, сколько прибавит следующий уровень','Зеленим показано, скільки додасть наступний рівень','Green shows what the next level adds')}</p>`:''}</div>
 <div class="mt-3">
 ${row('claw',Y,T('Врождённая сила','Вроджена сила','Innate power'),passive(i))}
 ${row('bolt','#ff9a2e',T('Ульта','Ульта','Ultimate')+': '+T(...(u?.n||ULTS[i].n)),u?T(...u.d):T('Копится от ударов. Финальная форма даёт новую ульту.','Накопичується від ударів. Фінальна форма дає нову ульту.','Charges from hits. The final form gives a new ultimate.'))}
 ${kin.map(([k,v])=>row('dna',C,T(`Родство: ${short(+k)}, ${Math.round(v*100)}%`,`Спорідненість: ${short(+k)}, ${Math.round(v*100)}%`,`Kinship: ${short(+k)}, ${Math.round(v*100)}%`),passive(+k))).join('')}
 </div>
 <div class="stack mt-3">
 ${isOpen('evo')?btn(`${icon('dna',18)} ${evoCount(i)?T(`Мутации: выращено ${evoCount(i)}`,`Мутації: вирощено ${evoCount(i)}`,`Mutations: ${evoCount(i)} grown`):T('Выбрать, кем стать','Обрати, ким стати','Choose what to become')}`,'evoOpen','','cyanbtn full'):''}
 ${genomeOpen()?btn(`${icon('claw',18)} ${T(`Чужие гены: ${on.length} из 8`,`Чужі гени: ${on.length} з 8`,`Foreign genes: ${on.length} of 8`)}`,'evoTab',1,'ghost full'):''}
 ${S.native[i]<5?btn(`${icon('star',18)} ${T('Поднять уровень','Підняти рівень','Level up')}`,'evoTab',2,'ghost full'):''}
 </div>`);
}
/* ---------- рюкзак: всё, что берёшь в бой ---------- */
export function kitModal(){
 const i=S.selected,runes=S.runes.filter(Boolean).length,row=(a,v,ic,c,t,d)=>`<button class="kit" data-a="${a}" data-v="${v}"><span class="ic">${icon(ic,24,c)}</span><span class="grow"><b class="block">${t}</b><span class="tiny muted block mt-1">${d}</span></span>${icon('right',20,'#9db1ab')}</button>`;
 modal(T('Рюкзак','Рюкзак','Backpack'),`
 <div class="label mb-2">${T('Сыворотки для боя','Сироватки для бою','Battle serums')}</div>
 ${mutationSlots()}
 <div class="mt-3">
 ${row('inventory','','flask',G,T('Все сыворотки','Усі сироватки','All serums'),T(`Запас: ${S.inventory.length}. Здесь их улучшают`,`Запас: ${S.inventory.length}. Тут їх покращують`,`In stock: ${S.inventory.length}. Upgrade them here`))}
 ${row('runes','','bolt',Y,T('Руны','Руни','Runes'),T(`Надето ${runes} из 4. Действуют во всех боях`,`Вдягнено ${runes} з 4. Діють у всіх боях`,`${runes} of 4 worn. They work in every fight`))}
 ${row('ascend',i,'star',Y,`${T('Звёзды','Зірки','Stars')}: ${short(i)}`,T(`${S.ascend[i]||0} из 3. Каждая усиливает всё сразу`,`${S.ascend[i]||0} з 3. Кожна посилює все одразу`,`${S.ascend[i]||0} of 3. Each one boosts everything`))}
 ${row('skins',i,'eye',C,`${T('Окрас','Забарвлення','Colours')}: ${short(i)}`,T('Меняет только вид','Змінює лише вигляд','Changes looks only'))}
 </div>`);
}
/* ---------- мутации, геном, уровень ---------- */
export function evolutionView(){
 const i=S.selected;
 return `
 ${segment([T('Мутации','Мутації','Mutations'),`${genomeOpen()?'':icon('lock',15)+' '}${T('Геном','Геном','Genome')}`,T('Уровень','Рівень','Level')],evoTab,'evoTab')}
 <div class="mt-3">${heroRoster()}</div>
 ${evoTab===2?levelView():evoTab?genomeTab():treeView(i)}`;
}
export const costLine=(g,d)=>`${icon('gold',17,Y)} ${fmt(g)} ${icon('dna',17,G)} ${fmt(d)}`;
export function levelView(){
 const i=S.selected,lv=S.native[i],nextHero=HEROES.findIndex((h,j)=>inPlay(j)&&!available(j)&&j!==i);
 const need=nextHero<0?0:LEAGUES[HEROES[nextHero].league].mmr-S.mmr[0];
 return `
 <div class="card mt-3">
 <div class="between"><h3 class="text-xl">${heroTitle(i)}</h3><span class="badge">${T('Уровень','Рівень','Level')} ${lv} ${T('из','з','of')} 5</span></div>
 <div class="row my-3">${Array.from({length:5},(_,j)=>`<div class="node ${j<lv?'on':''}">${j+1}</div>`).join('')}</div>
 <div class="gear-box">
  <div class="gear-view"><canvas id="gearPreview" data-id="${i}" data-lvl="${Math.min(5,lv+1)}"></canvas>
   <span class="gear-cap">${lv>=5?T('Полная экипировка','Повне спорядження','Full gear'):T(`Так будет на уровне ${lv+1}`,`Так буде на рівні ${lv+1}`,`At level ${lv+1}`)}</span></div>
  <div class="gear-list">${gearList(i).map(g=>`<div class="gear-row ${g.lvl<=lv?'on':g.lvl===lv+1?'next':''}"><b>${g.lvl}</b><span>${T(...g.name)}</span>${g.lvl<=lv?icon('check',15,G):icon('lock',13,'#7f9690')}</div>`).join('')}</div>
 </div>
 ${stats(i,true)}
 <div class="mt-4">${btn(lv>=5?T('Высший уровень','Найвищий рівень','Top level'):`${T('Поднять','Підняти','Level up')} ${costLine(NATIVE_COST[lv],DNA_COST[lv])}`,'native','','greenbtn full',lv>=5)}</div>
 ${lv<5?`<p class="tiny muted text-center mt-2">${T('Уровень растёт всегда, без риска','Рівень зростає завжди, без ризику','Levels always succeed')}</p>`:''}
 </div>
 ${nextHero>=0?`<div class="card row"><canvas data-hero="${nextHero}" data-plain="1" style="width:58px;height:58px;border-radius:14px;background:#3a5558;flex:none"></canvas>
  <div class="grow"><span class="tiny muted">${T('Следующий зверь','Наступний звір','Next animal')}</span><b class="block">${nameOf(nextHero)}</b>
  <span class="tiny muted">${need>0?T(`Лига «${leagueName(HEROES[nextHero].league)}», ещё ${need} рейтинга`,`Ліга «${leagueName(HEROES[nextHero].league)}», ще ${need} рейтингу`,`${leagueName(HEROES[nextHero].league)} league, ${need} more rating`):T('Уже открыт','Уже відкрито','Unlocked')}</span></div></div>`:''}`;
}
export function itemCard(p,actions=''){
 return `<div class="card">
 <div class="row"><span class="tile-ic">${icon('flask',26,p.hybrid>=0?C:G)}</span>
 <div class="grow"><b class="${p.hybrid>=0?'cyan':''}">${partName(p)}</b>
 <div class="tiny muted">${T(...PARTS[p.type].d)}</div></div></div>
 ${p.hybrid>=0?`<p class="tiny cyan mt-2">${T('Двойной эффект','Подвійний ефект','Dual effect')}${inPlay(p.hybrid)?': '+short(p.hybrid):''}, ${T('цена','ціна','price')} ×2,5</p>`:''}
 <div class="between small my-2"><span class="muted">${T('Хватит на','Вистачить на','Uses:')} ${p.q} ${T('раз','разів','')}</span>
 <span>${icon('gold',16,Y)} ${fmt(partPrice(p))}</span></div>
 ${actions}</div>`;
}
/* ---------- рынок ---------- */
export function shopView(){
 const goods=[
 ['energy',T('Энергетик','Енергетик','Energy drink'),T('+5 боёв. Каждый следующий за день дороже','+5 боїв. Кожен наступний за день дорожчий','+5 fights. Each next one today costs more'),energyPrice(),'#ff9a2e'],
 ['dna',T('Стабилизатор ДНК','Стабілізатор ДНК','DNA stabilizer'),T('+15% к следующей попытке взять ген','+15% до наступної спроби взяти ген','+15% to the next gene attempt'),450,G],
 ['flask',T('Ремнабор','Ремкомплект','Repair kit'),T('Сыворотка сработает ещё 2 раза','Сироватка спрацює ще 2 рази','A serum works 2 more times'),220,C]
 ];
 return `${goods.map(([ic,n,d,price,color],i)=>`
 <div class="card"><div class="row">
 <span class="tile-ic">${icon(ic,26,color)}</span>
 <div class="grow"><b>${n}</b><p class="tiny muted">${d}</p></div>
 ${btn(`${icon('gold',17,Y)} ${fmt(price)}`,'buy',i,'cyanbtn')}</div></div>`).join('')}
 <p class="note mt-3" style="padding:0 4px">${T(`Энергия сама восстанавливается: +1 каждые 15 минут, до ${ENERGY_CAP}.`,`Енергія сама відновлюється: +1 кожні 15 хвилин, до ${ENERGY_CAP}.`,`Energy refills by itself: +1 every 15 minutes, up to ${ENERGY_CAP}.`)}</p>`;
}
export function timerText(end){
 const s=Math.max(0,Math.ceil((end-Date.now())/1000));
 return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
}
export function auctionView(){
 return `
 <div class="between mb-3"><p class="note grow">${T('Пока здесь торгуют только персонажи игры, не живые люди.','Поки тут торгують лише персонажі гри, не живі люди.','For now only game characters trade here, not real people.')}</p>
 ${btn(T('Продать','Продати','Sell'),'list','','cyanbtn')}</div>
 ${S.messages.length?`<div class="card mb-3 small">${S.messages.slice(-4).map(esc).join('<br>')}</div>`:''}
 ${S.lots.map(l=>{
 const cur=icon(l.currency==='gold'?'gold':'gem',16,l.currency==='gold'?Y:C);
 return itemCard(l.item,`
 <div class="between small mb-3">
 <span class="muted">${l.own?T('Твой лот','Твій лот','Your lot'):esc(l.seller)}</span>
 <b data-timer="${l.end}">${timerText(l.end)}</b></div>
 ${l.own?`<div class="between small"><span>${T('Ставка','Ставка','Bid')} ${cur} ${fmt(l.bid)}</span><span class="badge">${l.hasBid?T('Есть ставка','Є ставка','Bid received'):T('Ждём покупателя','Чекаємо покупця','Waiting')}</span></div>`:
 `<div class="row">
 ${btn(l.mine?T('Твоя ставка первая','Твоя ставка перша','You lead'):`${T('Ставка','Ставка','Bid')} ${cur} ${fmt(l.bid)}`,'bid',l.id,'grow ghost',l.mine)}
 ${btn(`${T('Сразу','Одразу','Buy now')} ${cur} ${fmt(l.buy)}`,'buyout',l.id,'grow cyanbtn')}</div>`}`);
 }).join('')}`;
}
export function marketView(){
 return `<div class="section-title"><h2>${T('Рынок','Ринок','Market')}</h2></div>
 ${segment([T('Магазин','Магазин','Shop'),T('Аукцион','Аукціон','Auction')],marketTab,'marketTab')}
 <div class="mt-3">${marketTab?auctionView():shopView()}</div>`;
}
/* ---------- лиги: семь мест, по которым идёт игрок ---------- */
export function leaguesView(){
 const now=league(),m=S.mmr[0];
 return (LAB?`<p class="note" style="padding:0 4px 8px">${T('Песочница: нажми на лигу, и следующий бой пойдёт на её поле.','Пісочниця: натисни на лігу, і наступний бій піде на її полі.','Sandbox: tap a league and the next fight goes to its field.')}</p>`:'')+[...LEAGUES.keys()].map(l=>{
  const L=LEAGUES[l],here=l===now,open=l<=now,hero=PLAY.filter(i=>l&&HEROES[i].league===l);
  return `<div class="card lg ${here?'here':open?'':'far'}"${LAB?` role="button" data-a="labLeague" data-v="${l}"`:''}>
  <img src="img/places/${l}.webp" alt="" width="96" height="72" loading="lazy">
  <div class="grow"><div class="between"><b class="lg-n" style="color:${LEAGUE_COLORS[l]}">${leagueName(l)}</b><span class="tiny muted">${here?T('ты здесь','ти тут','you are here'):T(`с ${fmt(L.mmr)}`,`від ${fmt(L.mmr)}`,`from ${fmt(L.mmr)}`)}</span></div>
  <span class="tiny block">${placeName(l)}: ${riskName(l)}</span>
  ${hero.length?`<span class="tiny block">${T('Новый зверь','Новий звір','New animal')}: ${hero.map(short).join(', ')}</span>`:''}
  ${here?`<div class="bar mt-2"><i style="width:${leagueK()}%;background:${LEAGUE_COLORS[l]}"></i></div><span class="tiny muted">${l<LEAGUES.length-1?T(`Рейтинг ${fmt(m)}, до следующей лиги ${fmt(LEAGUES[l+1].mmr-m)}`,`Рейтинг ${fmt(m)}, до наступної ліги ${fmt(LEAGUES[l+1].mmr-m)}`,`Rating ${fmt(m)}, ${fmt(LEAGUES[l+1].mmr-m)} to the next league`):T(`Рейтинг ${fmt(m)}`,`Рейтинг ${fmt(m)}`,`Rating ${fmt(m)}`)}</span>`
   :`<span class="tiny muted block">${T('за победу','за перемогу','per win')} ${icon('gold',14,Y)} ${L.gold} ${icon('dna',14,G)} ${L.dna}, ${T('добыча','здобич','loot')} ${Math.round(LOOT_CHANCE[l]*100)}%</span>`}</div></div>`}).join('')
  +(DEBUG?`<div class="mt-3">${btn('TEST · +150 MMR','testMmr','','cyanbtn full')}</div>`:'');
}
export function ratingsView(){
 const rows=BOT_NAMES.map((n,i)=>({name:n,value:Math.max(12,3480-i*290)}));
 rows.push({name:username,value:S.mmr[0],me:true});
 rows.sort((a,b)=>b.value-a.value);
 return `<p class="note mb-3" style="padding:0 4px">${T('Кроме тебя, здесь пока бойцы, которых придумала игра. Живые соперники появятся, когда у игры будет сервер.','Крім тебе, тут поки бійці, яких вигадала гра. Живі суперники зʼявляться, коли у гри буде сервер.','Apart from you, these fighters are made up by the game for now. Real rivals will come once the game has a server.')}</p>
 <div class="card"><table><thead><tr><th></th><th>${T('Боец','Боєць','Fighter')}</th><th>${T('Лига','Ліга','League')}</th><th>${T('Рейтинг','Рейтинг','Rating')}</th></tr></thead>
 <tbody>${rows.map((r,i)=>`<tr class="${r.me?'me':''}"><td>${i+1}</td><td>${esc(r.name)}</td>
 <td style="color:${LEAGUE_COLORS[league(r.value)]}">${leagueName(league(r.value))}</td><td><b>${fmt(r.value)}</b></td></tr>`).join('')}</tbody></table></div>`;
}
/* ---------- задания дня: победи этих зверей ---------- */
export function tasksView(){
 return `${S.contracts.map((b,i)=>{const done=b.done>=b.need;return `<div class="card"><div class="row">
 <canvas data-hero="${b.hero}" data-plain="1" style="width:62px;height:62px;border-radius:15px;background:#3a5558;flex:none"></canvas>
 <div class="grow"><b>${T(`Победи: ${short(b.hero)}`,`Переможи: ${short(b.hero)}`,`Beat: ${short(b.hero)}`)}</b>
 <div class="between tiny my-2"><span>${Math.min(b.done,b.need)} ${T('из','з','of')} ${b.need}</span><b>${icon('gem',16,C)} ${b.reward}</b></div>
 ${done?'':statBar(b.done/b.need*100)}</div></div>
 ${done?`<div class="mt-3">${btn(b.claimed?T('Получено','Отримано','Claimed'):T('Забрать','Забрати','Claim'),'bounty',i,'greenbtn full',b.claimed)}</div>`:''}</div>`}).join('')}
 <p class="note mt-3" style="padding:0 4px">${T('Эти звери выходят на арену чаще других. Новые задания в полночь.','Ці звірі виходять на арену частіше за інших. Нові завдання опівночі.','These animals show up more often. New tasks at midnight.')}</p>`;
}
export function tasksModal(){modal(T('Задания дня','Завдання дня','Daily tasks'),tasksView())}
export function rankView(){
 return `<div class="section-title"><h2>${T('Лиги','Ліги','Leagues')}</h2><span class="badge">${icon('trophy',15,Y)} ${fmt(S.mmr[0])}</span></div>
 ${segment([T('Путь','Шлях','Road'),T('Таблица','Таблиця','Table')],rankTab,'rankTab')}
 <div class="mt-3">${(rankTab?ratingsView:leaguesView)()}</div>`;
}
/* ---------- звёзды ---------- */
export function ascendView(i){
 const star=S.ascend[i]||0,max=3,cost=ASCEND_COST[star],dna=ASCEND_DNA[star];
 return `<div class="card text-center">
  <div>${[0,1,2].map(k=>icon('star',44,k<star?Y:'#35504f')).join(' ')}</div>
  <p class="small mt-3">${T('Каждая звезда: здоровье и урон +18%, броня, уклонение и крит +2, скорость +3%.','Кожна зірка: здоровʼя й шкода +18%, броня, ухилення й крит +2, швидкість +3%.','Each star: health and damage +18%, armor, evasion and crit +2, speed +3%.')}</p></div>
  <div class="mt-3">${star<max?btn(`${T('Зажечь звезду','Запалити зірку','Light a star')} ${costLine(cost,dna)}`,'ascendDo',i,'greenbtn full')
  :`<p class="small muted text-center">${T('Все три звезды горят','Усі три зірки горять','All three stars are lit')}</p>`}</div>`;
}
/* ---------- окрас ---------- */
export function skinsView(i){
 const cur=S.skin[i]||0,dot=['#c9b38a','#e08a55','#8fb552'];
 return `<p class="note mb-3">${T('Меняется только вид, сила остаётся прежней.','Змінюється лише вигляд, сила лишається тією самою.','Only the looks change, the strength stays the same.')}</p>
  ${SKIN_NAMES.map((n,k)=>`
  <div class="card row"><span class="tile-ic" style="background:${dot[k]}"></span>
   <div class="grow"><b>${T(...n)}</b><div class="tiny muted">${k===0?T('Обычный','Звичайний','Regular'):k===1?T('Тёплый оттенок','Теплий відтінок','Warm tone'):T('Болотный оттенок','Болотний відтінок','Swamp tone')}</div></div>
   ${k===cur?`<span class="badge">${icon('check',14,G)} ${T('Надет','Вдягнено','On')}</span>`
    :(skinOwned(i,k)?btn(T('Надеть','Вдягти','Wear'),'skinSet',i+':'+k,'cyanbtn'):btn(`${icon('gem',16)} ${SKIN_PRICE}`,'skinBuy',i+':'+k,'cyanbtn'))}
  </div>`).join('')}`;
}
/* ---------- руны ---------- */
export function runesView(){
 const owned=RUNES.filter(r=>S.runeOwned.includes(r.id)),on=runeSets(),donorOf=id=>SYNERGIES.find(s=>s.donor===RUNE_BY_ID[id].donor);
 /* руна зверя, которого сейчас нет в игре, остаётся руной: значок вместо портрета и без второй силы */
 const face=r=>inPlay(r.donor)?`<canvas data-hero="${r.donor}"></canvas>`:icon('bolt',26,r.color);
 return `<p class="note mb-3">${T('Руна зверя даёт вторую силу, если дерёшься этим зверем или носишь его ген.','Руна звіра дає другу силу, якщо бʼєшся цим звіром або носиш його ген.','A rune gives a second power when you fight as that animal or wear its gene.')}</p>
  <div class="grid-4">${S.runes.map((id,k)=>`
   <button class="rune-slot ${id?'on':''}" data-a="runeSlot" data-v="${k}" ${id?`aria-label="${T('Снять','Зняти','Take off')}: ${T(...RUNE_BY_ID[id].n)}"`:''}>
    <span class="rune-ic">${id?face(RUNE_BY_ID[id]):icon('plus',18,'#7f9690')}</span>
    <b>${id?T(...RUNE_BY_ID[id].n):T('Пусто','Порожньо','Empty')}</b></button>`).join('')}</div>
  <div class="mt-3">${RUNES.map(r=>{
   const has=owned.includes(r),worn=S.runes.includes(r.id),syn=donorOf(r.id),lit=on.includes(syn);
   return `<div class="card"><div class="row"><span class="tile-ic">${face(r)}</span>
     <div class="grow"><b>${T(...r.n)}</b><div class="tiny">${T(...r.d)}</div></div>
     ${has?btn(worn?T('Снять','Зняти','Take off'):T('Надеть','Вдягти','Wear'),'runeToggle',r.id,worn?'ghost':'cyanbtn'):btn(`${icon('gold',16)} ${fmt(r.price)}`,'runeBuy',r.id,'cyanbtn')}</div>
     ${inPlay(r.donor)?`<p class="tiny mt-2 ${lit?'green':'muted'}">${lit?icon('check',14,G)+' ':''}${T('Вторая сила','Друга сила','Second power')} (${short(r.donor)}): ${T(...syn.d)}</p>`:''}</div>`;
  }).join('')}</div>`;
}
export function profileView(){
 const l=league(),total=S.wins+S.losses;
 return `
 <div class="section-title"><h2>${T('Профиль','Профіль','Profile')}</h2>${btn(`${icon('left',16)} ${T('Домой','Додому','Home')}`,'page',0,'ghost')}</div>
 <div class="card">
 <div class="row">
 <span class="avatar" style="width:62px;height:62px;--league:${LEAGUE_COLORS[l]}">
 ${/^https:\/\//.test(user.photo_url||'')?`<img src="${esc(user.photo_url)}" alt="">`:icon('user',34,'#c3d1cb')}</span>
 <div class="grow"><h3 class="text-lg ellipsis">${esc(username)}</h3>
 <div class="tiny muted">${leagueName(l)}, ${T('рейтинг','рейтинг','rating')} ${fmt(S.mmr[0])}</div>
 <div class="tiny muted">ID ${esc(uid)}</div></div>
 ${btn(icon('copy',19),'copy','','ghost')}</div>
 <div class="divider"></div>
 <div class="stats">
 <div class="stat"><span>${T('Бои','Бої','Fights')}</span><b>${total}</b></div>
 <div class="stat"><span>${T('Победы','Перемоги','Wins')}</span><b>${S.wins}</b></div>
 <div class="stat"><span>${T('Доля побед','Частка перемог','Win rate')}</span><b>${total?Math.round(S.wins/total*100):0}%</b></div>
 </div></div>
 <div class="card">
 <h3 class="text-lg mb-3">${T('Настройки','Налаштування','Settings')}</h3>
 <select id="language" aria-label="${T('Язык','Мова','Language')}">
 <option value="ru" ${S.lang==='ru'?'selected':''}>Русский</option>
 <option value="uk" ${S.lang==='uk'?'selected':''}>Українська</option>
 <option value="en" ${S.lang==='en'?'selected':''}>English</option>
 </select>
 ${[['sound',T('Звук','Звук','Sound')],['music',T('Музыка','Музика','Music')],['vibration',T('Вибрация','Вібрація','Vibration')]].map(([key,n])=>`
 <div class="between mt-4"><span>${n}</span>
 <button class="toggle ${S[key]?'on':''}" role="switch" aria-checked="${S[key]}" aria-label="${n}"
 data-a="toggle" data-v="${key}"><i></i></button></div>`).join('')}
 ${use3D()||/[?&]fight=/.test(location.search)?`<div class="mt-4"><span>${T('Вид боя','Вид бою','Fight view')}</span><div class="mt-2">${segment([T('Объёмный 3D','Обʼємний 3D','Full 3D'),T('Прежний сбоку','Попередній збоку','Side view')],S.fight3d?0:1,'fightView')}</div></div>
 <div class="mt-4"><span>${T('Качество картинки','Якість картинки','Picture quality')}</span><div class="mt-2">${segment([T('Авто','Авто','Auto'),T('Высокое','Висока','High'),T('Среднее','Середня','Medium'),T('Эконом','Економ','Light')],Math.max(0,GFX.indexOf(S.gfx)),'gfx')}</div>
 <div class="note mt-2">${gfxNote()}</div></div>`:''}
 ${shape.phone()||shape.mode==='tall'?`<div class="mt-4"><span>${T('Как держать телефон','Як тримати телефон','How to hold the phone')}</span><div class="mt-2">${segment([T('Лёжа, 16:9','Лежачи, 16:9','Sideways, 16:9'),T('Стоя','Стоячи','Upright')],shape.mode==='tall'?1:0,'screen')}</div></div>`:canFull()?`<div class="between mt-4"><span>${T('Игра на весь экран','Гра на весь екран','Full screen')}</span>${btn(T('Развернуть','Розгорнути','Expand'),'fullscreen','','ghost')}</div>`:''}
 <div class="between mt-4"><span>${T('Если зверь плоский','Якщо звір плаский','If the animal looks flat')}</span>${btn(T('Проверить 3D','Перевірити 3D','Check 3D'),'check3d','','ghost')}</div>
 </div>
 <div class="card between">
  <div class="grow"><b>${T('Резервная копия','Резервна копія','Backup')}</b>
  <div class="note">${T('Код, который переносит прогресс на другой телефон.','Код, який переносить прогрес на інший телефон.','A code that moves your progress to another phone.')}</div></div>
  ${btn(T('Открыть','Відкрити','Open'),'export','','cyanbtn')}
 </div>
 <div class="card">
 <div class="between"><b>${T('Премиум, пробный','Преміум, пробний','Premium, trial')}</b><button class="toggle ${S.premium?'on':''}" role="switch" aria-checked="${S.premium}" aria-label="${T('Премиум','Преміум','Premium')}" data-a="premium"><i></i></button></div>
 <p class="note mt-2">${T('Без рекламы и со вторым слотом сыворотки. Пока бесплатно: настоящей оплаты в игре нет.','Без реклами й із другим слотом сироватки. Поки безкоштовно: справжньої оплати у грі немає.','No ads and a second serum slot. Free for now: the game has no real payments.')}</p>
 </div>
 <div class="tiny muted text-center mt-5">GENESIS: Bio Arena, ${T('версия','версія','version')} ${VERSION}</div>`;
}
export function activeInputId(){
 const el=document.activeElement;
 if(el&&/^(SELECT|INPUT|TEXTAREA)$/.test(el.tagName)&&el.id)return el.id;
 return null;
}
const VIEWS=[homeView,evolutionView,marketView,rankView,profileView];
export function render(resetScroll=false){
 if(battle)return;
 const scroll=resetScroll?0:$('main').scrollTop,focusId=activeInputId();
 document.body.dataset.page=page;document.body.dataset.tab=page===1?evoTab:page===2?marketTab:page===3?rankTab:0;
 header();footer();
 $('main').innerHTML=VIEWS[page]();
 $('main').scrollTop=scroll;
 if(focusId){
  const again=$(focusId);
  if(again){try{again.focus({preventScroll:true})}catch{}}
 }
 mountArt();
 updateHeader();
 document.documentElement.lang=S.lang;
}
export function updateView(){
 /* in-place refresh: no header rebuild, keeps scroll & focus */
 if(battle)return;
 const prevInput=activeInputId();
 const values={};
 document.querySelectorAll('#main select,#main input,#main textarea').forEach(el=>{if(el.id)values[el.id]=el.value});
 const donors=document.querySelector('.gen-donors')?.scrollLeft||0;
 document.body.dataset.tab=page===1?evoTab:page===2?marketTab:page===3?rankTab:0;
 footer();
 $('main').innerHTML=VIEWS[page]();
 if(donors){const row=document.querySelector('.gen-donors');if(row)row.scrollLeft=donors}
 document.querySelectorAll('#main select,#main input,#main textarea').forEach(el=>{
  if(el.id&&values[el.id]!==undefined&&values[el.id]!==''){try{el.value=values[el.id]}catch{}}
 });
 if(prevInput){const again=$(prevInput);if(again){try{again.focus({preventScroll:true})}catch{}}}
 mountArt();
 updateHeader();
}
export function commit(reset=false){save();render(reset)}
export function exportModal(){
 const code=JSON.stringify(S);
 modal(T('Резервная копия','Резервна копія','Backup'),`
 <p class="note mb-3">${T('Скопируй код и сохрани в заметках. На другом телефоне вставь его сюда же.',
 'Скопіюй код і збережи в нотатках. На іншому телефоні встав його сюди ж.',
 'Copy this code and keep it safe. Paste it on another device.')}</p>
 <textarea id="exportCode" rows="6" readonly>${esc(code)}</textarea>
 <div class="mt-3">${btn(T('Скопировать','Скопіювати','Copy'),'copyExport','','greenbtn full')}</div>
 <div class="mt-2">${btn(T('У меня есть код','У мене є код','I have a code'),'importTab','','cyanbtn full')}</div>`);
}
export function importModal(){
 const old=prevSave();                /* то, что было до переноса кодом или до копии с другого устройства */
 modal(T('Вставить код','Вставити код','Paste the code'),`
 <p class="note mb-3">${T('Вставь код с другого телефона. Он заменит прогресс на этом.',
 'Встав код з іншого телефону. Він замінить прогрес на цьому.',
 'Paste the code from your other phone. It replaces the progress on this one.')}</p>
 <textarea id="importCode" rows="6" placeholder='{"gold":...}'></textarea>
 <div class="mt-3">${btn(T('Заменить прогресс','Замінити прогрес','Replace progress'),'importConfirm','','redbtn full')}</div>
 ${old?`<div class="mt-2">${btn(`${T(`Вернуть прежний прогресс, боёв: ${old.wins+old.losses}`,`Повернути попередній прогрес, боїв: ${old.wins+old.losses}`,`Restore previous progress, fights: ${old.wins+old.losses}`)}`,'restorePrev','','ghost full')}</div>`:''}`);
}
