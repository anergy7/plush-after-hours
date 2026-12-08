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

// ===== ONE-MOVE VIRAL LOOP: 3D ENDGAME RELAY ("摇人补一爪") =====
// Packs live 3D plush coordinates (1mm X precision) into a compact ~108-char URL-safe base64 token (?relay=...).
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function toB64Url(bytes){
 let bin='';for(let i=0;i<bytes.length;i++)bin+=String.fromCharCode(bytes[i]);
 const b64=typeof btoa==='function'?btoa(bin):Buffer.from(bytes).toString('base64');
 return b64.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function fromB64Url(str){
 if(!/^[A-Za-z0-9_-]{12,400}$/.test(str||''))throw Error('Invalid relay');
 const pad=str.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((str.length+3)%4);
 if(typeof atob==='function'){const bin=atob(pad),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u;}
 return new Uint8Array(Buffer.from(pad,'base64'));
}
export function encodeRelay({machine,target,items}){
 if(!Number.isInteger(machine)||machine<0||machine>=MACHINE_COUNT)throw Error('Invalid machine');
 if(!Number.isInteger(target)||target<0||target>=TOTAL)throw Error('Invalid target');
 const list=(items||[]).filter(it=>Number.isInteger(it.id)&&it.id>=0&&it.id<TOTAL).slice(0,18);
 if(!list.length)throw Error('Empty board');
 const out=new Uint8Array(3+list.length*6);
 out[0]=0x52;out[1]=machine;out[2]=target;
 list.forEach((it,idx)=>{
  const o=3+idx*6;
  const qx=Math.round((clamp(it.x,-1.60,1.60)+1.60)*1000);
  const qy=Math.round(clamp(it.y,0,1.50)*160);
  const qz=Math.round((clamp(it.z,-1.35,1.40)+1.35)*90);
  const yaw=(((it.yaw||0)%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
  const qyaw=Math.round(yaw/(Math.PI*2)*255)&255;
  out[o]=(it.id&0x7f)|(it.shiny?0x80:0);
  out[o+1]=qx&255;out[o+2]=(qx>>8)&255;
  out[o+3]=qy&255;out[o+4]=qz&255;out[o+5]=qyaw;
 });
 return toB64Url(out);
}
export function decodeRelay(searchOrToken){
 const token=searchOrToken.startsWith('?')?new URLSearchParams(searchOrToken).get('relay'):searchOrToken;
 const u=fromB64Url(token);
 if(u.length<9||(u.length-3)%6!==0||u[0]!==0x52)throw Error('Invalid relay payload');
 const machine=u[1],target=u[2];
 if(machine>=MACHINE_COUNT||target>=TOTAL)throw Error('Out of range relay');
 const items=[];
 for(let o=3;o<u.length;o+=6){
  const id=u[o]&0x7f,shiny=!!(u[o]&0x80);
  if(id>=TOTAL)throw Error('Invalid plush in relay');
  const qx=u[o+1]|(u[o+2]<<8);
  const x=clamp(qx/1000-1.60,-1.60,1.60);
  const y=clamp(u[o+3]/160,0,1.50);
  const z=clamp(u[o+4]/90-1.35,-1.35,1.40);
  const yaw=(u[o+5]/255)*Math.PI*2;
  items.push({id,shiny,x,y,z,yaw});
 }
 return {machine,target,items};
}
export function relayLink(base,state){
 const url=new URL(base);url.hash='';url.search=new URLSearchParams({relay:encodeRelay(state)});return url.href;
}
