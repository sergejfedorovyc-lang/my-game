/* Все проверки пальцами подряд, перед каждой пробной ссылкой и выкладкой: node tools/play/all.mjs. Код выхода 1, если хоть одна не прошла. */
import {spawn} from 'child_process';import path from 'path';import {fileURLToPath} from 'url';
const here=path.dirname(fileURLToPath(import.meta.url)),t0=Date.now();
const JOBS=[['turn.mjs'],['dodge.mjs','кнопка=dodge'],['dodge.mjs','кнопка=jump'],['dodge.mjs','кнопка=dodge','размер=390x844'],['dodge.mjs','кнопка=dodge','размер=390x844','вид=tall'],
 ...[['844x390',0,0,3],['667x331',1,1,7],['568x320',2,2,0],['932x430',3,3,1],['390x844',4,4,6,'turn'],['360x740',5,5,2,'turn'],['390x844',6,6,4,'tall'],['1024x700',2,7,5]].map(([s,l,a,b,v],i)=>['fight.mjs','размер='+s,'лига='+l,'герой='+a,'враг='+b,'зерно='+(31+i),...(v?['вид='+v]:[])])];
let bad=0;const run=j=>new Promise(ok=>{let out='';const p=spawn(process.execPath,[path.join(here,j[0]),...j.slice(1)],{env:process.env});p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>out+=d);p.on('close',c=>{if(c)bad++;console.log(out.trimEnd());ok()})});
const q=[...JOBS],lanes=+(process.env.LANES||3);await Promise.all(Array.from({length:lanes},async()=>{while(q.length)await run(q.shift())}));
console.log(bad?`НЕ ПРОШЛО: ${bad} из ${JOBS.length}`:`ВСЁ ПРОШЛО: ${JOBS.length} проверок`,`за ${Math.round((Date.now()-t0)/1000)} с`);process.exit(bad?1:0);
