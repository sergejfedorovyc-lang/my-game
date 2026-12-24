export const TG = window.Telegram?.WebApp;
export function stableViewport(vh){
 const inner=Math.round(window.innerHeight||window.visualViewport?.height||0);
 let h=Math.round(vh||0);
 if(!(h>0))h=inner;
 if(inner>0){
  if(h>inner+1)h=inner;            /* never exceed the real window */
  if(h<inner-140)h=inner;          /* ignore collapsed/animated sheet values */
 }
 if(h>0)document.documentElement.style.setProperty('--tg-vvh',h+'px');
}
export const tgAtLeast = v => {
  try { return !!TG && (TG.isVersionAtLeast ? TG.isVersionAtLeast(v) : true); }
  catch { return false; }
};
export const user = TG?.initDataUnsafe?.user || {};
export const username = user.username || user.first_name || 'BioHacker_01';
export const uid = user.id || 'DEMO-0001';

/* Telegram WebApp boot: expand, colours, stable viewport */
export function initTelegram(){
try {
  TG?.ready();
  TG?.expand();
  if(tgAtLeast('7.7')) TG?.disableVerticalSwipes?.();
  if(tgAtLeast('6.1')){
   TG?.setHeaderColor?.('#080A0D');
   TG?.setBackgroundColor?.('#080A0D');
  }
  stableViewport(TG?.viewportStableHeight);
  stableViewport(TG?.viewportHeight);
  TG?.onEvent?.('viewportChanged', e => {
    if(e?.isStateStable) stableViewport(e.viewportHeight || TG?.viewportStableHeight || TG?.viewportHeight);
  });
} catch {}
try {
  if(!TG?.viewportStableHeight){
    const sync = () => stableViewport(window.visualViewport?.height || window.innerHeight);
    sync();
    window.addEventListener('resize', sync);
    window.visualViewport?.addEventListener('resize', sync);
  }
} catch {}
}

/* Telegram's Back button is shown only when there is somewhere to go back to
   (battle, an open window or a non-home tab). On the home screen Telegram shows
   its own Close button instead. */
let backShown=null;
export function syncBackButton(want){
 if(want===backShown)return;
 backShown=want;
 try{
  if(!tgAtLeast('6.1'))return;
  if(want)TG?.BackButton?.show();else TG?.BackButton?.hide();
 }catch{}
}
