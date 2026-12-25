import { fighter } from '../art/animals.js';
import { getArenaBg } from '../art/capsule.js';
import { TAU, curve, ellipse, glow, gradient, shape } from '../art/primitives.js';
import { S } from '../core/save.js';
import { clamp, rand } from '../core/utils.js';
import { C, G, R, Y } from '../data/colors.js';
import { battle } from '../ui/state.js';

/* ------------------ ARENA RENDERER ------------------ */
export function buildArenaBg(){
 const layer=document.createElement('canvas');
 layer.width=360;layer.height=285;
 const c=layer.getContext('2d');

 c.fillStyle=gradient(c,0,0,0,285,['#0b1017','#151923','#18222a','#080b10']);
 c.fillRect(0,0,360,285);
 glow(c,182,130,154,'#14696b');

 for(let i=0;i<7;i++){
  const x=i*61-3;
  shape(c,`M${x} 0h45v142l-10 14h-26l-9-14Z`,
  gradient(c,x,0,x+45,0,['#090d13','#192832','#111920']),'#253541',.8);
  c.fillStyle='#061119';c.fillRect(x+7,24,30,94);
  c.fillStyle=i%2?'#267f6b':'#674033';c.fillRect(x+9,28,26,2);
  for(let j=0;j<7;j++){
   c.fillStyle='#4d687044';c.fillRect(x+10,40+j*9,24,1);
  }
 }
 for(let side of [-1,1]){
  c.save();c.translate(180,0);c.scale(side,1);
  curve(c,[134,-12,153,58,80,96,169,146],'#080c10',9);
  curve(c,[134,-12,153,58,80,96,169,146],'#394951',3);
  curve(c,[134,-12,153,58,80,96,169,146],'#566c75',.8);
  c.restore();
 }
 c.fillStyle=gradient(c,0,150,0,285,['#24303a','#121c25','#0a0d12']);
 c.fillRect(0,150,360,135);
 for(let i=-5;i<=5;i++){
  curve(c,[180+i*24,150,180+i*33,186,180+i*50,249,180+i*71,285],'#45606c50',.8);
 }
 for(let i=0;i<6;i++){
  const y=151+i*i*5.2;
  c.fillStyle='#52717c38';c.fillRect(0,y,360,1);
 }
 c.beginPath();c.ellipse(180,210,150,46,0,0,TAU);
 c.strokeStyle='#43988a66';c.lineWidth=1.4;c.stroke();
 c.font='bold 12px monospace';c.textAlign='center';
 c.fillStyle='#6ab4ac66';c.fillText('SECTOR // 07',180,22);
 return layer;
}
export function arenaDraw(c,t){
 const b=battle;if(!b)return;
 c.clearRect(0,0,360,285);
 c.save();
 if(b.shake)c.translate(rand(-b.shake,b.shake),rand(-b.shake,b.shake));

 /* in 3D mode the room and the heroes are drawn by the WebGL layer underneath;
    this canvas only adds effects, numbers and warnings on top */
 if(!b.gl)c.drawImage(getArenaBg(),0,0);

 if(!b.gl)for(let i=0;i<15;i++){
  const x=(i*77+t*7)%370,y=34+((i*37-t*11)%178+178)%178;
  c.fillStyle='#80d6c458';c.fillRect(x,y,1.2,1.2);
 }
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
     f.player?'#45e36a77':'#ff475777',1.2);
   }
  }
  const other=f===p?e:p;
  const focus=clamp((other.x-f.x)/180,-1,1);
  const wind=f.pre>0?f.pre:0;
  if(!b.gl)fighter(c,f.id,f.x,y,.585,t+f.id*.5,{
   flip:!f.player,donor:f.donor,power:f.mutated>0||(f.charged&&f.player),
   hit:f.hit/.24,action:f.player?action:-action,dead:f.hp<=0,
   focus,wind,vel:f.vx,skin:S.skin[f.id]||0
  });

  const tags=[];
  if(f.bleed>0)tags.push(['BLEED',R]);
  if(f.poison>0)tags.push(['TOXIC','#a3ff44']);
  if(f.stun>0)tags.push(['STUN',Y]);
  if(f.regen>0)tags.push(['REGEN',G]);
  if(f.skin>0)tags.push(['ARMOR',C]);
  if(f.inv>0)tags.push(['IMMUNE',C]);
  if(f.speed>0)tags.push(['SPD+',Y]);
  c.font='bold 8px monospace';
  tags.slice(0,3).forEach(([text,color],j)=>{
   c.fillStyle=color;c.fillText(text,f.x,238+j*11);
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
  c.fillStyle='#ff475728';c.fillRect(0,0,360,285);
  /* pulsing heavy-strike ring around the enemy */
  const prog=clamp(b.telegraph/.82,0,1);
  c.save();c.globalAlpha=.5+.5*(1-prog);
  c.strokeStyle='#ff3b57';c.lineWidth=2+2*(1-prog);
  c.beginPath();c.arc(x,142,34+prog*42,0,TAU);c.stroke();
  c.restore();
  c.save();c.translate(x,66);c.rotate(Math.sin(t*19)*.08);
  shape(c,'M0-25L22 14L-22 14Z','#4a0b18',R,2);
  c.fillStyle='#fff';c.font='bold 25px sans-serif';c.fillText('!',0,9);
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
  c.font=`bold ${size}px "Roboto Condensed",sans-serif`;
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
  c.fillStyle='#fff';c.font='bold 23px Oswald';
  c.fillText('NEXT GENOME',0,0);
  c.strokeStyle=G;c.lineWidth=2;
  c.beginPath();c.moveTo(-118,12);c.lineTo(118,12);c.stroke();
  c.restore();
 }
 c.restore();
}
