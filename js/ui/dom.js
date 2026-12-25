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
export function modal(title,content,closable=true){
 $('overlay').innerHTML=`<section class="sheet">
 <div class="between mb-4"><h2 class="text-xl font-semibold">${title}</h2>
 ${closable?`<button class="btn ghost" data-a="close">${icon('close')}</button>`:''}</div>
 ${content}</section>`;
 $('overlay').classList.add('open');
 overlayOpen=true;
}
export function closeModal(){
 $('overlay').classList.remove('open');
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
