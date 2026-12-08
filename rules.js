// Runtime-independent arcade rules. Shared with a future mini-game shell.
import {members,SET_SIZE} from './catalog.js';
export const CHUTE={x:-1.21,z:1.05};
export const LIMITS={x:1.40,minZ:-1.10,maxZ:1.17};
export const TURN={lower:.90,close:.55,lift:1.26,carry:1.16,release:.88,return:.84};
export function gripScore(pose,claw,rarity){
 const dx=pose.x-claw.x,dz=pose.z-claw.z,dist=Math.hypot(dx,dz),dy=Math.abs(pose.y-(claw.y-.46));
 if(dist>.43||dy>.37)return -Infinity;
 return 1-dist*2.3-dy*.6+.04*Math.cos(3*(Math.atan2(dz,dx)+claw.angle))-rarity*.075;
}
export function inChute(pose){return pose.y<.48&&pose.x<-.82&&pose.x>-1.72&&pose.z>.43&&pose.z<1.50}
export function creditCatch(save,id){
 const first=!save.owned[id],reward=first?2:1;
 save.owned[id]=Math.min(999999,(save.owned[id]||0)+1);
 save.coins=Math.min(999999,save.coins+reward);
 return {first,reward};
}

// Transparent luck: each consecutive normal-play miss adds grip strength. It never widens
// the reach of the claw, so a badly aimed drop still misses. Challenges never use luck.
export const LUCK_MAX=5;
export const luckBonus=(misses,step=.055)=>Math.min(LUCK_MAX,Math.max(0,misses|0))*step;

// Free daily gift, claimed by tapping. Not tied to sharing or payment.
const DAY=86400000;
export const dayKey=(date=new Date())=>{const d=new Date(date);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
export function giftAvailable(save,today=dayKey()){return save.day!==today}
export function claimGift(save,today=dayKey(),baseCoins=5){
 if(!giftAvailable(save,today))return null;
 const prev=save.day?new Date(save.day+'T12:00:00'):null,now=new Date(today+'T12:00:00');
 const consecutive=prev&&Math.round((now-prev)/DAY)===1;
 save.streak=consecutive?Math.min(999,(save.streak||0)+1):1;
 save.day=today;
 const coins=baseCoins+Math.min(save.streak-1,5);
 save.coins=Math.min(999999,save.coins+coins);
 return {coins,streak:save.streak};
}

// Theme sets: all eight different residents of one machine.
export const SET_REWARD=10;
export function setProgress(owned,machine){return members(machine).filter(i=>owned[i]).length}
export function completeSet(save,machine){
 if(setProgress(save.owned,machine)<SET_SIZE||save.sets.includes(machine))return false;
 save.sets.push(machine);save.sets.sort();save.coins=Math.min(999999,save.coins+SET_REWARD);return true;
}

// Shiny variants appear in normal play only; challenge boards stay reproducible.
export const SHINY_RATE=1/14;
