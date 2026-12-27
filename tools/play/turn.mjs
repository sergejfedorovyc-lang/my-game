/* ============================================================
   Телефон стоит или лежит: поворот посреди боя, «Играть стоя» в паузе, прокрутка и вращение героя на повёрнутой странице,
   кнопки Telegram и вырез экрана, маленькие и большие экраны без наложений.
   node tools/play/turn.mjs [снимки=/папка]
   ============================================================ */
import {args,fight,hands,launch,page} from './lib.mjs';
const A=args(),b=await launch();let bad=0;const ok=(c,m,x)=>{if(!c)bad++;console.log(c?'  ок  ':'ПЛОХО ',m,c?'':JSON.stringify(x))};
/* ---------- бой и поворот ---------- */
{const {pg,cx}=await page(b,{w:390,h:844}),H=await hands(pg);await fight(pg,{});
 await pg.evaluate(()=>{M.scenes.getRenderer().render=()=>{};const b=M.state.battle;b.p.hp=b.p.max=b.e.hp=b.e.max=1e6;b.e.stun=1e4;b.time=5});
 const st=()=>pg.evaluate(()=>{const b=M.state.battle,a=M.arena.cam3D;return{turn:__shape.turn,wide:__shape.wide,t:b.time,ended:b.ended,cw:a.cw,ch:a.ch,stick:[b.space.stick.x,b.space.stick.y]}});
 let s=await st();ok(s.turn&&s.cw===844&&s.ch===390,'телефон стоит: бой нарисован лёжа',s);
 await H.put(1,120,150);await H.put(1,180,150);await pg.waitForTimeout(150);s=await st();ok(s.stick[1]>.8,'палец понимает повёрнутую страницу',s.stick);
 const t=s.t;await pg.setViewportSize({width:844,height:390});await pg.waitForTimeout(800);s=await st();ok(!s.turn&&s.wide&&s.cw===844&&!s.ended&&s.t>t,'экран повернулся сам: бой не прервался',s);ok(!s.stick[0]&&!s.stick[1],'стик при повороте отпущен',s.stick);
 await pg.setViewportSize({width:390,height:844});await pg.waitForTimeout(500);
 for(const [want,name] of [[false,'«Играть стоя» в паузе'],[true,'обратно «лёжа»']]){await pg.evaluate(()=>document.querySelector('.hud3-mid').click());await pg.waitForTimeout(250);await pg.evaluate(()=>document.querySelector('#overlay [data-a="screen"]').click());await pg.waitForTimeout(600);s=await st();const t0=s.t;await pg.waitForTimeout(300);ok(s.turn===want&&s.cw===(want?844:390)&&(await st()).t>t0,name,s)}
 ok(!pg.errs.length,'бой и поворот без ошибок',pg.errs);await cx.close()}
/* ---------- меню на повёрнутой странице ---------- */
{const {pg,cx}=await page(b,{w:390,h:844}),H=await hands(pg),g=(x,y)=>[390-y,x],drag=(x0,y0,x1,y1,n)=>H.drag(...g(x0,y0),...g(x1,y1),n);
 const tap=async q=>{const p=await pg.evaluate(q=>{const r=document.querySelector(q).getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]},q);await pg.touchscreen.tap(...p);await pg.waitForTimeout(500)},top=q=>pg.evaluate(q=>document.querySelector(q).scrollTop,q),yaw=()=>pg.evaluate(()=>M.scenes.spinNow());
 await pg.waitForTimeout(1500);await tap('.nav button:nth-child(4)');await drag(500,340,500,120);const c=await top('#main');ok(c>120,'лиги прокручиваются пальцем',c);
 await tap('.nav button:nth-child(2)');await pg.waitForTimeout(1200);const y=await yaw();await drag(180,200,330,205,14);ok(Math.abs(await yaw()-y)>1.2,'герой крутится под пальцем',[y,await yaw()]);
 await drag(200,300,200,120);ok(await top('#main')>60,'список едет, когда палец на герое',await top('#main'));
 await tap('.nav button:nth-child(1)');await tap('.side button:nth-child(3)');await drag(420,330,420,120);ok(await top('.sheet')>30,'окно прокручивается',await top('.sheet'));ok(!pg.errs.length,'меню без ошибок',pg.errs);await cx.close()}
/* ---------- Telegram ---------- */
const tg=(plat,ver)=>`(()=>{const L={},W={platform:'${plat}',version:'${ver}',initData:'',initDataUnsafe:{user:{id:777,first_name:'Т'}},viewportStableHeight:innerHeight,viewportHeight:innerHeight,isFullscreen:false,calls:[],isVersionAtLeast:v=>parseFloat('${ver}')>=parseFloat(v),onEvent(n,f){(L[n]=L[n]||[]).push(f)},
 requestFullscreen(){W.calls.push('full');W.isFullscreen=true;const r=document.documentElement.style;r.setProperty('--tg-safe-area-inset-top','47px');r.setProperty('--tg-safe-area-inset-bottom','34px');r.setProperty('--tg-content-safe-area-inset-top','46px');for(const n of ['fullscreenChanged','safeAreaChanged'])(L[n]||[]).forEach(f=>f())},exitFullscreen(){W.isFullscreen=false},
 BackButton:{show(){},hide(){},onClick(){}},HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}},CloudStorage:{getItem(k,c){c(null,'')},setItem(k,v,c){c&&c(null,true)},getItems(k,c){c(null,{})},getKeys(c){c(null,[])},removeItems(k,c){c&&c(null,true)}}};
 for(const n of ['ready','expand','disableVerticalSwipes','setHeaderColor','setBackgroundColor','offEvent','enableClosingConfirmation','disableClosingConfirmation'])W[n]=()=>{};window.Telegram={WebApp:W}})()`;
for(const [plat,ver,w,h,full] of [['ios','8.0',390,844,1],['android','8.0',412,915,1],['ios','7.10',390,700,0],['tdesktop','8.0',420,720,0]]){
 const {pg,cx}=await page(b,{w,h,tg:tg(plat,ver),phone:plat!=='tdesktop'});await pg.waitForTimeout(900);
 const s=await pg.evaluate(()=>({turn:__shape.turn,calls:Telegram.WebApp.calls,nav:document.querySelector('.nav button').getBoundingClientRect().y,fight:document.querySelector('.fight-btn').getBoundingClientRect().bottom}));
 ok(s.turn===(plat!=='tdesktop')&&s.calls.includes('full')===!!full&&(!full||s.nav>=92&&s.fight<=h-34)&&!pg.errs.length,`Telegram ${plat} ${ver}: ${plat==='tdesktop'?'на компьютере не поворачивается':'лёжа'}${full?', весь экран, кнопки Telegram и вырез ничего не закрывают':''}`,[s,pg.errs]);await cx.close()}
/* ---------- размеры: ничего не вылезает и не закрывает друг друга ---------- */
for(const [w,h] of [[568,320],[667,331],[740,330],[844,390],[932,430],[1024,700],[1100,620],[1440,900],[360,640],[390,844]]){
 const {pg,cx}=await page(b,{w,h,mode:w<h?'tall':'wide'});await pg.waitForTimeout(500);
 const over=(list)=>pg.evaluate(list=>{const R=list.flatMap(q=>[...document.querySelectorAll(q)].map(e=>[q,e.getBoundingClientRect()])).filter(([,r])=>r.width&&r.height),out=[];
  for(const [q,r] of R)if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)out.push(q+' за краем');
  for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const [p,a]=R[i],[q,b]=R[j],x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>3&&y>3){if(/3$/.test(p)&&/3$/.test(q)&&Math.hypot((a.left+a.right-b.left-b.right)/2,(a.top+a.bottom-b.top-b.bottom)/2)>(a.width+b.width)/2-3)continue;out.push(p+' и '+q)}}return[...new Set(out)]},list);
 const home=await over(['.who','.purse','.side button','.roster','.goal','.fight-btn','.facts','.nav']);
 const wide=[];                                                /* остальные экраны и вкладки: ничего не уезжает вбок */
 for(const [p,a,n] of [[1,'evoTab',3],[2,'marketTab',2],[3,'rankTab',2],[4,'',1]])for(let v=0;v<n;v++){
  await pg.evaluate(([p,a,v])=>{const go=(a,v)=>{const d=document.createElement('button');d.dataset.a=a;d.dataset.v=v;document.body.append(d);d.click();d.remove()};go('page',p);if(a)go(a,v)},[p,a,v]);await pg.waitForTimeout(250);
  const o=await pg.evaluate(()=>{const m=document.querySelector('#main'),R=m.getBoundingClientRect(),out=[...m.querySelectorAll('.card,.btn,button,h2,h3')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>R.right+1||r.left<R.left-1)}).map(e=>e.className||e.tagName);return m.scrollWidth>m.clientWidth+1||out.length?out.slice(0,3).join(',')||'шире экрана':''});if(o)wide.push(`${p}.${v} ${o}`)}
 await fight(pg,{});await pg.evaluate(()=>{M.scenes.getRenderer().render=()=>{}});await pg.waitForTimeout(400);
 const bat=await over(['.hud3-row','.k3','.stick3']);ok(!home.length&&!bat.length&&!wide.length&&!pg.errs.length,`экран ${w}x${h}: ничего не наезжает и не уезжает`,[home,wide,bat,pg.errs]);
 if(A['снимки'])await pg.screenshot({path:`${A['снимки']}/${w}x${h}.jpg`,type:'jpeg'});await cx.close()}
console.log('       плохих',bad);await b.close();process.exit(bad?1:0);
