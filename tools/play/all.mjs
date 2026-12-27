/* Все проверки пальцами подряд, перед каждой пробной ссылкой и выкладкой: node tools/play/all.mjs. Код выхода 1, если хоть одна не прошла. */
import {spawn} from 'child_process';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const here=path.dirname(fileURLToPath(import.meta.url)),t0=Date.now();
/* каждый зверь в игре против каждого, и против своей породы; экраны и лиги по кругу. Кто в игре, решает js/data/cast.js */
const cast=fs.readFileSync(path.join(here,'../../js/data/cast.js'),'utf8'),num=n=>JSON.parse(cast.match(new RegExp('export const '+n+'=(\\[[^\\]]*\\]|\\d+)'))[1]),PLAY=Array.from({length:num('COUNT')},(_,i)=>i).filter(i=>!num('HIDDEN').includes(i));
const SIZE=[['844x390'],['667x331'],['390x844','turn'],['932x430'],['568x320'],['390x844','tall'],['1024x700'],['360x740','turn']],PAIRS=PLAY.flatMap(a=>PLAY.map(b=>[a,b]));while(PAIRS.length<8)PAIRS.push(PAIRS[PAIRS.length%PLAY.length**2]);
const JOBS=[['turn.mjs'],['dodge.mjs','кнопка=dodge'],['dodge.mjs','кнопка=jump'],['dodge.mjs','кнопка=dodge','размер=390x844'],['dodge.mjs','кнопка=dodge','размер=390x844','вид=tall'],
 ...PAIRS.map(([a,b],i)=>{const [s,v]=SIZE[i%SIZE.length];return['fight.mjs','размер='+s,'лига='+i%7,'герой='+a,'враг='+b,'зерно='+(31+i),...(v?['вид='+v]:[])]})];
let bad=0;const run=j=>new Promise(ok=>{let out='';const p=spawn(process.execPath,[path.join(here,j[0]),...j.slice(1)],{env:process.env});p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>out+=d);p.on('close',c=>{if(c)bad++;console.log(out.trimEnd());ok()})});
const q=[...JOBS],lanes=+(process.env.LANES||3);await Promise.all(Array.from({length:lanes},async()=>{while(q.length)await run(q.shift())}));
console.log(bad?`НЕ ПРОШЛО: ${bad} из ${JOBS.length}`:`ВСЁ ПРОШЛО: ${JOBS.length} проверок`,`за ${Math.round((Date.now()-t0)/1000)} с`);process.exit(bad?1:0);
