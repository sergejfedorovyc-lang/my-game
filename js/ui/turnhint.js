/* ============================================================
   Телефон стоит, а игра лежит (автоповорот выключен или ещё не сработал): один раз показываем, как его держать.
   Подсказка нарисована прямо для того, кто держит телефон стоя, поэтому повёрнута обратно (css/wide.css).
   ============================================================ */
import { T } from '../core/i18n.js';
import { shape } from '../core/shape.js';
const KEY='genesis_turned';
const seen=()=>{try{return localStorage.getItem(KEY)==='1'}catch{return false}};
export const turnSeen=()=>{try{localStorage.setItem(KEY,'1')}catch{}turnHint()};
export function turnHint(){
 const old=document.getElementById('turnHint');
 if(old&&!shape.turn&&shape.wide){try{localStorage.setItem(KEY,'1')}catch{}}         /* положил телефон, экран повернулся сам */
 if(!shape.turn||seen()){old?.remove();return}
 if(old)return;
 const d=document.createElement('div');d.id='turnHint';
 d.innerHTML=`<div class="th-card" role="dialog" aria-modal="true">
 <svg class="th-phone" width="84" height="84" viewBox="0 0 84 84" fill="none" aria-hidden="true"><rect x="25" y="10" width="34" height="64" rx="7" fill="#223638" stroke="#f2f5ee" stroke-width="4"/><path d="M37 66h10" stroke="#f2f5ee" stroke-width="4" stroke-linecap="round"/></svg>
 <h2>${T('Положи телефон набок','Поклади телефон набік','Turn your phone sideways')}</h2>
 <p>${T('Теперь игра широкая: так видно больше поля боя. Верх телефона поверни влево.','Тепер гра широка: так видно більше поля бою. Верх телефона поверни ліворуч.','The game is wide now, so you see more of the battlefield. Turn the top of the phone to the left.')}</p>
 <button class="btn greenbtn full" data-a="turnSeen">${T('Понятно','Зрозуміло','Got it')}</button>
 <button class="btn ghost full" data-a="screen" data-v="1">${T('Играть стоя','Грати стоячи','Play upright')}</button></div>`;
 document.body.appendChild(d);
}
