import { shape } from './shape.js';
/* скрипт Telegram ставит js/core/boot.js; если он опоздал, TG появится позже и подхватится на ходу (событие tg-ready) */
export let TG = window.Telegram?.WebApp;
const ONTIME=!!TG;
export const stableViewport=vh=>shape.fit(vh);      /* размеры и поворот страницы считает js/core/boot.js */
export const tgAtLeast = v => {
  try { return !!TG && (TG.isVersionAtLeast ? TG.isVersionAtLeast(v) : true); }
  catch { return false; }
};
/* Кто играет. Скрипт telegram.org не загрузился — читаем номер игрока сами из адреса (туда его кладёт Telegram),
   иначе игра открыла бы чужое пустое сохранение «DEMO» и прогресс выглядел бы пропавшим.
   Этим данным нельзя верить на сервере: там проверять подпись initData. */
function userFromHash(){
 try{return JSON.parse(new URLSearchParams(new URLSearchParams(location.hash.slice(1)).get('tgWebAppData')||'').get('user')||'null')}catch{return null}
}
const who = TG?.initDataUnsafe?.user || userFromHash() || {};
const str = (v,n) => typeof v==='string' ? [...v.replace(/[\u0000-\u001f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim()].slice(0,n).join('') : '';
export const user = {...who,photo_url:typeof who.photo_url==='string'?who.photo_url:''};
export const username = str(who.username,32) || str(who.first_name,32) || 'BioHacker_01';
export const uid = /^[\w-]{1,32}$/.test(String(who.id ?? '')) && typeof who.id!=='object' ? who.id : 'DEMO-0001';

/* Telegram WebApp boot: expand, colours, stable viewport */
export function initTelegram(){
try {
  TG?.ready();
  TG?.expand();
  if(tgAtLeast('7.7')) TG?.disableVerticalSwipes?.();
  if(tgAtLeast('6.1')){
   TG?.setHeaderColor?.('#142324');
   TG?.setBackgroundColor?.('#142324');
  }
  stableViewport(TG?.viewportStableHeight);
  stableViewport(TG?.viewportHeight);
  for(const n of ['fullscreenChanged','safeAreaChanged','contentSafeAreaChanged'])TG?.onEvent?.(n,()=>shape.fit(TG?.viewportStableHeight));
  TG?.onEvent?.('viewportChanged', e => {
    if(e?.isStateStable) stableViewport(e.viewportHeight || TG?.viewportStableHeight || TG?.viewportHeight);
  });
} catch {}
fullScreen(shape.mode==='wide'&&shape.phone());
}
/* лёжа экран низкий, и строка Telegram съедала бы седьмую часть: просим весь экран (Telegram с версии 8.0). Кнопки Telegram
   остаются поверх игры, место под них — в отступах --safe… */
export const canFull=()=>tgAtLeast('8.0')&&!!TG?.requestFullscreen;
export function fullScreen(on){
 try{if(!canFull()||!!TG.isFullscreen===on)return;on?TG.requestFullscreen():TG.exitFullscreen()}catch{}
}

/* в бою Telegram переспрашивает, прежде чем закрыть игру: случайный выход считается поражением */
let guard=false;
export function guardExit(on){
 if(on===guard)return;guard=on;
 try{if(tgAtLeast('6.2'))on?TG?.enableClosingConfirmation?.():TG?.disableClosingConfirmation?.()}catch{}
}
/* Telegram's Back button is shown only when there is somewhere to go back to
   (battle, an open window or a non-home tab). On the home screen Telegram shows
   its own Close button instead. */
let backShown=null;
export function syncBackButton(want){
 if(!ONTIME||want===backShown)return;   /* кнопку слушает events.js с самого запуска; у опоздавшего скрипта её не показываем */
 backShown=want;
 try{
  if(!tgAtLeast('6.1'))return;
  if(want)TG?.BackButton?.show();else TG?.BackButton?.hide();
 }catch{}
}
window.addEventListener?.('tg-ready',()=>{
 if(TG||!window.Telegram?.WebApp)return;
 TG=window.Telegram.WebApp;
 if(String(TG.initDataUnsafe?.user?.id??'')!==String(who.id??'')){TG=undefined;return}   /* другой игрок — не трогаем его облако */
 initTelegram();document.dispatchEvent(new Event('tg-late'));
});
