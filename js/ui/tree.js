/* ============================================================
   Экран древа эволюции.
   Сверху живой 3D-герой, ниже три пути картинками финальных форм:
   видно, кем станет зверь. Под ними ступени раскрытого пути, на каждой
   развилке две картинки. Нажатие на мутацию открывает окно: герой с этой
   мутацией, что она даёт, цена и кнопка «Вырастить».
   ============================================================ */
import { SFX, haptic } from '../audio/audio.js';
import { mountCapsule } from '../render3d/scenes.js';
import { T } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { LAB, S, save } from '../core/save.js';
import { $, fmt } from '../core/utils.js';
import { G, Y } from '../data/colors.js';
import { PLAY, inPlay } from '../data/cast.js';
import { BODY, BODY_GATE, BODY_MAX, PATH_COST, PATH_GATE, TREES, bodyCost } from '../data/evolution.js';
import { nameOf } from '../data/heroes.js';
import { PARTS } from '../data/parts.js';
import { blankEvo, canPay, effLines, evoCount, evoEffects, evoLook, evoName, evoOf, evoSteps, findNode, fullLook, growNode, levelEff, missing, nodeState, readBody, resetEvo, resetRefund, swapNode, trophiesFor, writeBody } from '../game/evo.js';
import { partName } from '../game/genome.js';
import { removeItem } from '../game/progress.js';
import { leagueName, LEAGUES, league, newPart, partName as serumName } from '../game/rules.js';
import { btn, closeModal, error, modal, toast } from './dom.js';
import { evoSheet, evoWay, setEvoSheet } from './state.js';
import { picStyle, thumb } from './thumbs.js';

const costRow=c=>`<span class="evo-cost">${icon('gold',16,Y)} ${fmt(c.gold)} ${icon('dna',16,G)} ${fmt(c.dna)}${c.tr?` ${icon('chest',16,'#c3d1cb')} ${c.tr}`:''}</span>`;
const trWord=n=>T(n+' '+(n%10===1&&n%100!==11?'часть зверя':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'части зверей':'частей зверей'),
 n+' '+(n%10===1&&n%100!==11?'частина звіра':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'частини звірів':'частин звірів'),n+(n===1?' animal part':' animal parts'));

const cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
/* картинка мутации, имя и первый её эффект */
function nodeBtn(i,ref,n,body=false){
 const s=nodeState(i,ref),ready=s.st==='open'&&!s.gated&&canPay(s.cost);
 const mark=s.st==='owned'?(s.lv?`<b class="evo-lv">${s.lv}</b>`:`<b class="evo-lv">${icon('check',14)}</b>`)
  :s.st==='locked'||s.gated?`<b class="evo-lv off">${icon('lock',12)}</b>`:ready?`<b class="evo-lv go">${icon('plus',14)}</b>`:'';
 const eff=n.ult?T('новая ульта','нова ульта','new ultimate'):effLines(body?levelEff(n.eff,s.lv||1):n.eff)[0]||'';
 return `<button class="evo-node ${s.st}${s.gated?' gated':''}${ready?' ready':''}" data-a="evoNode" data-v="${ref}">
 <span class="evo-ring">${thumb(i,ref)}${mark}</span><span class="evo-name">${T(...n.n)}<small>${cap(eff)}</small></span></button>`;
}
/* одна ступень: номер, уровень героя и цена, под ними одна или две картинки */
const rung=(k,cls,head,nodes)=>`<div class="rung ${cls}"><span class="num">${k+1}</span><div><div class="rung-h">${head}</div><div class="picks one">${nodes.join('')}</div></div></div>`;
const lvNeed=(i,g)=>S.native[i]<g?`<span class="red">${T(`Нужен уровень ${g}`,`Потрібен рівень ${g}`,`Needs level ${g}`)}</span>`:'';
export const wayOf=(i,e=evoOf(i))=>evoWay??Math.max(0,TREES[i].paths.findIndex(p=>p.id===e.p));
export function treeView(i){
 const e=evoOf(i),paths=TREES[i].paths,steps=evoSteps(i,e),lines=effLines(evoEffects(i)),way=wayOf(i,e),mine=paths.find(p=>p.id===e.p);
 const fin=p=>p.steps[3][e.p===p.id&&e.s[2]==='b'?1:0];
 let list;
 if(way<3){
  const p=paths[way],here=e.p===p.id,other=e.p&&!here;
  list=`<div class="between mb-3"><div><h3 class="text-lg">${T(...p.n)}</h3><p class="tiny muted">${T(...p.role)}</p></div>${here?`<span class="badge">${steps} ${T('из','з','of')} 4</span>`:''}</div>
  ${other?`<p class="note mb-3">${T(`Ты растишь путь «${T(...mine.n)}». Другой откроется после сброса древа.`,`Ти ростиш шлях «${T(...mine.n)}». Інший відкриється після скидання древа.`,`You are growing ${T(...mine.n)}. Reset the tree to open another one.`)}</p>`:''}
  ${p.steps.map((st,k)=>{const done=here&&steps>k,next=!other&&steps===k;
   return rung(k,done?'done':next?'next':'',done?`<span class="green">${T('Выращено','Вирощено','Grown')}</span>`:(lvNeed(i,PATH_GATE[k])||(k===3?`<span>${T('Финальная форма','Фінальна форма','Final form')}</span>`:st.length>1?`<span>${T('Одно из двух','Одне з двох','One of two')}</span>`:`<span>${T('Начало пути','Початок шляху','The first step')}</span>`))+costRow(PATH_COST[k]),st.map(n=>nodeBtn(i,p.id+'.'+n.id,n)))}).join('')}`;
 }else{
  const b=BODY[way-3],rb=readBody(e,way-3);
  list=`<div class="between mb-3"><div><h3 class="text-lg">${T(...b.n)}</h3><p class="tiny muted">${T('На каждой ступени одно из двух. Каждое растёт до 10 уровня.','На кожному щаблі одне з двох. Кожне росте до 10 рівня.','One of two at every step. Each grows to level 10.')}</p></div></div>
  ${b.tiers.map((t,k)=>rung(k,rb[k]?'done':k===rb.findIndex(x=>!x)?'next':'',rb[k]?`<span class="green">${T('Выращено, уровень','Вирощено, рівень','Grown, level')} ${rb[k].lv}</span>`:(lvNeed(i,BODY_GATE[k])||`<span>${T('Одно из двух','Одне з двох','One of two')}</span>`)+costRow(bodyCost(k,1)),t.map(n=>nodeBtn(i,n.id,n,true)))).join('')}`;
 }
 return `
 <div id="evoStage" class="evo-stage mt-3" data-bottom="52"><canvas id="capsuleCanvas"></canvas>
  <div class="plate"><h1>${evoName(i)||nameOf(i)}</h1></div></div>
 ${LAB?labPanel(i):''}
 <h3 class="text-lg">${e.p?T('Путь мутаций','Шлях мутацій','Mutation path'):T('Кем станет?','Ким стане?','What will it become?')}</h3>
 <div class="ways">${paths.map((p,k)=>`<button class="way ${way===k?'on':''} ${e.p&&e.p!==p.id?'shut':''}" style="--pc:${p.color}" data-a="evoWay" data-v="${k}" aria-pressed="${way===k}">
  ${thumb(i,p.id+'.'+fin(p).id)}${e.p===p.id?`<span class="mine">${T('мой','мій','mine')}</span>`:''}<b>${T(...p.n)}</b></button>`).join('')}</div>
 <div class="ways two">${BODY.map((b,pi)=>{const got=readBody(e,pi).filter(Boolean).length,t=b.tiers[Math.min(3,Math.max(0,got-1))][readBody(e,pi)[Math.max(0,got-1)]?.k||0];
  return `<button class="way ${way===pi+3?'on':''}" style="--pc:${pi?'#6fb7e9':'#f2c14e'}" data-a="evoWay" data-v="${pi+3}" aria-pressed="${way===pi+3}">${thumb(i,t.id)}<span class="grow"><b>${T(...b.n)}</b><span>${got} ${T('из','з','of')} 4</span></span></button>`}).join('')}</div>
 <div class="card mt-3">${list}</div>
 ${lines.length?`<div class="card"><h3 class="text-lg">${T('Что уже даёт древо','Що вже дає древо','What the tree gives now')}</h3>
  <ul class="evo-lines">${lines.map(x=>`<li>${cap(x)}</li>`).join('')}</ul>
  <div class="mt-3">${btn(T('Сбросить древо','Скинути древо','Reset the tree'),'evoReset','','ghost full')}</div></div>`:''}`;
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
  act=s.cost?btn(`${T(`До уровня ${lv+1}`,`До рівня ${lv+1}`,`To level ${lv+1}`)} ${costRow(s.cost)}`,'evoGrow',ref,'greenbtn full',!canPay(s.cost))+miss(s.cost)
   :`<p class="green text-center">${T('Максимальный уровень','Максимальний рівень','Max level')}</p>`;
 }else if(s.st==='owned')act=`<p class="green text-center">${icon('check',16,G)} ${T('Уже выращена','Уже вирощена','Already grown')}</p>`;
 else if(s.st==='open'){
  if(s.gated){
   act=btn(T(`Нужен уровень героя ${s.gate}`,`Потрібен рівень героя ${s.gate}`,`Needs hero level ${s.gate}`),'evoGrow',ref,'greenbtn full',true)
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
  if(s.swap)note=`<p class="note mt-2">${T(`Уровень ${lv} останется.`,`Рівень ${lv} залишиться.`,`Level ${lv} stays.`)}</p>`;
 }else act=`<p class="small muted text-center">${icon('lock',14)} ${T(`Сначала вырасти ступень ${f.step}`,`Спочатку вирости щабель ${f.step}`,`Grow step ${f.step} first`)}</p>`;
 modal(T(...n.n),`
  <div class="evo-stage sheet-stage" id="sheetStage"><span class="evo-pic huge" style="display:none"></span></div>
  <div class="between mt-2"><span class="label">${path?T(...f.path.n):T(...f.part.n)}, ${T('ступень','щабель','step')} ${f.step+1}</span>
   ${!path&&(s.st==='owned'||s.st==='other')?`<span class="badge">${T('Уровень','Рівень','Level')} ${lv} ${T('из','з','of')} ${BODY_MAX}</span>`:''}</div>
  <p class="small mt-1">${T(...n.look)}</p>
  <ul class="evo-lines">${now.map((x,k)=>`<li>${cap(x)}${next&&next[k]!==x?` <span class="green">→ ${next[k].replace(/^[^\d]*(?=\d)/,'')}</span>`:''}</li>`).join('')}
   ${n.ult?`<li><b class="gold">${T('Ульта','Ульта','Ultimate')} «${T(...n.ult.n)}»:</b> ${T(...n.ult.d)}</li>`:''}</ul>
  <div class="mt-3">${act}</div>${note}`,true,'duo');
 mountSheet(ref);
}
function mountSheet(ref){
 const st=$('sheetStage');if(!st)return;
 if(mountCapsule(st))return;
 st.querySelector('.evo-pic').style=picStyle(S.selected,ref);      /* без 3D показываем картинку */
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
 S.native=S.native.map(()=>5);S.unlocked=[...new Set([...S.unlocked,...PLAY])];S.tutorialDone=true;S.second=true;S.premium=true;   /* в песочнице без рекламных пауз */
 const kinds=PARTS.flatMap((p,k)=>inPlay(p.donor)?[k]:[]);while(S.inventory.length<24)S.inventory.push(newPart(kinds[S.inventory.length%kinds.length]));
 S.bits=S.bits.map(v=>Math.max(v,9));S.bitsM=S.bitsM.map(v=>Math.max(v,1));
 save();
}
function labPanel(i){
 return `<div class="card evo-lab"><div class="between"><b class="gold">${T('Песочница','Пісочниця','Sandbox')}</b><span class="tiny muted">${T('настоящий прогресс не тронут','справжній прогрес не зачеплено','real progress untouched')}</span></div>
 <p class="note mt-1">${T('Готовые формы одним нажатием','Готові форми одним натисканням','Finished forms in one tap')}</p>
 <div class="evo-chips">${TREES[i].paths.flatMap(p=>p.steps[3].map((n,k)=>btn(T(...n.n),'labForm',p.id+':'+(k?'bbb':'aaa'),'ghost'))).join('')}</div>
 <div class="evo-chips mt-2">${btn(T('Голова и спина 10 ур.','Голова і спина 10 ур.','Head and back 10 ур.'),'labBody','a','ghost')}${btn(T('Другой набор','Інший набір','Other set'),'labBody','b','ghost')}${btn(T('Без мутаций','Без мутацій','No mutations'),'labClear','','ghost')}</div>
 <p class="note mt-2">${T('Соперники как в лиге','Суперники як у лізі','Opponents as in league')}: <b>${leagueName(league())}</b></p>
 <div class="evo-chips">${LEAGUES.map((l,k)=>btn(leagueName(k),'labLeague',k,league()===k?'active':'ghost')).join('')}</div></div>`;
}
export function labForm(v){const [p,s]=v.split(':');Object.assign(evoOf(S.selected),{p,s})}
export function labBody(side){const e=evoOf(S.selected);BODY.forEach((b,pi)=>writeBody(e,pi,b.tiers.map(()=>({side,lv:10}))))}
export function labClear(){S.evo[S.selected]=blankEvo()}
export function labLeague(n){S.mmr[0]=LEAGUES[n].mmr;S.hunt=null}
