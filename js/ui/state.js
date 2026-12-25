export let page=0,marketTab=0,rankTab=0;
export let metaLeague=0,donor=3;
export let battle=null;
export let adRunning=false;
export const setDonor=v=>(donor=v);
export const setAdRunning=v=>(adRunning=v);
export const setBattle=v=>(battle=v);
export const setPage=v=>(page=v);
export const setMetaLeague=v=>(metaLeague=v);
export const setMarketTab=v=>(marketTab=v);
export const setRankTab=v=>(rankTab=v);
/* экран эволюции: 0 — древо, 1 — геном и синтез; evoSheet — мутация, открытая в окне */
export let evoTab=0,evoSheet=null;
export const setEvoTab=v=>(evoTab=v);
export const setEvoSheet=v=>(evoSheet=v);
