import test from 'node:test';
import assert from 'node:assert/strict';
import {clean,load,persist} from '../dist/storage.js';
import {luckBonus,LUCK_MAX,claimGift,giftAvailable,dayKey,setProgress,completeSet,SET_REWARD,gripScore} from '../dist/rules.js';

test('luck grows with misses, is capped, and never extends reach',()=>{
 assert.equal(luckBonus(0),0);assert(luckBonus(2)>luckBonus(1));assert.equal(luckBonus(99),luckBonus(LUCK_MAX));
 const claw={x:0,z:0,y:.79,angle:0};
 // An out-of-reach drop stays a miss regardless of luck.
 assert.equal(gripScore({x:1,y:.33,z:0},claw,0)+luckBonus(LUCK_MAX),-Infinity);
 // A weak but reachable grip crosses the hold threshold at max luck.
 const weak=gripScore({x:.36,y:.33,z:0},claw,3);assert(weak<.25);assert(weak+luckBonus(LUCK_MAX)>=.25);
});
test('daily gift once per day, streak continues only on consecutive days',()=>{
 const s=clean();assert(giftAvailable(s,'2026-12-08'));
 const a=claimGift(s,'2026-12-08');assert.deepEqual(a,{coins:5,streak:1});assert.equal(s.coins,25);
 assert.equal(claimGift(s,'2026-12-08'),null);assert(!giftAvailable(s,'2026-12-08'));
 assert.deepEqual(claimGift(s,'2026-12-09'),{coins:6,streak:2});
 assert.deepEqual(claimGift(s,'2026-12-12'),{coins:5,streak:1});
 assert.match(dayKey(new Date(2026,0,5)),/^2026-01-05$/);
});
test('set completes once with all eight residents',()=>{
 const s=clean();for(const id of [12,13,14,15,16,17,34])s.owned[id]=2;
 assert.equal(setProgress(s.owned,2),7);assert.equal(completeSet(s,2),false);
 s.owned[35]=1;const before=s.coins;assert.equal(completeSet(s,2),true);assert.equal(s.coins,before+SET_REWARD);
 assert.equal(completeSet(s,2),false);assert.deepEqual(s.sets,[2]);
});
test('new save fields sanitize and old saves skip coach marks',()=>{
 let v;const mock={getItem:()=>v,setItem:(_,n)=>{v=n}};
 v=JSON.stringify({coins:3,plays:7,owned:{1:1}});const old=load(mock);assert.equal(old.coach,false);assert.deepEqual(old.sets,[]);
 v=JSON.stringify({...clean(),shiny:{3:2,39:1,77:1},sets:[1,1,9,'x',0],day:'bad',streak:-1,misses:400});
 const s=load(mock);assert.deepEqual(s.shiny,{3:2,39:1});assert.deepEqual(s.sets,[0,1]);assert.equal(s.day,'');assert.equal(s.streak,0);assert.equal(s.misses,0);
 const st=clean();st.shiny[4]=1;st.sets=[3];st.day='2026-12-08';persist(st,mock);assert.deepEqual(load(mock),st);
});
