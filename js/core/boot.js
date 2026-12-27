/* ============================================================
   Запуск игры. Обычный скрипт (не модуль), стоит первым в index.html и ничего не требует от остальных файлов.
   1. Подключает скрипт Telegram, но не ждёт его дольше 4 секунд: раньше игра висела на пустом экране, если telegram.org не отвечал.
   2. Сверяется с release.json (его пишет tools/release.mjs). Вышла новая версия — скачивает изменившиеся файлы заново
      и один раз перезагружает страницу, чтобы старые и новые файлы не смешались (GitHub Pages разрешает хранить их 10 минут).
   3. Хранит 3D-модели в Cache Storage по отпечатку содержимого: второй раз не качаются, после обновления качаются только изменившиеся.
   4. Если игра всё-таки не завелась — один раз обновляет все файлы сама, потом показывает подсказку с кнопкой.
   Рубильник: "off":true в release.json выключает пункты 2 и 3 и стирает запас моделей. Без release.json игра работает как раньше.
   На raw.githack.com и на своём компьютере пункты 2 и 3 не работают (проверить можно с ?cache=1).
   ============================================================ */
(function(){
'use strict';
var W=window,D=document,TG_SRC='https://telegram.org/js/telegram-web-app.js',BOX='genesis-models';
var live=!/(^|\.)githack\.com$|^localhost$|^127\.|^\[/.test(location.hostname)||/[?&]cache=1\b/.test(location.search);
var B=W.__boot={live:live,rel:null,tg:false,started:false};
var BASE=new URL('.',D.baseURI).href;                        /* папка игры, например …/my-game/ */
function keep(st,k,v){try{var s=W[st];if(v===undefined)return s.getItem(k);s.setItem(k,v);return v}catch(e){return null}}
var ls=function(k,v){return keep('localStorage',k,v)},ss=function(k,v){return keep('sessionStorage',k,v)};
function limit(p,ms,def){return Promise.race([p.catch(function(){return def}),new Promise(function(ok){setTimeout(ok,ms,def)})])}

/* ---------- скрипт Telegram ---------- */
var tgDone=new Promise(function(ok){
 var s=D.createElement('script'),slow=ls('genesis_tg')==='slow';
 s.src=TG_SRC;s.async=true;
 s.onload=function(){B.tg=true;ls('genesis_tg','ok');W.dispatchEvent(new Event('tg-ready'));ok()};   /* опоздал — игра подхватит его на ходу */
 s.onerror=function(){ls('genesis_tg','slow');ok()};
 setTimeout(function(){if(!B.tg)ls('genesis_tg','slow');ok()},slow?1500:4000);
 D.head.appendChild(s);
});

/* ---------- версия и файлы ---------- */
var net=W.fetch&&W.fetch.bind(W),mem=null;
try{mem=JSON.parse(ls('genesis_release')||'null')}catch(e){}
var meta=D.querySelector('meta[name="genesis-release"]'),mine=meta?+meta.content||0:0;
var isCode=function(p){return /^(js|css)\//.test(p)};
function digest(buf){
 if(!W.crypto||!crypto.subtle)return Promise.resolve(null);
 return crypto.subtle.digest('SHA-256',buf).then(function(h){return Array.from(new Uint8Array(h)).slice(0,6).map(function(b){return(b<16?'0':'')+b.toString(16)}).join('')});
}
/* скачать файл мимо запаса браузера; true — пришёл именно тот, что записан в release.json */
function fresh(p,want){
 return net(p,{cache:'reload'}).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}).then(digest).then(function(h){return !want||!h||h===want});
}
function refresh(list,files){
 return limit(Promise.all(list.map(function(p){return fresh(p,files&&files[p]).catch(function(){return false})}).concat(
  net(location.href.split('#')[0],{cache:'reload'}).then(function(r){return r.ok},function(){return false}))).then(function(a){return a.every(Boolean)}),20000,false);
}
/* true — можно запускать, false — страница сейчас перезагрузится */
function check(rel){
 if(!rel||!rel.files||rel.off||!rel.n)return true;
 if(rel.n<mine)return true;                                 /* сеть доставки ещё отдаёт старый список: ничего не трогаем */
 var played=false;try{for(var i=0;i<localStorage.length;i++)if(/^genesis_arena/.test(localStorage.key(i)))played=true}catch(e){return true}
 var done=function(){ls('genesis_release',JSON.stringify({n:rel.n,files:rel.files}))};
 if(rel.n===mine&&(mem?mem.n===rel.n:!played)){if(!mem)done();return true}
 if(ss('genesis_reload')===String(rel.n))return true;        /* уже перезагружались ради этой версии */
 var old=mem&&mem.files||{},list=Object.keys(rel.files).filter(function(p){return isCode(p)&&old[p]!==rel.files[p]});
 return refresh(list,rel.files).then(function(ok){
  if(!ok)return true;
  done();if(ss('genesis_reload',String(rel.n))===null)return true;
  location.reload();return false;
 });
}

/* ---------- запас 3D-моделей ---------- */
var box=null,looked={};
function wipe(){try{if(W.caches)caches.delete(BOX).catch(function(){})}catch(e){}}
function open(){if(!box)box=W.caches?caches.open(BOX):Promise.reject(0);return box}
function modelKey(u,o){
 var R=B.rel;if(!live||!R||!R.files||R.off||!W.caches||o&&o.method&&o.method!=='GET')return null;
 var h;try{h=new URL(typeof u==='string'?u:u.url||String(u),D.baseURI).href}catch(e){return null}
 var p=h.slice(BASE.length);
 return h.indexOf(BASE)===0&&/^models\/[\w.\/-]+\.glb$/.test(p)&&R.files[p]?{p:p,url:h,key:h+'?h='+R.files[p]}:null;
}
/* страховка: если выложили новую модель, а release.json пересобрать забыли — размер на сервере другой, запас выбрасываем */
function verify(k,hit){
 var len=hit.headers.get('content-length');if(looked[k.p]||!len||hit.headers.get('content-encoding'))return;looked[k.p]=1;
 setTimeout(function(){net(k.url,{method:'HEAD',cache:'no-store'}).then(function(r){
  var now=r.headers.get('content-length');if(r.status===404||r.ok&&now&&!r.headers.get('content-encoding')&&now!==len)open().then(function(c){return c.delete(k.key,{ignoreVary:true})});
 }).catch(function(){})},4000);
}
if(net&&live)W.fetch=function(u,o){
 var k=modelKey(u,o);if(!k)return net(u,o);
 return open().then(function(c){return c.match(k.key,{ignoreVary:true})}).catch(function(){return null}).then(function(hit){
  if(hit){verify(k,hit);return hit}
  return net(u,o).then(function(r){
   if(r.status===200&&r.type==='basic'){var copy=r.clone();open().then(function(c){return c.put(k.key,copy)}).catch(function(e){if(e&&e.name==='QuotaExceededError')wipe()})}
   return r;
  });
 });
};
/* модели прошлых версий больше не нужны */
function tidy(){
 var R=B.rel;if(!R||!R.files||!W.caches)return;
 if(R.off)return wipe();
 open().then(function(c){return c.keys().then(function(l){l.forEach(function(q){
  var a=q.url.split('?h='),p=a[0].slice(BASE.length);if(a[0].indexOf(BASE)===0&&R.files[p]!==a[1])c.delete(q,{ignoreVary:true})})})}).catch(function(){});
}

/* ---------- старт и помощь ---------- */
var lang=/^uk/i.test(navigator.language||'')?1:/^(ru|be|kk)/i.test(navigator.language||'')?0:2;
var say=function(a){return a[lang]};
function hint(text,button){
 var d=D.getElementById('bootHint');if(W.__booted)return;
 if(!d){if(!D.body)return;d=D.createElement('div');d.id='bootHint';D.body.appendChild(d)}
 d.className='stuck';d.textContent=text;
 if(button){var b=D.createElement('button');b.textContent=say(['Обновить','Оновити','Reload']);b.onclick=function(){ss('genesis_heal','');location.reload()};d.appendChild(b)}
}
function heal(){
 if(W.__booted||B.healing)return;B.healing=true;
 var bad=function(){hint(say(['Игра не загрузилась. Проверьте интернет и нажмите «Обновить». Прогресс не потерян.','Гра не завантажилася. Перевірте інтернет і натисніть «Оновити». Прогрес не втрачено.','The game did not load. Check your connection and tap Reload. Your progress is safe.']),true)};
 if(!net||ss('genesis_heal')==='1'||ss('genesis_heal','1')===null)return bad();
 var list=B.rel&&B.rel.files?Object.keys(B.rel.files).filter(isCode):performance.getEntriesByType('resource').map(function(e){return e.name.split('?')[0]}).filter(function(n){return n.indexOf(BASE)===0&&/\.(js|css)$/.test(n)});
 refresh(list).then(function(ok){ok?location.reload():bad()});
}
W.addEventListener('error',function(e){if(!W.__booted&&B.started&&e.message&&(!e.filename||e.filename.indexOf(BASE)===0))heal()});
function start(){
 if(B.started)return;B.started=true;
 var m=D.createElement('script');m.type='module';m.src='js/main.js';m.onerror=heal;D.body.appendChild(m);
 setTimeout(tidy,20000);
}
var ready=new Promise(function(ok){D.readyState==='loading'?D.addEventListener('DOMContentLoaded',ok):ok()});
/* заставка: герой, которым играли в прошлый раз (имя пишет js/art/capsule.js) */
ready.then(function(){var i=D.getElementById('bootHero'),h=ls('genesis_hero');if(i)i.src='img/heroes/'+(/^[a-z]+$/.test(h||'')?h:'goose')+'-full.webp'});
var relDone=live&&net?limit(net('release.json',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}),2500,null)
 .then(function(r){B.rel=r||mem;return check(r)}).catch(function(){return true}):Promise.resolve(true);
Promise.all([tgDone,relDone,ready]).then(function(a){if(a[1]!==false)start()});
setTimeout(function(){if(!W.__booted&&!B.healing)hint(say(['Игра долго загружается. Если ничего не меняется, нажмите «Обновить».','Гра довго завантажується. Якщо нічого не змінюється, натисніть «Оновити».','The game is loading slowly. If nothing changes, tap Reload.']),true)},45000);
})();
