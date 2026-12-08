import test from 'node:test';
import assert from 'node:assert/strict';
import {PRESETS,sanitizeConfig,loadConfig,saveConfig,estimateCatchRate} from '../dist/config.js';
import {sanitizeDNA,generatePlushFromPrompt} from '../dist/ugc.js';

test('operator config sanitizes bounds, persists and estimates realistic catch rates',()=>{
 const bad=sanitizeConfig({clawPower:99,sweetSpot:-1,carryShake:5,pityCycle:999});
 assert.equal(bad.clawPower,1.3);assert.equal(bad.sweetSpot,.5);assert.equal(bad.carryShake,.8);assert.equal(bad.pityCycle,25);
 const arcade=estimateCatchRate(PRESETS.arcade),casual=estimateCatchRate(PRESETS.casual),hard=estimateCatchRate(PRESETS.hardcore);
 assert(hard.overallPct<arcade.overallPct&&arcade.overallPct<casual.overallPct);
 let raw=null;const mock={getItem:()=>raw,setItem:(_,v)=>{raw=v}};
 saveConfig({clawPower:.66,pityCycle:8},mock);assert.equal(loadConfig(mock).clawPower,.66);assert.equal(loadConfig(mock).pityCycle,8);
});

test('AI UGC workshop parses prompts locally into valid 3D plush DNA',async()=>{
 const dna=await generatePlushFromPrompt('穿紫色披风拿奶茶的傲娇橘猫',{});
 assert.equal(dna.kind,'cat');assert.equal(dna.custom.outfit,'cape');assert.equal(dna.custom.prop,'boba');assert.equal(dna.custom.mouthStyle,'fangs');
 const hero= sanitizeDNA({kind:'guanyu',hat:'crown',prop:'sword'},'拿宝剑的关羽');
 assert.equal(hero.kind,'guanyu');assert.equal(hero.custom.hat,'crown');assert.equal(hero.custom.prop,'sword');
});
