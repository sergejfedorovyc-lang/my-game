/* ============================================================
   Экран генома: чужие гены героя, части противников, охота и добыча.
   Правила в js/game/genome.js, данные в js/data/genes.js.
   ============================================================ */
import { SFX, haptic, sound } from '../audio/audio.js';
import { mountCapsule, portrait, use3D } from '../render3d/scenes.js';
import { ensureAsset, HERO_GLB } from '../render3d/models.js';
import { geneAsset } from '../render3d/gene3d.js';
import { fighter } from '../art/animals.js';
import { T } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { LAB, S, save } from '../core/save.js';
import { $, fmt } from '../core/utils.js';
import { C, G, R, Y } from '../data/colors.js';
import { DONORS, GENE_MAX, GENE_NEED, GENE_TIERS, KIN, LOOT_CHANCE, LOOT_PITY, MUTANT_BONUS, SERUM_GOLD, SWAP_PARTS, ZONES, mutantChance } from '../data/genes.js';
import { HEROES, nameOf, passive, short } from '../data/heroes.js';
import { effLines, evoCount, fullLook, evoLook, lookName } from '../game/evo.js';
import { active, addBit, allBits, bits, bitsM, blankGen, canSwap, canUp, cheapest, donorBits, geneChance, geneCount, geneEff, geneEffects, geneLook, geneName, geneOf, geneState, genOf, hybridName, kinCount, kinship, lookHybrid, lootTable, mutationsIn, parseRef, partName, rarity, ref, rollLoot, serumOf, setLv, short_, swapBits, takeBits, tierOf, toggleGene, tryGene, upGene, wear } from '../game/genome.js';
import { foeOf, huntList } from '../game/hunt.js';
import { league, leagueName, newPart, partName as serumName, skinOf } from '../game/rules.js';
import { btn, closeModal, error, modal, segment, statBar, toast } from './dom.js';
import { evoSheet, geneDonor, setEvoSheet, setGeneDonor } from './state.js';

const ROMAN=['I','II','III','IV'];
/* картинка части: лист 8×8, строка — зверь, столбец — место тела */
export function bitPic(r,cls=''){
 const {d,zi}=parseRef(r);
 return `<i class="gen-pic ${cls}" style="background-position:${zi/7*100}% ${d/7*100}%"></i>`;
}
const cost=c=>`<span class="evo-cost">${icon('dna',14,G)} ${fmt(c.dna)}${c.gems?` ${icon('gem',14,C)} ${c.gems}`:''}</span>`;
const pl=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?b:c;
const partsWord=n=>T(n+' '+pl(n,'часть','части','частей'),n+' '+pl(n,'частина','частини','частин'),n+(n===1?' part':' parts'));
const genesWord=n=>T(n+' '+pl(n,'ген','гена','генов'),n+' '+pl(n,'ген','гени','генів'),n+(n===1?' gene':' genes'));
const pct=v=>Math.round(v*100)+'%';

/* ---------- добыча после боя ---------- */
export function bitCard(r,mutant=false){
 const i=S.selected,s=geneState(i,r),q=rarity(r),n=bits(r)+bitsM(r);
 const can=s.st==='open'&&!s.gated;
 return `<div class="card loot gen-loot" style="--rc:${q.color}">
  <div class="row"><span class="gen-frame">${bitPic(r)}${mutant?`<b class="gen-mut">${T('мутант','мутант','mutant')}</b>`:''}</span>
  <div class="grow"><span class="label" style="color:${q.color}">${T(...q.n)}</span><b class="block">${partName(r)}</b>
   <span class="tiny muted">${s.st==='own'?T('Родная часть: пойдёт на обмен другим героям','Рідна частина: піде на обмін іншим героям','Own kind: useful to other heroes')
    :s.st==='taken'?T(`Ген «${geneName(r)}» уже есть, часть поднимет его уровень`,`Ген «${geneName(r)}» вже є, частина підніме його рівень`,`You have “${geneName(r)}”; the part raises its level`)
    :T(`Ген «${geneName(r)}» · у тебя ${partsWord(n)}`,`Ген «${geneName(r)}» · у тебе ${partsWord(n)}`,`Gene “${geneName(r)}” · you have ${partsWord(n)}`)}</span></div></div>
  ${s.st!=='own'?`<div class="mt-2">${btn(can?`${T('Забрать ДНК','Забрати ДНК','Take the DNA')} · ${geneChance(i,r,mutant)}%`:T('Посмотреть ген','Подивитися ген','See the gene'),'finish',r,'cyanbtn full')}</div>`:''}</div>`;
}

/* ---------- охота: кого бить ---------- */
export function huntModal(){
 const list=huntList(),rank=league();
 modal(T('Кого бьём?','Кого бʼємо?','Who do we fight?'),`
 <p class="note mb-3">${T(`Из побеждённого может выпасть его часть. Шанс ${pct(LOOT_CHANCE[rank])}, после ${LOOT_PITY} пустых побед выпадет точно.`,`З переможеного може випасти його частина. Шанс ${pct(LOOT_CHANCE[rank])}, після ${LOOT_PITY} порожніх перемог випаде точно.`,`A beaten foe can drop its part. Chance ${pct(LOOT_CHANCE[rank])}, guaranteed after ${LOOT_PITY} dry wins.`)}${S.dry>=LOOT_PITY?` <b class="green">${T('Сейчас выпадет точно.','Зараз випаде точно.','Guaranteed now.')}</b>`:''}</p>
 ${use3D()||/[?&]fight=/.test(location.search)?`<div class="view3"><span class="label">${T('Вид боя','Вид бою','Fight view')}</span>${segment([T('Объёмный 3D','Обʼємний 3D','Full 3D'),T('Прежний сбоку','Попередній збоку','Side view')],S.fight3d?0:1,'fightView')}</div>`:''}
 <div class="stack">${list.map((h,k)=>{
  const f=foeOf(h),mu=mutationsIn(f.look),mc=mutantChance(mu),con=S.contracts.find(c=>c.hero===h.id&&!c.claimed&&c.done<c.need);
  return `<div class="card hunt" style="margin:0">
   <div class="row"><canvas class="hunt-face" id="hunt${k}" width="160" height="150"></canvas>
   <div class="grow"><b class="text-lg block">${lookName(h.id,f.look)||lookHybrid(h.id,f.look)||nameOf(h.id)}</b>
    <span class="tiny muted">${mu?T(`Мутаций и генов: ${mu}. Мутантная часть ${pct(mc)}`,`Мутацій і генів: ${mu}. Мутантна частина ${pct(mc)}`,`Mutations and genes: ${mu}. Mutant part ${pct(mc)}`):T('Без мутаций','Без мутацій','No mutations')}</span>
    ${con?`<span class="badge cyan mt-1">${icon('gem',12,C)} ${T('контракт','контракт','bounty')} ${con.done}/${con.need}</span>`:''}</div>
   ${btn(icon('sword',20),'fightGo',k,'greenbtn hunt-go')}</div>
   <div class="hunt-drops">${ZONES.map(z=>{const r=ref(h.id,z.id),n=bits(r)+bitsM(r),st=geneState(S.selected,r).st;
    return `<span class="hunt-bit ${n?'':'none'}" style="--rc:${rarity(r).color}" title="${partName(r)}">${bitPic(r)}${n?`<b>${n}</b>`:''}${st==='taken'?`<i>${icon('check',9,'#06140b')}</i>`:''}</span>`}).join('')}</div>
  </div>`}).join('')}</div>`);
 paintHunt(list);
}
function paintHunt(list){
 list.forEach((h,k)=>{
  const draw=()=>{const c=$('hunt'+k);if(!c)return;const f=foeOf(h),img=portrait(h.id,0,-1,Math.min(5,league()+h.seed%2),0,160,150,f.look);const x=c.getContext('2d');x.clearRect(0,0,160,150);if(img)x.drawImage(img,0,0);else{x.save();x.scale(2,2);fighter(x,h.id,40,80,.395,h.id*.7,{donor:-1,skin:0});x.restore()}};
  draw();Promise.all([ensureAsset(HERO_GLB[h.id]),geneAsset()]).then(draw).catch(()=>{});
 });
}

/* ---------- экран ---------- */
function geneBtn(i,r){
 const s=geneState(i,r),n=bits(r)+bitsM(r),q=rarity(r);
 const ready=s.st==='open'&&!s.gated&&n&&S.dna>=s.cost.dna&&S.gems>=s.cost.gems||s.st==='taken'&&canUp(i,r);
 const cls=(s.st==='taken'?'owned'+(s.on?'':' off'):s.st)+(s.gated?' gated':'')+(ready?' ready':'');
 return `<button class="evo-node gen-node ${cls}" style="--pc:${q.color}" data-a="gene" data-v="${r}" aria-label="${geneName(r)}">
  <span class="evo-ring">${bitPic(r)}${s.st==='taken'?`<b class="evo-lv">${s.lv}</b>`:s.st==='locked'||s.gated?`<b class="evo-lv off">${icon('lock',10,'#9fb0bd')}</b>`:''}
  ${n?`<b class="gen-cnt">${n}</b>`:''}</span><span class="evo-name">${geneName(r)}</span></button>`;
}
export function genomeTab(){
 const i=S.selected,g=genOf(i),on=active(i),kin=kinship(i),lines=effLines(geneEffects(i)),hn=hybridName(i);
 if(geneDonor===i||!DONORS[geneDonor])setGeneDonor((i+3)%8===i?1:(i+3)%8);
 const d=geneDonor;
 return `
 <div id="evoStage" class="evo-stage"><canvas id="capsuleCanvas"></canvas>
  <div class="stage-hud"><span class="badge" style="background:#07140fbb;color:${on.length?C:G}">${on.length?genesWord(on.length)+T(' на теле',' на тілі',' worn'):T('Чужих генов нет','Чужих генів немає','No foreign genes')}</span>
  <span class="badge" style="background:#07140fbb">${T('Частей','Частин','Parts')}: ${allBits()}</span></div>
  <div class="stage-bottom"><h1 class="hero-name">${hn||nameOf(i)}</h1></div>
 </div>
 ${LAB?labGenome(i):''}
 <div class="card evo-card">
  <div class="between"><h3 class="text-lg">${T('Гены на теле','Гени на тілі','Genes worn')}</h3><span class="badge cyan">${on.length}/8</span></div>
  <p class="note mt-1">${T('На каждое место один чужой ген. Менять можно сколько угодно.','На кожне місце один чужий ген. Міняти можна скільки завгодно.','One foreign gene per place. Swap them freely.')}</p>
  <div class="gen-slots">${ZONES.map((z,zi)=>{const x=on.find(a=>a.zi===zi),q=[...Array(8).keys()].filter(k=>k!==i&&+g.l[k*8+zi]).length;
   return `<button class="gen-slot ${x?'on':''}" data-a="geneZone" data-v="${z.id}" style="--pc:${x?DONORS[x.d].color:'#33424e'}">${x?bitPic(x.r):`<span class="gen-empty">${icon('plus',15,'#5d6c79')}</span>`}<b>${T(...z.n)}</b><span>${x?short(x.d)+' LV.'+x.lv:q?T('есть ','є ','have ')+q:T('пусто','порожньо','empty')}</span></button>`}).join('')}</div>
 </div>
 <div class="card evo-card">
  <h3 class="text-lg">${T('Чью ДНК берём','Чию ДНК беремо','Whose DNA')}</h3>
  <div class="gen-donors">${HEROES.map((_,k)=>k===i?'':`<button class="gen-donor ${k===d?'on':''}" data-a="geneDonor" data-v="${k}" style="--pc:${DONORS[k].color}"><canvas data-hero="${k}" data-plain="1"></canvas><b>${short(k)}</b><span>${ZONES.filter(z=>+g.l[k*8+ZONES.indexOf(z)]).length}/8${donorBits(k)?` · ${donorBits(k)}`:''}</span></button>`).join('')}</div>
  <div class="evo-body gen-branch">${GENE_TIERS.map((t,k)=>{const need=GENE_NEED[k],have=k?ZONES.filter(z=>z.tier===k-1&&+g.l[d*8+ZONES.indexOf(z)]).length:0,ok=!k||have>=need;
   return `<div class="evo-step"><b>${ROMAN[k]}</b><span style="color:${rarity(ref(d,ZONES.find(z=>z.tier===k).id)).color}">${T(...rarity(ref(d,ZONES.find(z=>z.tier===k).id)).n)} · ${t.ch}%</span>${ok?(S.native[i]<t.gate?`<span class="red">${T('уровень героя','рівень героя','hero level')} ${t.gate}</span>`:cost(t)):`<span>${T(`${need===1?'нужен':'нужно'} ${genesWord(need)} ступени ${ROMAN[k-1]}, есть ${have}`,`${need===1?'потрібен':'потрібно'} ${genesWord(need)} щабля ${ROMAN[k-1]}, є ${have}`,`needs ${genesWord(need)} of tier ${ROMAN[k-1]}, have ${have}`)}</span>`}</div>
   <div class="gen-row">${ZONES.filter(z=>z.tier===k).map(z=>geneBtn(i,ref(d,z.id))).join('')}</div>`}).join('')}</div>
  <p class="small mt-2" style="color:${DONORS[d].color}">${T('Родство','Спорідненість','Kinship')}: ${kin[d]?pct(kin[d]):'0%'} · ${passive(d)}</p>
  <p class="note">${T('Чем больше генов одного зверя на теле, тем сильнее его врождённая сила: 2 гена 20%, 4 гена 40%, все 8 дают 80%.','Що більше генів одного звіра на тілі, то сильніша його вроджена сила: 2 гени 20%, 4 гени 40%, усі 8 дають 80%.','More genes of one animal give more of its innate power: 2 genes 20%, 4 genes 40%, all 8 give 80%.')}</p>
 </div>
 <div class="card">
  <h3 class="text-lg">${T('Что дают гены сейчас','Що дають гени зараз','What genes give now')}</h3>
  ${lines.length?`<ul class="evo-lines">${lines.map(x=>`<li>${x}</li>`).join('')}</ul>`:`<p class="small muted mt-2">${T('Пока ничего. Победи зверя, подбери его часть и попробуй забрать ДНК.','Поки нічого. Переможи звіра, підбери його частину й спробуй забрати ДНК.','Nothing yet. Beat an animal, pick up its part and try to take the DNA.')}</p>`}
  ${Object.entries(kin).map(([k,v])=>`<p class="small cyan mt-2">${icon('dna',14)} ${short(+k)} ${pct(v)} · ${passive(+k)}</p>`).join('')}
 </div>`;
}

/* ---------- окно гена ---------- */
/* вид героя с этим геном: родные мутации и остальные гены остаются */
export function geneSheetLook(){
 if(!evoSheet||!/^g\d/.test(evoSheet))return null;
 const i=S.selected,g=JSON.parse(JSON.stringify(genOf(i))),lv=+g.l[parseRef(evoSheet).k]||0;
 if(!lv)setLv(g,evoSheet,3);
 wear(g,evoSheet);
 return fullLook(i,evoLook(i),geneLook(i,g));
}
export function openGene(r){
 const i=S.selected,s=geneState(i,r),x=geneOf(r),{d,zi}=parseRef(r),q=rarity(r),n=bits(r),m=bitsM(r);
 if(s.st==='own')return;
 setEvoSheet(r);setGeneDonor(d);
 const lv=s.lv||1,now=effLines(geneEff(r,lv)),next=s.st==='taken'&&s.up?effLines(geneEff(r,lv+1)):null;
 const lack=c=>{const k=short_(c),o=[];if(k.dna)o.push(`${fmt(k.dna)} ${T('ДНК','ДНК','DNA')}`);if(k.gems)o.push(`${k.gems} ${T(pl(k.gems,'алмаз','алмаза','алмазов'),pl(k.gems,'алмаз','алмази','алмазів'),k.gems===1?'gem':'gems')}`);
  return o.length?`<p class="small red text-center mt-2">${T('Не хватает: ','Не вистачає: ','Missing: ')}${o.join(', ')}</p>`:''};
 let act='';
 if(s.st==='taken'){
  act=`<div class="row">${btn(s.on?T('Снять','Зняти','Take off'):s.busy!=null?T(`Надеть вместо «${short(s.busy)}»`,`Вдягти замість «${short(s.busy)}»`,`Wear instead of ${short(s.busy)}`):T('Надеть','Вдягти','Wear'),'geneWear',r,(s.on?'ghost':'cyanbtn')+' grow')}</div>`;
  if(s.up){const same=cheapest(s.up.parts,d),en=same.length>=s.up.parts;
   act+=`<div class="mt-2">${btn(`${T('Поднять до','Підняти до','Raise to')} LV.${lv+1} ${cost(s.up)} · ${partsWord(s.up.parts)}`,'geneUp',r,'greenbtn full',!canUp(i,r))}</div>`
    +(en?`<p class="note mt-2">${T('Без риска. Уйдут: ','Без ризику. Підуть: ','No risk. Spent: ')}${groupParts(same)}</p>`:`<p class="small red text-center mt-2">${T(`Нужно ${partsWord(s.up.parts)} зверя «${short(d)}», есть ${same.length}`,`Потрібно ${partsWord(s.up.parts)} звіра «${short(d)}», є ${same.length}`,`Needs ${partsWord(s.up.parts)} of ${short(d)}, have ${same.length}`)}</p>`)+lack(s.up);
  }else act+=`<p class="green text-center mt-2">${T('Максимальный уровень','Максимальний рівень','Max level')}</p>`;
 }else if(s.st==='locked')act=`<p class="small muted text-center">${icon('lock',14)} ${T(`Сначала возьми ${genesWord(s.need)} ступени ${ROMAN[s.tier-1]} у этого зверя, сейчас ${s.have}`,`Спочатку візьми ${genesWord(s.need)} щабля ${ROMAN[s.tier-1]} у цього звіра, зараз ${s.have}`,`First take ${genesWord(s.need)} of tier ${ROMAN[s.tier-1]} from this animal, now ${s.have}`)}</p>`;
 else if(s.gated)act=btn(`${T('Нужен уровень героя','Потрібен рівень героя','Hero level needed')} ${s.gate}`,'gene',r,'greenbtn full',true)+`<div class="mt-2">${btn(T('Поднять уровень','Підняти рівень','Level up'),'evoTab',2,'cyanbtn full')}</div>`;
 else{
  const mut=!!m,ch=geneChance(i,r,false),chM=geneChance(i,r,true),pay=S.dna>=s.cost.dna&&S.gems>=s.cost.gems;
  act=`<div class="between small mb-2"><span>${T('Шанс забрать ДНК','Шанс забрати ДНК','Chance to take the DNA')}</span><b class="cyan">${ch}%${mut?` · ${T('мутантной','мутантною','mutant')} ${chM}%`:''}</b></div>${statBar(mut?chM:ch,C)}
   <div class="mt-3">${mut?btn(`${T('Мутантной частью','Мутантною частиною','With a mutant part')} ${chM}% ${cost(s.cost)}`,'geneTry',r+':m','cyanbtn full',!pay):''}</div>
   ${n||!mut?`<div class="mt-2">${btn(`${T('Забрать ДНК','Забрати ДНК','Take the DNA')} ${ch}% ${cost(s.cost)}`,'geneTry',r,'greenbtn full',!n||!pay)}</div>`:''}
   ${!n&&!m?`<p class="small red text-center mt-2">${T(`Нужна часть «${partName(r)}»: она падает со зверя «${short(d)}»`,`Потрібна частина «${partName(r)}»: вона падає зі звіра «${short(d)}»`,`Needs “${partName(r)}”, dropped by ${short(d)}`)}</p>`:lack(s.cost)}
   <p class="note mt-2">${T('Часть и ДНК уходят всегда, алмазы только при удаче. После неудачи следующая попытка на 20% вернее.','Частина й ДНК витрачаються завжди, алмази лише за удачі. Після невдачі наступна спроба на 20% вірніша.','The part and DNA are always spent, gems only on success. Each failure adds 20% to the next try.')}</p>`;
 }
 const swapN=SWAP_PARTS[s.tier],ser=n||m;
 modal(geneName(r),`
  <div class="evo-stage sheet-stage" id="sheetStage"><span class="gen-huge" style="display:none">${bitPic(r)}</span></div>
  <div class="between mt-2"><span class="label">${short(d)} · ${T(...ZONES[zi].n)} · <span style="color:${q.color}">${T(...q.n)}</span></span>${s.st==='taken'?`<span class="badge cyan">LV.${lv}/${GENE_MAX}</span>`:''}</div>
  <p class="small mt-1">${T(...x.look)}</p>
  <ul class="evo-lines">${now.map((t,k)=>`<li>${t}${next&&next[k]!==t?` <span class="green">→ ${next[k].replace(/^[^\d]*(?=\d)/,'')}</span>`:''}</li>`).join('')}</ul>
  <div class="gen-have mt-2"><span class="gen-frame sm" style="--rc:${q.color}">${bitPic(r)}</span><div class="grow"><b class="small">${partName(r)}</b><span class="tiny muted block">${T('В запасе','У запасі','In stock')}: ${n}${m?` · ${T('мутантных','мутантних','mutant')} ${m}`:''}</span></div></div>
  <div class="mt-3">${act}</div>
  <div class="gen-more">${btn(`${T('Обменять','Обміняти','Swap')} ${swapN} → 1`,'geneSwap',r,'ghost',!canSwap(r))}${btn(`${T('В сыворотку','У сироватку','Brew serum')} ${icon('gold',13,Y)} ${SERUM_GOLD}`,'geneSerum',r,'ghost',!ser||S.gold<SERUM_GOLD)}</div>
  <p class="note mt-1">${T(`Обмен: любые ${partsWord(swapN)} этого зверя на нужную. Сыворотка: «${T(...serumPart(r))}» для боя.`,`Обмін: будь-які ${partsWord(swapN)} цього звіра на потрібну. Сироватка: «${T(...serumPart(r))}» для бою.`,`Swap any ${partsWord(swapN)} of this animal for this one. Serum: “${T(...serumPart(r))}” for fights.`)}</p>`);
 const st=$('sheetStage');if(st&&!mountCapsule(st))st.querySelector('.gen-huge').style.display='block';
}
import { PARTS } from '../data/parts.js';
const serumPart=r=>PARTS[serumOf(r)].n;
function groupParts(list){const o={};for(const x of list){const k=partName(x.r)+(x.m?' ('+T('мутант','мутант','mutant')+')':'');o[k]=(o[k]||0)+1}return Object.entries(o).map(([k,n])=>k+(n>1?' ×'+n:'')).join(', ')}
/* выбор гена на место тела */
export function zoneModal(z){
 const i=S.selected,zi=ZONES.findIndex(x=>x.id===z),g=genOf(i),have=HEROES.map((_,d)=>d).filter(d=>d!==i&&+g.l[d*8+zi]);
 if(!have.length){setGeneDonor(geneDonor===i?(i+3)%8:geneDonor);return openGene(ref(geneDonor,z))}
 modal(T(...ZONES[zi].n),`<div class="stack">${have.map(d=>{const r=ref(d,z),s=geneState(i,r);
  return `<div class="card" style="margin:0"><div class="row"><span class="gen-frame" style="--rc:${rarity(r).color}">${bitPic(r)}</span><div class="grow"><b>${geneName(r)}</b><div class="tiny muted">${short(d)} · LV.${s.lv} · ${effLines(geneEff(r,s.lv)).join(', ')}</div></div></div>
   <div class="row mt-2">${btn(s.on?T('Снять','Зняти','Take off'):T('Надеть','Вдягти','Wear'),'geneWear',r+':z',(s.on?'ghost':'cyanbtn')+' grow')}${btn(T('Подробнее','Детальніше','Details'),'gene',r,'ghost grow')}</div></div>`}).join('')}</div>`);
}

/* ---------- действия ---------- */
export function geneTry(v){
 const [r,mu]=v.split(':'),i=S.selected,old=S.dna,res=tryGene(i,r,mu==='m');
 if(!res)return error();
 save();
 /* короткая сцена: ДНК крутится, потом ответ */
 modal(T('Берём ДНК','Беремо ДНК','Taking the DNA'),`<div class="card text-center gen-roll"><span class="gen-frame big" style="--rc:${rarity(r).color}">${bitPic(r)}</span><div class="gen-helix">${icon('dna',54,C)}</div><p class="small muted">${res.ch}%</p></div>`,false);
 sound(300,.25,'triangle');haptic('light');
 return new Promise(ok=>setTimeout(()=>{
  if(res.ok){SFX.ascend();haptic('success')}else{haptic('error');sound(130,.35,'triangle')}
  if(res.ok){openGene(r);toast(T(`Ген «${geneName(r)}» теперь твой!`,`Ген «${geneName(r)}» тепер твій!`,`“${geneName(r)}” is yours!`))}
  else modal(T('Не прижилось','Не прижилося','It did not take'),`<div class="card text-center">${icon('dna',50,R)}<p class="small my-3">${T(`Часть и ${fmt(old-S.dna)} ДНК потрачены, алмазы целы.`,`Частина й ${fmt(old-S.dna)} ДНК витрачені, алмази цілі.`,`The part and ${fmt(old-S.dna)} DNA are gone, gems are safe.`)}</p><p class="green">${T('Следующий шанс','Наступний шанс','Next chance')}: ${res.next}%</p><div class="mt-3">${btn(T('Понятно','Зрозуміло','OK'),'gene',r,'full greenbtn')}</div></div>`);
  ok(true);
 },LAB?450:900));
}
export function geneUp(r){if(!upGene(S.selected,r))return error();SFX.levelUp();haptic('success');toast(T('Ген стал сильнее','Ген став сильнішим','Gene is stronger'));return true}
export function geneWear(r){if(!toggleGene(S.selected,r))return error();SFX.mutation();haptic('success');return true}
export function geneSwap(r){if(!swapBits(r))return error();SFX.success();haptic('success');toast(partName(r)+' +1');return true}
export function geneSerum(r){
 const m=!bits(r);if(!(bits(r)+bitsM(r))||S.gold<SERUM_GOLD)return error();
 takeBits([{r,m}]);S.gold-=SERUM_GOLD;const p=newPart(serumOf(r));S.inventory.push(p);
 SFX.success();haptic('success');toast(T('Сыворотка готова: ','Сироватка готова: ','Serum ready: ')+serumName(p));return true;
}

/* ---------- песочница ---------- */
export function labParts(){S.bits=S.bits.map(v=>Math.max(v,12));S.bitsM=S.bitsM.map(v=>Math.max(v,3))}
function labGenome(i){
 return `<div class="card evo-lab"><div class="between"><b class="gold">${T('Песочница','Пісочниця','Sandbox')}</b><span class="tiny muted">${T('настоящий прогресс не тронут','справжній прогрес не зачеплено','real progress untouched')}</span></div>
 <p class="note mt-1">${T('Все 8 генов зверя сразу','Усі 8 генів звіра одразу','All 8 genes of an animal at once')}</p>
 <div class="evo-chips">${HEROES.map((_,d)=>d===i?'':btn(short(d),'labGenes',d,'ghost')).join('')}</div>
 <div class="evo-chips mt-2">${btn(T('Случайная химера','Випадкова химера','Random chimera'),'labGenes','mix','cyanbtn')}${btn(T('Снять всё','Зняти все','Take all off'),'labGenes','off','ghost')}${btn(T('Забыть гены','Забути гени','Forget genes'),'labGenes','none','ghost')}</div>
 <div class="evo-chips mt-2">${btn(T('Проверить добычу: 10 побед','Перевірити здобич: 10 перемог','Test loot: 10 wins'),'labLoot','','greenbtn')}${btn(T('Больше частей','Більше частин','More parts'),'labGenes','parts','ghost')}</div>
 <p class="note mt-1">${T('Лига','Ліга','League')}: ${leagueName(league())}. ${T('Поменять её можно на экране «Мутации».','Змінити її можна на екрані «Мутації».','Change it on the Mutations screen.')}</p></div>`;
}
export function labGenes(v){
 const i=S.selected;
 if(v==='parts')return labParts();
 if(v==='off'){genOf(i).on='-'.repeat(8);return}
 const g=blankGen();
 if(v==='mix'){for(const z of ZONES){const o=[0,1,2,3,4,5,6,7].filter(d=>d!==i),d=o[Math.floor(Math.random()*7)],r=ref(d,z.id);setLv(g,r,5);wear(g,r)}}
 else if(v!=='none')for(const z of ZONES){const r=ref(+v,z.id);setLv(g,r,5);wear(g,r)}
 S.gen[i]=g;
}
export function labLoot(){
 const got={},rank=league(),before=S.dry;let n=0;S.dry=0;
 const pool=HEROES.map((_,k)=>k).filter(k=>k!==S.selected);
 const lines=[];
 for(let k=0;k<10;k++){const d=geneDonor!==S.selected?geneDonor:pool[0],b=rollLoot(d,rank,rank*2);if(b){addBit(b.r,b.mutant);n++;got[b.r+(b.mutant?'m':'')]=(got[b.r+(b.mutant?'m':'')]||0)+1}else lines.push(1)}
 S.dry=before;
 modal(T(`10 побед: ${short(geneDonor)}`,`10 перемог: ${short(geneDonor)}`,`10 wins: ${short(geneDonor)}`),`<p class="note mb-3">${T(`Выпало ${partsWord(n)}. Лига ${leagueName(rank)}, шанс ${pct(LOOT_CHANCE[rank])}.`,`Випало ${partsWord(n)}. Ліга ${leagueName(rank)}, шанс ${pct(LOOT_CHANCE[rank])}.`,`${partsWord(n)} dropped. ${leagueName(rank)} league, ${pct(LOOT_CHANCE[rank])} chance.`)}</p>
 <div class="gen-got">${Object.entries(got).map(([k,c])=>{const m=k.endsWith('m'),r=m?k.slice(0,3):k;return `<div style="--rc:${rarity(r).color}"><span class="gen-frame">${bitPic(r)}${m?`<b class="gen-mut">${T('мутант','мутант','mutant')}</b>`:''}</span><span class="tiny">${partName(r)}${c>1?' ×'+c:''}</span></div>`}).join('')}</div>
 <div class="mt-3">${btn(T('Ещё 10','Ще 10','10 more'),'labLoot','','greenbtn full')}</div>`);
}
