/* ============================================================
   Готовые картинки героев (img/heroes): сняты с тех же 3D-моделей при том же дневном свете, что и на главном экране.
   <зверь>.webp — портрет 256×256, <зверь>-full.webp — герой целиком 640×640, фон прозрачный.
   Их видно сразу, пока грузится модель, в ряду героев и там, где видеокарта недоступна.
   Герою с мутациями, генами, скином или бронёй портрет снимает сама игра и помнит его до следующего раза.
   ============================================================ */
export const HERO_KEYS=['goose','capy','owl','wolverine','raccoon','badger','opossum','hamster','rooster'];
/* как снято (печатает tests/perf-pics.py): cam — высота камеры и расстояние до героя, full и port — рамки картинок (центр x, y и сторона,
   кадр от -1 до 1), side — сторона полной картинки в единицах капсулы, at — точка на полу под героем (доля от левого и нижнего края) */
export const FRAME={
 goose:{cam:[1.4976,4.5915],full:[0.02,0.0233,0.9844],side:1.9513,at:[0.4797,0.066],port:[0.1922,0.1822,0.7778]},
 capy:{cam:[1.2253,3.737],full:[0.0217,0.125,1.1011],side:1.7745,at:[0.4803,0.0522],port:[0.2267,0.2011,0.6778]},
 owl:{cam:[1.3144,4.0166],full:[0.0172,0.0728,0.9678],side:1.677,at:[0.4822,0.0306],port:[0.1733,0.2267,0.7756]},
 wolverine:{cam:[1.088,3.5],full:[0.0783,0.2728,1.3478],side:2.0307,at:[0.4419,0.0642],port:[0.3422,0.1033,0.7244]},
 raccoon:{cam:[1.2196,3.7191],full:[-0.0372,0.1272,1.1567],side:1.8551,at:[0.5322,0.0726],port:[0.2628,0.3128,0.7544]},
 badger:{cam:[0.9923,3.5],full:[0.0394,0.3328,1.3056],side:1.9629,at:[0.4698,0.0523],port:[0.315,0.0317,0.6411]},
 opossum:{cam:[1.0073,3.5],full:[0.0878,0.3644,1.4022],side:2.1089,at:[0.4374,0.0535],port:[0.365,0.0283,0.69]},
 hamster:{cam:[0.9311,3.5],full:[0.0517,0.215,0.9567],side:1.4363,at:[0.446,0.0542],port:[0.2367,0.0344,0.7422]}
};
const IMG={};
/* картинка, если уже пришла; если нет — начинает грузить и возвращает null */
export function pic(id,full=false){
 const f='img/heroes/'+HERO_KEYS[id]+(full?'-full':'')+'.webp';let q=IMG[f];
 if(!q){q=IMG[f]={im:new Image(),ok:false,since:performance.now()};q.im.decoding='async';q.im.onload=()=>{q.ok=true};q.im.onerror=()=>{q.bad=performance.now()};q.im.src=f}
 else if(q.bad&&performance.now()-q.bad>5000){q.bad=0;q.im.src=f+'?r='+Date.now()}                 /* связь вернулась — пробуем снова */
 return q.ok?q.im:null;
}

/* картинка ещё в пути (не дольше шести секунд): вместо старого рисунка показываем только тень */
export function picComing(id,full=false){const q=IMG['img/heroes/'+HERO_KEYS[id]+(full?'-full':'')+'.webp'];return !!q&&!q.ok&&!q.bad&&performance.now()-q.since<6000}

/* портреты в окнах (задания, руны, итог боя): рисуем, как только картинка пришла */
export function paintPics(root){
 const wait=[...root.querySelectorAll('canvas[data-hero]')];
 (function go(n){
  for(let k=wait.length-1;k>=0;k--){const el=wait[k];if(!el.isConnected){wait.splice(k,1);continue}
   const im=pic(+el.dataset.hero);if(!im)continue;
   el.width=el.height=128;el.getContext('2d').drawImage(im,0,0,128,128);wait.splice(k,1)}
  if(wait.length&&n<60)setTimeout(go,120,n+1);
 })(0);
}

/* ---------- портреты героев с мутациями: помним между запусками ---------- */
const KEY='genesis_pics6',MAX=90000;
try{localStorage.removeItem('genesis_pics')}catch{}                /* снимки прежней лаборатории: с зелёным отсветом */
let saved=null;const own={};
const load=()=>{if(!saved)try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{saved={}}return saved};
export function ownPic(id,key){
 const q=own[id];if(q&&q.key===key)return q.ok===false?null:q.im;
 const s=load()[id];if(!s||s.key!==key||!/^data:image\//.test(s.url||''))return null;
 const im=new Image(),o=own[id]={key,im,ok:false};im.onload=()=>{o.ok=true};im.src=s.url;return null;
}
export function keepPic(id,key,canvas){
 own[id]={key,im:canvas};
 try{let url=canvas.toDataURL('image/webp',.85);if(url.length>MAX)return;load()[id]={key,url};localStorage.setItem(KEY,JSON.stringify(saved))}catch{}
}
