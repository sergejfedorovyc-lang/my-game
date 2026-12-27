import { paintPics } from '../art/pics.js';
import { haptic } from '../audio/audio.js';
import { T } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { $, clamp, esc } from '../core/utils.js';
import { G } from '../data/colors.js';
import { evoSheet, setEvoSheet } from './state.js';

export let toastTimer;
export function toast(text){
 $('toast').textContent=text;
 $('toast').classList.add('show');
 clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2700);
}
export function error(text){
 haptic('error');
 toast(text||T('Недостаточно ресурсов','Недостатньо ресурсів','Not enough resources'));
}
export let overlayOpen=false;
/* окно снизу. cls — вид всего слоя: «result» — итог боя поверх арены, без рамки */
export function modal(title,content,closable=true,cls=''){
 $('overlay').innerHTML=`<section class="sheet" role="dialog" aria-modal="true">
 ${title||closable?`<div class="between mb-3"><h2>${title}</h2>
 ${closable?`<button class="shut-x" data-a="close" aria-label="${T('Закрыть','Закрити','Close')}">${icon('close',20)}</button>`:''}</div>`:''}
 ${content}</section>`;
 $('overlay').className='open'+(cls?' '+cls:'');
 overlayOpen=true;paintPics($('overlay'));
}
export function closeModal(){
 $('overlay').className='';
 $('overlay').innerHTML='';
 overlayOpen=false;
 if(evoSheet){setEvoSheet(null);document.dispatchEvent(new Event('evo-sheet-closed'))}   /* вернуть 3D-холст на экран древа */
}
export function btn(text,action,value='',style='',disabled=false){
 return `<button class="btn ${style}" data-a="${action}" data-v="${esc(value)}"
 ${disabled?'disabled':''}>${text}</button>`;
}
export function segment(items,active,action){
 return `<div class="segment">${items.map((x,i)=>
 `<button class="${active===i?'active':''}" data-a="${action}" data-v="${i}">${x}</button>`
 ).join('')}</div>`;
}
export function statBar(percent,color=G){
 return `<div class="bar"><i style="width:${clamp(percent,0,100)}%;background:${color}"></i></div>`;
}
