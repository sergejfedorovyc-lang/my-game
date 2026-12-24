import { G } from '../data/colors.js';

export const TAU=Math.PI*2;
export const PATH_CACHE=new Map();
export function shape(ctx,d,fill,stroke=null,width=1){
 let p=PATH_CACHE.get(d);
 if(!p){
  p=new Path2D(d);
  if(PATH_CACHE.size<400)PATH_CACHE.set(d,p);
 }
 if(fill){ctx.fillStyle=fill;ctx.fill(p)}
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p)}
 return p;
}
export function gradient(c,x,y,x2,y2,colors){
 const g=c.createLinearGradient(x,y,x2,y2);
 colors.forEach((v,i)=>{
  if(Array.isArray(v))g.addColorStop(v[0],v[1]);
  else g.addColorStop(i/(colors.length-1),v);
 });
 return g;
}
export function radial(c,x,y,r,colors){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
 return g;
}
export function glow(c,x,y,r,color){
 c.save();
 c.globalCompositeOperation='screen';
 c.fillStyle=radial(c,x,y,r,[color+'65',color+'1b',color+'00']);
 c.fillRect(x-r,y-r,r*2,r*2);
 c.restore();
}
export function ellipse(c,x,y,rx,ry,fill,angle=0){
 c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);
 c.fillStyle=fill;c.fill();
}
export function curve(c,p,color,width=1){
 c.beginPath();
 c.moveTo(p[0],p[1]);
 for(let i=2;i+5<p.length;i+=6)c.bezierCurveTo(...p.slice(i,i+6));
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
export function seeded(seed){
 let n=seed>>>0;
 return ()=>{
  n=(Math.imul(1664525,n)+1013904223)>>>0;
  return n/4294967296;
 };
}
export const FUR_CACHE=new Map();
export const FUR_SIZE=220;
export const FUR_MAX=36;
export function fur(c,d,bounds,seed,colors,amount=200,flow=0){
 const key=seed+'-'+amount+'-'+flow;
 let layer=FUR_CACHE.get(key);
 if(!layer){
  if(FUR_CACHE.size>=FUR_MAX)FUR_CACHE.delete(FUR_CACHE.keys().next().value);
  layer=document.createElement('canvas');
  layer.width=FUR_SIZE;layer.height=FUR_SIZE;
  const f=layer.getContext('2d');
  f.scale(1,1);
  f.clip(new Path2D(d));
  const next=seeded(seed);
  const [x,y,w,h]=bounds;
  for(let j=0;j<amount;j++){
   const a=x+next()*w,b=y+next()*h;
   const len=2+next()*8;
   const dir=flow+(next()-.5)*1.1;
   const dx=Math.sin(dir)*len,dy=Math.cos(dir)*len;
   f.beginPath();
   f.moveTo(a,b);
   f.bezierCurveTo(a+dx*.2-1,b+dy*.3,a+dx*.7+1,b+dy*.7,a+dx,b+dy);
   f.strokeStyle=colors[Math.floor(next()*colors.length)];
   f.lineWidth=.25+next()*.7;
   f.globalAlpha=.2+next()*.45;
   f.stroke();
  }
  FUR_CACHE.set(key,layer);
 }
 c.drawImage(layer,0,0,220,220);
}
export function metal(c,x,y,w,h){
 return gradient(c,x,y,x+w*.75,y+h,[
 [0,'#10171f'],[.18,'#41505c'],[.31,'#a9bdc5'],
 [.4,'#536470'],[.55,'#263541'],[.78,'#121e28'],[1,'#50616e']
 ]);
}
export function armor(c,x,y,scale=1,accent=G){
 c.save();c.translate(x,y);c.scale(scale,scale);
 c.shadowColor='#000';c.shadowBlur=6;
 shape(c,'M-25 1 Q-20-17-2-20 Q17-23 30-8 L35 5 Q29 17 13 21 L-13 18 Q-26 11-25 1Z',
 metal(c,-26,-21,60,42),'#91a3b2',.9);
 c.shadowBlur=0;
 shape(c,'M-20-1 Q-9-16 9-15 L24-8 L28 3 L14 14 L-9 12Z',
 gradient(c,0,-17,8,14,['#273a47','#101a24','#354955']),'#0a1118',1.5);
 curve(c,[-18,-4,-5,-20,15,-16,25,-7],'#d6f0ffb0',1.1);
 curve(c,[-13,5,-7,2,10,5,20,0],accent,.9);
 shape(c,'M-6-7L9-9L3-3L14-3L-3 8L2 1L-11 1Z',accent);
 glow(c,2,-1,13,accent);
 for(const [a,b] of [[-18,1],[23,-4],[13,15]]){
  ellipse(c,a,b,2.2,2.2,'#0b141c');
  ellipse(c,a-.4,b-.5,1.2,1.2,'#8da1ac');
  curve(c,[a-1,b,a,b-1,a,b+1,a+1,b],'#26313b',.55);
 }
 c.restore();
}
export function eye(c,x,y,size,color,t,seed=0,owl=false){
 const cycle=(t+seed*1.73)%4.7;
 const blink=cycle<.17?Math.max(.04,Math.abs(cycle-.085)/.085):1;
 c.save();c.translate(x,y);c.scale(size,size*blink);
 const contour=owl
 ?'M-12-1C-12-10-6-14 1-13C11-12 14-5 12 3C10 12 3 15-5 11C-10 9-13 5-12-1Z'
 :'M-10-1C-5-7 3-7 10-3C7 3 3 6-3 5C-7 4-9 2-10-1Z';
 shape(c,contour,'#05070b','#08090b',2);
 c.save();c.clip(new Path2D(contour));
 ellipse(c,1,0,owl?10:5.3,owl?11:6,
 radial(c,2,-2,owl?12:7,['#ffffbf',color,'#281006','#040507']));
 for(let n=0;n<18;n++){
  const a=n*TAU/18;
  curve(c,[Math.cos(a)*3,Math.sin(a)*3,
   Math.cos(a)*4,Math.sin(a)*4,
   Math.cos(a)*6,Math.sin(a)*6,
   Math.cos(a)*(owl?10:5),Math.sin(a)*(owl?10:5)],'#ffffff38',.4);
 }
 ellipse(c,1,.2,owl?5:2.3,owl?8:5,'#030409');
 ellipse(c,-1.5,-3,owl?2.4:1.5,owl?2.8:1.5,'#f6ffff');
 ellipse(c,3,1,.65,.65,'#ffffffcc');
 c.restore();
 curve(c,[-11,-2,-5,-8,4,-8,11,-4],'#070c0f',1.8);
 c.restore();
}
export function scar(c,x,y){
 c.save();c.translate(x,y);
 curve(c,[-5,-10,-2,-4,4,6,5,12],'#40141c',2.2);
 curve(c,[-4,-10,0,-4,5,8,6,11],'#fc9c8c',.7);
 curve(c,[-3,-4,0,-2,2,-5,4,-6],'#70252a',.9);
 curve(c,[0,4,2,5,5,2,7,2],'#70252a',.9);
 c.restore();
}
export function feather(c,x,y,len,w,angle,colors){
 c.save();c.translate(x,y);c.rotate(angle);
 c.scale(w/12,len/44);
 shape(c,'M0 0C-10 4-13 17-9 30L-6 27L-8 34L0 44C2 37 11 29 10 19L6 22L10 15C9 8 5 3 0 0Z',
 gradient(c,-10,0,10,35,colors),'#07101466',.65);
 curve(c,[0,1,-3,14,3,26,0,42],'#ffffff67',.65);
 for(let j=5;j<33;j+=4){
  curve(c,[0,j,-2,j+1,-6,j+2,-8,j+4],'#ffffff35',.45);
  curve(c,[0,j,3,j+1,6,j+3,8,j+4],'#07121565',.5);
 }
 c.restore();
}
export function claws(c,x,y,scale=1,color='#e0e1cf'){
 c.save();c.translate(x,y);c.scale(scale,scale);
 for(let j=0;j<3;j++){
  c.save();c.translate(j*6,j===1?1:0);
  shape(c,'M0 0Q6-2 8 4Q13 9 8 14Q7 7 1 6Z',
   gradient(c,0,0,6,12,[color,'#798084','#242c34']),'#10171c',.6);
  c.restore();
 }
 c.restore();
}
