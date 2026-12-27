/* что отвечает сайт на файлы игры и пускает ли их страница */
addEventListener('securitypolicyviolation',e=>say('  НЕ ПУСТИЛА СТРАНИЦА: '+e.effectiveDirective+' '+e.blockedURI));
const o=document.getElementById('o'),out=[],say=t=>{out.push(t);o.textContent=out.join('\n')};
say(navigator.userAgent);
const c=document.createElement('canvas'),g=c.getContext('webgl2');say('WebGL2: '+(g?'есть':'НЕТ'));
if(g){const e=g.getExtension('WEBGL_debug_renderer_info');say('видеокарта: '+(e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'?')+', картинка до '+g.getParameter(g.MAX_TEXTURE_SIZE))}
say('WebAssembly: '+(typeof WebAssembly==='object'?'есть':'НЕТ'));
for(const f of ['models/wings.glb','models/goose_meshy.glb','models/raccoon.glb','img/heroes/goose.webp','fonts/sofia-x-cyrillic.woff2','js/main.js']){
 const t=performance.now();
 try{const r=await fetch('../'+f+'?p='+Date.now());const b=await r.arrayBuffer();
  say(`\n${f}: ${r.status} ${r.type}, ${b.byteLength} байт, ${Math.round(performance.now()-t)} мс\n  тип ${r.headers.get('content-type')}\n  ${r.redirected?'ПЕРЕНАПРАВЛЕНО на '+r.url:'без перенаправления'}\n  начало ${new TextDecoder().decode(b.slice(0,4))}`)}
 catch(e){say(`\n${f}: ОШИБКА ${e.name} ${e.message}`)}
}
say('\nГотово');
