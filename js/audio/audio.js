import { S } from '../core/save.js';
import { TG, tgAtLeast } from '../core/telegram.js';

export let audio=null, master=null, sfxBus=null, musBus=null, noiseBuf=null, convolver=null;
export function ac(){
 if(audio)return audio;
 try{
  const Ctor=window.AudioContext||window.webkitAudioContext;
  if(!Ctor)return null;
  audio=new Ctor();
  master=audio.createGain();master.gain.value=.9;master.connect(audio.destination);
  sfxBus=audio.createGain();sfxBus.gain.value=1;sfxBus.connect(master);
  musBus=audio.createGain();musBus.gain.value=0;musBus.connect(master);
  /* soft room reverb: short decaying noise impulse */
  convolver=audio.createConvolver();
  const len=Math.floor(audio.sampleRate*.55);
  const ir=audio.createBuffer(2,len,audio.sampleRate);
  for(let ch=0;ch<2;ch++){
   const d=ir.getChannelData(ch);
   for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)*(i<400?i/400:1);
  }
  convolver.buffer=ir;
  const wet=audio.createGain();wet.gain.value=.16;
  convolver.connect(wet);wet.connect(master);
 }catch{audio=null}
 return audio;
}
export function acResume(){
 const a=ac();
 if(!a)return null;
 if(a.state==='suspended'){try{a.resume()}catch{}}
 return a;
}
export function audioSuspend(){
 try{ if(audio&&audio.state==='running')audio.suspend() }catch{}
}
/* first user gesture unlocks WebAudio; music starts once unlocked */
export let audioUnlocked=false;
export function unlockAudio(){
 if(audioUnlocked)return;
 audioUnlocked=true;
 try{acResume();if(S.music)musicStart()}catch{}
}
export function noiseBuffer(){
 const a=ac();if(!a)return null;
 if(noiseBuf)return noiseBuf;
 const len=Math.floor(a.sampleRate*1.2);
 noiseBuf=a.createBuffer(1,len,a.sampleRate);
 const d=noiseBuf.getChannelData(0);
 for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
 return noiseBuf;
}
export function env(gainNode,a,peak,dur,hold=0){
 const g=gainNode.gain,now=ac().currentTime;
 g.cancelScheduledValues(now);
 g.setValueAtTime(0.0001,now);
 g.exponentialRampToValueAtTime(Math.max(0.0002,peak),now+a);
 if(hold>0)g.setValueAtTime(Math.max(0.0002,peak),now+a+hold);
 g.exponentialRampToValueAtTime(0.0001,now+a+hold+dur);
}
export function osc({f=440,f2=null,type='sine',t=0,a=.004,d=.12,peak=.15,bus=null,rev=false,detune=0}){
 const acx=ac();if(!acx)return;
 try{
  const o=acx.createOscillator(),g=acx.createGain();
  o.type=type;o.frequency.setValueAtTime(f,acx.currentTime+t);
  if(detune)o.detune.value=detune;
  if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(1,f2),acx.currentTime+t+d);
  env(g,a,peak,d);
  o.connect(g);g.connect(bus||sfxBus);
  if(rev&&convolver)g.connect(convolver);
  o.start(acx.currentTime+t);o.stop(acx.currentTime+t+a+hold(d)+.02);
 }catch{}
 function hold(x){return x}
}
export function noise({dur=.12,peak=.2,f=900,q=1.2,type='bandpass',t=0,bus=null,rev=false,f2=null,curve='exp'}){
 const acx=ac();if(!acx)return;
 try{
  const buf=noiseBuffer();if(!buf)return;
  const src=acx.createBufferSource();src.buffer=buf;src.loop=true;
  const flt=acx.createBiquadFilter();flt.type=type;flt.Q.value=q;
  flt.frequency.setValueAtTime(f,acx.currentTime+t);
  if(f2)flt.frequency.exponentialRampToValueAtTime(Math.max(20,f2),acx.currentTime+t+dur);
  const g=acx.createGain();
  env(g,.004,peak,dur);
  src.connect(flt);flt.connect(g);g.connect(bus||sfxBus);
  if(rev&&convolver)g.connect(convolver);
  src.start(acx.currentTime+t);src.stop(acx.currentTime+t+dur+.05);
  if(curve==='lin')g.gain.linearRampToValueAtTime(.0001,acx.currentTime+t+dur);
 }catch{}
}
export function busDuck(amount=.6,time=.14){
 if(!musBus||!audio)return;
 try{
  const now=audio.currentTime,target=MUS.on?MUS.vol:musBus.gain.value;      /* возвращаемся к полной громкости: удары подряд не должны утишать музыку насовсем */
  musBus.gain.cancelScheduledValues(now);
  musBus.gain.setValueAtTime(target,now);
  musBus.gain.linearRampToValueAtTime(Math.max(.05,target*(1-amount)),now+.02);
  musBus.gain.linearRampToValueAtTime(target,now+.02+time);
 }catch{}
}
/* --- named SFX --- */
export const SFX={
 hit(heavy=false){
  if(!S.sound)return;if(!acResume())return;busDuck(.45,.12);
  noise({dur:.09,peak:heavy?.34:.2,f:heavy?420:760,f2:heavy?140:280,q:.9});
  osc({f:heavy?72:96,f2:heavy?38:52,type:'sine',d:.16,peak:heavy?.3:.17});
  osc({f:heavy?260:420,f2:heavy?110:180,type:'triangle',d:.06,peak:.08});
  if(heavy){noise({dur:.22,peak:.16,f:2400,f2:600,q:.6,t:.01,rev:true});}
 },
 crit(){
  if(!S.sound)return;if(!acResume())return;busDuck(.6,.16);
  noise({dur:.11,peak:.36,f:520,f2:120,q:.8});
  osc({f:64,f2:34,type:'sine',d:.22,peak:.34});
  osc({f:1180,f2:1760,type:'square',d:.07,peak:.07});
  osc({f:2360,f2:3200,type:'triangle',d:.12,peak:.06,rev:true});
 },
 parry(){
  if(!S.sound)return;if(!acResume())return;busDuck(.5,.12);
  noise({dur:.05,peak:.22,f:3200,f2:5200,q:2.2});
  osc({f:620,f2:1500,type:'sawtooth',d:.09,peak:.09});
  osc({f:1240,f2:2600,type:'triangle',d:.14,peak:.06,rev:true});
  osc({f:1860,type:'sine',d:.2,peak:.05,rev:true});
 },
 perfect(){
  if(!S.sound)return;if(!acResume())return;busDuck(.7,.18);
  SFX.parry();
  osc({f:880,f2:1320,type:'triangle',d:.16,peak:.1,t:.02,rev:true});
  osc({f:1320,f2:1980,type:'triangle',d:.2,peak:.08,t:.06,rev:true});
  osc({f:1760,type:'sine',d:.32,peak:.07,t:.11,rev:true});
  noise({dur:.3,peak:.1,f:6000,q:.5,t:.02,rev:true});
 },
 whoosh(dir=1){
  if(!S.sound)return;if(!acResume())return;
  noise({dur:.2,peak:.16,f:dir>0?380:2400,f2:dir>0?2600:420,q:1.4,t:0});
  osc({f:dir>0?180:420,f2:dir>0?420:180,type:'sine',d:.14,peak:.05});
 },
 mutation(){
  if(!S.sound)return;if(!acResume())return;busDuck(.6,.2);
  osc({f:180,f2:720,type:'sawtooth',d:.34,peak:.12});
  osc({f:90,f2:360,type:'square',d:.3,peak:.06});
  osc({f:720,f2:180,type:'triangle',d:.42,peak:.09,t:.12,rev:true});
  noise({dur:.5,peak:.12,f:300,f2:4200,q:.7,t:.02});
  osc({f:58,f2:30,type:'sine',d:.5,peak:.2,t:.2});
 },
 telegraph(){
  if(!S.sound)return;if(!acResume())return;busDuck(.3,.08);
  osc({f:240,f2:420,type:'square',d:.12,peak:.07});
  osc({f:240,f2:420,type:'square',d:.12,peak:.07,t:.14});
 },
 ui(tick=true){
  if(!S.sound)return;if(!acResume())return;
  if(tick){osc({f:1320,f2:1180,type:'square',d:.025,peak:.03});}
  else{osc({f:660,type:'triangle',d:.08,peak:.05});}
 },
 error(){
  if(!S.sound)return;if(!acResume())return;
  osc({f:220,f2:150,type:'sawtooth',d:.16,peak:.08});
  osc({f:110,f2:80,type:'square',d:.2,peak:.05,t:.02});
 },
 success(){
  if(!S.sound)return;if(!acResume())return;busDuck(.3,.1);
  [523,659,784,1047].forEach((f,i)=>osc({f:f,type:'triangle',d:.18,peak:.09,t:i*.06,rev:true}));
 },
 coin(){
  if(!S.sound)return;if(!acResume())return;
  osc({f:1560,f2:2100,type:'square',d:.06,peak:.05});
  osc({f:2100,type:'triangle',d:.14,peak:.04,t:.05});
 },
 levelUp(){
  if(!S.sound)return;if(!acResume())return;busDuck(.4,.15);
  [392,523,659,784,1046].forEach((f,i)=>osc({f,type:'sawtooth',d:.14,peak:.05,t:i*.055,rev:true}));
  noise({dur:.5,peak:.12,f:400,f2:5000,q:.6,t:.05});
 },
 ascend(){
  if(!S.sound)return;if(!acResume())return;busDuck(.6,.2);
  [262,392,523,659,784,1046,1318].forEach((f,i)=>osc({f,type:'triangle',d:.3,peak:.07,t:i*.08,rev:true}));
  noise({dur:.9,peak:.14,f:200,f2:8000,q:.5});
 },
 openChest(){
  if(!S.sound)return;if(!acResume())return;busDuck(.4,.15);
  noise({dur:.18,peak:.16,f:260,f2:1200,q:1.1});
  osc({f:140,f2:260,type:'triangle',d:.2,peak:.12});
  [660,880,1320].forEach((f,i)=>osc({f,type:'triangle',d:.22,peak:.05,t:.16+i*.05,rev:true}));
 },
 overtime(){
  if(!S.sound)return;if(!acResume())return;busDuck(.5,.2);
  [440,330,440,330].forEach((f,i)=>osc({f,type:'sawtooth',d:.16,peak:.08,t:i*.12}));
 },
 win(){SFX.success();osc({f:1568,type:'triangle',d:.4,peak:.08,t:.25,rev:true});},
 lose(){
  if(!S.sound)return;if(!acResume())return;
  [330,262,196,131].forEach((f,i)=>osc({f,type:'sawtooth',d:.28,peak:.08,t:i*.14}));
  noise({dur:.6,peak:.1,f:900,f2:120,q:.6});
 },
 hurt(){
  if(!S.sound)return;if(!acResume())return;
  osc({f:150,f2:70,type:'square',d:.12,peak:.1});
 }
};
/* --- generative music loop (bass + pad + arp), runs on a lookahead scheduler --- */
export const MUS={
 on:false,step:0,next:0,timer:null,bpm:96,vol:.55,
 bass:[0,0,7,0, -2,-2,5,-2, 3,3,10,3, 5,5,12,7],
 arp:[12,15,19,15, 12,17,19,22, 15,19,22,19, 17,22,24,22],
 pad:[0,-2,3,5]
};
export function musicStart(){
 if(!S.music||MUS.on)return;
 const a=acResume();if(!a)return;
 MUS.on=true;MUS.next=a.currentTime+.08;
 try{musBus.gain.cancelScheduledValues(a.currentTime);
  musBus.gain.setValueAtTime(.0001,a.currentTime);
  musBus.gain.linearRampToValueAtTime(MUS.vol,a.currentTime+1.2);
 }catch{}
 clearInterval(MUS.timer);
 MUS.timer=setInterval(musicSchedule,140);
}
/* tempo presets: calm lab theme in menus, faster drive in battle */
export function musicMenu(){MUS.bpm=96;if(S.music)musicStart()}
export function musicBattle(){MUS.bpm=124;if(S.music)musicStart()}
export function musicStop(){
 if(!MUS.on)return;
 MUS.on=false;
 clearInterval(MUS.timer);MUS.timer=null;
 try{ if(audio&&musBus){musBus.gain.cancelScheduledValues(audio.currentTime);
  musBus.gain.setTargetAtTime(.0001,audio.currentTime,.12);} }catch{}
}
export function midi(n){return 440*Math.pow(2,(n-69)/12)}
export function musicSchedule(){
 if(!MUS.on||!audio||audio.state!=='running')return;
 const a=audio,spb=60/MUS.bpm/4;            /* 16th step */
 while(MUS.next<a.currentTime+.35){
  const s=MUS.step%16,t=MUS.next-a.currentTime;
  if(t<0){MUS.next+=spb;MUS.step++;continue}
  /* bass */
  try{
   const o=a.createOscillator(),g=a.createGain(),flt=a.createBiquadFilter();
   flt.type='lowpass';flt.frequency.value=420;flt.Q.value=2;
   o.type='sawtooth';o.frequency.value=midi(36+MUS.bass[s]);
   g.gain.setValueAtTime(.0001,MUS.next);
   g.gain.exponentialRampToValueAtTime(.2,MUS.next+.02);
   g.gain.exponentialRampToValueAtTime(.0001,MUS.next+spb*1.7);
   o.connect(flt);flt.connect(g);g.connect(musBus);
   o.start(MUS.next);o.stop(MUS.next+spb*2);
  }catch{}
  /* arp every 2 steps */
  if(s%2===0){
   try{
    const o=a.createOscillator(),g=a.createGain();
    o.type='triangle';o.frequency.value=midi(60+MUS.arp[s]);
    g.gain.setValueAtTime(.0001,MUS.next);
    g.gain.exponentialRampToValueAtTime(.06,MUS.next+.01);
    g.gain.exponentialRampToValueAtTime(.0001,MUS.next+spb*1.4);
    o.connect(g);g.connect(musBus);if(convolver)g.connect(convolver);
    o.start(MUS.next);o.stop(MUS.next+spb*2);
   }catch{}
  }
  /* pad on bar start */
  if(s===0){
   for(const off of MUS.pad){
    try{
     const o=a.createOscillator(),g=a.createGain(),flt=a.createBiquadFilter();
     flt.type='lowpass';flt.frequency.value=900;
     o.type='sawtooth';o.frequency.value=midi(48+off);
     o.detune.value=(Math.random()*12-6);
     g.gain.setValueAtTime(.0001,MUS.next);
     g.gain.exponentialRampToValueAtTime(.045,MUS.next+.9);
     g.gain.exponentialRampToValueAtTime(.0001,MUS.next+spb*14);
     o.connect(flt);flt.connect(g);g.connect(musBus);
     o.start(MUS.next);o.stop(MUS.next+spb*16);
    }catch{}
   }
  }
  MUS.next+=spb;MUS.step++;
 }
}
/* legacy wrapper kept for old call sites: sound(freq,dur,type) */
export function sound(freq=400,duration=.06,type='sine'){
 if(!S.sound)return;
 if(!acResume())return;
 try{
  const o=audio.createOscillator(),g=audio.createGain();
  o.type=type;o.frequency.value=freq;
  g.gain.setValueAtTime(.04,audio.currentTime);
  g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);
  o.connect(g);g.connect(sfxBus);
  o.start();o.stop(audio.currentTime+duration);
 }catch{}
}
export const HAPTIC_PATTERNS={light:[8],medium:[14],heavy:[22],crit:[10,28,22],parry:[16,24,16],mutate:[18,34,18],error:[14,40,14]};
export function haptic(type='light'){
 if(!S.vibration)return;
 try{
  const h=tgAtLeast('6.1')?TG?.HapticFeedback:null;
  if(h){
   if(['success','warning','error'].includes(type))h.notificationOccurred(type);
   else if(type==='crit'||type==='parry'||type==='mutate')h.impactOccurred('heavy');
   else h.impactOccurred(type);
  }else navigator.vibrate?.(HAPTIC_PATTERNS[type]||HAPTIC_PATTERNS.light);
 }catch{}
}
