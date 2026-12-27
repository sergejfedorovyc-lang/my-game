import { mountArt } from '../art/capsule.js';
import { seeded } from '../art/primitives.js';
import { T } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { S, prevSave, save } from '../core/save.js';
import { uid, user, username } from '../core/telegram.js';
import { $, esc, fmt, DEBUG } from '../core/utils.js';
import { C, G, R, Y } from '../data/colors.js';
import { HEROES, LEAGUE_COLORS, nameOf, passive, short } from '../data/heroes.js';
import { ASCEND_COST, ASCEND_DNA, DNA_COST, NATIVE_COST, PARTS } from '../data/parts.js';
import { RUNES, RUNE_BY_ID, SKIN_NAMES, SKIN_PRICE, SYNERGIES } from '../data/runes.js';
import { BOT_NAMES } from '../game/progress.js';
import { LEAGUES, available, energyPrice, getItem, hasSlot, league, leagueName, partName, partPrice, skinOwned } from '../game/rules.js';
import { evoCount, evoName, evoUlt, hasTree, heroStats, pathOf } from '../game/evo.js';
import { btn, modal, segment, statBar } from './dom.js';
import { gearList } from '../render3d/gear.js';
import { footer, header, updateHeader } from './header.js';
import { battle, evoTab, marketTab, metaLeague, page, rankTab } from './state.js';
import { treeView } from './tree.js';
import { genomeTab } from './genome.js';
import { active, allBits, hybridName, kinship, runeSets } from '../game/genome.js';
import { LOOT_CHANCE } from '../data/genes.js';
import { use3D } from '../render3d/scenes.js';
import { GFX, gfxNow } from '../render3d/quality.js';
/* строка под выбором качества: что сейчас на экране */
function gfxNote(){
 const q=gfxNow(),n=[T('высокое','висока','high'),T('среднее','середня','medium'),T('экономное','економна','light')];
 return T('Сейчас: капсула ','Зараз: капсула ','Now: capsule ')+n[q.home]+T(', бой ',', бій ',', fight ')+n[q.fight]+'. '+(GFX.indexOf(S.gfx)<1
  ?T('Игра сама снижает чёткость, если телефон не успевает, и возвращает её, когда может.','Гра сама знижує чіткість, якщо телефон не встигає, і повертає її, коли може.','The game lowers sharpness when the phone cannot keep up and brings it back when it can.')
  :T('Уровень закреплён. Если картинка дёргается, выбери «Авто».','Рівень закріплено. Якщо картинка смикається, вибери «Авто».','The level is fixed. If the picture stutters, pick Auto.'));
}

export function heroRoster(){
 return `<div class="roster" id="roster">
 ${HEROES.map((h,i)=>`
 <button class="portrait ${S.selected===i?'selected':''} ${available(i)?'':'locked'}"
 data-a="selectHero" data-v="${i}">
 <canvas data-hero="${i}"></canvas>
 ${available(i)?'':`<span class="lock">${icon('lock',20)}</span>`}
 <span class="pname">${short(i)}</span>
 <span class="tiny ${available(i)?'green':'muted'}">${available(i)?'LV.'+S.native[i]:leagueName(h.league)}</span>
 </button>`).join('')}</div>`;
}
export function stats(i,preview=false){
 const lv=S.native[i];
 const h=heroStats(i,lv);
 const next=(preview&&lv<5)?heroStats(i,lv+1):null;
 const fmtV=(k,v,color,key)=>{
  const up=next&&key?`<span class="up">+${key(next)}</span>`:'';
  return `<div class="stat"><span>${k}</span><b style="color:${color}">${v}</b>${up}</div>`;
 };
 return `<div class="stats">
 ${fmtV('HP',h.hp,G,x=>fmt(x.hp-h.hp))}
 ${fmtV('ATK',h.atk,R,x=>fmt(x.atk-h.atk))}
 ${fmtV('ARM',h.arm.toFixed(1)+'%',C,x=>(x.arm-h.arm).toFixed(1))}
 ${fmtV('SPD',+h.spd.toFixed(2),Y,x=>(x.spd-h.spd).toFixed(2))}
 ${fmtV('EVA',+h.eva.toFixed(1)+'%','#ffc95a',x=>fmt(x.eva-h.eva))}
 ${fmtV('CRIT',+h.crit.toFixed(1)+'%','#ff7852',x=>fmt(x.crit-h.crit))}
 </div>`;
}
export function mutationSlots(){
 return `<div class="slots">${[0,1].map(i=>{
 const p=getItem(S.slots[i]);
 const open=hasSlot(i);
 return `<button class="slot ${p&&open?'filled':''}" data-a="slot" data-v="${i}">
 ${icon(!open?'lock':p?'flask':'plus',22,p&&open?G:'#8194a1')}
 <span class="grow">${!open?
 `${T('Второй слот','Другий слот','Second slot')}<br><span class="cyan">20 ${icon('gem',12)}</span>`:
 p?`${partName(p)}<br><b class="green">${p.q} ${T('зар.','зар.','uses')}</b>`:
 `${T('Сыворотка','Сироватка','Serum')} ${i+1}<br><span class="muted tiny">${T('Выбрать','Вибрати','Choose')}</span>`}
 </span></button>`;
 }).join('')}</div>`;
}
export function capsuleView(){
 const i=S.selected,on=active(i),kin=Object.entries(kinship(i)).sort((a,b)=>b[1]-a[1])[0],tree=hasTree(i)?pathOf(i):null,ult=evoUlt(i);
 return `
 <div class="hero-wrap">
 <div class="fx-layer"></div>
 <div id="stage">
 <canvas id="capsuleCanvas"></canvas>
 <div class="stage-hud">
 <span class="badge green" style="background:#07140fbb"><i class="live"></i> CRYO / ${String(i+1).padStart(2,'0')}</span>
 <span class="badge" style="background:#07140fbb;color:${tree?tree.color:on.length?C:G}">${tree?T(...tree.role):on.length?'HYBRID':'STABLE'}</span>
 </div>
 <div class="stage-bottom">
 <div><div class="label green">LV.${S.native[i]}</div>
 <h1 class="hero-name">${evoName(i)||hybridName(i)||nameOf(i)}</h1></div>
 <div class="badge" style="background:#07140fdd;color:${HEROES[i].color}">
 ${icon(on.length?'dna':'claw',16)}
 ${on.length?T('Гены','Гени','Genes')+' '+on.length+'/8':'BIO-X'}
 </div></div></div>
 ${heroRoster()}
 <div class="card">
 ${stats(i,true)}
 <div class="small muted mt-3">${passive(i)}</div>
 ${ult?`<div class="small gold mt-2">${icon('bolt',16)} ${T(...ult.n)}: ${T(...ult.d)}</div>`:''}
 ${hasTree(i)?`<button class="evo-open mt-3" data-a="evoOpen">${icon('dna',18,G)}<span class="grow">${evoCount(i)?T(`Древо эволюции: мутаций ${evoCount(i)}`,`Древо еволюції: мутацій ${evoCount(i)}`,`Evolution tree: ${evoCount(i)} mutations`):T('Выбери, кем стать: три направления','Обери, ким стати: три напрямки','Choose what to become: three directions')}</span>${icon('arrow',16)}</button>`:''}
 <button class="evo-open gen-open mt-2" data-a="evoTab" data-v="1">${icon('claw',18,C)}<span class="grow">${on.length?T(`Геном: чужих генов ${on.length} из 8`,`Геном: чужих генів ${on.length} з 8`,`Genome: ${on.length} of 8 foreign genes`):allBits()?T(`Геном: частей зверей ${allBits()}, попробуй забрать ДНК`,`Геном: частин звірів ${allBits()}, спробуй забрати ДНК`,`Genome: ${allBits()} animal parts, try to take the DNA`):T('Геном: побеждай зверей и забирай их ДНК','Геном: перемагай звірів і забирай їхню ДНК','Genome: beat animals and take their DNA')}</span>${icon('arrow',16)}</button>
 ${kin?`<div class="small cyan mt-2">${icon('dna',16)} ${short(+kin[0])} ${Math.round(kin[1]*100)}% · ${passive(+kin[0])}</div>`:''}
 </div>
 <div class="section-title mt-4">
 <span class="label">${T('Сыворотки для боя','Сироватки для бою','Battle serums')}</span>
 </div>
 <div class="meta-grid">
  <button class="btn ghost" data-a="ascend" data-v="${i}">${icon('star',13,Y)} ${T('Звёзды','Зірки','Stars')} ${S.ascend[i]}/3</button>
  <button class="btn ghost" data-a="skins" data-v="${i}">${icon('dna',13,C)} ${T('Скины','Скіни','Skins')}</button>
  <button class="btn ghost" data-a="runes">${icon('capsule',13,G)} ${T('Руны','Руни','Runes')}</button>
 </div>
 <div class="chest-links">
  <button class="tiny green inv-link" data-a="inventory">${T('Сыворотки','Сироватки','Serums')} (${S.inventory.length}) ›</button>
  <button class="tiny inv-link" style="color:${S.chest.queue.length?Y:'#8fa2b1'}" data-a="chest">${icon('chest',14,S.chest.queue.length?Y:'#8fa2b1')} ${T('Сундук','Скриня','Chest')} · ${S.chest.queue.length}/${S.chest.cap} ›</button>
 </div>
 ${mutationSlots()}
 <div class="cta-bar">
 <button class="fight-btn" data-a="fight">
 ${icon('sword',25)}${T('В БОЙ','У БІЙ','FIGHT')}
 <span style="font:600 13px Roboto Condensed;letter-spacing:0">−1 ${icon('energy',15)}</span>
 </button>
 <div class="between tiny muted" style="margin-top:8px">
 <span>${T('Победа','Перемога','Victory')}: +30 MMR</span>
 <span>${T('Шанс добычи','Шанс здобичі','Loot chance')}: ${Math.round(LOOT_CHANCE[league()]*100)}%</span></div>
 </div>
 </div>`;
}
export function evolutionView(){
 return `
 <div class="section-title"><h2>${T('Эволюция','Еволюція','Evolution')}</h2>
 <span class="badge green">GENE LAB / 02</span></div>
 ${segment([T('Мутации','Мутації','Mutations'),T('Геном','Геном','Genome'),T('Уровень','Рівень','Level')],evoTab,'evoTab')}
 <div class="mt-3">${heroRoster()}</div>
 ${evoTab===2?levelView():evoTab?genomeTab():treeView(S.selected)}`;
}
export function levelView(){
 const i=S.selected,lv=S.native[i];
 const nextHero=HEROES.findIndex((h,j)=>!available(j)&&j!==i);
 const curL=league();
 const needMmr=nextHero<0?0:LEAGUES[HEROES[nextHero].league].mmr-S.mmr[0];
 return `
 ${nextHero>=0?`<div class="card next-unlock" style="margin-top:10px">
  <div class="row">
   <div style="width:58px;flex:0 0 58px"><canvas data-hero="${nextHero}" style="width:58px;height:55px"></canvas></div>
   <div class="grow">
    <span class="label">${T('Следующая цель','Наступна ціль','Next unlock')}</span>
    <b class="block">${nameOf(nextHero)}</b>
    <span class="tiny muted">${leagueName(HEROES[nextHero].league)} · ${needMmr>0?('+' + needMmr + ' MMR'):T('Открыто','Відкрито','Unlocked')} · ${icon('gold',12,Y)} ${fmt(HEROES[nextHero].cost)}</span>
   </div>
  </div>
 </div>`:''}
 <div class="card">
 <div class="between"><h3 class="text-lg">${nameOf(i)}</h3><span class="badge green">LV.${lv}/5</span></div>
 <p class="small muted mt-2">${passive(i)}</p>
 <div class="row my-3">${Array.from({length:5},(_,j)=>`<div class="node ${j<lv?'on':''}">${j+1}</div>`).join('')}</div>
 <div class="gear-box">
  <div class="gear-view"><canvas id="gearPreview" data-id="${i}" data-lvl="${Math.min(5,lv+1)}"></canvas>
   <span class="gear-cap">${lv>=5?T('Полная экипировка','Повне спорядження','Full gear'):T(`Так будет на LV.${lv+1}`,`Так буде на LV.${lv+1}`,`At LV.${lv+1}`)}</span></div>
  <div class="gear-list">${gearList(i).map(g=>`<div class="gear-row ${g.lvl<=lv?'on':g.lvl===lv+1?'next':''}"><b>LV.${g.lvl}</b><span>${T(...g.name)}</span>${g.lvl<=lv?icon('check',13,G):icon('lock',12,'#6b7785')}</div>`).join('')}</div>
 </div>
 ${stats(i,true)}
 <p class="small green mt-3">${T('Уровень растёт всегда, без риска','Рівень зростає завжди, без ризику','Levels always succeed')}</p>
 ${btn(lv>=5?'MAX LEVEL':`${T('Улучшить','Покращити','Upgrade')} ${icon('gold',15)} ${NATIVE_COST[lv]} ${icon('dna',15)} ${DNA_COST[lv]}`,'native','','greenbtn full',lv>=5)}
 </div>`;
}
export function itemCard(p,actions='',highlight=false){
 return `<div class="card${highlight?' loot':''}">
 <div class="row">
 <div style="padding:10px;background:#0c1820;border-radius:9px;color:${p.hybrid>=0?C:G}">
 ${icon('flask',24)}</div>
 <div class="grow">
 <b class="${p.hybrid>=0?'cyan':''}">${partName(p)}</b>
 <div class="tiny muted">${T(...PARTS[p.type].d)}</div>
 </div></div>
 ${p.hybrid>=0?`<p class="tiny cyan mt-2">${T('Двойной эффект','Подвійний ефект','Dual effect')} · ${short(p.hybrid)} · ×2.5</p>`:''}
 <div class="between small my-2"><span class="green">${p.q} ${T('зарядов','зарядів','charges')}</span>
 <span class="gold">${icon('gold',14)} ${partPrice(p)}</span></div>
 ${actions}</div>`;
}
export function shopView(){
 const goods=[
 ['energy',T('Энергетик','Енергетик','Energy drink'),T('+5 энергии. Каждая следующая за день дороже','+5 енергії. Кожна наступна за день дорожча','+5 energy. Each next one today costs more'),energyPrice(),'#ffad37'],
 ['dna',T('Стабилизатор ДНК','Стабілізатор ДНК','DNA stabilizer'),T('+15% к следующей попытке взять ген','+15% до наступної спроби взяти ген','+15% to the next gene attempt'),450,C],
 ['flask',T('Ремнабор','Ремкомплект','Repair kit'),T('+2 заряда сыворотке','+2 заряди сироватці','+2 serum charges'),220,G]
 ];
 return `<div class="stack">
 ${goods.map(([ic,n,d,price,color],i)=>`
 <div class="card" style="margin:0">
 <div class="row">
 <span style="color:${color};background:#0a1119;padding:12px;border-radius:10px">${icon(ic,27)}</span>
 <div class="grow"><b>${n}</b><p class="small muted">${d}</p></div>
 ${btn(`${icon('gold',15,Y)} ${price}`,'buy',i,'ghost')}
 </div></div>`).join('')}
 </div>
 <div class="card mt-3 small muted">
 ${T('Энергия восстанавливается по 1 единице каждые 15 минут до 15. Купленная энергия может превышать лимит.',
 'Енергія відновлюється по 1 одиниці кожні 15 хвилин до 15. Куплена енергія може перевищувати ліміт.',
 'Energy regenerates by 1 every 15 minutes up to 15. Purchased energy can exceed the cap.')}
 </div>
`;
}
export function timerText(end){
 const s=Math.max(0,Math.ceil((end-Date.now())/1000));
 return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
}
export function auctionView(){
 return `
 <div class="between mb-3"><span class="badge green"><i class="live"></i> LIVE · DEMO</span>
 ${btn(`${icon('plus',16)} ${T('Продать','Продати','Sell')}`,'list','','greenbtn')}</div>
 ${S.messages.length?`<div class="card mb-3 small green">${S.messages.slice(-4).map(esc).join('<br>')}</div>`:''}
 ${S.lots.map(l=>{
 const cur=icon(l.currency==='gold'?'gold':'gem',15,l.currency==='gold'?Y:C);
 return itemCard(l.item,`
 <div class="between small mb-3">
 <span class="muted">${l.own?T('Ваш лот','Ваш лот','Your lot'):esc(l.seller)}</span>
 <b class="cyan" data-timer="${l.end}">${timerText(l.end)}</b></div>
 <div class="between mb-2 small"><span>${T('Ставка','Ставка','Bid')} ${cur} ${l.bid}</span>
 <span>${T('Выкуп','Викуп','Buyout')} ${cur} ${l.buy}</span></div>
 ${l.own?`<div class="badge">${l.hasBid?T('Есть ставка','Є ставка','Bid received'):T('Ожидание','Очікування','Waiting')}</div>`:
 `<div class="row">
 ${btn(l.mine?T('Ваша ставка','Ваша ставка','Leading'):T('Сделать ставку','Зробити ставку','Bid'),'bid',l.id,'grow',l.mine)}
 ${btn(T('Выкупить сразу','Викупити одразу','Buyout'),'buyout',l.id,'grow cyanbtn')}</div>`}`);
 }).join('')}`;
}
export function marketView(){
 return `<div class="section-title"><h2>${T('Рынок','Ринок','Market')}</h2>
 <span class="label">BIO EXCHANGE</span></div>
 ${segment([T('Лаборатория','Лабораторія','Laboratory'),T('Аукцион','Аукціон','Auction')],marketTab,'marketTab')}
 <div class="mt-3">${marketTab?auctionView():shopView()}</div>`;
}
export function ratingsView(){
 const rows=BOT_NAMES.map((n,i)=>({name:n,value:Math.max(12,3480-i*290)}));
 rows.push({name:username,value:S.mmr[0],me:true});
 rows.sort((a,b)=>b.value-a.value);
 return `
 <div class="card">
 <div class="between"><span class="display text-lg">${leagueName(league(S.mmr[0]))}</span>
 <b class="green">${S.mmr[0]} MMR</b></div>
 <div class="my-3">${statBar(
 league()>=LEAGUES.length-1?100:
 (S.mmr[0]-LEAGUES[league()].mmr)/(LEAGUES[league()+1].mmr-LEAGUES[league()].mmr)*100)}</div>
 ${DEBUG?btn('TEST · +150 MMR','testMmr','','cyanbtn full'):''}
 </div>
 <div class="card">
 <table><thead><tr><th>#</th><th>${T('Игрок','Гравець','Player')}</th><th>${T('Лига','Ліга','League')}</th><th>MMR</th></tr></thead>
 <tbody>${rows.map((r,i)=>`<tr class="${r.me?'green':''}">
 <td>${i+1}</td><td>${esc(r.name)}</td>
 <td style="color:${LEAGUE_COLORS[league(r.value)]}">${leagueName(league(r.value))}</td>
 <td><b>${r.value}</b></td></tr>`).join('')}</tbody></table></div>`;
}
export function metaView(){
 const rng=seeded(900+metaLeague);
 const picks=HEROES.map(()=>rng()+.55),total=picks.reduce((a,b)=>a+b,0);
 return `<select id="metaLeague">${LEAGUES.map((_,i)=>
 `<option value="${i}" ${i===metaLeague?'selected':''}>${leagueName(i)}</option>`).join('')}</select>
 <p class="tiny muted my-3">${T('Демонстрационная статистика','Демонстраційна статистика','Simulated statistics')}</p>
 ${HEROES.map((h,i)=>{
 const win=(44+rng()*13).toFixed(1),pr=(100*picks[i]/total).toFixed(1);
 const ban=(rng()*21).toFixed(1);
 const best=[3,5,0,1,2,3,5,4][i];
 return `<div class="card">
 <div class="between"><b>${nameOf(i)}</b><span class="cyan tiny">+ ${short(best)}</span></div>
 <div class="grid grid-cols-3 gap-3 my-3">
 <div><span class="tiny muted">WINRATE</span><b class="block green">${win}%</b></div>
 <div><span class="tiny muted">PICKRATE</span><b class="block cyan">${pr}%</b></div>
 <div><span class="tiny muted">BANRATE</span><b class="block red">${ban}%</b></div>
 </div>${statBar(Number(win),HEROES[i].color)}</div>`;
 }).join('')}`;
}
export function bountyView(){
 return `<div class="card mb-3 small muted">${T('Новые контракты в полночь','Нові контракти опівночі','New contracts at midnight')}</div>
 ${S.contracts.map((b,i)=>`<div class="card">
 <div class="row">
 <div style="width:75px"><canvas data-hero="${b.hero}" data-plain="1" style="width:75px;height:70px"></canvas></div>
 <div class="grow"><span class="label red">BOUNTY / 0${i+1}</span>
 <h3 class="text-lg">${nameOf(b.hero)}</h3>
 <div class="between small my-2"><span>${Math.min(b.done,b.need)} / ${b.need}</span>
 <span class="cyan">${icon('gem',15)} +${b.reward}</span></div>
 ${statBar(b.done/b.need*100)}</div></div>
 <div class="mt-3">${btn(b.claimed?T('Получено','Отримано','Claimed'):
 T('Забрать награду','Забрати нагороду','Claim reward'),'bounty',i,'greenbtn full',b.done<b.need||b.claimed)}</div>
 </div>`).join('')}`;
}
export function rankView(){
 return `<div class="section-title"><h2>${T('Рейтинг','Рейтинг','Rating')}</h2>
 <span class="badge muted">DEMO</span></div>
 ${segment([T('Лидеры','Лідери','Leaders'),T('Мета героев','Мета героїв','Hero meta'),T('Контракты','Контракти','Bounties')],rankTab,'rankTab')}
 <div class="mt-3">${[ratingsView,metaView,bountyView][rankTab]()}</div>`;
}
/* ---------- ascension (stars) ---------- */
export function ascendView(i){
 const star=S.ascend[i]||0;
 const max=3;
 const cost=star<max?ASCEND_COST[star]:0;
 const dna=star<max?ASCEND_DNA[star]:0;
 return `<div class="stack">
  <div class="card text-center" style="margin:0">
   <div class="display gold" style="font-size:34px;letter-spacing:6px">${'★'.repeat(star)}${'☆'.repeat(max-star)}</div>
   <p class="small muted mt-2">${T(`${short(i)} · звёзд ${star}/${max}`,`${short(i)} · зірок ${star}/${max}`,`${short(i)} · ${star}/${max} stars`)}</p>
   <p class="note mt-2">${T('Каждая звезда: +18% HP и ATK, +2 брони, +2 уворота, +2 крита, +3% скорости.',
    'Кожна зірка: +18% HP і ATK, +2 броні, +2 ухилення, +2 крита, +3% швидкості.',
    'Each star: +18% HP and ATK, +2 armor, +2 evasion, +2 crit, +3% speed.')}</p>
  </div>
  ${star<max?`<div class="card" style="margin:0">
   <div class="between"><span>${T('Стоимость','Вартість','Cost')}</span>
    <span class="gold">${icon('gold',14,Y)} ${fmt(cost)} · ${icon('dna',14,C)} ${fmt(dna)}</span></div>
   <div class="mt-3">${btn(`${'★'} ${T('Повысить','Підвищити','Ascend')}`,'ascendDo',i,'greenbtn full')}</div>
  </div>`:`<div class="card text-center small muted" style="margin:0">${T('Максимум звёзд достигнут','Максимум зірок досягнуто','Max stars reached')}</div>`}
 </div>`;
}
/* ---------- skin picker (pure recolour, no new art) ---------- */
export function skinsView(i){
 const cur=S.skin[i]||0;
 return `<div class="stack">
  <p class="note">${T('Скины меняют цветовую схему модели бойца. Характеристики не меняются.',
   'Скіни змінюють колірну схему моделі бійця. Характеристики не змінюються.',
   'Skins recolour the fighter model. Stats are unaffected.')}</p>
  ${SKIN_NAMES.map((n,k)=>`
  <div class="card between" style="margin:0">
   <div><b>${T(...n)}</b><div class="tiny muted">${k===0?T('Базовый','Базовий','Default'):k===1?T('Тёплый акцент','Теплий акцент','Warm accent'):T('Кислотный сдвиг','Кислотний зсув','Acid shift')}</div></div>
   ${k===cur
    ?`<span class="badge gold">${T('Активен','Активний','Active')}</span>`
    :(skinOwned(i,k)?btn(T('Выбрать','Вибрати','Select'),'skinSet',i+':'+k,'ghost')
      :btn(`${icon('gem',13)} ${SKIN_PRICE}`,'skinBuy',i+':'+k,'ghost'))}
  </div>`).join('')}
 </div>`;
}
/* ---------- rune loadout ---------- */
export function runesView(){
 const owned=RUNES.filter(r=>S.runeOwned.includes(r.id));
 const active=runeSets(),donorOf=id=>SYNERGIES.find(s=>s.donor===RUNE_BY_ID[id].donor);
 return `<div class="stack">
  <p class="note">${T('4 слота рун. Руна зверя даёт ещё и синергию, если герой той же породы или носит его ген.',
   '4 слоти рун. Руна звіра дає ще й синергію, якщо герой тієї ж породи або носить його ген.',
   'Four rune slots. A rune also gives its synergy when the hero is that animal or wears its gene.')}</p>
  <div class="grid-4">${S.runes.map((id,k)=>`
   <button class="rune-slot ${id?'on':''}" data-a="runeSlot" data-v="${k}">
    <span class="rune-ic" style="color:${id?RUNE_BY_ID[id].color:'#3b4b58'}">${icon('star',22)}</span>
    <b class="tiny">${id?T(...RUNE_BY_ID[id].n):T('Пусто','Порожньо','Empty')}</b>
   </button>`).join('')}</div>
  <div class="label">${T('Синергии','Синергії','Synergies')}</div>
  ${active.length?active.map(s=>`<div class="card small" style="margin:0;border-color:${G}55">
    <b class="green">${T(...s.n)}</b><div class="tiny muted">${T(...s.d)}</div></div>`).join('')
   :`<div class="card small muted" style="margin:0">${T('Пока нет активных синергий.','Поки немає активних синергій.','No active synergies yet.')}</div>`}
  <div class="label mt-3">${T('Руны','Руни','Runes')}</div>
  ${RUNES.map(r=>{
   const ownedIt=owned.includes(r);
   const cnt=S.runes.filter(x=>x===r.id).length;
   return `<div class="card" style="margin:0;${ownedIt?`border-color:${r.color}55`:''}">
    <div class="row">
     <span style="color:${r.color};background:#0a1119;padding:10px;border-radius:10px">${icon('star',22)}</span>
     <div class="grow"><b>${T(...r.n)}${cnt>1?` ×${cnt}`:''}</b>
      <div class="tiny muted">${T(...r.d)}</div>
      <div class="tiny ${active.includes(donorOf(r.id))?'green':'muted'}">${T('Синергия','Синергія','Synergy')} (${short(r.donor)}): ${T(...donorOf(r.id).d)}</div></div>
     ${ownedIt
      ?(cnt>0?btn(T('Снять','Зняти','Remove'),'runeToggle',r.id,'ghost'):btn(T('Надеть','Вдягти','Equip'),'runeToggle',r.id,'cyanbtn'))
      :btn(`${icon('gold',13,Y)} ${fmt(r.price)}`,'runeBuy',r.id,'ghost')}
    </div></div>`;
  }).join('')}
 </div>`;
}
export function profileView(){
 const l=league(),total=S.wins+S.losses;
 return `
 <div class="section-title"><h2>${T('Профиль','Профіль','Profile')}</h2>
 <span class="badge ${S.premium?'gold':'muted'}">${S.premium?'PREMIUM':'STANDARD'}</span></div>
 <div class="card">
 <div class="row">
 <div class="avatar" style="width:67px;height:67px;--league:${LEAGUE_COLORS[l]}">
 ${/^https:\/\//.test(user.photo_url||'')?`<img src="${esc(user.photo_url)}" alt="">`:icon('user',35)}
 </div>
 <div class="grow"><h2 class="text-xl ellipsis">${esc(username)}</h2>
 <div style="color:${LEAGUE_COLORS[l]}">${leagueName(l)} · ${S.mmr[0]} MMR</div>
 <div class="tiny muted mt-1">TELEGRAM ID: ${esc(uid)}</div></div>
 ${btn(icon('copy'),'copy','','ghost')}</div>
 <div class="divider"></div>
 <div class="stats">
 <div class="stat"><span>${T('БОИ','БОЇ','BATTLES')}</span><b>${total}</b></div>
 <div class="stat"><span>${T('ПОБЕДЫ','ПЕРЕМОГИ','WINS')}</span><b class="green">${S.wins}</b></div>
 <div class="stat"><span>WINRATE</span><b class="cyan">${total?Math.round(S.wins/total*100):0}%</b></div>
 </div></div>
 <div class="card">
 <div class="between"><b>TON Wallet</b><span class="badge muted">${T('Скоро','Незабаром','Coming soon')}</span></div>
 <div class="cyan text-xl mt-2">${icon('gem',22)} ${S.gems}</div>
 </div>
 <div class="card">
 <h3 class="text-lg mb-3">${T('Настройки','Налаштування','Settings')}</h3>
 <select id="language">
 <option value="ru" ${S.lang==='ru'?'selected':''}>Русский (RU)</option>
 <option value="uk" ${S.lang==='uk'?'selected':''}>Українська (UK)</option>
 <option value="en" ${S.lang==='en'?'selected':''}>English (EN)</option>
 </select>
 ${[['sound',T('Звук','Звук','Sound')],['music',T('Музыка','Музика','Music')],['vibration',T('Вибрация','Вібрація','Vibration')]].map(([key,n])=>`
 <div class="between mt-4"><span>${n}</span>
 <button class="toggle ${S[key]?'on':''}" role="switch" aria-checked="${S[key]}"
 data-a="toggle" data-v="${key}"><i></i></button></div>`).join('')}
 ${use3D()||/[?&]fight=/.test(location.search)?`<div class="mt-4"><span>${T('Вид боя','Вид бою','Fight view')}</span><div class="mt-2">${segment([T('Объёмный 3D','Обʼємний 3D','Full 3D'),T('Прежний сбоку','Попередній збоку','Side view')],S.fight3d?0:1,'fightView')}</div></div>`:''}
 ${use3D()||/[?&]fight=/.test(location.search)?`<div class="mt-4"><span>${T('Качество картинки','Якість картинки','Picture quality')}</span><div class="mt-2">${segment([T('Авто','Авто','Auto'),T('Высокое','Висока','High'),T('Среднее','Середня','Medium'),T('Экономное','Економна','Light')],Math.max(0,GFX.indexOf(S.gfx)),'gfx')}</div>
 <div class="note mt-2">${gfxNote()}</div></div>`:''}
 <div class="divider"></div>
 <div class="between">
  <div class="grow"><b class="small">${T('Резервная копия','Резервна копія','Backup')}</b>
  <div class="note">${T('Экспорт кода прогресса и перенос на другое устройство.','Експорт коду прогресу та перенесення на інший пристрій.','Export a progress code and move it to another device.')}</div></div>
  ${btn(T('Экспорт','Експорт','Export'),'export','','cyanbtn')}
 </div>
 </div>
 <div class="card" style="border-color:#f2c14e55">
 <div class="between"><h3 class="gold text-lg">GENESIS PREMIUM</h3>${icon('gem',22,Y)}</div>
 <p class="small muted my-3">${T('Без рекламы · второй слот сыворотки · демо-режим',
 'Без реклами · другий слот сироватки · деморежим','No ads · Second serum slot · Demo mode')}</p>
 ${btn(S.premium?T('Отключить Premium','Вимкнути Premium','Disable Premium'):
 T('Активировать демо-Premium','Активувати демо-Premium','Activate demo Premium'),'premium','','full '+(S.premium?'ghost':'greenbtn'))}
 </div>
 <div class="tiny muted text-center mt-5">GENESIS // BIO ARENA v5.4 · LOCAL DEMO</div>`;
}
export function activeInputId(){
 const el=document.activeElement;
 if(el&&/^(SELECT|INPUT|TEXTAREA)$/.test(el.tagName)&&el.id)return el.id;
 return null;
}
export function render(resetScroll=false){
 if(battle)return;
 const scroll=resetScroll?0:$('main').scrollTop;
 const rosterScroll=$('roster')?.scrollLeft||0;
 const focusId=activeInputId();
 header();footer();
 $('main').innerHTML=[capsuleView,evolutionView,marketView,rankView,profileView][page]();
 $('main').scrollTop=scroll;
 if($('roster'))$('roster').scrollLeft=rosterScroll;
 if(focusId){
  const again=$(focusId);
  if(again){try{again.focus({preventScroll:true})}catch{}}
 }
 mountArt();
 updateHeader();
 document.documentElement.lang=S.lang;
}
export function updateView(){
 /* in-place refresh: no header/footer rebuild, keeps scroll & focus */
 if(battle)return;
 const prevInput=activeInputId();
 const values={};
 document.querySelectorAll('#main select,#main input,#main textarea').forEach(el=>{if(el.id)values[el.id]=el.value});
 const donors=document.querySelector('.gen-donors')?.scrollLeft||0;
 $('main').innerHTML=[capsuleView,evolutionView,marketView,rankView,profileView][page]();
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
 modal(T('Экспорт прогресса','Експорт прогресу','Export progress'),`
 <p class="note mb-3">${T('Скопируйте код и сохраните в заметках. Его можно вставить на другом устройстве.',
 'Скопіюйте код і збережіть у нотатках. Його можна вставити на іншому пристрої.',
 'Copy this code and keep it safe. Paste it on another device.')}</p>
 <textarea id="exportCode" rows="6" readonly>${esc(code)}</textarea>
 <div class="mt-3">${btn(T('Скопировать','Скопіювати','Copy'),'copyExport','','greenbtn full')}</div>
 <div class="mt-2">${btn(T('Импорт из кода','Імпорт із коду','Import from code'),'importTab','','cyanbtn full')}</div>`);
}
export function importModal(){
 const old=prevSave();                /* то, что было до переноса кодом или до копии с другого устройства */
 modal(T('Импорт прогресса','Імпорт прогресу','Import progress'),`
 <p class="note mb-3">${T('Вставьте код экспорта. Текущий прогресс будет заменён.',
 'Вставте код експорту. Поточний прогрес буде замінено.',
 'Paste the export code. Current progress will be replaced.')}</p>
 <textarea id="importCode" rows="6" placeholder='{"gold":...}'></textarea>
 <div class="mt-3">${btn(T('Загрузить','Завантажити','Load'),'importConfirm','','redbtn full')}</div>
 ${old?`<div class="mt-2">${btn(`${T('Вернуть прежний прогресс','Повернути попередній прогрес','Restore previous progress')} · ${T('боёв','боїв','fights')} ${old.wins+old.losses}`,'restorePrev','','ghost full')}</div>`:''}`);
}
