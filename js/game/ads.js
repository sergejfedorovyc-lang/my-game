import { T } from '../core/i18n.js';
import { $ } from '../core/utils.js';
import { closeModal, modal } from '../ui/dom.js';
import { adRunning, setAdRunning } from '../ui/state.js';

export let adState=null;
export function showAd(callback,reward=false){
 if(adRunning)return;
 setAdRunning(true);
 const AD_MS=3000;   /* по часам страницы: перевод часов телефона не подвесит рекламу */
 adState={callback,done:false,endAt:performance.now()+AD_MS};
 modal(reward?T('Реклама за награду','Реклама за нагороду','Rewarded ad'):
 T('Рекламная пауза','Рекламна пауза','Ad break'),`
 <div class="card text-center py-8">
 <h1 id="adTime" class="text-4xl">3</h1>
 <p class="small muted mt-3">${T('Здесь будет реклама. Пока это пустое место на 3 секунды.','Тут буде реклама. Поки це порожнє місце на 3 секунди.','An ad will go here. For now it is a 3 second placeholder.')}</p></div>`,false);
 adTick();
}
export function adTick(){
 if(!adState)return;
 const left=Math.max(0,Math.ceil((adState.endAt-performance.now())/1000));
 const el=$('adTime');
 if(el)el.textContent=left;
 if(left<=0&&!adState.done){
  adState.done=true;
  const cb=adState.callback;
  adState=null;setAdRunning(false);closeModal();
  cb?.();
 }
}
