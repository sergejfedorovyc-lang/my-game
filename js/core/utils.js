export const $ = id => document.getElementById(id);
export const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
export const rand = (a,b) => a + Math.random()*(b-a);
export const pick = arr => arr[Math.floor(Math.random()*arr.length)];
export const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[c]));
export const dayKey = (ms=Date.now()) => {
 const d=new Date(ms);
 return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
};
export const unique = () => Date.now().toString(36)+Math.random().toString(36).slice(2,8);
export const fmt = n => Number(n).toLocaleString('ru-RU');
