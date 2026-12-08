import {decode,link,round,decodeRelay,relayLink} from './challenge.js';
import {themes,toys,rarity,copy,bios,TOTAL,SET_SIZE,members,machineOf} from './catalog.js';
import {load,persist} from './storage.js';
import {Machine} from './machine.js';
import {creditCatch,luckBonus,LUCK_MAX,giftAvailable,claimGift,setProgress,completeSet,SET_REWARD} from './rules.js';
import {catchCard,groupPhoto,shareImage,toast} from './growth.js';
import {loadConfig,sanitizeConfig} from './config.js';
import {generatePlushFromPrompt,renderPlushPortrait,loadUgcList,saveUgcList} from './ugc.js';
const $=id=>document.getElementById(id);
const q=selector=>document.querySelectorAll(selector);
const data=load();
let config,relayConfig,invalid=false;
const params=new URLSearchParams(location.search);
if(params.has('relay')){
 try{relayConfig=decodeRelay(location.search)}catch{invalid=true}
}else if(['challenge','m','s','t'].some(k=>params.has(k))){
 try{config=decode(location.search)}catch{invalid=true}
}
const run=config&&round(config.target);
const relayRun=relayConfig&&{used:0,pending:false,outcome:null};
const questCopy={
 challengeTitle:['免费同局挑战','Free friend challenge'],createQuest:['发起三爪同局 PK','3-Claw Seed Challenge'],caughtQuest:['挑战这一关','Challenge this catch'],
 relayTitle:['🤝 好友残局接力 · 抓进双双入袋','🤝 Friend Endgame Relay'],relayCta:['🤝 摇人补一爪（把当前残局甩给好友）','🤝 Call a Friend for 1 Assist Claw'],
 relayNext:['🤝 差一点！再摇下一个人接力补一爪','🤝 Pass This New Board to Next Friend'],
 relayPop:['🤝 差一点点！摇好友免费补一爪 →','🤝 So close! Call friend for 1 free claw →'],
 relayGoal:['好友推到洞口了！送你免费 1 爪补刀','Pushed to the chute! 1 free assist claw'],
 relayFree:['免费补刀 1 爪','Free assist claw'],relayWon:['神补刀入袋！已存入你的收藏柜','Clutch catch! Added to your shelf'],
 relayLost:['差一毫米！快传给下一个人补刀','1mm off! Pass the relay to the next friend'],
 copyQuest:['复制挑战链接','Copy challenge link'],retry:['重开同局','Retry this board'],lobby:['回普通大厅','Back to lobby'],
 invalid:['挑战链接无效，已进入普通机台。','Invalid challenge link. Daily play is available.'],
 budget:['剩余爪数','Claws left'],freeClaw:['免费一爪','Free claw'],won:['挑战成功','Challenge won'],lost:['三爪用完','No claws left'],
 wrong:['抓到了其他玩偶，再试一次。','Caught another plush. Try again.'],aimGoal:['三爪内抓到目标玩偶','Catch the target in three claws'],
 used:['已用爪数','Claws used'],
 giftBtn:['🎁 领取今日礼物','🎁 Claim daily gift'],giftGot:['今日礼物 +{n} 金币 · 连续 {s} 天','Daily gift +{n} coins · {s}-day streak'],
 luck:['幸运值','Luck'],luckTip:['连续未抓到会提高抓力，对准仍然很重要','Each miss strengthens the grip. Aim still matters.'],
 luckUp:['幸运值 +1，下一爪抓力更强','Luck +1: a stronger grip next time'],luckFull:['幸运值满了！对准就稳','Luck is full! Line it up.'],
 combo:['连抓 ×{n}！','Combo ×{n}!'],shinyGot:['✦ 闪光款！很少见','✦ Shiny! A rare find'],shinySeen:['✦ 闪光','✦ Shiny'],
 shareCatch:['分享这只','Share'],saved:['图片已保存','Image saved'],
 setDone:['{m} 全员到齐！+{n} 金币','{m} set complete! +{n} coins'],sets:['主题套装','Theme sets'],groupPhoto:['合照','Group photo'],
 coach1:['① 点一只喜欢的娃娃瞄准','① Tap a plush you like'],coach2:['② 按「放下抓爪」','② Press “Drop claw”']
};
const fill=(s,o)=>s.replace(/\{(\w)\}/g,(_,k)=>o[k]??'');
const event=(type,detail={})=>window.dispatchEvent(new CustomEvent('plush:'+type,{detail}));
let cardURL,relayPopTimer;
let machine, current=relayConfig?.machine??config?.machine??data.machine, active='started', collectionMode='owned', resultTimer, phaseToast, audio, aimedToy=null, aimedStrong=false, aimedShiny=false, combo=0;
let opConfig=loadConfig(), ugcList=loadUgcList(), draftUgc=null;
const host=location.protocol.startsWith('http')&&!/^(127\.|localhost)/.test(location.hostname)?location.host:'';
const t=k=>(questCopy[k]??copy[k])?.[data.lang]??k;
const name=o=>data.lang?o.en:o.zh;
const count=()=>Object.keys(data.owned).length;
const save=()=>{if(!config)persist(data)};
function notify(key){
 active=key;$('status').lastElementChild.textContent=t(key);
}
function updateMoney(){
 const special=!!(run||relayRun);
 $('invalid').hidden=!invalid;$('mission').hidden=!special;$('createQuest').hidden=special;
 if($('relayBtn')){$('relayBtn').hidden=!!run;$('relayBtn').disabled=!machine||machine.phase!=='ready';$('relayBtn').textContent=t(relayRun?.outcome==='lost'?'relayNext':'relayCta');}
 $('createQuest').disabled=!machine||machine.phase!=='ready';
 if(run){
  const goal=toys[config.target];$('goalArt').src=goal.image;$('goalName').textContent=name(goal);
  $('mission').querySelector('[data-i="challengeTitle"]').textContent=t('challengeTitle');
  $('missionText').textContent=(run.outcome?t(run.outcome):t('aimGoal'))+' · '+t('used')+' '+run.used+'/3';
  $('retry').hidden=!run.outcome;$('copyQuest').hidden=false;
  $('grab').querySelector('small').textContent=t('freeClaw');
  document.querySelector('[data-i="balance"]').textContent=t('budget');
 }else if(relayRun){
  const goal=toys[relayConfig.target];$('goalArt').src=goal.image;$('goalName').textContent=name(goal);
  $('mission').querySelector('[data-i="challengeTitle"]').textContent=t('relayTitle');
  $('missionText').textContent=relayRun.outcome==='won'?t('relayWon'):relayRun.outcome==='lost'?t('relayLost'):t('relayGoal');
  $('retry').hidden=true;$('copyQuest').hidden=true;
  $('grab').querySelector('small').textContent=t('relayFree');
  document.querySelector('[data-i="balance"]').textContent=t('budget');
 }
 $('balance').textContent=run?3-run.used:relayRun?1-relayRun.used:data.coins;
 $('refill').hidden=special||data.coins>0;
 $('grab').disabled=!machine||machine.phase!=='ready'||(run?run.pending||!!run.outcome:relayRun?relayRun.pending||!!relayRun.outcome:data.coins<1);
 $('count').textContent=count()+'/'+TOTAL;
 $('progress').textContent=count()+' / '+TOTAL;
 $('gift').hidden=special||!giftAvailable(data);$('gift').textContent=t('giftBtn');
 const lm=$('luck');lm.hidden=special;
 if(!special){const n=Math.min(LUCK_MAX,data.misses);lm.querySelector('b').textContent=t('luck');lm.title=t('luckTip');
  lm.querySelector('.pips').replaceChildren(...Array.from({length:LUCK_MAX},(_,i)=>{const p=document.createElement('i');if(i<n)p.className='on';return p}));lm.classList.toggle('full',n>=LUCK_MAX);}
 $('coach').hidden=!data.coach||special||!machine;
 if(!$('coach').hidden){$('coach').firstElementChild.textContent=t(aimedToy?'coach2':'coach1');$('grab').classList.toggle('pulse',!!aimedToy)}else $('grab').classList.remove('pulse');
}
function locale(){
 document.documentElement.lang=data.lang?'en':'zh-CN';
 document.querySelectorAll('[data-i]').forEach(e=>{
  const txt=t(e.dataset.i);
  if(e.tagName==='H1'){e.replaceChildren(document.createTextNode(txt),Object.assign(document.createElement('span'),{textContent:'.'}));}
  else e.textContent=txt;
 });
 $('lang').textContent=data.lang?'中文':'EN';
 const labels=data.lang?{sound:'Toggle sound',view:'Cycle camera',homeView:'Reset camera',rotateLeft:'Rotate counterclockwise',rotateRight:'Rotate clockwise'}:{sound:'切换声音',view:'切换视角',homeView:'重置视角',rotateLeft:'逆时针旋转',rotateRight:'顺时针旋转'};
 for(const [id,l] of Object.entries(labels)){$(id).setAttribute('aria-label',l);$(id).title=l;}
 q('[data-move]').forEach(e=>e.setAttribute('aria-label',(data.lang?{up:'Move inward',down:'Move outward',left:'Move left',right:'Move right'}:{up:'向里',down:'向外',left:'向左',right:'向右'})[e.dataset.move]));
 showTheme();notify(active);updateMoney();updateAimBadge();if($('collection').open)drawCollection();
}
function updateAimBadge(){
 const box=$('aimTarget');
 if(!box)return;
 if(!aimedToy||!machine||machine.phase!=='ready'){box.hidden=true;return;}
 $('aimImg').src=aimedToy.image;
 $('aimName').textContent=name(aimedToy);
 const rInfo=rarity[aimedToy.level];
 const lockText=aimedStrong?(data.lang?' · Aligned':' · 已对准'):'';
 $('aimMeta').textContent=(aimedShiny?t('shinySeen')+' · ':'')+rInfo[data.lang]+lockText;
 box.classList.toggle('shiny',aimedShiny);
 box.style.setProperty('--target-rarity',rInfo[2]);
 box.classList.toggle('locked',aimedStrong);
 box.hidden=false;
}
function showTheme(){
 const theme=themes[current];
 document.documentElement.style.setProperty('--accent',theme[4]);
 $('themeName').textContent=theme[data.lang?2:1];$('themeStory').textContent=theme[data.lang?8:3];
 $('themeNumber').textContent=(current+1+'').padStart(2,'0')+' / '+(themes.length+'').padStart(2,'0');
 $('themeCode').textContent='MACHINE '+(current+1+'').padStart(2,'0')+' / '+theme[0];
 $('themes').replaceChildren(...themes.map((a,i)=>{
  const b=document.createElement('button');b.type='button';b.dataset.theme=i;b.disabled=!!(run||relayRun);b.setAttribute('aria-pressed',i===current);b.style.setProperty('--swatch',a[4]);
  const label=document.createElement('small');label.textContent='0'+(i+1)+' / '+a[0];
  const pic=new Image();pic.src=toys[members(i)[0]].image;pic.alt='';pic.className='chip-art';pic.decoding='async';
  const text=document.createElement('span');text.className='chip-text';
  const nm=document.createElement('strong');nm.textContent=a[data.lang?2:1];
  const prog=document.createElement('em');prog.textContent=setProgress(data.owned,i)+'/'+SET_SIZE;
  text.append(label,nm,prog);
  b.append(pic,text);
  b.addEventListener('click',()=>{if(run||relayRun||i===current||!machine||!machine.setTheme(i))return;current=i;$('result').hidden=true;if($('relayPop'))$('relayPop').hidden=true;data.machine=i;save();showTheme();notify(data.coins?'ready':'none');tone('tick')});
  return b;
 }));
 requestAnimationFrame(()=>{const nav=$('themes'),on=nav.querySelector('[aria-pressed="true"]');if(on&&nav.scrollWidth>nav.clientWidth)nav.scrollTo({left:on.offsetLeft-(nav.clientWidth-on.offsetWidth)/2,behavior:'smooth'})});
}
function showSound(){ $('sound').textContent=data.sound?'♪':'♪̸';$('sound').setAttribute('aria-pressed',String(data.sound));}
function unlockAudio(){
 if(!data.sound)return;
 try{audio ||= new (window.AudioContext||window.webkitAudioContext)(); if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}
}
function tone(which){
 if(!data.sound||!audio||audio.state!=='running')return;
 const now=audio.currentTime;
 const note=(freq,delay,dur,vol,type='sine',endFreq=null)=>{
  const t0=now+delay,osc=audio.createOscillator(),g=audio.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,t0);
  if(endFreq)osc.frequency.exponentialRampToValueAtTime(endFreq,t0+dur);
  g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(vol,t0+Math.min(.014,dur*.25));g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  osc.connect(g).connect(audio.destination);osc.start(t0);osc.stop(t0+dur+.02);
 };
 const click=(delay,freq,dur,vol,q=6)=>{
  const t0=now+delay,len=Math.max(1,Math.floor(audio.sampleRate*dur)),buf=audio.createBuffer(1,len,audio.sampleRate),ch=buf.getChannelData(0);
  for(let i=0;i<len;i++)ch[i]=(Math.random()*2-1)*Math.exp(-i/(len*.35));
  const src=audio.createBufferSource(),filt=audio.createBiquadFilter(),g=audio.createGain();
  src.buffer=buf;filt.type='bandpass';filt.frequency.value=freq;filt.Q.value=q;
  g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  src.connect(filt).connect(g).connect(audio.destination);src.start(t0);
 };
 if(which==='tick'){note(540,0,.07,.026,'triangle',620);return;}
 if(which==='rotate'){click(0,2200,.032,.042,4);note(740,0,.055,.018,'triangle',860);return;}
 if(which==='coin'){note(1318,0,.16,.038,'sine');note(1760,.055,.26,.042,'sine');note(3520,.055,.16,.014,'triangle');return;}
 if(which==='lower'){click(0,950,.04,.045,3);note(380,.02,.46,.024,'triangle',225);note(190,.02,.46,.014,'sine',120);return;}
 if(which==='touch'){note(135,0,.11,.045,'sine',62);click(0,420,.06,.025,1.8);return;}
 if(which==='close'){click(0,1650,.045,.048,5);note(420,.01,.14,.024,'triangle',560);return;}
 if(which==='grabbed'){note(660,0,.14,.032,'sine');note(990,.05,.22,.028,'triangle');return;}
 if(which==='lift'){note(250,0,.52,.022,'triangle',430);note(500,.04,.38,.012,'sine',680);return;}
 if(which==='carry'){note(340,0,.36,.016,'triangle',390);note(510,.08,.28,.010,'sine',540);return;}
 if(which==='release'){click(0,1800,.038,.045,4);note(640,.01,.18,.026,'sine',360);return;}
 if(which==='slip'){note(520,0,.22,.034,'sine',240);click(.08,650,.07,.022,2);return;}
 if(which==='thud'){note(118,0,.095,.038,'sine',54);return;}
 if(which==='miss'){note(392,0,.19,.030,'sine',370);note(311,.13,.28,.028,'triangle',278);return;}
 if(which==='win'){
  [523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>{
   note(f,i*.085,.44,.065,'sine');note(f*2,i*.085,.28,.018,'triangle');
  });
 }
}
function drawSets(){
 const box=$('sets');box.replaceChildren();
 const head=document.createElement('div');head.className='sets-head';head.textContent=t('sets')+' · '+data.sets.length+' / '+themes.length;box.append(head);
 themes.forEach((th,m)=>{
  const row=document.createElement('div'),n=setProgress(data.owned,m);row.className='set-row'+(n===SET_SIZE?' done':'');row.style.setProperty('--swatch',th[4]);
  const label=document.createElement('span');label.textContent=th[data.lang?2:1];
  const dots=document.createElement('div');dots.className='set-dots';
  for(const i of members(m)){const im=new Image();im.src=toys[i].image;im.alt='';im.loading='lazy';if(!data.owned[i])im.className='off';if(data.shiny[i])im.classList.add('shiny');dots.append(im)}
  const tail=document.createElement('small');tail.textContent=n+'/'+SET_SIZE;
  row.append(label,dots,tail);
  if(n===SET_SIZE){const b=document.createElement('button');b.textContent=t('groupPhoto');b.onclick=async()=>{b.disabled=true;try{const res=await shareImage(await groupPhoto({theme:th,list:members(m).map(i=>toys[i]),lang:data.lang,host}),{filename:'plush-'+th[0].toLowerCase()+'-set.png',title:t('title'),text:th[data.lang?2:1]});if(res==='saved')b.textContent=t('saved')}finally{b.disabled=false}};row.append(b)}
  box.append(row);
 });
}
function drawCollection(){
 drawSets();
 $('cardPreview').hidden=true;
 $('owned').setAttribute('aria-pressed',String(collectionMode==='owned'));
 $('dex').setAttribute('aria-pressed',String(collectionMode==='dex'));
 const official=collectionMode==='owned'?toys.filter(d=>data.owned[d.id]):toys;
 const customOwned=collectionMode==='owned'?ugcList.filter(u=>u.count>0):ugcList;
 const list=[...customOwned,...official];
 const grid=$('grid');grid.replaceChildren();
 if(!list.length){const empty=document.createElement('div');empty.className='empty';empty.textContent=t('empty');grid.append(empty);return;}
 for(const d of list){
  const isUgc=!!d.ugc,ownedCnt=isUgc?(d.count||0):(data.owned[d.id]||0);
  const card=document.createElement('div'),img=new Image(), title=document.createElement('strong'), details=document.createElement('small');
  card.className='card'+(ownedCnt?'':' lock');img.src=d.image;img.alt='';img.loading='lazy';
  title.textContent=name(d);details.style.setProperty('--rarity',rarity[d.level][2]);
  details.textContent=rarity[d.level][data.lang]+(ownedCnt?' · ×'+ownedCnt:'')+(data.shiny[d.id]?' · ✦'+data.shiny[d.id]:'');
  if(data.shiny[d.id])card.classList.add('shiny');
  if(d.ip||isUgc){card.classList.add('ip');const tag=document.createElement('i');tag.className='ip-tag';tag.textContent=isUgc?'UGC':d.series==='kingdoms'?'三国':d.series==='marsh'?'水浒':d.series==='express'?'铁道':'IP';card.append(tag)}
  card.append(img,title,details);
  const bioTxt=isUgc?d.bio:bios[d.id]?.[data.lang];
  if((d.ip||isUgc)&&ownedCnt&&bioTxt){const bio=document.createElement('p');bio.className='bio';bio.textContent=bioTxt;card.append(bio)}
  grid.append(card);
 }
}
function createQuest(target){
 const [seed,pick]=crypto.getRandomValues(new Uint32Array(2));
 location.assign(link(location.href,{machine:current,seed:target===undefined?seed:0,target:target??members(current)[pick%SET_SIZE]}));
}
$('createQuest').onclick=()=>createQuest();
$('retry').onclick=()=>location.reload();
$('copyQuest').onclick=async()=>{
 const url=link(location.href,config);event('share_intent');
 try{await navigator.clipboard.writeText(url);$('copyQuest').textContent=t('copied')}catch{window.prompt(t('copyQuest'),url)}
};
async function shareRelay(){
 if(!machine)return;
 const snap=machine.exportSnapshot(aimedToy?.id);if(!snap)return;
 const url=relayLink(location.href,snap),plushName=name(toys[snap.target]);
 const text=data.lang?`[Claw Together] I pushed "${plushName}" right to the chute edge! Take 1 free assist claw so we both win it: ${url}`:`【一起抓娃娃】我刚把「${plushName}」拖到洞口边了！送你免费 1 爪帮我补进去，抓进咱俩都有 👉 ${url}`;
 event('relay_share',{machine:snap.machine,target:snap.target});
 if($('relayPop'))$('relayPop').hidden=true;
 try{
  if(navigator.share){await navigator.share({title:'一起抓娃娃 · 差你最后一爪！',text,url});return;}
  await navigator.clipboard.writeText(text);
  toast($('toasts'),t('copied'),'shiny');
 }catch(e){if(e.name!=='AbortError')window.prompt(data.lang?'Copy relay message':'复制残局接力口令发给好友',text);}
}
$('relayBtn')?.addEventListener('click',shareRelay);
$('relayPop')?.addEventListener('click',shareRelay);
function showRelayPop(){
 const pop=$('relayPop');if(!pop||run)return;
 pop.textContent=t(relayRun?'relayNext':'relayPop');pop.hidden=false;
 clearTimeout(relayPopTimer);relayPopTimer=setTimeout(()=>{pop.hidden=true},7500);
}
function result(d,info={}){
 if(run){
  if(!run.pending)return;
  run.finish(d?.id);if(d)event('catch',{target:d.id,used:run.used});
  if(run.outcome)event('challenge_finish',{outcome:run.outcome,used:run.used});
  notify(run.outcome??(d?'wrong':'miss'));tone(run.outcome==='won'?'win':'miss');updateMoney();return;
 }
 if(relayRun){
  if(!relayRun.pending)return;
  relayRun.pending=false;
  if(!d){
   relayRun.outcome='lost';tone('miss');notify('relayLost');updateMoney();showRelayPop();return;
  }
  relayRun.outcome='won';
 }
 clearTimeout(phaseToast);
 const toasts=$('toasts');
 if(!d){
  combo=0;data.misses=Math.min(99,data.misses+1);save();updateMoney();tone('miss');notify('miss');
  if(data.misses<=LUCK_MAX)toast(toasts,t(data.misses>=LUCK_MAX?'luckFull':'luckUp'),'luck');
  showRelayPop();
  phaseToast=setTimeout(()=>{if(machine.phase==='ready')notify(data.coins?'ready':'none')},2900);return;
 }
 let isNew=false,reward=1,setM=current,setNow=false;
 if(d.ugc){
  const found=ugcList.find(u=>u.id===d.id);
  if(found){isNew=!found.count;found.count=(found.count||0)+1;}
  else{isNew=true;ugcList.unshift({...d,count:1});}
  saveUgcList(ugcList);reward=isNew?2:1;data.coins=Math.min(999999,data.coins+reward);
 }else{
  ({first:isNew,reward}=creditCatch(data,d.id));
  if(info.shiny)data.shiny[d.id]=Math.min(999999,(data.shiny[d.id]||0)+1);
  setM=machineOf(d.id);setNow=completeSet(data,setM);
 }
 data.misses=0;combo++;data.best=Math.max(data.best,combo);
 persist(data);updateMoney();tone('win');showTheme();
 if(combo>1)toast(toasts,fill(t('combo'),{n:combo}),'combo');
 if(info.shiny)toast(toasts,t('shinyGot'),'shiny');
 if(setNow)setTimeout(()=>{toast(toasts,fill(t('setDone'),{m:themes[setM][data.lang?2:1],n:SET_REWARD}),'set');tone('win')},900);
 notify('win');phaseToast=setTimeout(()=>{if(machine.phase==='ready')notify(data.coins?'ready':'none')},3100);
 try{navigator.vibrate?.(info.shiny?[30,40,30,40,80]:[30,35,45])}catch{}
 const r=$('result'),im=new Image(),h=document.createElement('b'),line=document.createElement('small');
 r.classList.toggle('shiny',!!info.shiny);r.classList.toggle('fresh',isNew);
 im.src=d.image;im.alt='';h.textContent=(info.shiny?'✦ ':'')+name(d);line.textContent=t(isNew?'new':'duplicate')+' · +'+reward+' '+(data.lang?'coins':'金币');
 const challenge=document.createElement('button');challenge.textContent=t('caughtQuest');challenge.onclick=()=>createQuest(d.id);
 const share=document.createElement('button');share.className='share-catch';share.textContent=t('shareCatch');
 share.onclick=async()=>{clearTimeout(resultTimer);share.disabled=true;event('share_intent');
  try{const res=await shareImage(await catchCard({d,theme:themes[setM],lang:data.lang,shiny:!!info.shiny,owned:count(),total:TOTAL,host}),{filename:'plush-'+d.en.toLowerCase().replace(/\W+/g,'-')+'.png',title:t('title'),text:name(d)});
   if(res==='saved')share.textContent=t('saved')}finally{share.disabled=false;resultTimer=setTimeout(()=>{r.hidden=true},4000)}};
 const actions=document.createElement('div');actions.className='result-actions';
 if(!d.ugc)actions.append(challenge);
 actions.append(share);
 const stamp=document.createElement('i');stamp.className='stamp';stamp.textContent=info.shiny?'SHINY':d.ugc?'UGC':isNew?'NEW':'';
 const bio=document.createElement('p');bio.className='bio';bio.textContent=d.ugc?(d.bio||''):(bios[d.id]?.[data.lang]??'');
 r.replaceChildren(stamp,im,h,line,bio,actions);r.hidden=false;clearTimeout(resultTimer);resultTimer=setTimeout(()=>{r.hidden=true},7000);
 let i=0;const colors=info.shiny?['#ffd36b','#fff3c4','#ffe08a','#ffffff']:['#f3e0b6','#d9b77a','#fff8e8','#b48a4f'],nSpark=info.shiny||isNew?34:20;for(;i<nSpark;i++){
  const a=i/nSpark*Math.PI*2,span=document.createElement('span');span.className='spark';
  span.style.cssText='--dx:'+Math.round(Math.cos(a)*(64+Math.random()*98))+'px;--dy:'+Math.round(Math.sin(a)*94-22)+'px;--spin:'+Math.round(Math.random()*540-270)+'deg;--c:'+colors[i%4];r.parentElement.append(span);setTimeout(()=>span.remove(),950);
 }
 if($('collection').open)drawCollection();
}
function setPhase(p){
 if(p==='ready'&&run){notify(run.outcome??(run.used?active:'aimGoal'))}
 else if(p==='ready'&&relayRun){notify(relayRun.outcome==='won'?'relayWon':relayRun.outcome==='lost'?'relayLost':'relayGoal')}
 else if(p==='ready'){if(active!=='miss'&&active!=='win')notify(data.coins?'ready':'none')}
 else if(p!=='return')notify(p);
 updateMoney();updateAimBadge();
}
function drop(){if(!machine||!machine.running||machine.phase!=='ready')return;
 if($('relayPop'))$('relayPop').hidden=true;
 if(run){if(!run.start())return;unlockAudio();if(run.used===1)event('challenge_start');machine.start();updateMoney();updateAimBadge();return}
 if(relayRun){if(relayRun.pending||relayRun.outcome||relayRun.used>=1)return;relayRun.used++;relayRun.pending=true;unlockAudio();machine.luck=0.14;tone('coin');machine.start();updateMoney();updateAimBadge();return}
 if(data.coins<1)return;unlockAudio();clearTimeout(phaseToast);$('result').hidden=true;data.coins--;data.plays++;if(data.coach)data.coach=false;
 machine.luck=luckBonus(data.misses,opConfig.luckStep);
 machine.pityActive=opConfig.pityCycle>0&&data.misses>=opConfig.pityCycle-1;
 save();tone('coin');if(!machine.start()){data.coins++;data.plays--;save();}updateMoney();updateAimBadge();}
locale();showSound();
try{
 machine=new Machine($('machine'),{casual:!run,config:opConfig,onPhase:setPhase,onCatch:result,onSound:tone,onTarget:(d,strong,shiny)=>{aimedToy=d;aimedStrong=strong;aimedShiny=!!shiny;updateAimBadge();if(data.coach)updateMoney();}});
 machine.setTheme(current,config?.seed,relayConfig);if(run)event('challenge_open');if(relayRun)event('relay_open');$('machine').addEventListener('lost3d',()=>{$('error').hidden=false;$('grab').disabled=true});
 notify(run?'aimGoal':relayRun?'relayGoal':data.coins?'ready':'none');updateMoney();updateAimBadge();
 // Optional server-deployed arcade-config.json override (if present and no local admin override)
 fetch('./arcade-config.json').then(r=>r.ok?r.json():null).then(j=>{if(j&&!localStorage.getItem('plush-after-hours:admin:v1')){opConfig=sanitizeConfig(j);if(machine&&!run)machine.cfg={...opConfig}}}).catch(()=>{});
}catch(e){console.error(e);$('error').hidden=false;notify('webgl');}
$('grab').addEventListener('click',drop);
$('gift').addEventListener('click',()=>{if(run)return;unlockAudio();const g=claimGift(data,undefined,opConfig.dailyGiftBase);if(!g)return;save();tone('coin');setTimeout(()=>tone('win'),180);
 toast($('toasts'),fill(t('giftGot'),{n:g.coins,s:g.streak}),'gift');updateMoney();if(machine?.phase==='ready')notify('ready')});
$('sound').addEventListener('click',()=>{data.sound=!data.sound;save();showSound();unlockAudio();tone('tick')});
$('lang').addEventListener('click',()=>{data.lang=1-data.lang;save();locale();});
$('refill').addEventListener('click',()=>{if(run||data.coins!==0)return;unlockAudio();data.coins=opConfig.refillCoins||10;save();tone('coin');updateMoney();if(machine.phase==='ready')notify('ready')});
$('view').addEventListener('click',()=>machine?.cycleView());
$('homeView').addEventListener('click',()=>machine?.resetView());
for(const [id,d] of [['rotateLeft',-1],['rotateRight',1]])$(id).addEventListener('click',()=>{unlockAudio();machine?.rotate(d)});
q('[data-move]').forEach(b=>{
 const d=b.dataset.move;
 b.addEventListener('pointerdown',e=>{e.preventDefault();unlockAudio();b.setPointerCapture(e.pointerId);machine?.nudge(d,.085);machine?.moving.add(d)});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>machine?.moving.delete(d));
 b.addEventListener('click',e=>{if(e.detail===0)machine?.nudge(d)});
});
const mapping={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
const flashBtn=(el)=>{if(!el)return;el.classList.add('pressed');setTimeout(()=>el.classList.remove('pressed'),140)};
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||$('collection').open||$('workshop')?.open||!machine)return;
 if(['INPUT','TEXTAREA'].includes(e.target?.tagName))return;
 if(e.code==='Space'&&['BUTTON','A','INPUT'].includes(e.target?.tagName))return;
 const d=mapping[e.code];if(d){e.preventDefault();unlockAudio();if(!e.repeat)machine.nudge(d,.08);machine.moving.add(d);document.querySelector('[data-move="'+d+'"]')?.classList.add('pressed');return;}
 if(e.code==='Space'){e.preventDefault();if(!e.repeat){flashBtn($('grab'));drop();}}
 if(['KeyQ','KeyE'].includes(e.code)&&!e.repeat){unlockAudio();const left=e.code==='KeyQ';flashBtn($(left?'rotateLeft':'rotateRight'));machine.rotate(left?-1:1)}
});
window.addEventListener('keyup',e=>{const d=mapping[e.code];if(d){machine?.moving.delete(d);document.querySelector('[data-move="'+d+'"]')?.classList.remove('pressed');}});
window.addEventListener('blur',()=>{machine?.moving.clear();q('.pressed').forEach(el=>el.classList.remove('pressed'));});
$('album').addEventListener('click',()=>{machine?.moving.clear();drawCollection();$('collection').showModal()});
$('owned').addEventListener('click',()=>{collectionMode='owned';drawCollection()});
$('dex').addEventListener('click',()=>{collectionMode='dex';drawCollection()});
$('collection').addEventListener('click',e=>{if(e.target===$('collection'))$('collection').close();});
// AI Plush Creator Workshop (UGC)
$('workshopBtn')?.addEventListener('click',()=>{if(run||relayRun)return;machine?.moving.clear();opConfig=loadConfig();$('workshop').showModal()});
$('workshop')?.addEventListener('click',e=>{if(e.target===$('workshop'))$('workshop').close();});
document.querySelectorAll('[data-prompt]').forEach(b=>b.addEventListener('click',()=>{$('ugcInput').value=b.dataset.prompt;$('ugcGen').click();}));
$('ugcGen')?.addEventListener('click',async()=>{
 const prompt=$('ugcInput').value.trim();if(!prompt)return;
 const btn=$('ugcGen');btn.disabled=true;btn.textContent=data.lang?'Generating…':'生成中…';
 try{
  const dna=await generatePlushFromPrompt(prompt,opConfig);
  dna.image=renderPlushPortrait(dna);
  draftUgc=dna;
  $('ugcImg').src=dna.image;
  $('ugcTag').textContent=dna.source==='llm'?'LLM AI CO-CREATION':'INSTANT AI SYNTHESIS';
  $('ugcName').textContent=dna.zh;
  $('ugcBio').textContent=dna.bio;
  $('ugcCard').hidden=false;
  unlockAudio();tone('grabbed');
 }finally{btn.disabled=false;btn.textContent=data.lang?'✦ Generate 3D Plush':'✦ 生成 3D 娃娃';}
});
$('ugcSpawn')?.addEventListener('click',()=>{
 if(!draftUgc||!machine)return;
 if(!ugcList.find(u=>u.id===draftUgc.id)){ugcList.unshift({...draftUgc,count:0});saveUgcList(ugcList);}
 machine.spawnCustom(draftUgc);machine.spawnCustom(draftUgc);
 $('workshop').close();unlockAudio();tone('coin');
 toast($('toasts'),(data.lang?'Dropped into machine: ':'已投入机台：')+draftUgc.zh,'shiny');
});
$('share').addEventListener('click',async()=>{
 const url=location.href.split('#')[0];try{
 if(navigator.share){await navigator.share({title:'一起抓娃娃 · Claw Together',url});return;}
 await navigator.clipboard.writeText(url);$('share').textContent=t('copied');setTimeout(()=>$('share').textContent=t('share'),1800);
 }catch(e){if(e.name!=='AbortError')window.prompt(data.lang?'Copy the game link':'复制游戏链接',url);}
});
$('cardExport').addEventListener('click',async()=>{
 const b=$('cardExport');b.disabled=true;
 try{
  const picked=toys.filter(d=>data.owned[d.id]).sort((a,b)=>b.level-a.level).slice(0,6);
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1240;const x=canvas.getContext('2d');
  const bg=x.createLinearGradient(0,0,1080,1240);bg.addColorStop(0,'#312342');bg.addColorStop(1,'#141322');x.fillStyle=bg;x.fillRect(0,0,1080,1240);
  x.strokeStyle='#d59a9c';x.lineWidth=3;x.beginPath();x.roundRect(47,47,986,1146,36);x.stroke();
  x.textAlign='center';x.fillStyle='#f7bdae';x.font='650 23px sans-serif';x.fillText('✦  C L A W   T O G E T H E R  ✦',540,145);
  x.fillStyle='#fff1ed';x.font='bold 62px sans-serif';x.fillText(data.lang?'My plush shelf':'我的毛绒收藏柜',540,240);
  x.fillStyle='#ffd4a9';x.font='bold 87px sans-serif';x.fillText(count()+' / '+TOTAL,540,363);
  const entries=picked.length?picked:[toys[members(current)[0]]];
  await Promise.all(entries.map(async(d,i)=>{
   const ix=entries.length===1?540:250+i%3*290,iy=entries.length===1?695:580+Math.floor(i/3)*288;
   const im=new Image();im.src=d.image;await im.decode().catch(()=>{});
   x.fillStyle='#3a2c49';x.beginPath();x.roundRect(ix-119,iy-111,238,238,22);x.fill();
   if(im.naturalWidth)x.drawImage(im,ix-94,iy-105,188,188);
   x.fillStyle=rarity[d.level][2];x.font='bold 22px sans-serif';x.fillText(name(d),ix,iy+105);
  }));
  x.fillStyle='#d8bacf';x.font='600 23px sans-serif';x.fillText(data.lang?'CLAW TOGETHER · ONE MORE CLAW':'一起抓娃娃 · 差一点就摇好友补一爪',540,1113);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)return;
  if(cardURL)URL.revokeObjectURL(cardURL);cardURL=URL.createObjectURL(blob);$('cardArt').src=cardURL;$('cardSave').href=cardURL;$('cardPreview').hidden=false;
 }finally{b.disabled=false}
});
