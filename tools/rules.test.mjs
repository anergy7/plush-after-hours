import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {themes,toys,members,machineOf} from '../dist/catalog.js';
import {load,persist,clean} from '../dist/storage.js';
import {CHUTE,gripScore,inChute,creditCatch,TURN} from '../dist/rules.js';
import {masks} from '../dist/shapes.js';
import * as C from '../dist/vendor/cannon-es.js';
test('64 distinct collectible assets, 8 per theme and shape data matches',()=>{
 assert.equal(themes.length,8);assert.equal(toys.length,64);assert.equal(new Set(toys.map(t=>t.en)).size,64);
 for(let m=0;m<8;m++){const ids=members(m);assert.equal(new Set(ids).size,8);assert(ids.every(i=>machineOf(i)===m))}
 for(const a of themes){assert.match(a[4],/^#[a-f0-9]{6}$/);assert.match(a[5],/^#[a-f0-9]{6}$/);}
 for(const d of toys){const f=new URL('../dist/art/'+d.id+'.webp',import.meta.url);assert(existsSync(f));assert.equal(readFileSync(f).subarray(8,12).toString(),'WEBP');assert.equal(Buffer.from(masks[d.id],'base64').length,48*48);}
});
test('physical alignment earns stronger grip; off-center and high misses',()=>{
 const claw={x:0,z:0,y:.79,angle:0};assert(gripScore({x:0,y:.33,z:0},claw,0)>.75);
 assert(gripScore({x:.35,y:.33,z:0},claw,1)<.4);
 assert.equal(gripScore({x:1,y:.33,z:0},claw,0),-Infinity);
 assert.equal(gripScore({x:0,y:1,z:0},claw,0),-Infinity);
 assert(gripScore({x:.2,y:.33,z:0},claw,0)>gripScore({x:.2,y:.33,z:0},{...claw,angle:Math.PI/3},0));
});
test('chute needs both overlap and fall',()=>{
 assert(inChute({...CHUTE,y:.15}));assert(!inChute({...CHUTE,y:1.5}));assert(!inChute({x:1,z:-1,y:.1}));
 assert(Object.values(TURN).every(t=>t>0));
});
test('reward and save roundtrip; invalid data is sanitized',()=>{
 const state=clean();state.coins--;assert.deepEqual(creditCatch(state,8),{first:true,reward:2});assert.deepEqual(creditCatch(state,8),{first:false,reward:1});
 let v;const mock={getItem:()=>v,setItem:(_,next)=>{v=next}};
 assert(persist(state,mock));assert.deepEqual(load(mock),state);
 v='{"owned":{"8":4,"987":71},"coins":-4,"machine":8,"lang":1}';assert.deepEqual(load(mock),{...clean(),lang:1,owned:{8:4}});
 v='bad';assert.deepEqual(load(mock),clean());
});
test('Cannon toy body rests on cabinet floor and collides with other bodies',()=>{
 const world=new C.World({gravity:new C.Vec3(0,-9.81,0)});
 world.addBody(new C.Body({position:new C.Vec3(0,-.07,0),shape:new C.Box(new C.Vec3(2,.07,2)),mass:0}));
 const toys=[.9,1.7].map((y,j)=>new C.Body({position:new C.Vec3(j*.025,y,0),shape:new C.Sphere(.22),mass:.3}));
 toys.forEach(o=>world.addBody(o));for(let i=0;i<245;i++)world.step(.01);
 assert(toys.every(o=>o.position.y>.19));assert(toys[0].position.distanceTo(toys[1].position)>.40);
});
