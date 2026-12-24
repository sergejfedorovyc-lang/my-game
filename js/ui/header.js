import { T } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { S } from '../core/save.js';
import { user, username } from '../core/telegram.js';
import { $, clamp, dayKey, esc, fmt } from '../core/utils.js';
import { G } from '../data/colors.js';
import { LEAGUE_COLORS } from '../data/heroes.js';
import { energyText } from '../game/progress.js';
import { league, leagueName } from '../game/rules.js';
import { battle, page } from './state.js';

export function header(){
 const l=league();
 const photo=/^https:\/\//.test(user.photo_url||'')?
 `<img src="${esc(user.photo_url)}" alt="">`:icon('user',22);
 $('header').innerHTML=`
 <div class="between">
 <button class="row grow text-left" data-a="page" data-v="4">
 <span class="avatar" style="--league:${LEAGUE_COLORS[l]}">${photo}</span>
 <span class="grow">
 <b class="ellipsis block text-sm">${esc(username)}</b>
 <span class="tiny" style="color:${LEAGUE_COLORS[l]}">${leagueName(l)} · <span id="hdrMmr">${S.mmr[S.mode]}</span> MMR</span>
 </span></button>
 <div class="row">
 ${S.premium?'<span class="badge gold">PREMIUM</span>':'<span class="label">GENESIS<span class="green">.X</span></span>'}
 <button class="btn ghost relative" data-a="daily" aria-label="${T('Ежедневная награда','Щоденна нагорода','Daily reward')}">
 ${icon('calendar',20,S.lastDaily!==dayKey()?G:'#94a1b4')}
 ${S.lastDaily!==dayKey()?'<i class="live absolute top-1 right-1"></i>':''}
 </button></div></div>
 <div class="resources">
 <div class="resource gold">${icon('gold',16)}<span class="counter" id="hdrGold">${fmt(S.gold)}</span></div>
 <div class="resource green">${icon('dna',16)}<span class="counter" id="hdrDna">${fmt(S.dna)}</span></div>
 <div class="resource cyan">${icon('gem',16)}<span class="counter" id="hdrGems">${fmt(S.gems)}</span></div>
 <div class="resource" style="color:#ffad37">${icon('energy',16)}<span class="counter" id="hdrEnergy">${energyText()}</span></div>
 </div>`;
}
/* ---------- spot updates: header values without full re-render ---------- */
export let countTimers={};
export function setCounter(id,to,formatter=fmt){
 const el=$(id);if(!el)return;
 const from=Number(el.dataset.v??to);
 el.dataset.v=to;
 clearInterval(countTimers[id]);
 if(!Number.isFinite(from)||from===to||Math.abs(to-from)>99999){el.textContent=formatter(to);return}
 const shown=Number(el.textContent.replace(/[^0-9.-]/g,''))||from;
 const start=performance.now(),dur=420;
 countTimers[id]=setInterval(()=>{
  const k=clamp((performance.now()-start)/dur,0,1);
  const eased=1-Math.pow(1-k,3);
  el.textContent=formatter(Math.round(shown+(to-shown)*eased));
  if(k>=1)clearInterval(countTimers[id]);
 },33);
}
export function updateHeader(){
 if(battle||!$('hdrGold'))return;
 setCounter('hdrGold',S.gold);
 setCounter('hdrDna',S.dna);
 setCounter('hdrGems',S.gems);
 const e=$('hdrEnergy');
 if(e)e.textContent=energyText();
 const m=$('hdrMmr');
 if(m)m.textContent=S.mmr[S.mode];
}
/* ---------- floating "+N" feedback near the header ---------- */
export function floatText(text,color=G){
 const layer=document.querySelector('.fx-layer');
 if(!layer)return;
 const n=document.createElement('span');
 n.className='fx';n.textContent=text;n.style.color=color;
 n.style.left=(18+Math.random()*34)+'%';n.style.top='0px';
 layer.appendChild(n);
 setTimeout(()=>n.remove(),900);
}
export function floatDelta(before,color=G){
 const parts=[];
 if(S.gold!==before.gold)parts.push((S.gold>before.gold?'+':'')+fmt(S.gold-before.gold));
 if(S.dna!==before.dna)parts.push((S.dna>before.dna?'+':'')+fmt(S.dna-before.dna));
 if(S.gems!==before.gems)parts.push((S.gems>before.gems?'+':'')+fmt(S.gems-before.gems));
 if(parts.length)floatText(parts.join('  '),color);
}
export function snapshotResources(){return {gold:S.gold,dna:S.dna,gems:S.gems}}
export function footer(){
 const items=[
 ['capsule',T('Капсула','Капсула','Capsule')],
 ['dna',T('Эволюция','Еволюція','Evolution')],
 ['market',T('Рынок','Ринок','Market')],
 ['trophy',T('Рейтинг','Рейтинг','Rating')],
 ['user',T('Профиль','Профіль','Profile')]
 ];
 $('footer').innerHTML=`
 ${S.premium?'':`<button class="banner" data-a="premiumInfo">
 <span class="text-left"><b class="display green text-base">GENESIS // PRO</b>
 <span class="block tiny muted">${T('Без рекламы · 2-й слот','Без реклами · 2-й слот','No ads · Second slot')}</span></span>
 <span class="badge gold">AD · DEMO</span></button>`}
 <nav class="nav">${items.map(([i,n],k)=>`
 <button data-a="page" data-v="${k}" class="${page===k?'selected':''}" aria-current="${page===k?'page':'false'}">
 ${icon(i,22)}<span>${n}</span></button>`).join('')}</nav>`;
}
