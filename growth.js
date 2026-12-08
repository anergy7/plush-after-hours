// Shareable images, toasts and small celebration helpers. No network, no tracking.
import {rarity} from './catalog.js';
import {RARITY_I18N} from './i18n.js';

const img=src=>new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=src});
const FONT='-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';

function backdrop(x,W,H,theme){
 const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,theme[6]);g.addColorStop(.55,'#1c1830');g.addColorStop(1,'#121120');
 x.fillStyle=g;x.fillRect(0,0,W,H);
 const glow=x.createRadialGradient(W/2,H*.42,20,W/2,H*.42,W*.62);glow.addColorStop(0,theme[4]+'55');glow.addColorStop(1,theme[4]+'00');
 x.fillStyle=glow;x.fillRect(0,0,W,H);
 let s=7;const r=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
 for(let i=0;i<90;i++){x.fillStyle='rgba(255,240,210,'+(.15+r()*.5).toFixed(2)+')';x.beginPath();x.arc(r()*W,r()*H,r()*2.2+.4,0,7);x.fill()}
 x.strokeStyle=theme[4]+'aa';x.lineWidth=3;x.beginPath();x.roundRect(36,36,W-72,H-72,40);x.stroke();
}
function starburst(x,cx,cy,r,color){
 x.save();x.translate(cx,cy);x.fillStyle=color;
 for(let i=0;i<14;i++){x.rotate(Math.PI/7);x.beginPath();x.moveTo(0,-r*.35);x.lineTo(r*.07,-r);x.lineTo(-r*.07,-r);x.closePath();x.fill()}
 x.restore();
}
const blob=c=>new Promise(res=>c.toBlob(res,'image/png'));

// A single-catch polaroid: designed to look good in a chat thread or story.
export async function catchCard({d,theme,lang,shiny,owned,total,host}){
 const W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 backdrop(x,W,H,theme);
 x.textAlign='center';x.fillStyle='#f7c9bc';x.font='700 26px '+FONT;
 x.fillText('✦  C L A W   T O G E T H E R  ✦',W/2,118);
 x.fillStyle='#d8cde6';x.font='600 30px '+FONT;
 x.fillText((lang?'MACHINE ':'机台 ')+theme[0]+' · '+theme[lang?2:1],W/2,170);
 // Polaroid frame.
 x.save();x.translate(W/2,640);x.rotate(-.035);
 x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=50;x.shadowOffsetY=18;
 x.fillStyle='#fbf6ee';x.beginPath();x.roundRect(-330,-370,660,800,22);x.fill();x.shadowColor='transparent';
 const inner=x.createLinearGradient(0,-330,0,250);inner.addColorStop(0,theme[5]);inner.addColorStop(1,theme[6]);
 x.fillStyle=inner;x.beginPath();x.roundRect(-290,-330,580,580,12);x.fill();
 starburst(x,0,-40,300,shiny?'rgba(255,214,110,.32)':'rgba(255,255,255,.10)');
 const pic=await img(d.image);if(pic){x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=30;x.drawImage(pic,-250,-300,500,500);x.shadowColor='transparent'}
 x.fillStyle='#3a2b44';x.font='800 64px '+FONT;x.fillText(lang?d.en:d.zh,0,340);
 const [rz,re,rc]=rarity[d.level];
 const rLabel=lang>=2?RARITY_I18N[lang][d.level]:(lang?re:rz);
 x.fillStyle=rc;x.beginPath();x.roundRect(-110,370,220,44,22);x.fill();
 x.fillStyle='#2b1f33';x.font='700 24px '+FONT;x.fillText(rLabel+(shiny?[' · 闪光',' · SHINY',' · シャイニー',' · 샤이니'][lang]:''),0,400);
 x.restore();
 if(shiny){x.fillStyle='#ffd36b';x.font='900 40px '+FONT;x.save();x.translate(W-210,300);x.rotate(.22);x.fillText(['✦ 闪光款 ✦','✦ SHINY ✦','✦ シャイニー ✦','✦ 샤이니 ✦'][lang],0,0);x.restore()}
 x.fillStyle='#fff3ee';x.font='800 50px '+FONT;
 x.fillText(['我抓到啦！','Caught one!','ゲットしたよ！','뽑았다!'][lang],W/2,1150);
 x.fillStyle='#cfc3dc';x.font='500 30px '+FONT;
 x.fillText((['收藏进度 ','Collection ','コレクション ','컬렉션 '][lang])+owned+' / '+total,W/2,1202);
 x.fillStyle='#9e93b2';x.font='500 24px '+FONT;x.fillText((['一起抓娃娃','Claw Together','いっしょにクレーン','같이 뽑자'][lang])+(host?' · '+host:''),W/2,1262);
 return blob(c);
}

// Group photo of a completed six-resident theme set.
export async function groupPhoto({theme,list,lang,host}){
 const W=1080,H=1080,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 backdrop(x,W,H,theme);
 x.textAlign='center';x.fillStyle='#f7c9bc';x.font='700 26px '+FONT;x.fillText(lang?'✦ FULL SET ✦':'✦ 全员到齐 ✦',W/2,120);
 x.fillStyle='#fff3ee';x.font='800 64px '+FONT;x.fillText(theme[lang?2:1],W/2,200);
 const pics=await Promise.all(list.map(d=>img(d.image)));
 // Two staggered rows read as a group photo instead of a grid.
 const spots=list.length>6?[[170,450],[400,420],[640,420],[880,450],[190,740],[420,770],[660,770],[890,740]]:[[230,470],[540,440],[850,470],[300,760],[540,790],[780,760]];
 const sz=list.length>6?250:300;
 pics.forEach((p,i)=>{if(!p)return;const [cx,cy]=spots[i];
  x.fillStyle='rgba(0,0,0,.28)';x.beginPath();x.ellipse(cx,cy+sz*.43,sz*.4,20,0,0,7);x.fill();
  x.drawImage(p,cx-sz/2,cy-sz/2,sz,sz)});
 x.fillStyle='#cfc3dc';x.font='500 '+(list.length>6?22:28)+'px '+FONT;x.fillText(list.map(d=>lang?d.en:d.zh).join(' · '),W/2,990);
 x.fillStyle='#9e93b2';x.font='500 22px '+FONT;x.fillText((lang?'Claw Together':'一起抓娃娃')+(host?' · '+host:''),W/2,1030);
 return blob(c);
}

// Prefer the native share sheet with the image; fall back to a download link.
export async function shareImage(b,{filename,title,text}){
 if(!b)return 'fail';
 const file=new File([b],filename,{type:'image/png'});
 try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title,text});return 'shared'}}
 catch(e){if(e?.name==='AbortError')return 'cancel'}
 const url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),4000);return 'saved';
}

export function toast(host,text,kind=''){
 if(!host)return;
 const el=document.createElement('div');el.className='toast '+kind;el.textContent=text;host.append(el);
 setTimeout(()=>el.classList.add('out'),2300);setTimeout(()=>el.remove(),2800);
}
