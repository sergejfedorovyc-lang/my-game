/* ============================================================
   Экран древа эволюции.
   Сверху живой 3D-герой, ниже три направления сразу целиком,
   под ними части тела. Нажатие на мутацию открывает окно: герой
   с этой мутацией, что она даёт, цена и кнопка «Вырастить».
   ============================================================ */
import { SFX, haptic } from '../audio/audio.js';
import { mountCapsule } from '../render3d/scenes.js';
import { T } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { LAB, S, save } from '../core/save.js';
import { $, fmt } from '../core/utils.js';
import { C, G, Y } from '../data/colors.js';
import { BODY, BODY_GATE, BODY_MAX, PATH_COST, PATH_GATE, TREES } from '../data/evolution.js';
import { nameOf, short } from '../data/heroes.js';
import { blankEvo, canPay, effLines, evoCount, evoEffects, evoLook, evoName, evoOf, evoSteps, findNode, fullLook, growNode, hasTree, levelEff, missing, nodeState, readBody, resetEvo, resetRefund, swapNode, trophiesFor, writeBody } from '../game/evo.js';
import { partName } from '../game/genome.js';
import { removeItem } from '../game/progress.js';
import { leagueName, LEAGUES, league, newPart, partName as serumName } from '../game/rules.js';
import { btn, closeModal, error, modal, toast } from './dom.js';
import { evoSheet, setEvoSheet } from './state.js';

const ROMAN=['I','II','III','IV'];
/* миниатюры мутаций: один лист 8×5, порядок — три направления, потом части тела */
const ORDER={};
{let n=0;for(const p of TREES[0].paths)for(const s of p.steps)for(const x of s)ORDER[p.id+'.'+x.id]=n++;
 for(const b of BODY)for(const t of b.tiers)for(const x of t)ORDER[x.id]=n++}
function thumb(ref){
 const k=ORDER[ref]??0;
 return `<i class="evo-pic" style="background-position:${(k%8)/7*100}% ${Math.floor(k/8)/4*100}%"></i>`;
}
const costRow=c=>`<span class="evo-cost">${icon('gold',14,Y)} ${fmt(c.gold)} ${icon('dna',14,G)} ${fmt(c.dna)}${c.tr?` ${icon('claw',14,C)} ${c.tr}`:''}</span>`;
const trWord=n=>T(n+' '+(n%10===1&&n%100!==11?'часть зверя':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'части зверей':'частей зверей'),
 n+' '+(n%10===1&&n%100!==11?'частина звіра':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'частини звірів':'частин звірів'),n+(n===1?' animal part':' animal parts'));

function nodeBtn(i,ref,n,big=false){
 const s=nodeState(i,ref),ready=s.st==='open'&&!s.gated&&canPay(s.cost);
 const cls=s.st+(s.gated?' gated':'')+(ready?' ready':'')+(big?' big':'');
 const mark=s.st==='owned'?(s.lv?`<b class="evo-lv">${s.lv}</b>`:`<b class="evo-lv">${icon('check',11,'#06140b')}</b>`)
  :s.st==='locked'||s.gated?`<b class="evo-lv off">${icon('lock',10,'#9fb0bd')}</b>`:ready?`<b class="evo-lv go">${icon('plus',11,'#06140b')}</b>`:'';
 return `<button class="evo-node ${cls}" data-a="evoNode" data-v="${ref}" aria-label="${T(...n.n)}">
 <span class="evo-ring">${thumb(ref)}${mark}</span><span class="evo-name">${T(...n.n)}</span></button>`;
}
/* линии между ступенями: выбранный путь светится */
function links(p,step,e){
 const from=step===1?[50]:[25,75],on=e.p===p.id&&evoSteps(0,e)>step,
  a=step===1?0:(e.s[step-2]==='b'?1:0),b=e.s[step-1]==='b'?1:0;
 return `<svg class="evo-link" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">${
  from.flatMap((x,fi)=>[25,75].map((y,ti)=>`<path d="M${x} 0C${x} 12 ${y} 8 ${y} 20" class="${on&&fi===a&&ti===b?'on':''}"/>`)).join('')}</svg>`;
}
export function treeView(i){
 if(!hasTree(i))return `<div class="card text-center">
  ${icon('dna',42,G)}
  <h3 class="text-lg mt-2">${T(`Древо для героя «${short(i)}» ещё растёт`,`Древо для героя «${short(i)}» ще росте`,`${short(i)}'s tree is still growing`)}</h3>
  <p class="small muted my-3">${T('Первым своё древо получил гусь: три направления и шесть финальных форм.','Першим своє древо отримав гусак: три напрямки й шість фінальних форм.','The goose got its tree first: three directions and six final forms.')}</p>
  ${btn(T('Показать древо гуся','Показати древо гусака','Show the goose tree'),'evoGoose','','greenbtn full')}</div>`;
 const e=evoOf(i),paths=TREES[i].paths,steps=evoSteps(i,e),lines=effLines(evoEffects(i));
 return `
 <div id="evoStage" class="evo-stage"><canvas id="capsuleCanvas"></canvas>
  <div class="stage-hud"><span class="badge" style="background:#07140fbb;color:${e.p?paths.find(p=>p.id===e.p).color:G}">${e.p?T(...paths.find(p=>p.id===e.p).role):T('Направление не выбрано','Напрямок не обрано','No direction yet')}</span>
  <span class="badge" style="background:#07140fbb">${T('Мутаций','Мутацій','Mutations')}: ${evoCount(i)}</span></div>
  <div class="stage-bottom"><h1 class="hero-name">${evoName(i)||nameOf(i)}</h1></div>
 </div>
 ${LAB?labPanel(i):''}
 <div class="card evo-card">
  <div class="between"><h3 class="text-lg">${T('Направление','Напрямок','Direction')}</h3><span class="badge green">${steps}/4</span></div>
  <p class="note mt-1">${e.p?T('Мутация IV превращает в финальную форму и меняет ульту.','Мутація IV перетворює на фінальну форму й змінює ульту.','Mutation IV gives the final form and changes the ultimate.')
   :T('Выбери одно из трёх. Нажми на мутацию, чтобы посмотреть её на герое.','Обери один із трьох. Натисни на мутацію, щоб побачити її на герої.','Pick one of three. Tap a mutation to see it on the hero.')}</p>
  <div class="evo-grid">
   ${paths.map(p=>`<div class="evo-head ${e.p&&e.p!==p.id?'dim':''}" style="--pc:${p.color}"><b>${T(...p.n)}</b><span>${T(...p.role)}</span></div>`).join('')}
   ${[0,1,2,3].map(k=>`
    <div class="evo-step"><b>${ROMAN[k]}</b><span class="${S.native[i]<PATH_GATE[k]?'red':''}">${T('уровень','рівень','level')} ${PATH_GATE[k]}</span>${steps>k?`<span class="green">${T('есть','є','done')}</span>`:costRow(PATH_COST[k])}</div>
    ${paths.map(p=>`<div class="evo-cell ${e.p&&e.p!==p.id?'dim':''}" style="--pc:${p.color}">
     ${k?links(p,k,e):''}<div class="evo-pair">${p.steps[k].map(n=>nodeBtn(i,p.id+'.'+n.id,n,k===3)).join('')}</div></div>`).join('')}`).join('')}
  </div>
 </div>
 ${BODY.map((b,pi)=>`<div class="card evo-card">
  <div class="between"><h3 class="text-lg">${T(...b.n)}</h3><span class="badge green">${readBody(e,pi).filter(Boolean).length}/4</span></div>
  <p class="note mt-1">${T('На каждой ступени одно из двух, уровни 1–10.','На кожному щаблі одне з двох, рівні 1–10.','One of two at every tier, levels 1–10.')}</p>
  <div class="evo-body" style="--pc:${pi?'#7fd0e8':'#ffcb47'}">${b.tiers.map((t,k)=>`<div class="evo-tier">
   <div class="evo-step"><b>${ROMAN[k]}</b><span class="${S.native[i]<BODY_GATE[k]?'red':''}">LV.${BODY_GATE[k]}</span></div>
   ${nodeBtn(i,t[0].id,t[0])}<span class="evo-or">${T('или','або','or')}</span>${nodeBtn(i,t[1].id,t[1])}</div>`).join('')}</div></div>`).join('')}
 <div class="card">
  <h3 class="text-lg">${T('Что даёт древо сейчас','Що дає древо зараз','What the tree gives now')}</h3>
  ${lines.length?`<ul class="evo-lines">${lines.map(x=>`<li>${x}</li>`).join('')}</ul>`:`<p class="small muted mt-2">${T('Пока ничего: вырасти первую мутацию.','Поки нічого: вирости першу мутацію.','Nothing yet: grow the first mutation.')}</p>`}
  ${evoCount(i)?`<div class="mt-3">${btn(T('Сбросить древо','Скинути древо','Reset the tree'),'evoReset','','ghost full')}</div>`:''}
 </div>`;
}

/* ---------- окно мутации ---------- */
/* вид героя, если эту мутацию вырастить: для направления показываем всю ветку до неё */
function previewEvo(i,ref){
 const f=findNode(i,ref),e=JSON.parse(JSON.stringify(evoOf(i)));
 if(f.kind==='path'){
  if(e.p!==f.path.id){e.p=f.path.id;e.s=''}
  e.s=e.s.slice(0,Math.max(0,f.step-1));
  while(e.s.length<f.step-1)e.s+='a';
  if(f.step)e.s+=f.k?'b':'a';
 }else{
  const a=readBody(e,f.pi);
  for(let t=0;t<f.step;t++)a[t]=a[t]||null;
  a[f.step]={side:f.k?'b':'a',k:f.k,lv:a[f.step]?a[f.step].lv:1};
  /* запись в сохранении не допускает пропусков, а для показа они не мешают */
  e.b[f.pi]=a.map(x=>x?x.side+x.lv.toString(16):'--').join('');
 }
 return e;
}
export const sheetLook=()=>evoSheet&&!/^g\d/.test(evoSheet)?fullLook(S.selected,evoLook(S.selected,previewEvo(S.selected,evoSheet))):null;
export function openNode(ref){
 const i=S.selected,s=nodeState(i,ref),f=s.f;if(!f)return;
 setEvoSheet(ref);
 const n=f.node,path=f.kind==='path',lv=s.lv||1;
 const eff=path?n.eff:levelEff(n.eff,s.st==='owned'?lv:s.st==='other'?lv:1);
 const next=!path&&s.st==='owned'&&s.cost?effLines(levelEff(n.eff,lv+1)):null;
 const now=effLines(eff);
 let act='',note='';
 const miss=c=>{const m=missing(c),o=[];
  if(m.gold)o.push(`${fmt(m.gold)} ${T('золота','золота','gold')}`);if(m.dna)o.push(`${fmt(m.dna)} ${T('ДНК','ДНК','DNA')}`);if(m.tr)o.push(trWord(m.tr));
  return o.length?`<p class="small red text-center mt-2">${T('Не хватает: ','Не вистачає: ','Missing: ')}${o.join(', ')}</p>`:''};
 if(s.st==='owned'&&!path){
  act=s.cost?btn(`${T('Поднять до','Підняти до','Raise to')} LV.${lv+1} ${costRow(s.cost)}`,'evoGrow',ref,'greenbtn full',!canPay(s.cost))+miss(s.cost)
   :`<p class="green text-center">${T('Максимальный уровень','Максимальний рівень','Max level')}</p>`;
 }else if(s.st==='owned')act=`<p class="green text-center">${icon('check',16,G)} ${T('Уже выращена','Уже вирощена','Already grown')}</p>`;
 else if(s.st==='open'){
  if(s.gated){
   act=btn(`${T('Нужен уровень героя','Потрібен рівень героя','Hero level')} LV.${s.gate}`,'evoGrow',ref,'greenbtn full',true)
    +`<div class="mt-2">${btn(T('Поднять уровень','Підняти рівень','Level up'),'evoTab',2,'cyanbtn full')}</div>`;
  }else{
   act=btn(`${T('Вырастить','Виростити','Grow')} ${costRow(s.cost)}`,'evoGrow',ref,'greenbtn full',!canPay(s.cost))+miss(s.cost);
   if(s.cost.tr&&!missing(s.cost).tr)note+=`<p class="note mt-2">${T('Уйдут: ','Підуть: ','Spent: ')}${trophiesFor(s.cost.tr).map(p=>p.r?partName(p.r):serumName(p)).join(', ')}</p>`;
  }
  if(path&&f.step===0)note+=`<p class="note mt-2">${T('Направление одно на героя: два других закроются до сброса.','Напрямок один на героя: два інші закриються до скидання.','One direction per hero: the other two close until a reset.')}</p>`;
  else note+=`<p class="note mt-2">${T(`«${T(...f.other.n)}» закроется`,`«${T(...f.other.n)}» закриється`,`“${T(...f.other.n)}” will close`)}${path?T(' до сброса.',' до скидання.',' until a reset.'):T(', но сторону можно сменить.',', але бік можна змінити.',', but you can switch sides.')}</p>`;
 }else if(s.st==='other'){
  act=s.swap?btn(`${T('Сменить на эту','Змінити на цю','Switch to this')} ${costRow(s.swap)}`,'evoSwap',ref,'cyanbtn full',!canPay(s.swap))+miss(s.swap)
   :`<p class="small muted text-center">${T('Выбрано другое. Сменить можно через сброс древа.','Обрано інше. Змінити можна через скидання древа.','Another one is chosen. Reset the tree to change it.')}</p>`;
  if(s.swap)note=`<p class="note mt-2">${T(`Уровень LV.${lv} останется.`,`Рівень LV.${lv} залишиться.`,`Level LV.${lv} stays.`)}</p>`;
 }else act=`<p class="small muted text-center">${icon('lock',14)} ${T(`Сначала вырасти ступень ${ROMAN[f.step-1]}`,`Спочатку вирости щабель ${ROMAN[f.step-1]}`,`Grow tier ${ROMAN[f.step-1]} first`)}</p>`;
 modal(T(...n.n),`
  <div class="evo-stage sheet-stage" id="sheetStage"><span class="evo-pic huge" style="display:none"></span></div>
  <div class="between mt-2"><span class="label">${path?T(...f.path.n):T(...f.part.n)} · ${ROMAN[f.step]}</span>
   ${!path&&(s.st==='owned'||s.st==='other')?`<span class="badge green">LV.${lv}/${BODY_MAX}</span>`:''}</div>
  <p class="small mt-1">${T(...n.look)}</p>
  <ul class="evo-lines">${now.map((x,k)=>`<li>${x}${next&&next[k]!==x?` <span class="green">→ ${next[k].replace(/^[^\d]*(?=\d)/,'')}</span>`:''}</li>`).join('')}
   ${n.ult?`<li><b class="gold">${T('Ульта','Ульта','Ultimate')} «${T(...n.ult.n)}»:</b> ${T(...n.ult.d)}</li>`:''}</ul>
  <div class="mt-3">${act}</div>${note}`);
 mountSheet(ref);
}
function mountSheet(ref){
 const st=$('sheetStage');if(!st)return;
 if(mountCapsule(st))return;
 const pic=st.querySelector('.evo-pic'),k=ORDER[ref]??0;      /* без 3D показываем картинку */
 pic.style.display='block';pic.style.backgroundPosition=`${(k%8)/7*100}% ${Math.floor(k/8)/4*100}%`;
}
export function mountTreeStage(){const st=$('evoStage');return !!st&&mountCapsule(st)}

/* ---------- действия ---------- */
export function evoGrow(ref){
 const i=S.selected,had=evoCount(i);
 if(!growNode(i,ref,removeItem))return error();
 SFX.ascend();haptic('success');
 toast(evoCount(i)>had?T('Мутация выросла!','Мутація виросла!','Mutation grown!'):T('Мутация стала сильнее','Мутація стала сильнішою','Mutation is stronger'));
 return true;
}
export function evoSwap(ref){
 if(!swapNode(S.selected,ref))return error();
 SFX.mutation();haptic('success');toast(T('Сторона сменилась','Бік змінено','Side switched'));
 return true;
}
export function resetModal(){
 const i=S.selected,r=resetRefund(i),ad=resetRefund(i,true);
 modal(T('Сбросить древо?','Скинути древо?','Reset the tree?'),`
  <p class="small mb-3">${r.free?T('Первый сброс бесплатный: вернётся всё золото и вся ДНК.','Перше скидання безкоштовне: повернеться все золото й уся ДНК.','The first reset is free: all gold and DNA come back.')
   :T(`Вернётся ${Math.round(r.k*100)}% золота и ДНК.`,`Повернеться ${Math.round(r.k*100)}% золота й ДНК.`,`${Math.round(r.k*100)}% of gold and DNA comes back.`)}
   ${T('Потраченные части не возвращаются.','Витрачені частини не повертаються.','Spent parts do not come back.')}</p>
  ${btn(`${T('Сбросить и вернуть','Скинути й повернути','Reset and get back')} ${costRow(r)}`,'evoResetDo','','redbtn full')}
  ${!r.free&&!S.premium?`<div class="mt-2">${btn(`${T('За рекламу','За рекламу','With an ad')} ${costRow(ad)}`,'evoResetDo','ad','cyanbtn full')}</div>`:''}`);
}
export function resetDo(ad){resetEvo(S.selected,ad);SFX.mutation();haptic('success');closeModal();toast(T('Древо сброшено','Древо скинуто','Tree reset'))}

/* ---------- песочница (?lab=1) ----------
   Отдельное сохранение: ресурсы бесконечные, формы открываются одним нажатием */
export function labStart(){
 if(!LAB)return;
 S.gold=Math.max(S.gold,900000);S.dna=Math.max(S.dna,90000);S.gems=Math.max(S.gems,900);S.energy=Math.max(S.energy,99);
 S.native=S.native.map(()=>5);S.unlocked=[0,1,2,3,4,5,6,7];S.tutorialDone=true;S.second=true;S.premium=true;   /* в песочнице без рекламных пауз */
 while(S.inventory.length<24)S.inventory.push(newPart(S.inventory.length%16));
 S.bits=S.bits.map(v=>Math.max(v,9));S.bitsM=S.bitsM.map(v=>Math.max(v,1));
 save();
}
function labPanel(i){
 return `<div class="card evo-lab"><div class="between"><b class="gold">${T('Песочница','Пісочниця','Sandbox')}</b><span class="tiny muted">${T('настоящий прогресс не тронут','справжній прогрес не зачеплено','real progress untouched')}</span></div>
 <p class="note mt-1">${T('Готовые формы одним нажатием','Готові форми одним натисканням','Finished forms in one tap')}</p>
 <div class="evo-chips">${TREES[i].paths.flatMap(p=>p.steps[3].map((n,k)=>btn(T(...n.n),'labForm',p.id+':'+(k?'bbb':'aaa'),'ghost'))).join('')}</div>
 <div class="evo-chips mt-2">${btn(T('Голова и спина LV.10','Голова і спина LV.10','Head and back LV.10'),'labBody','a','ghost')}${btn(T('Другой набор','Інший набір','Other set'),'labBody','b','ghost')}${btn(T('Чистый гусь','Чистий гусак','Plain goose'),'labClear','','ghost')}</div>
 <p class="note mt-2">${T('Соперники как в лиге','Суперники як у лізі','Opponents as in league')}: <b>${leagueName(league())}</b></p>
 <div class="evo-chips">${LEAGUES.map((l,k)=>btn(leagueName(k),'labLeague',k,league()===k?'active':'ghost')).join('')}</div></div>`;
}
export function labForm(v){const [p,s]=v.split(':');Object.assign(evoOf(S.selected),{p,s})}
export function labBody(side){const e=evoOf(S.selected);BODY.forEach((b,pi)=>writeBody(e,pi,b.tiers.map(()=>({side,lv:10}))))}
export function labClear(){S.evo[S.selected]=blankEvo()}
export function labLeague(n){S.mmr[0]=LEAGUES[n].mmr}
