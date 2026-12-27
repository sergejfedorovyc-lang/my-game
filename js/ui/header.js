import { T } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { S } from '../core/save.js';
import { user } from '../core/telegram.js';
import { $, clamp, esc, fmt } from '../core/utils.js';
import { C, G, Y } from '../data/colors.js';
import { LEAGUE_COLORS } from '../data/heroes.js';
import { genomeOpen, isOpen, nextGoal } from '../game/goals.js';
import { energyLeft, energyText } from '../game/progress.js';
import { LEAGUES, league, leagueName } from '../game/rules.js';
import { battle, page } from './state.js';

/* большие числа коротко: 125 000 → 125к, иначе шапка не помещается на узком телефоне */
export const coins=n=>n>=1e6?(Math.floor(n/1e5)/10).toString().replace('.',S.lang==='en'?'.':',')+T('м','м','m'):n>=1e5?Math.floor(n/1e3)+T('к','к','k'):fmt(n);
/* сколько пройдено до следующей лиги, в процентах */
export const leagueK=(m=S.mmr[0])=>{const l=league(m);return l>=LEAGUES.length-1?100:(m-LEAGUES[l].mmr)/(LEAGUES[l+1].mmr-LEAGUES[l].mmr)*100};

export function header(){
 const l=league();
 const photo=/^https:\/\//.test(user.photo_url||'')?`<img src="${esc(user.photo_url)}" alt="">`:icon('user',23,'#c3d1cb');
 $('header').innerHTML=`
 <button class="who" data-a="page" data-v="4" aria-label="${T('Профиль и настройки','Профіль і налаштування','Profile and settings')}">
 <span class="avatar" style="--league:${LEAGUE_COLORS[l]}">${photo}</span>
 <span class="who-l"><b>${leagueName(l)}</b><span class="bar" style="display:block"><i id="hdrLeague" style="width:${leagueK()}%;background:${LEAGUE_COLORS[l]}"></i></span></span></button>
 <div class="purse">
 <span class="coin">${icon('gold',17,Y)}<span id="hdrGold" data-v="${S.gold}">${coins(S.gold)}</span></span>
 <span class="coin">${icon('dna',17,G)}<span id="hdrDna" data-v="${S.dna}">${coins(S.dna)}</span></span>
 <span class="coin">${icon('gem',17,C)}<span id="hdrGems" data-v="${S.gems}">${coins(S.gems)}</span></span>
 </div>`;
}
/* ---------- spot updates: header values without full re-render ---------- */
const countTimers={};
export function setCounter(id,to,formatter=coins){
 const el=$(id);if(!el)return;
 const from=Number(el.dataset.v??to);
 el.dataset.v=to;
 clearInterval(countTimers[id]);
 if(!Number.isFinite(from)||from===to||Math.abs(to-from)>99999){el.textContent=formatter(to);return}
 const start=performance.now(),dur=420;
 countTimers[id]=setInterval(()=>{
  const k=clamp((performance.now()-start)/dur,0,1);
  el.textContent=formatter(Math.round(from+(to-from)*(1-Math.pow(1-k,3))));
  if(k>=1)clearInterval(countTimers[id]);
 },33);
}
export function updateHeader(){
 if(battle||!$('hdrGold'))return;
 setCounter('hdrGold',S.gold);
 setCounter('hdrDna',S.dna);
 setCounter('hdrGems',S.gems);
 energyTick();
 const m=$('hdrLeague');if(m)m.style.width=leagueK()+'%';
}
export function energyTick(){
 const e=$('hdrEnergy'),t=$('hdrEnergyT');if(!e)return;
 const a=energyText(),b=energyLeft();
 if(e.textContent!==a)e.textContent=a;
 if(t&&t.textContent!==b)t.textContent=b;
}
/* ---------- floating "+N" feedback near the header ---------- */
export function floatText(text,color=G){
 const layer=document.querySelector('.fx-layer');
 if(!layer)return;
 const n=document.createElement('span');
 n.className='fx';n.textContent=text;n.style.color=color;
 n.style.left=(38+Math.random()*24)+'%';n.style.top='34%';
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
/* красная точка на вкладке: там есть что вырастить или забрать прямо сейчас */
export function footer(){
 const goal=nextGoal(),grow=goal?.ready&&/^evo/.test(goal.a);
 const items=[
 ['home',T('Дом','Дім','Home'),true,false],
 ['dna',T('Мутации','Мутації','Mutations'),isOpen('evo')||genomeOpen(),grow],
 ['market',T('Рынок','Ринок','Market'),isOpen('market'),false],
 ['trophy',T('Лиги','Ліги','Leagues'),isOpen('rank'),false]
 ];
 $('footer').innerHTML=`<nav class="nav">${items.map(([i,n,open,dot],k)=>`
 <button data-a="page" data-v="${k}" class="${page===k?'selected':''}${open?'':' shut'}" ${page===k?'aria-current="page"':''}>
 ${icon(open?i:'lock',24)}<span>${n}</span>${dot&&open&&page!==k?'<i class="dot"></i>':''}</button>`).join('')}</nav>`;
}
