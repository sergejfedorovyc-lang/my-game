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
 modal(reward?T('Реклама за награду','Реклама за винагороду','Rewarded ad'):
 T('Рекламная пауза','Рекламна пауза','Ad break'),`
 <div class="card text-center py-8">
 <div class="label">DEMO ADVERTISEMENT</div>
 <h1 class="text-4xl green my-5">GENESIS PRO</h1>
 <p class="small muted">${T('Демонстрация рекламного блока','Демонстрація рекламного блоку','Simulated advertising placement')}</p>
 <h2 id="adTime" class="text-3xl mt-5">3</h2></div>`,false);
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
