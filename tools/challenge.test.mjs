import test from 'node:test';
import assert from 'node:assert/strict';
import {decode,link,layout,round,encodeRelay,decodeRelay,relayLink} from '../dist/challenge.js';
const c={machine:2,seed:4294967295,target:16};
test('public configuration round trips without inherited query or fragment',()=>{
 const url=new URL(link('https://example.org/game/?private=1#name',c));
 assert.deepEqual(decode(url.search),c);assert.equal(url.hash,'');assert.equal(url.searchParams.size,4);
});
test('reject malformed, duplicate, unsupported or out-of-theme configuration',()=>{
 const s='?challenge=1&m=2&s=0&t=16';
 for(const bad of [s.replace('=1&','=2&'),s.replace('m=2','m=9'),s.replace('t=16','t=18'),s.replace('t=16','t=36'),s.replace('t=16','t=72'),s+'&s=0',s+'&coins=9',s.replace('&t=16',''),...['','-1','1.2','01','4294967296','NaN'].map(v=>s.replace('s=0','s='+v))])assert.throws(()=>decode(bad));
 assert.deepEqual(decode(s),{machine:2,target:16,seed:0});assert.deepEqual(decode(s.replace('t=16','t=35')),{machine:2,target:35,seed:0});assert.deepEqual(decode('?challenge=1&m=5&s=7&t=41'),{machine:5,target:41,seed:7});assert.deepEqual(decode('?challenge=1&m=6&s=9&t=50'),{machine:6,target:50,seed:9});assert.deepEqual(decode('?challenge=1&m=7&s=11&t=58'),{machine:7,target:58,seed:11});assert.deepEqual(decode('?challenge=1&m=8&s=13&t=64'),{machine:8,target:64,seed:13});
});
test('seed reproduces every spawn and includes every possible target',()=>{
 const a=layout(2,0);assert.deepEqual(a,layout(2,0));assert.deepEqual(a,layout(2));assert.deepEqual(layout(2,42),layout(2,42));assert.notDeepEqual(a,layout(2,1));
 assert.deepEqual([...new Set(a.map(row=>row[0]))].sort((x,y)=>x-y),[12,13,14,15,16,17,34,35]);assert.equal(a.length,13);
});
test('only accepted drops count, only the target wins, third miss is final',()=>{
 for(const win of [true,false]){
 const r=round(c.target);for(let n=1;n<=3;n++){assert.ok(r.start());assert.equal(r.start(),false);assert.equal(r.used,n);r.finish(win&&n===3?16:12);r.finish(16);}
 assert.equal(r.outcome,win?'won':'lost');assert.equal(r.start(),false);}
 const r=round(16);r.start();r.finish(16);assert.equal(r.outcome,'won');assert.equal(r.used,1);assert.equal(r.start(),false);
});
test('3D endgame relay snapshot round-trips compactly within 120 chars and preserves chute-edge coords',()=>{
 const state={machine:7,target:58,items:[{id:58,shiny:true,x:-.895,y:.31,z:.78,yaw:1.25},{id:56,shiny:false,x:.42,y:.28,z:-.55,yaw:-.4}]};
 const tok=encodeRelay(state);
 assert(tok.length<120);
 const url=new URL(relayLink('https://example.org/claw/',state));
 const out=decodeRelay(url.search);
 assert.equal(out.machine,7);assert.equal(out.target,58);assert.equal(out.items.length,2);
 assert.equal(out.items[0].id,58);assert.equal(out.items[0].shiny,true);
 assert(Math.abs(out.items[0].x-(-.895))<.002);
 assert(Math.abs(out.items[0].y-.31)<.01);
 assert(Math.abs(out.items[0].z-.78)<.02);
 assert.throws(()=>decodeRelay('?relay=bad!'));
});
