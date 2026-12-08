// Browser platform boundary: replace these operations with wx adapters when porting.
import {TOTAL,MACHINE_COUNT} from './catalog.js';
const KEY='plush-after-hours:v1';
export const clean=()=>({coins:20,owned:{},lang:0,sound:true,machine:0,plays:0,shiny:{},sets:[],day:'',streak:0,misses:0,best:0,coach:true});
export const persist=(data,storage)=>{try{(storage??globalThis.localStorage)?.setItem(KEY,JSON.stringify(data));return true}catch{return false}};
export function load(storage){try{
const data=JSON.parse((storage??globalThis.localStorage)?.getItem(KEY)??'null'); if(!data||typeof data!=='object') return clean();
const bounded=(n,max,base)=>Number.isInteger(n)&&n>=0&&n<=max?n:base;
const out={...clean(),coins:bounded(data.coins,999999,20),lang:bounded(data.lang,3,0),sound:data.sound!==false,machine:bounded(data.machine,MACHINE_COUNT-1,0),plays:bounded(data.plays,999999,0)};
for(let i=0;i<TOTAL;i++){const n=bounded(data.owned?.[i],999999,0);if(n)out.owned[i]=n;const s=bounded(data.shiny?.[i],999999,0);if(s)out.shiny[i]=s}
if(Array.isArray(data.sets))out.sets=[...new Set(data.sets.filter(m=>bounded(m,MACHINE_COUNT-1,-1)>=0))].sort();
if(typeof data.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(data.day))out.day=data.day;
out.streak=bounded(data.streak,999,0);out.misses=bounded(data.misses,99,0);out.best=bounded(data.best,999,0);
// Returning players with any plays have already seen the coach marks.
out.coach=data.coach===undefined?out.plays===0:data.coach!==false;
return out;
}catch{return clean()}}
