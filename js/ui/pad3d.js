/* ============================================================
   Экран объёмного боя: арена на весь экран, слева стик, справа кнопки.
   Стик появляется там, куда лёг палец. Короткий взмах — уклонение.
   Короткое касание земли — герой бежит туда сам в обход камней, касание врага — удар.
   Кнопки срабатывают от касания, а не от отпускания: так их можно
   нажимать, пока другой палец держит стик.
   ============================================================ */
import { T } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { S } from '../core/save.js';
import { $ } from '../core/utils.js';
import { use3D } from '../render3d/scenes.js';
import { combatDodge } from '../battle/engine.js';
import { pointAt } from '../render3d/arena3d.js';
import { fullPad } from '../game/goals.js';
import { getItem, hasSlot } from '../game/rules.js';
import { goTo } from '../battle/space.js';
import { battle } from './state.js';

/* объёмный бой: включён в настройке боя, нужен WebGL. В адресе: ?fight=3d или ?fight=old */
export function fight3D(){
 const m=/[?&]fight=(3d|old)\b/.exec(location.search);
 if(m)return m[1]==='3d';
 return S.fight3d!==false&&use3D();
}
const ROLL='<path d="M4 15a8 8 0 1 1 3 4"/><path d="M4 21v-6h6"/>',LEAP='<path d="M4 19c1-9 6-13 14-11"/><path d="M14 4l5 4-4 5"/><path d="M4 21h7"/>',CROSS='<path d="M5 4l12 12M19 4L7 16M4 20l3-3M20 20l-3-3"/>';
const svg=(d,s)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const key=(a,pic,label,extra='')=>`<button data-a="${a}" class="combat-btn k3 ${a}${a==='autofight'&&S.autofight?' active':''}"><div class="cd" id="cd-${a}"></div>${pic}<span>${label}</span>${extra}</button>`;
/* первые три боя: по одной подсказке. Счёт идёт с 2, чтобы их увидели и те, кто играл на прежней арене */
const TIPS=()=>[
 [T('Палец слева: бегай по полю','Палець зліва: бігай полем','Left thumb: run around the field'),T('Коснись земли, и герой добежит туда сам. Держи «Атаку», и он догонит врага.','Торкнися землі, і герой добіжить туди сам. Тримай «Атаку», і він наздожене ворога.','Tap the ground and your hero runs there. Hold Attack and it chases the foe.')],
 [T('Прячься за камнями','Ховайся за камінням','Hide behind rocks'),T('Красное на земле: сюда придёт сильный удар. Укрытие его остановит, а враг врежется и застынет.','Червоне на землі: сюди прийде сильний удар. Укриття його зупинить, а ворог вріжеться й завмре.','Red on the ground: a heavy strike lands here. Cover stops it, and the foe crashes and is stunned.')],
 [T('Бей по предметам с белым кольцом','Бий по предметах із білим кільцем','Hit things with a white ring'),T('Они летят во врага. Световые столбы лечат, заряжают ульту и дают силу: успей первым.','Вони летять у ворога. Світлові стовпи лікують, заряджають ульту й дають силу: встигни першим.','They fly at the foe. Light beams heal, charge your ult and give might: get there first.')]
];
function tip3(){const q=TIPS()[Math.max(2,S.tips3d||0)-2];return q?`<div class="tip3" id="tip3"><b>${q[0]}</b><span>${q[1]}</span></div>`:''}
export function pad3D(){
 const all=fullPad(),serum=[0,1].some(i=>hasSlot(i)&&getItem(S.slots[i])?.q>0);       /* лишних кнопок в бою нет: сыворотка — только если она есть */
 return `
 <div class="battle-screen b3d">
 <div class="arena-wrap" id="arenaWrap"><canvas id="arena"></canvas></div>
 <div class="hud3">
  <div class="hud3-row">
   <div class="hud3-side"><b id="pName"></b>
    <div class="hp"><i class="ghost" id="pGhost"></i><i id="pHealth"></i></div>
    <div class="tiny"><span id="pHP"></span></div></div>
   <button class="hud3-mid" data-a="retreat" aria-label="${T('Сдаться','Здатися','Surrender')}">${icon('pause',20)}<span id="battleClock">00:00</span></button>
   <div class="hud3-side right"><b id="eName"></b>
    <div class="hp enemy"><i class="ghost" id="eGhost"></i><i id="eHealth"></i></div>
    <div class="tiny"><span id="eHP"></span></div></div>
  </div>
  <div class="buffbars"><div class="buffbar" id="pBuffs"></div><div class="buffbar right" id="eBuffs"></div></div>
  <div id="battleLog" class="log3"></div>
  <button class="why3" id="why3" data-a="retry3d" hidden></button>
 </div>
 <div class="buff-banner" id="buffBanner"></div>
 <div class="pad3" id="pad3">
  <div class="stick3" id="stick3"><i></i></div>
  <div class="slots3" id="combatSlots" ${serum?'':'hidden'}></div>
  ${all?key('autofight',icon(S.autofight?'pause':'play',18),T('Авто','Авто','Auto')):''}
  ${serum?key('mutate',icon('flask',22),T('Мутация','Мутація','Mutation')):''}
  ${key('ultimate',icon('bolt',28),T('Ульта','Ульта','Ultimate'))}
  ${all?key('block',icon('shield',21),T('Блок','Блок','Block')):''}
  ${key('parry',svg(CROSS,24),T('Отбить','Відбити','Parry'),'<div class="pring" id="parryRing"></div>')}
  ${all?key('jump',svg(LEAP,22),T('Прыжок','Стрибок','Leap')):''}
  ${key('dodge',svg(ROLL,22),T('Уклон','Ухил','Dodge'))}
  ${key('attack',icon('claw',36),T('Атака','Атака','Attack'))}
 </div>
 ${tip3()}
 </div>`;
}
export function bindPad(){
 const root=document.querySelector('.battle-screen.b3d'),stick=$('stick3');if(!root||!stick)return;
 S.tips3d=Math.min(5,Math.max(2,S.tips3d||0)+1);
 const knob=stick.firstElementChild,RAD=46;let hold=0,holdId=null,id=null,x0=0,y0=0,t0=0;
 const put=(x,y)=>{if(battle?.space){battle.space.stick.x=x;battle.space.stick.y=y}};
 const show=(dx,dy)=>{knob.style.transform=`translate(${dx}px,${dy}px)`};
 root.addEventListener('pointerdown',e=>{
  const k=e.target.closest?.('.k3,.slots3 [data-a]');
  /* «Атаку» можно держать: удары идут сами, пока палец на кнопке */
  if(k?.dataset.a==='attack'){clearInterval(hold);hold=setInterval(()=>{if(!k.isConnected)return clearInterval(hold);document.dispatchEvent(new CustomEvent('combat-tap',{detail:{a:'attack',v:'hold'}}))},110);holdId=e.pointerId}
  if(k){e.preventDefault();if(!k.disabled)document.dispatchEvent(new CustomEvent('combat-tap',{detail:{a:k.dataset.a,v:k.dataset.v||''}}));k.classList.add('down');setTimeout(()=>k.classList.remove('down'),130);return}
  if(id!==null||e.target.closest?.('[data-a]'))return;
  id=e.pointerId;x0=e.clientX;y0=e.clientY;t0=e.timeStamp;$('tip3')?.classList.add('off');
  const r=root.getBoundingClientRect();
  stick.style.left=Math.max(58,Math.min(r.width-58,x0-r.left))+'px';stick.style.top=Math.max(120,Math.min(r.height-58,y0-r.top))+'px';stick.classList.add('on');show(0,0);
  try{root.setPointerCapture(id)}catch{}
 });
 root.addEventListener('pointermove',e=>{
  if(e.pointerId!==id)return;
  let dx=e.clientX-x0,dy=e.clientY-y0;const l=Math.hypot(dx,dy);if(l>RAD){dx*=RAD/l;dy*=RAD/l}
  show(dx,dy);const k=Math.min(1,l/RAD);put(k<.16?0:dx/RAD,k<.16?0:-dy/RAD);
 });
 const end=e=>{
  if(e.pointerId===holdId){clearInterval(hold);holdId=null}
  if(e.pointerId!==id)return;id=null;
  const dx=e.clientX-x0,dy=e.clientY-y0;
  if(e.type==='pointerup'&&e.timeStamp-t0<230&&Math.hypot(dx,dy)>26)combatDodge(dx,-dy);     /* взмах */
  else if(e.type==='pointerup'&&e.timeStamp-t0<260&&Math.hypot(dx,dy)<12&&battle?.space&&!battle.ended){
   const q=pointAt(e.clientX,e.clientY);
   if(q?.foe)document.dispatchEvent(new CustomEvent('combat-tap',{detail:{a:'attack',v:''}}));
   else if(q)goTo(q.x,q.z);
  }
  put(0,0);show(0,0);stick.classList.remove('on');stick.style.left=stick.style.top='';
 };
 root.addEventListener('pointerup',end);root.addEventListener('pointercancel',end);
 /* обычный click у этих кнопок гасим: они уже сработали от касания */
 root.addEventListener('click',e=>{if(e.detail!==0&&e.target.closest?.('.k3,.slots3 [data-a]'))e.stopPropagation()});
 root.addEventListener('contextmenu',e=>e.preventDefault());
}
