import {members,TOTAL,MACHINE_COUNT} from './catalog.js';
// Version 1 links describe only the initial board and its goal.
export function decode(search){
 const p=new URLSearchParams(search);
 const num=(key,max)=>{
  const raw=p.get(key);
  if(!/^(0|[1-9][0-9]{0,9})$/.test(raw??'')||Number(raw)>max)throw Error('Invalid challenge');
  return Number(raw);
 };
 if(p.size!==4||p.get('challenge')!=='1')throw Error('Invalid challenge');
 const machine=num('m',MACHINE_COUNT-1),seed=num('s',0xffffffff),target=num('t',TOTAL-1);
 if(!members(machine).includes(target))throw Error('Invalid target');
 return {machine,seed,target};
}
export function link(base,{machine,seed,target}){
 const url=new URL(base);url.hash='';url.search=new URLSearchParams({challenge:1,m:machine,s:seed,t:target});return url.href;
}
const positions=[[-.40,.60],[.49,.89],[1.04,.64],[-1.09,.15],[-.55,.00],[.24,.10],[.92,-.11],[-1.17,-.67],[-.43,-.73],[.31,-.63],[1.05,-.76],[-.63,-1.05],[.62,-1.10]];
export function layout(machine,seed){
 // Indexes into members(machine): 0-5 originals, 6-7 IP residents.
 const order=[0,1,2,3,4,6,7,0,1,2,3,4,5];
 // Seed zero replays the original daily cabinet.
 let state=seed;
 const rand=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296};
 if(seed!==undefined&&seed!==0)for(let i=order.length-1;i>0;i--){const k=Math.floor(rand()*(i+1));[order[i],order[k]]=[order[k],order[i]];}
 const ids=members(machine);
 return positions.map(([x,z],j)=>[ids[order[j]],x,z,j>9?.93+.22*(j-10):.40,j]);
}
export function round(target){
 return {used:0,pending:false,outcome:null,
  start(){if(this.pending||this.outcome||this.used>=3)return false;this.used++;this.pending=true;return true},
  finish(id){if(!this.pending)return;this.pending=false;if(id===target)this.outcome='won';else if(this.used===3)this.outcome='lost'}
 };
}
