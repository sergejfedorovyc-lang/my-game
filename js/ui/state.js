export let page=0,marketTab=0,rankTab=0;
export let battle=null;
export let adRunning=false;
export const setAdRunning=v=>(adRunning=v);
export const setBattle=v=>(battle=v);
export const setPage=v=>(page=v);
export const setMarketTab=v=>(marketTab=v);
export const setRankTab=v=>(rankTab=v);
/* экран эволюции: 0 — мутации, 1 — геном, 2 — уровень героя; evoSheet — мутация или ген в окне; geneDonor — чей геном на экране */
export let evoTab=0,evoSheet=null,geneDonor=3;
export const setGeneDonor=v=>(geneDonor=v);
export const setEvoTab=v=>(evoTab=v);
export const setEvoSheet=v=>(evoSheet=v);
/* какой путь мутаций раскрыт на экране: 0–2 — направление, 3–4 — часть тела. null — выбранный путь героя или первый */
export let evoWay=null;
export const setEvoWay=v=>(evoWay=v);
