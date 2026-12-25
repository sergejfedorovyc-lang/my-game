/* Числа мутаций и генов: сила по уровню и сложение одинаковых эффектов */
const MAIN={burn:'p',poison:'p',bleed:'p',stunHit:'c',slowHit:'c',barrier:'v',sting:'m',echo:'m',counter:'c'};
export function levelEff(eff,lv,scale=l=>.5+.05*l){
 const f=scale(lv),o={};
 for(const [k,v] of Object.entries(eff))o[k]=typeof v==='number'?v*f:{...v,[MAIN[k]]:v[MAIN[k]]*f};
 return o;
}
/* одинаковые эффекты складываются; доли «слабее на N%» перемножаются, чтобы не дойти до 100% */
export function mergeEff(list){
 const o={};
 for(const e of list)for(const [k,v] of Object.entries(e||{})){
  if(k==='ultFx'){o[k]=v;continue}
  if(k==='echo'){o.echo=[...(o.echo||[])].concat(v);continue}
  if(!(k in o)){o[k]=typeof v==='object'?{...v}:v;continue}
  const q=o[k];
  if(typeof v==='number'){o[k]=['taken','ccRes','dotRes','pen','antiheal'].includes(k)?1-(1-q)*(1-v):q+v;continue}
  if('p' in v){q.p+=v.p;q.t=Math.max(q.t,v.t)}
  else if(k==='stunHit'||k==='slowHit'){q.c+=v.c;q.t=Math.max(q.t,v.t)}
  else if(k==='barrier')q.v+=v.v*q.t/v.t;
  else if(k==='sting')q.m+=v.m*q.t/v.t;
  else if(k==='counter')q.c+=v.c*v.m/q.m;
 }
 return o;
}
