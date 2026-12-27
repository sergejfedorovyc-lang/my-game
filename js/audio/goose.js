/* ============================================================
   Голос гуся: реплики, хохот, шипение, хлопки крыльев и музыка победного танца.

   Записи лежат в sounds/goose и скачиваются, только когда в бою есть гусь и звук включён, по нескольку штук на бой.
   Файл не пришёл или язык не русский — вместо слов гусь гогочет (звук собирается кодом), а слова видны в облачке.
   Музыка победы написана здесь же нотами и заранее собирается в один зацикленный кусок: телефон играет её без нагрузки.
   Звук, музыка и их выключатели общие с игрой: S.sound и S.music.
   ============================================================ */
import { S } from '../core/save.js';
import { MUS, ac, acResume, convolver, master, midi, musBus, noiseBuffer } from './audio.js';

export const BPM=112,SPB=60/BPM,LOOP=16;              /* темп танца, секунд в доле, долей в одном круге танца */
const DIR='sounds/goose/';

/* ---------- дорожка голоса ---------- */
let bus=null,duck=null;
function voiceBus(){
 const a=acResume();if(!a)return null;
 if(!bus){
  bus=a.createGain();bus.gain.value=.5;bus.connect(master);
  if(convolver){const s=a.createGain();s.gain.value=.35;bus.connect(s);s.connect(convolver)}
  /* музыка уступает место голосу: своя ручка после общей громкости музыки, чтобы не спорить с приглушением от ударов */
  duck=a.createGain();try{musBus.disconnect(master)}catch{}musBus.connect(duck);duck.connect(master);
 }
 return a;
}
function hush(d,to=.42){
 if(!duck)return;const a=ac(),g=duck.gain,n=a.currentTime;
 g.cancelScheduledValues(n);g.setTargetAtTime(to,n,.03);g.setTargetAtTime(1,n+d,.18);
}

/* ---------- файлы ---------- */
const bank=new Map(),order=[],KEEP=34;                /* id → {b: звук, e: громкость по кадрам 1/50 с} */
const line=[];let busy=0;
/* поставить в очередь то, что понадобится в этом бою; качается по две записи, чтобы не мешать моделям */
export function prep(ids){for(const id of ids)if(!bank.has(id)&&!line.includes(id))line.push(id);pump()}
export const has=id=>!!bank.get(id)?.b;
async function pump(){
 while(busy<2&&line.length&&S.sound){
  const id=line.shift();if(bank.has(id))continue;busy++;bank.set(id,{});
  fetch(DIR+id+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(x=>new Promise((ok,no)=>{const a=ac();if(!a)return no();const p=a.decodeAudioData(x,ok,no);p?.catch?.(()=>{})}))
   .then(b=>{bank.set(id,{b,e:levels(b)});order.push(id);while(order.length>KEEP)bank.delete(order.shift())})
   .catch(()=>bank.delete(id)).finally(()=>{busy--;pump()});
 }
}
function levels(b){
 const d=b.getChannelData(0),n=Math.floor(b.sampleRate/50),e=[];let m=1e-4;
 for(let i=0;i<d.length;i+=n){let s=0,k=0;for(let j=i;j<Math.min(d.length,i+n);j+=3){s+=d[j]*d[j];k++}const v=Math.sqrt(s/k);e.push(v);m=Math.max(m,v)}
 return e.map(v=>Math.min(1,v/m*1.25));
}

/* ---------- сказать ----------
   Возвращает {d: сколько длится, level(): насколько сейчас открыт клюв 0..1, stop()} или null, если звука нет */
export function play(id,{vol=1,rate=1,at=0,low=.42}={}){
 if(!S.sound)return null;const q=bank.get(id);if(!q?.b)return null;const a=voiceBus();if(!a)return null;
 try{
  const s=a.createBufferSource(),g=a.createGain(),t0=Math.max(a.currentTime,at||0);s.buffer=q.b;s.playbackRate.value=rate;g.gain.value=vol;s.connect(g);g.connect(bus);s.start(t0);
  const d=q.b.duration/rate;hush(d,low);
  return{d,level:()=>{const k=(a.currentTime-t0-late(a)+.02)*50*rate;return k<0?0:q.e[Math.floor(k)]||0},stop:()=>{try{g.gain.setTargetAtTime(.0001,a.currentTime,.04);s.stop(a.currentTime+.2)}catch{}}};
 }catch{return null}
}
/* динамик отстаёт от часов звука: на столько же позже открываем клюв и топаем */
const late=a=>Math.min(.25,a.outputLatency||a.baseLatency||0);

/* ---------- звуки кодом ---------- */
function reed(a,out,t,f,d,v,curve=[.80,1.06,.88],F=[[880,4,1.5],[1750,5,1.1],[2900,6,.5]],buzz=38){
 const o=a.createOscillator(),g=a.createGain(),m=a.createOscillator(),mg=a.createGain();o.type='sawtooth';m.type='sine';
 o.frequency.setValueAtTime(f*curve[0],t);o.frequency.linearRampToValueAtTime(f*curve[1],t+d*.3);o.frequency.linearRampToValueAtTime(f*curve[2],t+d);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.018);g.gain.setValueAtTime(v,t+d*.55);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 m.frequency.value=buzz;mg.gain.value=v*.35;m.connect(mg);mg.connect(g.gain);
 for(const [fr,q,k] of F){const b=a.createBiquadFilter(),bg=a.createGain();b.type='bandpass';b.frequency.value=fr;b.Q.value=q;bg.gain.value=k;o.connect(b);b.connect(bg);bg.connect(g)}
 g.connect(out);o.start(t);o.stop(t+d+.03);m.start(t);m.stop(t+d+.03);
}
/* горло низкого голоса: широкая грудь, рокот */
const DEEP=[[330,2.2,1.9],[720,3.5,1.7],[1350,5,.8],[2400,6,.25]];
/* хохот гоготом: слог на каждую восьмую долю, сначала «а», потом «ха» с выдохом; at — когда прозвучит первый слог */
export function cackle(n=8,{rate=1,vol=1,at=0}={}){
 if(!S.sound)return null;const a=voiceBus();if(!a)return null;const e=SPB/2,t0=Math.max(a.currentTime+.02,at?at+.07:0);
 for(let i=0;i<n;i++){const t=t0+i*e,f=[150,196,185,178,200,190,182,215][i%8]*rate;if(i)puff(a,bus,t-.045,{f:900,f2:600,d:.07,v:.10*vol,q:.9});reed(a,bus,t,f,i===n-1?.30:.175,.62*vol,[1.16,1.05,.72],DEEP,29)}
 hush(n*e,.5);const c=a.currentTime;
 return{d:t0-c+n*e+.1,level:()=>{const k=a.currentTime-t0-late(a);if(k<0||k>n*e+.1)return 0;return Math.pow(Math.max(0,Math.sin(Math.PI*Math.min(1,(k%e)/(e*.8)))),.7)},stop(){}};
}
/* гогот вместо слов: по слогу на каждые три буквы */
export function gabble(text,{rate=1,vol=1}={}){
 if(!S.sound)return null;const a=voiceBus();if(!a)return null;
 const n=Math.max(2,Math.min(9,Math.round(text.replace(/[^\p{L}]/gu,'').length/3.1))),t0=a.currentTime+.02,at=[];let t=0,sd=text.length*97+text.charCodeAt(0);
 for(let i=0;i<n;i++){sd=(sd*16807)%2147483647;const r=sd/2147483647,d=.10+.09*r+(i===n-1?.10:0);at.push([t,d]);reed(a,bus,t0+t,(150+75*((sd>>5)%100)/100)*rate,d,.58*vol,[.92,1.08,.78],DEEP,29);t+=d+.035+(r>.8?.09:0)}
 hush(t,.6);
 return{d:t,level:()=>{const k=a.currentTime-t0-late(a);for(const [s,d] of at)if(k>=s&&k<s+d)return .35+.65*Math.sin(Math.PI*(k-s)/d);return 0},stop(){}};
}
function puff(a,out,t,{f=900,f2=0,d=.12,v=.2,q=1,type='bandpass',a0=.005}){
 const b=noiseBuffer();if(!b)return;const s=a.createBufferSource(),l=a.createBiquadFilter(),g=a.createGain();s.buffer=b;s.loop=true;l.type=type;l.Q.value=q;
 l.frequency.setValueAtTime(f,t);if(f2)l.frequency.exponentialRampToValueAtTime(f2,t+d);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a0);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 s.connect(l);l.connect(g);g.connect(out);s.start(t,Math.random());s.stop(t+d+.03);
}
/* шипение кодом: запасное, пока записи не скачались */
export function hissing(d=1.1,vol=1){
 if(!S.sound)return null;const a=voiceBus();if(!a)return null;const t=a.currentTime+.01;
 puff(a,bus,t,{f:3200,f2:4600,d,v:.16*vol,q:.7,a0:d*.45});puff(a,bus,t,{f:1500,f2:1900,d,v:.07*vol,q:1.4,a0:d*.4});
 return{d,level:()=>.7*Math.sin(Math.PI*Math.min(1,Math.max(0,(a.currentTime-t)/d))),stop(){}};
}
/* хлопок крыльями: два мягких удара воздуха */
export function flap(v=1){
 if(!S.sound)return;const a=voiceBus();if(!a)return;const t=a.currentTime;
 puff(a,bus,t,{f:520,f2:190,d:.13,v:.22*v,q:.8,type:'lowpass'});puff(a,bus,t+.10,{f:700,f2:240,d:.15,v:.17*v,q:.8,type:'lowpass'});
}
/* шлепок лапой по земле */
export function slap(v=1){
 if(!S.sound)return;const a=voiceBus();if(!a)return;const t=a.currentTime;
 puff(a,bus,t,{f:1300,f2:500,d:.07,v:.16*v,q:.8});
 const o=a.createOscillator(),g=a.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(52,t+.09);g.gain.setValueAtTime(.26*v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.13);o.connect(g);g.connect(bus);o.start(t);o.stop(t+.15);
}
export function honk(f=440,v=1,d=.24){if(!S.sound)return null;const a=voiceBus();if(!a)return null;const t=a.currentTime;reed(a,bus,t,f,d,.34*v);return{d,level:()=>Math.sin(Math.PI*Math.min(1,Math.max(0,(a.currentTime-t)/d))),stop(){}}}

/* ============================================================
   Музыка победы: 112 ударов в минуту, ля минор, восемь тактов — два круга танца.
   Такты 1–2 мелодия под шаги, 3 — гусь хохочет, играют только удары, 4 — всё стихает под шипение и два удара в конце.
   ============================================================ */
/* восьмые доли: число — нота (69 = ля первой октавы), 'h…' — нота гусиным гоготом, 0 — пауза */
const TUNE=[
 [69,71,72,76,81,0,80,81, 77,76,74,72,71,0,'h76',0, 0,0,0,0,0,0,0,0, 0,0,0,0,'h76',0,'h81',0],
 [76,76,77,76,74,72,71,72, 74,0,71,68,69,0,'h69',0, 0,0,0,0,0,0,0,0, 0,0,0,0,'h80',0,'h81',0]];
/* на каждые две доли: бас и аккорд */
const CHORD={Am:[45,[57,60,64]],Dm:[50,[57,62,65]],E:[40,[56,59,62,64]],F:[41,[57,60,65]],G:[43,[55,59,62]],C:[48,[55,60,64]]};
const HARM=[['Am','Am','Dm','E','F','G','E','E'],['Am','C','G','E','Dm','E','E','E']];
let tune=null,making=null,now=null;
export function prepTune(){
 if(tune||making||!S.music)return making;
 const Off=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Off)return null;
 const R=32000,len=LOOP*2*SPB,tail=1.2,n=Math.round(len*R),o=new Off(1,n+Math.round(tail*R),R),job=score(o);
 /* ноты раскладываем по такту за раз, чтобы бой не дёрнулся */
 const write=()=>new Promise((ok,no)=>{const go=()=>{try{if(job.next().done)ok();else setTimeout(go,50)}catch(e){no(e)}};go()});
 return making=write().then(()=>new Promise((ok,no)=>{o.oncomplete=e=>ok(e.renderedBuffer);const p=o.startRendering();p?.then?.(ok,no)})).then(b=>{
  /* хвост последних нот переходит в начало: на стыке круга ничего не обрывается */
  const d=b.getChannelData(0),a=ac(),t=a.createBuffer(1,n,R),x=t.getChannelData(0);let m=0;
  for(let i=0;i<n;i++){x[i]=d[i]+(i+n<d.length?d[i+n]:0);m=Math.max(m,Math.abs(x[i]))}
  if(m>0)for(let i=0;i<n;i++)x[i]*=.9/m;tune=t;
 }).catch(()=>{}).finally(()=>{making=null});
}
function* score(o){
 const out=o.createDynamicsCompressor();out.threshold.value=-16;out.ratio.value=4;out.attack.value=.004;out.release.value=.12;out.connect(o.destination);
 const nb=o.createBuffer(1,o.sampleRate,o.sampleRate),nd=nb.getChannelData(0);let sd=77;for(let i=0;i<nd.length;i++){sd=(sd*16807)%2147483647;nd[i]=sd/1073741823-1}
 const amp=(t,at,v,d,hold=0)=>{const g=o.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+at);if(hold)g.gain.setValueAtTime(v,t+at+hold);g.gain.exponentialRampToValueAtTime(.0001,t+at+hold+d);g.connect(out);return g};
 const tone=(t,m,type,g,d,det=0)=>{const x=o.createOscillator();x.type=type;x.frequency.value=midi(m);x.detune.value=det;x.connect(g);x.start(t);x.stop(t+d);return x};
 const hiss=(t,type,f,q,v,d,at=.002)=>{const s=o.createBufferSource(),l=o.createBiquadFilter();s.buffer=nb;s.loop=true;l.type=type;l.frequency.value=f;l.Q.value=q;s.connect(l);l.connect(amp(t,at,v,d));s.start(t,(t*7.3)%1);s.stop(t+at+d+.02)};
 const kick=(t,v=1)=>{const x=o.createOscillator(),g=amp(t,.002,.95*v,.24);x.frequency.setValueAtTime(155,t);x.frequency.exponentialRampToValueAtTime(46,t+.10);x.connect(g);x.start(t);x.stop(t+.28)};
 const clap=(t,v=1)=>{for(const [k,q] of [[0,.5],[.012,.6],[.026,1]])hiss(t+k,'bandpass',1500,.9,.55*v*q,k?.13:.02)};
 const hat=(t,v=1)=>hiss(t,'highpass',7500,.6,.13*v,.045);
 const snare=(t,v=1)=>{hiss(t,'bandpass',2300,.6,.30*v,.09);tone(t,52,'triangle',amp(t,.002,.18*v,.07),.1)};
 const tuba=(t,m,d,v=1)=>{const l=o.createBiquadFilter(),g=amp(t,.014,.52*v,d);l.type='lowpass';l.frequency.setValueAtTime(700,t);l.frequency.exponentialRampToValueAtTime(230,t+d);l.Q.value=2;l.connect(g);tone(t,m,'sawtooth',l,d+.05);tone(t,m,'sine',g,d+.05)};
 const stab=(t,ns,d,v=1)=>{const l=o.createBiquadFilter();l.type='bandpass';l.frequency.value=1250;l.Q.value=.55;l.connect(amp(t,.008,.20*v,d));for(const m of ns){tone(t,m,'sawtooth',l,d+.05,-7);tone(t,m,'square',l,d+.05,6)}};
 const lead=(t,m,d,v=1)=>{const l=o.createBiquadFilter(),g=amp(t,.012,.21*v,d*.45,d*.5);l.type='lowpass';l.frequency.value=2600;l.Q.value=1.2;l.connect(g);const a=tone(t,m,'square',l,d+.1),b=tone(t,m+12,'triangle',l,d+.1,4),w=o.createOscillator(),wg=o.createGain();w.frequency.value=5.6;wg.gain.setValueAtTime(0,t);wg.gain.linearRampToValueAtTime(14,t+d);w.connect(wg);wg.connect(a.detune);wg.connect(b.detune);w.start(t);w.stop(t+d+.1)};
 for(let n=0;n<2;n++){
  const T=n*LOOP*SPB,at=b=>T+b*SPB,H=HARM[n],chord=b=>CHORD[H[Math.floor(b/2)]];
  for(let b=0;b<8;b++){                                                 /* шаги: бум-ца, бум-ца */
   const [r,c]=chord(b);kick(at(b),b%2?.75:1);tuba(at(b),b%2?r+(H[Math.floor(b/2)]==='E'?7:-5):r,.26);stab(at(b+.5),c,.13);hat(at(b));hat(at(b+.5),.8);hat(at(b+.75),.45);if(b%2)clap(at(b));if(b%2)yield}
  for(let b=8;b<12;b+=.5){                                              /* хохот: удары на каждую восьмую лезут вверх */
   const [r,c]=chord(b),k=(b-8)/3.5;tuba(at(b),r+(b%1?12:0),.12,.8);stab(at(b),c.map(m=>m+(b>=10?12:0)),.09,.55+.35*k);hat(at(b+.25),.6);if(!(b%1))kick(at(b));else clap(at(b),.45+.4*k)}
  yield;
  hiss(at(12),'highpass',5200,.5,.16,.5);kick(at(12));tuba(at(12),40,.5,1);     /* шипение: только дробь, она нарастает */
  for(let i=0;i<12;i++)snare(at(12.5+i*.125),.10+.055*i);
  kick(at(14));clap(at(14));tuba(at(14),40,.34);stab(at(14),CHORD.E[1],.26,1.5);
  kick(at(15));clap(at(15));tuba(at(15),45,.42);stab(at(15),CHORD.Am[1].concat(69),.36,1.6);hiss(at(15),'highpass',4200,.5,.20,.75);
  yield;
  for(const [i,q] of TUNE[n].entries()){if(i%8===7)yield;if(!q)continue;const t=at(i/2),long=TUNE[n][i+1]===0;if(q[0]==='h')reed(o,out,t,midi(+q.slice(1)-12),long?.34:.2,.62);else lead(t,q,(long?.95:.46)*SPB)}
 }
}
/* запустить: первая доля прозвучит через wait секунд. Возвращает часы танца: beat() — номер доли, до начала отрицательный, at(b) — когда доля b прозвучит по часам звука */
export function tuneStart(wait=1){
 tuneStop(.05);const a=S.sound||S.music?voiceBus():null,p0=performance.now()/1000+wait;
 if(!a||a.state!=='running'){now={g:null};return{at:()=>0,beat:()=>(performance.now()/1000-p0)/SPB}}
 const t0=a.currentTime+wait,me=now={g:null};
 const go=()=>{
  if(now!==me||!S.music||!tune||me.g)return;
  const s=a.createBufferSource(),g=a.createGain();s.buffer=tune;s.loop=true;g.gain.value=.5;s.connect(g);g.connect(duck);
  /* собралась позже начала танца — вступает с той же доли */
  const n=a.currentTime;if(n<t0)s.start(t0);else s.start(n+.03,(n+.03-t0)%tune.duration);me.g=g;me.s=s;
 };
 if(tune)go();else prepTune()?.then(go);
 /* часы звука на телефонах идут ступеньками: между ними досчитываем по обычным часам */
 let ca=0,cp=0;
 return{at:b=>t0+b*SPB,beat:()=>{const c=a.currentTime,p=performance.now()/1000;if(a.state!=='running')return(p-p0)/SPB;if(c!==ca){if(!ca||Math.abs(ca+p-cp-c)>.06){ca=c;cp=p}else{const e=ca+p-cp;ca=e+(c-e)*.1;cp=p}}return(ca+Math.min(.5,p-cp)-t0-late(a))/SPB}};
}
export function tuneLevel(v,t=.4){const g=now?.g;if(g)g.gain.setTargetAtTime(.5*v,ac().currentTime,t)}
export function tuneStop(f=.25){const n=now;now=null;if(!n?.g)return;const a=ac();try{n.g.gain.cancelScheduledValues(a.currentTime);n.g.gain.setTargetAtTime(.0001,a.currentTime,f/3);n.s.stop(a.currentTime+f*2)}catch{}}
/* боевая музыка уходит, пока гусь танцует */
export const battleMusic=()=>MUS.on;
