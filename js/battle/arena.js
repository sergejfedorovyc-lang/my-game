import { fighter } from '../art/animals.js';
import { getArenaBg } from '../art/capsule.js';
import { TAU, curve, ellipse, glow, gradient, shape } from '../art/primitives.js';
import { S } from '../core/save.js';
import { clamp, rand } from '../core/utils.js';
import { C, G, R, Y } from '../data/colors.js';
import { league } from '../game/rules.js';
import { PLACES } from '../render3d/places.js';
import { battle } from '../ui/state.js';

/* ------------------ ARENA RENDERER ------------------ */
/* место лиги рисунком: для боя сбоку и для телефонов без видеокарты. W×H, y0 — где начинается земля */
export function paintPlace(c,W,H,y0,n=league()){
 const p=PLACES[n%PLACES.length],hill=(col,y,h,k)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,y0+2);for(let x=0;x<=W;x+=12)c.lineTo(x,y-Math.sin(x/W*5+k)*h-Math.sin(x/W*11+k*2)*h*.35);c.lineTo(W,y0+2);c.fill()};
 c.fillStyle=gradient(c,0,0,0,y0,p.sky);c.fillRect(0,0,W,y0+2);
 hill(p.hills[0],y0-H*.06,H*.035,n);hill(p.hills[1],y0-H*.02,H*.025,n+2);
 c.fillStyle=gradient(c,0,y0,0,H,[p.edge[2],p.edge[0],p.edge[1]]);c.fillRect(0,y0,W,H-y0);
 ellipse(c,W/2,y0+(H-y0)*.52,W*.47,(H-y0)*.4,p.earth[0]);
 c.beginPath();c.ellipse(W/2,y0+(H-y0)*.52,W*.44,(H-y0)*.35,0,0,TAU);c.strokeStyle='#f6f3e688';c.lineWidth=2;c.stroke();
}
export function buildArenaBg(){
 const layer=document.createElement('canvas');layer.width=720;layer.height=570;
 const c=layer.getContext('2d');c.scale(2,2);paintPlace(c,360,285,150,battle?.rank??league());
 return layer;
}
export function arenaDraw(c,t){
 const b=battle;if(!b)return;
 c.clearRect(0,0,360,285);
 c.save();
 if(b.shake)c.translate(rand(-b.shake,b.shake),rand(-b.shake,b.shake));

 /* in 3D mode the room and the heroes are drawn by the WebGL layer underneath;
    this canvas only adds effects, numbers and warnings on top */
 if(!b.gl)c.drawImage(getArenaBg(),0,0,360,285);

 c.textAlign='center';

 const p=b.p,e=b.e;
 for(const f of [p,e]){
  if(!b.gl&&f.fx)f.fx.length=0;
  const action=f.action/.24;
  const y=218+Math.sin(t*3+f.id)*1.6-Math.sin(action*Math.PI)*10;
  if(!b.gl)ellipse(c,f.x,220,52,9,'#0009');
  if(!b.gl&&(f.guard>0||f.inv>0||f.shield>0||f.mirror>0)){
   const col=f.mirror>0?'#d8e6ec':C;
   glow(c,f.x,168,67,col);
   c.beginPath();c.ellipse(f.x,165,55,68,0,0,TAU);
   c.strokeStyle=col+'99';c.lineWidth=f.shield>0?2.6:1.6;c.stroke();
   if(f.mirror>0){
    c.beginPath();c.ellipse(f.x,165,47,60,0,0,TAU);
    c.strokeStyle='#f4f8faaa';c.lineWidth=1;c.stroke();
   }
  }
  if(action>.1){
   for(let j=0;j<5;j++){
    const dir=f.player?-1:1;
    const x=f.x+dir*35,y1=140+j*13;
    curve(c,[x,y1,x+dir*15,y1-4,x+dir*28,y1+3,x+dir*45,y1],
     f.player?'#7bc96f77':'#f0644b77',1.2);
   }
  }
  const other=f===p?e:p;
  const focus=clamp((other.x-f.x)/180,-1,1);
  const wind=f.pre>0?f.pre:0;
  if(!b.gl)fighter(c,f.id,f.x,y,.585,t+f.id*.5,{
   flip:!f.player,donor:f.donor,power:f.mutated>0||(f.charged&&f.player),
   hit:f.hit/.24,action:f.player?action:-action,dead:f.hp<=0,
   focus,wind,vel:f.vx,skin:f.player?S.skin[f.id]||0:f.tint||0
  });

 }

 /* charge / rage aura: canvas-level glow around the fighter */
 for(const f of [p,e]){
  if(!f.charged&&!(f.player&&f.mods?.rage&&f.hp/f.max<.3))continue;
  const col=f.charged?Y:R;
  const pulse=.35+.3*Math.sin(t*7);
  c.save();c.globalAlpha=pulse;
  c.strokeStyle=col;c.lineWidth=2;
  c.beginPath();c.ellipse(f.x,170,52,64,0,0,TAU);c.stroke();
  c.globalAlpha=pulse*.35;
  glow(c,f.x,165,64,col);
  c.restore();
 }

 /* hit sparks: radiating spikes at impact point */
 if(b.spikes&&b.spikes.length){
  for(const sp of b.spikes){
   const k=sp.life/sp.max;
   c.save();c.translate(sp.x,sp.y);
   c.globalAlpha=k;
   c.strokeStyle=sp.heavy?'#ffe9c9':'#ffb4a0';
   c.lineWidth=sp.heavy?2.6:1.6;
   for(let i=0;i<(sp.heavy?10:6);i++){
    const a=i/(sp.heavy?10:6)*TAU+k*1.2;
    const r0=(sp.heavy?18:12)*(1.3-k),r1=r0+(sp.heavy?30:18)*k;
    c.beginPath();c.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);c.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);c.stroke();
   }
   c.restore();
  }
  c.globalAlpha=1;
 }

 /* perfect-parry bloom */
 if(b.perfectFlash>0){
  const k=b.perfectFlash;
  c.save();
  c.globalAlpha=clamp(k,0,1)*.55;
  c.strokeStyle='#ffffff';c.lineWidth=3*k;
  c.beginPath();c.arc(p.x,150,40+(1-k)*80,0,TAU);c.stroke();
  c.strokeStyle=C;c.lineWidth=2*k;
  c.beginPath();c.arc(p.x,150,20+(1-k)*52,0,TAU);c.stroke();
  c.restore();
 }

 if(b.telegraph>0){
  const x=e.x;
  glow(c,x,114,75,R);
  c.fillStyle='#f0644b28';c.fillRect(0,0,360,285);
  /* pulsing heavy-strike ring around the enemy */
  const prog=clamp(b.telegraph/.82,0,1);
  c.save();c.globalAlpha=.5+.5*(1-prog);
  c.strokeStyle='#ff3b57';c.lineWidth=2+2*(1-prog);
  c.beginPath();c.arc(x,142,34+prog*42,0,TAU);c.stroke();
  c.restore();
  c.save();c.translate(x,66);c.rotate(Math.sin(t*19)*.08);
  shape(c,'M0-25L22 14L-22 14Z','#4a0b18',R,2);
  c.fillStyle='#fff';c.font='800 27px SofiaX,sans-serif';c.fillText('!',0,9);
  c.restore();
  c.fillStyle=R;c.fillRect(36,268,288*clamp(b.telegraph/.82,0,1),3);
 }

 for(const a of b.particles){
  c.globalAlpha=Math.min(1,a.life*4);
  curve(c,[a.x,a.y,a.x-a.vx*.01,a.y-a.vy*.01,
    a.x-a.vx*.02,a.y-a.vy*.02,a.x-a.vx*.035,a.y-a.vy*.035],a.color,1.8);
 }
 c.globalAlpha=1;

 for(const a of b.texts){
  c.globalAlpha=clamp(a.life*2,0,1);
  const size=Math.round(14*(a.size||1));
  c.font=`800 ${Math.round(size*1.25)}px SofiaX,"Arial Narrow",sans-serif`;
  c.lineWidth=3;c.strokeStyle='#05090d';
  c.strokeText(a.text,a.x,a.y);
  c.fillStyle=a.color;c.fillText(a.text,a.x,a.y);
 }
 c.globalAlpha=1;
 if(b.flash>0){
  c.fillStyle=`rgba(255,223,211,${b.flash*.75})`;
  c.fillRect(-10,-10,380,310);
 }
 if(b.transition>0){
  const k=clamp(b.transition/.75,0,1);
  c.fillStyle=`rgba(3,8,11,${.72*Math.min(1,k*2)})`;c.fillRect(0,0,360,285);
  c.save();
  c.globalAlpha=Math.min(1,k*2.2);
  c.translate(180+(1-k)*90,145);
  c.fillStyle='#fff';c.font='900 30px SofiaX,sans-serif';
  c.fillText('NEXT GENOME',0,0);
  c.strokeStyle=G;c.lineWidth=2;
  c.beginPath();c.moveTo(-118,12);c.lineTo(118,12);c.stroke();
  c.restore();
 }
 c.restore();
}
