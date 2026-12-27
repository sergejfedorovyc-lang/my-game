/* ============================================================
   Победный танец гуся и его поза, когда он говорит или шипит.

   Танец расписан по долям музыки (js/audio/goose.js): шаги, хохот с запрокинутой головой, шипение с вытянутой шеей
   и два больших притопа. Лапы ставит походка (gait.js): стоящая лапа не едет, поднимается только в свою долю.
   Другому герою можно дать свой танец: такая же функция (доля, номер круга, o) пишет каналы движений в o.w.
   ============================================================ */
const PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos,abs=Math.abs;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(x,a,b)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)},fr=x=>x-Math.floor(x),mix=(a,b,t)=>a+(b-a)*t;
/* окно от a до b с мягкими краями */
const win=(x,a,b,e=.22)=>sm(x,a-e,a+e)*(1-sm(x,b-e,b+e));
/* подъём лапы: вверх плавно, вниз резко, на долю приходится удар о землю */
const lift=u=>u<=0||u>=1?0:u<.62?sm(u,0,.62):1-((u-.62)/.38)**2;
const thud=b=>Math.exp(-5.5*fr(b));                        /* толчок сразу после доли */

/* ---------- танец ----------
   b — доля круга 0…16 (до начала музыки −2…0), n — номер круга. Доли 0–8 шаги (в нечётных кругах гусь ещё и кружится),
   8–12 хохот, 12–14 шипение, 14 и 15 притопы, до 16 стоит в позе: крылья вверх, клюв в небо */
export const newPose=()=>({w:{},feet:[{up:0,u:0},{up:0,u:0}],wide:1,y:0,z:0,roll:0,yaw:0,spin:0,beak:0});
export function goosePose(b,n,o){
 const w=o.w,walk=b<8?1-sm(b,7.75,8.2):0,ha=win(b,8,11.85),ss=win(b,12.05,13.45,.28),end=sm(b,13.55,13.95)*(1-sm(b,15.55,16));
 const F=o.feet,put=(i,u,h)=>{const k=lift(u)*h;if(k>F[i].up){F[i].up=k;F[i].u=u}};F[0].up=F[1].up=0;F[0].u=F[1].u=0;
 /* шаг на каждую долю: чётная — левая, нечётная — правая */
 if(b<8){const m=Math.ceil(b),i=((m%2)+2)%2;put(i,1-(m-b)/.62,.19)}
 else if(b<12){const q=b*2,m=Math.ceil(q);put(((m%2)+2)%2,1-(m-q)/.86,.10)}
 else for(const m of [14,15])if(b>m-.5&&b<m){put(0,1-(m-b)/.5,.17);put(1,1-(m-b)/.5,.17)}
 const jump=o.feet[0].up&&b>13?lift(cl(1-(Math.ceil(b)-b)/.5)):0,hit=b>=14&&b<15.6?thud(b):b<8||b>=8&&b<12?thud(b<8?b:b*2)*(b<8?1:.45):0;
 const side=n%2?-1:1;                                    /* хохочет в небо вполоборота, как на фото: в нечётных кругах в другую сторону */
 const s=cos(PI*(b+.28)),s2=cos(PI*(b*2+.2));
 o.wide=mix(1.12,1.32,Math.max(ss,end));
 o.z=.062*s*walk+.022*s2*ha;o.roll=.13*s*walk+.05*s2*ha;o.yaw=.12*sin(PI*b)*walk+.10*sin(PI*(b-12))*ss;
 o.y=-.035*hit-.05*ss-.05*sm(b,13.3,13.6)*(1-sm(b,13.6,13.9))+.15*jump+.018*walk*sin(PI*fr(b));
 /* в нечётных кругах — полный оборот за восемь шагов */
 o.spin=n%2&&b>=0&&b<8?(Math.floor(b)+sm(fr(b),.15,.95))/8*TAU:0;
 /* крылья: на долю взлетают буквой V, между долями опускаются; хохочет — часто машет; в конце распахнуты, как на фото */
 const mid=sin(PI*fr(b))**2,fast=.5-.5*cos(TAU*(b*2));
 w.wf=1;w.wb=1;w.wa=walk*(.20+.62*mid)+ha*(.20+.42*fast)+ss*(.42+.05*sin(b*70))+end*(.27+.55*jump);
 w.wd=.24*s*walk+.10*s2*ha;w.wy=-.34*walk-.40*ha-.38*ss-.44*end;
 /* тело и голова */
 w.rear=.40*walk+.60*ha-.10*ss+.62*end;w.bx=0;w.by=.10*sin(PI*b)*walk;w.bz=.03*fast*ha;
 w.nz=(.06-.22*hit)*walk-.02*ha-1.12*ss-.02*end;w.ny=.62*sin(PI*(b-12))*ss+side*.42*(ha+end);
 w.hz=(.22+.10*mid)*walk+(.46+.16*fast)*ha+.98*ss+.58*end;w.hx=.20*s*walk+.08*s2*ha;w.hy=side*.50*(ha+end);
 w.ty=.40*sin(PI*b*2)*Math.max(walk,ha)+.25*s2*ha;w.tz=.25*Math.max(walk,end);
 /* клюв без звука: гогочет вместе с мелодией, хохочет, шипит, в конце настежь */
 const cry=b>=0&&b<8?Math.max(win(b,3,3.4,.07),win(b,7,7.4,.07)):0;
 o.beak=Math.max(cry*.8,ha*(.45+.55*(1-fast)),ss*.72,end*(b<15.4?.95:1-sm(b,15.4,15.9)));
 return o;
}

/* ---------- поза голоса ----------
   v.beak — клюв, v.hiss — шипит (0…1); busy — занят ударом, run — бежит: тогда шею тянет меньше */
export function voicePose(w,v,busy,run){
 const h=v.hiss*(1-busy)*(1-.45*run);
 if(h>.01){w.nz-=.98*h;w.hz+=.84*h;w.wf+=.60*h;w.wa+=.30*h;w.low+=.02*h;w.wy-=.15*h}
 const k=v.beak*(1-v.hiss)*(1-busy);if(k>.01){w.hz+=.16*k;w.nz+=.07*k}
}
