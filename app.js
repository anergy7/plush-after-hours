import {decode,link,round,decodeRelay,relayLink} from './challenge.js';
import {themes,toys,rarity,copy,bios,TOTAL,SET_SIZE,members,machineOf} from './catalog.js';
import {load,persist} from './storage.js';
import {Machine,MACHINE_TRAITS} from './machine.js';
import {creditCatch,luckBonus,LUCK_MAX,giftAvailable,claimGift,setProgress,completeSet,SET_REWARD} from './rules.js';
import {catchCard,groupPhoto,shareImage,toast} from './growth.js';
import {loadConfig,sanitizeConfig} from './config.js';
import {generatePlushFromPrompt,renderPlushPortrait,loadUgcList,saveUgcList} from './ugc.js';
import {unlockAudio,tone,setSoundEnabled} from './audio.js';
import {LANG_LABELS,HTML_LANG,detectLang,EXTRA,I18N,THEME_I18N,RARITY_I18N,PROMPT_CHIPS} from './i18n.js';
import {initAnalytics,track} from './analytics.js';
const $=id=>document.getElementById(id);
const q=selector=>document.querySelectorAll(selector);
const data=load();
try{if(!localStorage.getItem('plush-after-hours:v1'))data.lang=detectLang();}catch{}
let mode=['gallery','light','night'].includes(document.documentElement.dataset.mode)?document.documentElement.dataset.mode:'gallery';
let config,relayConfig,invalid=false;
const params=new URLSearchParams(location.search);
if(params.has('relay')){
 try{relayConfig=decodeRelay(location.search)}catch{invalid=true}
}else if(['challenge','m','s','t'].some(k=>params.has(k))){
 try{config=decode(location.search)}catch{invalid=true}
}
const run=config&&round(config.target);
const relayRun=relayConfig&&{used:0,max:2,pending:false,outcome:null};
const questCopy={
 challengeTitle:['免费同局挑战','Free friend challenge'],createQuest:['随机开一盘三爪挑战','New 3-Claw Challenge'],caughtQuest:['考考好友几爪抓到','Challenge a friend'],
 relayTitle:['✦ 好友同台牌面挑战','✦ Friend Co-op Board'],relayCta:['✦ 邀好友同台挑战这盘','✦ Challenge a Friend on This Board'],
 relayNext:['✦ 传给下一位好友接力挑战','✦ Pass Board to Next Friend'],
 relayPop:['✦ 差一点！发这盘考考好友 →','✦ So close! Challenge a friend on this board →'],
 relayGoal:['与好友同一盘 3D 现场 · 免费试抓 2 爪','Exact same 3D board · 2 free claws'],
 relayFree:['免费挑战爪','Free co-op claw'],relayWon:['挑战成功！玩偶已存入你的收藏柜','Caught it! Added to your shelf'],
 relayLost:['两爪用完！可继续传给下一位好友','2 claws used! Pass this board along'],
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
const event=(type,detail={})=>{window.dispatchEvent(new CustomEvent('plush:'+type,{detail}));track(type,detail);};
let cardURL,relayPopTimer,calloutTimer;
let machine, current=relayConfig?.machine??config?.machine??data.machine, active='started', collectionMode='owned', resultTimer, phaseToast, aimedToy=null, aimedStrong=false, aimedShiny=false, combo=0;
let opConfig=loadConfig(), ugcList=loadUgcList(), draftUgc=null;
const host=location.protocol.startsWith('http')&&!/^(127\.|localhost)/.test(location.hostname)?location.host:'';
const t=k=>{const L=data.lang;if(EXTRA[k])return EXTRA[k][L]??EXTRA[k][1];if(L>=2&&I18N[L][k])return I18N[L][k];return (questCopy[k]??copy[k])?.[L>=2?1:L]??k;};
const tName=i=>data.lang>=2?THEME_I18N[data.lang][i][0]:themes[i][data.lang?2:1];
const tStory=i=>data.lang>=2?THEME_I18N[data.lang][i][1]:themes[i][data.lang?8:3];
const rName=l=>{const r=rarity[l]||rarity[0];return data.lang>=2?RARITY_I18N[data.lang][l]:r[data.lang];};
const bioOf=id=>bios[id]?.[data.lang>=2?1:data.lang];
const name=o=>data.lang?o.en:o.zh;
const count=()=>Object.keys(data.owned).length;
const save=()=>{if(!config)persist(data)};
function notify(key){
 active=key;$('status').lastElementChild.textContent=t(key);
}
function updateMoney(){
 const special=!!(run||relayRun);
 $('invalid').hidden=!invalid;$('mission').hidden=!special;$('createQuest').hidden=true;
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
  $('missionText').textContent=(relayRun.outcome==='won'?t('relayWon'):relayRun.outcome==='lost'?t('relayLost'):t('relayGoal'))+' · '+t('used')+' '+relayRun.used+'/'+relayRun.max;
  $('retry').hidden=true;$('copyQuest').hidden=true;
  $('grab').querySelector('small').textContent=t('relayFree');
  document.querySelector('[data-i="balance"]').textContent=t('budget');
 }
 $('balance').textContent=run?3-run.used:relayRun?relayRun.max-relayRun.used:data.coins;
 $('refill').hidden=special||data.coins>0;
 $('grab').disabled=!machine||machine.phase!=='ready'||(run?run.pending||!!run.outcome:relayRun?relayRun.pending||!!relayRun.outcome:data.coins<1);
 $('count').textContent=count()+'/'+TOTAL;
 $('progress').textContent=count()+' / '+TOTAL;
 $('gift').hidden=special||!giftAvailable(data);$('gift').textContent=t('giftShort');
 const lm=$('luck'),fg=$('luckFg');
 if(lm){
  const n=special?0:Math.min(LUCK_MAX,data.misses);
  lm.title=special?'':t('luckTip');
  lm.classList.toggle('full',!special&&n>=LUCK_MAX);
  lm.classList.toggle('charged',!special&&n>0);
  if(fg){const C=2*Math.PI*56;fg.style.strokeDasharray=C.toFixed(1);fg.style.strokeDashoffset=(C*(1-n/LUCK_MAX)).toFixed(1);}
  const pc=$('pityCells');
  if(pc){
   const total=Math.max(1,opConfig.pityCycle||LUCK_MAX),filled=special?0:Math.min(total,data.misses);
   pc.parentElement?.classList.toggle('full',!special&&filled>=total);
   pc.querySelectorAll('i').forEach((cell,idx)=>cell.classList.toggle('on',idx<filled));
  }
 }
 $('coach').hidden=!data.coach||special||!machine;
 if(!$('coach').hidden){$('coach').firstElementChild.textContent=t(aimedToy?'coach2':'coach1');$('grab').classList.toggle('pulse',!!aimedToy)}else $('grab').classList.remove('pulse');
}
function locale(){
 document.documentElement.lang=HTML_LANG[data.lang];
 document.querySelectorAll('[data-i]').forEach(e=>{
  const txt=t(e.dataset.i);
  if(e.tagName==='H1'){e.replaceChildren(document.createTextNode(txt),Object.assign(document.createElement('span'),{textContent:'.'}));}
  else e.textContent=txt;
 });
 $('lang').textContent=LANG_LABELS[data.lang];
 if($('ugcInput'))$('ugcInput').placeholder=t('ugcPh');
 {const chips=PROMPT_CHIPS[data.lang===0?'zh':'other'];q('[data-prompt]').forEach((b,i)=>{if(chips[i]){b.textContent=chips[i][0];b.dataset.prompt=chips[i][1];}});}
 showMode();showSound();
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
 const lockText=aimedStrong?' · '+['已对准','Aligned','ロックオン','조준 완료'][data.lang]:'';
 $('aimMeta').textContent=(aimedShiny?t('shinySeen')+' · ':'')+rName(aimedToy.level)+lockText;
 box.classList.toggle('shiny',aimedShiny);
 box.style.setProperty('--target-rarity',rInfo[2]);
 box.classList.toggle('locked',aimedStrong);
 box.hidden=false;
}
let clawMode='normal',tools={magnet:3,sweep:3};
function syncClawModes(){
 const bar=$('clawModes');if(!bar)return;
 const special=!!(run||relayRun);bar.hidden=special;
 if(special){clawMode='normal';machine?.setClawMode('normal');return;}
 if((clawMode==='magnet'&&tools.magnet<=0)||(clawMode==='sweep'&&tools.sweep<=0))clawMode='normal';
 if(machine&&machine.phase==='ready')machine.setClawMode(clawMode);
 if($('magCnt'))$('magCnt').textContent=tools.magnet;
 if($('swpCnt'))$('swpCnt').textContent=tools.sweep;
 bar.querySelectorAll('[data-claw]').forEach(b=>{
  const m=b.dataset.claw;
  b.setAttribute('aria-pressed',String(m===clawMode));
  b.disabled=(m==='magnet'&&tools.magnet<=0)||(m==='sweep'&&tools.sweep<=0);
 });
}
$('clawModes')?.addEventListener('click',e=>{
 const btn=e.target.closest('[data-claw]');if(!btn||btn.disabled||!machine||machine.phase!=='ready')return;
 clawMode=btn.dataset.claw;unlockAudio();tone('tick');syncClawModes();
});
function showTheme(){
 const theme=themes[current];
 document.documentElement.style.setProperty('--accent',theme[4]);
 $('themeName').textContent=tName(current);$('themeStory').textContent=tStory(current);
 $('themeNumber').textContent=(current+1+'').padStart(2,'0')+' / '+(themes.length+'').padStart(2,'0');
 $('themeCode').textContent=(current+1+'').padStart(2,'0')+' · '+tName(current);
 const tb=$('traitBadge'),tr=(!run&&!relayRun)?MACHINE_TRAITS[current]:null;
 if(tb){tb.hidden=!tr;if(tr)tb.textContent=t(tr.key);}
 if($('prevMachine'))$('prevMachine').disabled=!!(run||relayRun);
 if($('nextMachine'))$('nextMachine').disabled=!!(run||relayRun);
 if($('machinePickBtn'))$('machinePickBtn').disabled=!!(run||relayRun);
 // Desktop machine lineup roster (4x2 thumbnails) + live set progress & character spotlight
 const ros=$('roster');
 if(ros){
  const ids=members(current),gotCnt=setProgress(data.owned,current);
  ros.replaceChildren(...ids.map((id,idx)=>{
   const d=toys[id],got=!!data.owned[id],cell=document.createElement('button');
   cell.type='button';cell.className='ros-item'+(got?' got':'');cell.dataset.toyId=id;cell.title=name(d);
   const im=new Image();im.src=d.image;im.alt=name(d);im.decoding='async';
   const sp=document.createElement('span');sp.textContent=name(d);
   cell.append(im,sp);
   cell.addEventListener('click',()=>showSpot(d));
   return cell;
  }));
  if($('setProgLabel'))$('setProgLabel').textContent=(data.lang===0?'本机收集 ':data.lang===2?'シリーズ ':data.lang===3?'시리즈 ':'Set ')+gotCnt+'/'+SET_SIZE;
  if($('setProgFill'))$('setProgFill').style.width=(gotCnt/SET_SIZE*100)+'%';
  if($('setProgPct'))$('setProgPct').textContent=Math.round(gotCnt/SET_SIZE*100)+'%';
  if($('opsRates'))$('opsRates').textContent=data.lang===0?`✦ 闪光 ${Math.round((opConfig.shinyRate||.07)*100)}%`:`✦ Shiny ${Math.round((opConfig.shinyRate||.07)*100)}%`;
  const pickSpot=ids.find(id=>!data.owned[id])??ids[0];
  showSpot(toys[pickSpot]);
 }
 $('themes').replaceChildren(...themes.map((a,i)=>{
  const b=document.createElement('button');b.type='button';b.dataset.theme=i;b.disabled=!!(run||relayRun);b.setAttribute('aria-pressed',i===current);b.style.setProperty('--swatch',a[4]);
  const label=document.createElement('small');label.textContent='0'+(i+1)+' / '+a[0];
  const pic=new Image();pic.src=toys[members(i)[0]].image;pic.alt='';pic.className='chip-art';pic.decoding='async';
  const text=document.createElement('span');text.className='chip-text';
  const nm=document.createElement('strong');nm.textContent=tName(i);
  const got=setProgress(data.owned,i);b.style.setProperty('--p',got/SET_SIZE);
  const prog=document.createElement('em');prog.textContent=got+'/'+SET_SIZE;
  text.append(label,nm,prog);
  b.append(pic,text);
  b.addEventListener('click',()=>{if(switchMachine(i))$('machinePicker')?.close();});
  return b;
 }));
}
function showSpot(d){
 if(!d||!$('spotCard'))return;
 $('spotImg').src=d.image;$('spotName').textContent=name(d);
 const owned=data.owned[d.id]||0;
 $('spotMeta').textContent=rName(d.level)+(owned?' · ×'+owned:(data.lang===0?' · 未收集':' · Uncollected'));
 $('spotBio').textContent=bioOf(d.id)||(data.lang===0?'瞄准它并在准星闪金光时下爪，更容易一爪带走。':'Aim and drop on the golden pulse for stronger grip.');
 $('roster')?.querySelectorAll('.ros-item').forEach(el=>el.classList.toggle('selected',Number(el.dataset.toyId)===d.id));
}
function setStageLoading(on){
 const el=$('stageLoader');if(!el)return;
 el.classList.toggle('out',!on);
}
function hideResult(){
 clearTimeout(resultTimer);
 $('result').hidden=true;
 if($('resultBackdrop'))$('resultBackdrop').hidden=true;
}
$('resultBackdrop')?.addEventListener('click',hideResult);
function switchMachine(i){
 if(run||relayRun||i===current||!machine||machine.phase!=='ready')return false;
 setStageLoading(true);
 hideResult();if($('relayPop'))$('relayPop').hidden=true;
 current=i;data.machine=i;save();showTheme();tone('tick');
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(machine.setTheme(i)){notify(data.coins?'ready':'none');updateMoney();updateAimBadge();}
  setTimeout(()=>setStageLoading(false),160);
 }));
 return true;
}
function showSound(){
 const btn=$('sound');btn.classList.toggle('muted',!data.sound);btn.setAttribute('aria-pressed',String(data.sound));
 if($('soundLabel'))$('soundLabel').textContent=t(data.sound?'soundOn':'soundOff');
 setSoundEnabled(data.sound);
}
function showCallout(kind){
 const el=$('callout');if(!el)return;
 const map={
  perfect:[t('calloutPerfect'),'gold'],
  power:[t('calloutPower'),'gold'],
  orb:[t('calloutOrb'),'gold'],
  magnet:[t('calloutMagnet'),'mint'],
  sweep:[t('calloutSweep'),'rose'],
  close:[t('calloutClose'),'rose'],
  win:[t('calloutWin'),'mint']
 };
 const [txt,cls]=map[kind]||[];if(!txt)return;
 el.textContent=txt;el.className='callout '+cls;el.hidden=false;
 clearTimeout(calloutTimer);calloutTimer=setTimeout(()=>{el.hidden=true},1850);
}
function drawSets(){
 const box=$('sets');box.replaceChildren();
 const head=document.createElement('div');head.className='sets-head';head.textContent=t('sets')+' · '+data.sets.length+' / '+themes.length;box.append(head);
 themes.forEach((th,m)=>{
  const row=document.createElement('div'),n=setProgress(data.owned,m);row.className='set-row'+(n===SET_SIZE?' done':'');row.style.setProperty('--swatch',th[4]);
  const label=document.createElement('span');label.textContent=tName(m);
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
  details.textContent=rName(d.level)+(ownedCnt?' · ×'+ownedCnt:'')+(data.shiny[d.id]?' · ✦'+data.shiny[d.id]:'');
  if(data.shiny[d.id])card.classList.add('shiny');
  if(d.ip||isUgc){card.classList.add('ip');const tag=document.createElement('i');tag.className='ip-tag';tag.textContent=isUgc?'UGC':d.series==='kingdoms'?'三国':d.series==='marsh'?'水浒':d.series==='express'?'铁道':d.series==='aero'?'模型':'IP';card.append(tag)}
  card.append(img,title,details);
  const bioTxt=isUgc?d.bio:bioOf(d.id);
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
 const text=data.lang?`[Claw Together] Same 3D board challenge—can you catch "${plushName}" in 2 free claws? ${url}`:`【一起抓娃娃】给你留了一盘「${plushName}」的 3D 现场，送你 2 爪免费试手气，抓到直接入柜 👉 ${url}`;
 event('relay_share',{machine:snap.machine,target:snap.target});
 if($('relayPop'))$('relayPop').hidden=true;
 try{
  if(navigator.share){await navigator.share({title:'一起抓娃娃 · 同盘挑战',text,url});return;}
  await navigator.clipboard.writeText(text);
  toast($('toasts'),data.lang?'Board link copied! Send to a friend.':'✓ 同盘挑战口令已复制，发给好友试试手气！','shiny');
 }catch(e){if(e.name!=='AbortError')window.prompt(data.lang?'Copy challenge message':'复制同盘挑战口令',text);}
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
   if(relayRun.used>=relayRun.max){relayRun.outcome='lost';notify('relayLost');showRelayPop();}
   else notify('miss');
   tone('miss');updateMoney();return;
  }
  relayRun.outcome='won';
 }
 clearTimeout(phaseToast);
 const toasts=$('toasts');
 if(!d){
  combo=0;data.misses=Math.min(99,data.misses+1);save();updateMoney();tone('miss');notify('miss');event('miss',{machine:current});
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
 if(!run&&!relayRun){tools.magnet=Math.min(9,tools.magnet+1);tools.sweep=Math.min(9,tools.sweep+1);syncClawModes();}
 event('catch_plush',{id:d.ugc?'ugc':d.id,level:d.level,new:isNew,shiny:!!info.shiny,machine:current});
 persist(data);updateMoney();tone('win');showCallout('win');showTheme();
 if(combo>1)toast(toasts,fill(t('combo'),{n:combo}),'combo');
 if(info.shiny)toast(toasts,t('shinyGot'),'shiny');
 if(setNow)setTimeout(()=>{toast(toasts,fill(t('setDone'),{m:tName(setM),n:SET_REWARD}),'set');tone('win')},900);
 notify('win');phaseToast=setTimeout(()=>{if(machine.phase==='ready')notify(data.coins?'ready':'none')},3100);
 try{navigator.vibrate?.(info.shiny?[30,40,30,40,80]:[30,35,45])}catch{}
 const r=$('result'),im=new Image(),h=document.createElement('b'),line=document.createElement('small');
 r.classList.toggle('shiny',!!info.shiny);r.classList.toggle('fresh',isNew);
 im.src=d.image;im.alt='';h.textContent=(info.shiny?'✦ ':'')+name(d);line.textContent=t(isNew?'new':'duplicate')+' · +'+reward+' '+t('balance');
 const challenge=document.createElement('button');challenge.textContent=t('caughtQuest');challenge.onclick=()=>createQuest(d.id);
 const share=document.createElement('button');share.className='share-catch';share.textContent=t('shareCatch');
 share.onclick=async()=>{clearTimeout(resultTimer);share.disabled=true;event('share_intent');
  try{const res=await shareImage(await catchCard({d,theme:themes[setM],lang:data.lang,shiny:!!info.shiny,owned:count(),total:TOTAL,host}),{filename:'plush-'+d.en.toLowerCase().replace(/\W+/g,'-')+'.png',title:t('title'),text:name(d)});
   if(res==='saved')share.textContent=t('saved')}finally{share.disabled=false;resultTimer=setTimeout(()=>{r.hidden=true},4000)}};
 const actions=document.createElement('div');actions.className='result-actions';
 if(!d.ugc)actions.append(challenge);
 actions.append(share);
 const stamp=document.createElement('i');stamp.className='stamp';stamp.textContent=info.shiny?'SHINY':d.ugc?'UGC':isNew?'NEW':'';
 const bio=document.createElement('p');bio.className='bio';bio.textContent=d.ugc?(d.bio||''):(bioOf(d.id)??'');
 r.style.setProperty('--rc',info.shiny?'#ffe08a':(rarity[d.level]||rarity[0])[2]);r.classList.toggle('epic',d.level>=2||!!info.shiny);
 const rays=document.createElement('div');rays.className='rays';rays.setAttribute('aria-hidden','true');
 const tier=document.createElement('div');tier.className='tier';{const [rz,re]=rarity[d.level]||rarity[0];tier.textContent='★'.repeat(d.level+1)+'  '+(data.lang===1?re.toUpperCase():rName(d.level)+' · '+re.toUpperCase());}
 const serial=document.createElement('div');serial.className='serial';serial.textContent=d.ugc?'UGC · ONE OF ONE':'No.'+String(d.id+1).padStart(3,'0')+' · '+(data.lang?'SHELF ':'收藏 ')+count()+' / '+TOTAL;
 const closeBtn=document.createElement('button');closeBtn.type='button';closeBtn.className='result-close';closeBtn.setAttribute('aria-label',data.lang?'Close':'关闭');closeBtn.textContent='×';closeBtn.onclick=hideResult;
 r.replaceChildren(closeBtn,rays,stamp,im,tier,h,line,serial,bio,actions);r.hidden=false;if($('resultBackdrop'))$('resultBackdrop').hidden=false;clearTimeout(resultTimer);resultTimer=setTimeout(hideResult,d.level>=2||info.shiny?10000:8000);
 r.classList.remove('reveal');void r.offsetWidth;r.classList.add('reveal');
 {const rc=info.shiny?'#ffe08a':(rarity[d.level]||rarity[0])[2];
  const stage=$('machine')?.parentElement||document.body;
  const ub=document.createElement('div');ub.className='unbox';ub.style.setProperty('--rc',rc);ub.innerHTML='<i class="ub-body"></i><i class="ub-lid"></i>';stage.append(ub);setTimeout(()=>ub.remove(),1100);
  const flash=document.createElement('div');flash.className='catch-flash';flash.style.setProperty('--rc',rc);stage.append(flash);setTimeout(()=>flash.remove(),1500);}
 let i=0;const colors=info.shiny?['#ffd36b','#fff3c4','#ffe08a','#ffffff']:['#ff8fab','#ffd166','#a9e8c8','#c9b6ff'],nSpark=info.shiny||isNew?34:20;for(;i<nSpark;i++){
  const a=i/nSpark*Math.PI*2,span=document.createElement('span');span.className='spark';
  span.style.cssText='--dx:'+Math.round(Math.cos(a)*(64+Math.random()*98))+'px;--dy:'+Math.round(Math.sin(a)*94-22)+'px;--spin:'+Math.round(Math.random()*540-270)+'deg;--c:'+colors[i%4];($('machine')?.parentElement||document.body).append(span);setTimeout(()=>span.remove(),1650);
 }
 if($('collection').open)drawCollection();
}
function setPhase(p){
 if(p==='ready'&&run){notify(run.outcome??(run.used?active:'aimGoal'))}
 else if(p==='ready'&&relayRun){notify(relayRun.outcome==='won'?'relayWon':relayRun.outcome==='lost'?'relayLost':'relayGoal')}
 else if(p==='ready'){if(active!=='miss'&&active!=='win')notify(data.coins?'ready':'none');syncClawModes();}
 else if(p!=='return')notify(p);
 updateMoney();updateAimBadge();
}
function drop(){if(!machine||!machine.running||machine.phase!=='ready')return;
 if($('relayPop'))$('relayPop').hidden=true;
 if(run){if(!run.start())return;unlockAudio();if(run.used===1)event('challenge_start');machine.start();updateMoney();updateAimBadge();return}
 if(relayRun){if(relayRun.pending||relayRun.outcome||relayRun.used>=relayRun.max)return;relayRun.used++;relayRun.pending=true;unlockAudio();machine.luck=0.10;tone('coin');machine.start();updateMoney();updateAimBadge();return}
 if(data.coins<1)return;unlockAudio();clearTimeout(phaseToast);hideResult();data.coins--;data.plays++;if(data.coach)data.coach=false;
 const usedMode=clawMode;
 if(usedMode==='magnet'&&tools.magnet>0)tools.magnet--;
 if(usedMode==='sweep'&&tools.sweep>0)tools.sweep--;
 machine.setClawMode(usedMode);
 machine.luck=luckBonus(data.misses,opConfig.luckStep);
 machine.pityActive=opConfig.pityCycle>0&&data.misses>=opConfig.pityCycle-1;
 save();tone('coin');event('drop',{machine:current,claw:usedMode});
 if(!machine.start()){data.coins++;data.plays--;if(usedMode==='magnet')tools.magnet++;if(usedMode==='sweep')tools.sweep++;save();}
 else if(usedMode!=='normal'){clawMode='normal';}
 syncClawModes();updateMoney();updateAimBadge();}
locale();showSound();
try{
 machine=new Machine($('machine'),{mode,casual:!run,config:opConfig,onPhase:setPhase,onCatch:result,onSound:tone,onCallout:showCallout,onOrb:()=>{data.coins=Math.min(999999,data.coins+1);tools.magnet=Math.min(9,tools.magnet+1);tools.sweep=Math.min(9,tools.sweep+1);save();syncClawModes();updateMoney();toast($('toasts'),t('calloutOrb'),'shiny');},onTarget:(d,strong,shiny)=>{aimedToy=d;aimedStrong=strong;aimedShiny=!!shiny;updateAimBadge();if(data.coach)updateMoney();}});
 syncClawModes();
 machine.setTheme(current,config?.seed,relayConfig);if(run)event('challenge_open');if(relayRun)event('relay_open');$('machine').addEventListener('lost3d',()=>{$('error').hidden=false;$('grab').disabled=true});
 setTimeout(()=>setStageLoading(false),240);
 notify(run?'aimGoal':relayRun?'relayGoal':data.coins?'ready':'none');updateMoney();updateAimBadge();
 {const curtain=$('curtain');
  if(curtain&&!run&&!relayRun){curtain.addEventListener('click',()=>{unlockAudio();tone('coin');machine?.playIntro();},{once:true});}
  else{curtain?.remove();machine?.playIntro();}}
 (function perfectLoop(){const g=$('grab');if(g&&machine)g.classList.toggle('perfect',!!machine.perfectReady&&machine.phase==='ready'&&!g.disabled);requestAnimationFrame(perfectLoop);})();
 // Optional server-deployed arcade-config.json override (if present and no local admin override)
 fetch('./arcade-config.json').then(r=>r.ok?r.json():null).then(j=>{if(j?.analytics){initAnalytics(j.analytics);track('session_start',{lang:HTML_LANG[data.lang],mode,machine:current,entry:run?'challenge':relayRun?'relay':'direct'});}if(j&&!localStorage.getItem('plush-after-hours:admin:v1')){opConfig=sanitizeConfig(j);if(machine&&!run)machine.cfg={...opConfig}}}).catch(()=>{});
}catch(e){console.error(e);$('error').hidden=false;notify('webgl');}
$('grab').addEventListener('click',drop);
$('gift').addEventListener('click',()=>{if(run)return;unlockAudio();const g=claimGift(data,undefined,opConfig.dailyGiftBase);if(!g)return;save();tone('coin');setTimeout(()=>tone('win'),180);
 toast($('toasts'),fill(t('giftGot'),{n:g.coins,s:g.streak}),'gift');updateMoney();if(machine?.phase==='ready')notify('ready')});
$('sound').addEventListener('click',()=>{data.sound=!data.sound;save();showSound();unlockAudio();tone('tick')});
$('lang').addEventListener('click',()=>{data.lang=(data.lang+1)%4;save();locale();event('lang_change',{lang:HTML_LANG[data.lang]});});
function showMode(){
 q('[data-set-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.setMode===mode)));
 const mq=$('modeQuick');if(mq){mq.textContent=mode==='night'?'☾':mode==='light'?'✿':'◐';const l=t(mode==='night'?'modeNight':mode==='light'?'modeLight':'modeGallery');mq.title=l;mq.setAttribute('aria-label',l);}
}
function applyMode(next){
 if(!['gallery','light','night'].includes(next))return;
 mode=next;document.documentElement.dataset.mode=mode;
 try{localStorage.setItem('claw-mode',mode)}catch{}
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',mode==='night'?'#0a0908':mode==='light'?'#fff7f2':'#f4f5f7');
 machine?.setMode(mode);showMode();tone('tick');event('mode_change',{mode});
}
q('[data-set-mode]').forEach(b=>b.addEventListener('click',()=>applyMode(b.dataset.setMode)));
$('modeQuick')?.addEventListener('click',()=>{const order=['gallery','light','night'];applyMode(order[(order.indexOf(mode)+1)%3]);});
function closeMore(){const m=$('moreMenu');if(m&&!m.hidden){m.hidden=true;$('moreBtn')?.setAttribute('aria-expanded','false');}}
$('moreBtn')?.addEventListener('click',e=>{e.stopPropagation();const m=$('moreMenu');if(!m)return;const open=m.hidden;m.hidden=!open;$('moreBtn').setAttribute('aria-expanded',String(open));});
document.addEventListener('click',e=>{const m=$('moreMenu');if(m&&!m.hidden&&!m.contains(e.target)&&e.target!==$('moreBtn'))closeMore();});
$('relayBtn')?.addEventListener('click',closeMore);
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
 if(e.ctrlKey||e.altKey||e.metaKey||$('collection').open||$('workshop')?.open||!machine||($('curtain')&&!$('curtain').classList.contains('open')))return;
 if(['INPUT','TEXTAREA'].includes(e.target?.tagName))return;
 if(e.code==='Space'&&['BUTTON','A','INPUT'].includes(e.target?.tagName))return;
 const d=mapping[e.code];if(d){e.preventDefault();unlockAudio();if(!e.repeat)machine.nudge(d,.08);machine.moving.add(d);document.querySelector('[data-move="'+d+'"]')?.classList.add('pressed');return;}
 if(e.code==='Space'){e.preventDefault();if(!e.repeat){flashBtn($('grab'));drop();}}
 if(['KeyQ','KeyE'].includes(e.code)&&!e.repeat){unlockAudio();const left=e.code==='KeyQ';flashBtn($(left?'rotateLeft':'rotateRight'));machine.rotate(left?-1:1)}
});
window.addEventListener('keyup',e=>{const d=mapping[e.code];if(d){machine?.moving.delete(d);document.querySelector('[data-move="'+d+'"]')?.classList.remove('pressed');}});
window.addEventListener('blur',()=>{machine?.moving.clear();q('.pressed').forEach(el=>el.classList.remove('pressed'));});
$('album').addEventListener('click',()=>{machine?.moving.clear();collectionMode='dex';drawCollection();$('collection').showModal()});
$('deskDexBtn')?.addEventListener('click',()=>{machine?.moving.clear();collectionMode='dex';drawCollection();$('collection').showModal()});
$('deskWorkshop')?.addEventListener('click',()=>$('workshopBtn')?.click());
$('deskMachines')?.addEventListener('click',()=>$('machinePickBtn')?.click());
$('deskRelay')?.addEventListener('click',shareRelay);
$('machinePickBtn')?.addEventListener('click',()=>{if(run||relayRun)return;machine?.moving.clear();showTheme();$('machinePicker')?.showModal();});
$('machinePicker')?.addEventListener('click',e=>{if(e.target===$('machinePicker'))$('machinePicker').close();});
$('prevMachine')?.addEventListener('click',()=>switchMachine((current-1+themes.length)%themes.length));
$('nextMachine')?.addEventListener('click',()=>switchMachine((current+1)%themes.length));
$('owned').addEventListener('click',()=>{collectionMode='owned';drawCollection()});
$('dex').addEventListener('click',()=>{collectionMode='dex';drawCollection()});
$('collection').addEventListener('click',e=>{if(e.target===$('collection'))$('collection').close();});
// AI Plush Creator Workshop (UGC)
$('workshopBtn')?.addEventListener('click',()=>{closeMore();if(run||relayRun)return;machine?.moving.clear();opConfig=loadConfig();$('workshop').showModal()});
$('workshop')?.addEventListener('click',e=>{if(e.target===$('workshop'))$('workshop').close();});
document.querySelectorAll('[data-prompt]').forEach(b=>b.addEventListener('click',()=>{$('ugcInput').value=b.dataset.prompt;$('ugcGen').click();}));
$('ugcGen')?.addEventListener('click',async()=>{
 const prompt=$('ugcInput').value.trim();if(!prompt)return;
 const btn=$('ugcGen');btn.disabled=true;btn.textContent=['生成中…','Generating…','生成中…','생성 중…'][data.lang];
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
 }finally{btn.disabled=false;btn.textContent=t('ugcGen');}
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
