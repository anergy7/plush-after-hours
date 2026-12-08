// Optional smoke test. Start the local HTTP preview and provide Playwright + Chrome.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.PREVIEW_URL||'http://127.0.0.1:8080/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']});
 try{
 const ctx=await browser.newContext({permissions:['clipboard-read','clipboard-write']});
 const p=await ctx.newPage(), errors=[];
 ctx.on('page',pg=>pg.on('pageerror',e=>errors.push(String(e))));
 p.on('pageerror',e=>errors.push(String(e)));
 const key='plush-after-hours:v1';
 const old=JSON.stringify({coins:0,owned:{6:3},machine:1,sound:false,lang:0,plays:19});
 await p.goto(base);await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,old]);await p.reload();
 await p.click('#createQuest');await p.waitForSelector('#mission');
 await p.click('#copyQuest');const url=await p.evaluate(()=>navigator.clipboard.readText());assert.equal(url,p.url());
 const friend=await ctx.newPage();await friend.setViewportSize({width:390,height:844});await friend.goto(url);
 for(const id of ['themeName','goalName','balance'])assert.equal(await p.locator('#'+id).innerText(),await friend.locator('#'+id).innerText());
 assert.equal(await friend.locator('#balance').innerText(),'3');
 assert.equal(await friend.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await friend.click('#lang');await friend.click('#album');await friend.click('#dex');assert.equal(await friend.locator('#grid .card').count(),30);
 await friend.locator('#collection .close').click();await friend.click('#rotateRight');
 await friend.locator('[data-move=right]').click();
 // Aim away from the pile. Each press goes through the regular keyboard handler.
 for(let i=0;i<32;i++)await friend.keyboard.press('ArrowRight');
 for(let i=0;i<32;i++)await friend.keyboard.press('ArrowDown');
 for(let i=1;i<=3;i++){
 await friend.click('#grab');await friend.keyboard.press('Space');assert.equal(await friend.locator('#balance').innerText(),String(3-i));
 if(i<3)await friend.waitForSelector('#grab:enabled');
 }
 await friend.waitForSelector('#retry');assert.match(await friend.locator('#missionText').innerText(),/No claws left.*3\/3/);
 assert.ok(await friend.locator('#grab').isDisabled());
 await friend.click('#retry');await friend.waitForSelector('#grab:enabled');assert.equal(await friend.locator('#balance').innerText(),'3');
 await friend.click('#lobby');await friend.waitForSelector('#createQuest');assert.equal(await friend.locator('#balance').innerText(),'0');
 await friend.goto(base+'?challenge=2&m=0&s=0&t=0');await friend.waitForSelector('#invalid');await friend.click('#invalid a');assert.equal(await friend.evaluate(k=>localStorage.getItem(k),key),old);
 const winURL=new URL(url);const first=await p.evaluate(async()=>{const {layout}=await import('./challenge.js');return layout(1,42)[0][0]});
 winURL.searchParams.set('s','42');winURL.searchParams.set('t',first);
 await friend.goto(winURL.href);await friend.waitForSelector('#grab:enabled');await friend.waitForTimeout(900);await friend.click('#grab');
 await friend.waitForSelector('#retry',{timeout:12000});assert.match(await friend.locator('#missionText').innerText(),/挑战成功.*1\/3/);
 await friend.click('#copyQuest');assert.equal(await friend.evaluate(()=>navigator.clipboard.readText()),winURL.href);
 assert.equal(await friend.evaluate(k=>localStorage.getItem(k),key),old);
 await friend.click('#lobby');await friend.click('#refill');await friend.waitForTimeout(900);await friend.click('#grab');await friend.click('#result button');
 assert.equal(new URL(friend.url()).searchParams.get('s'),'0');assert.equal(new URL(friend.url()).searchParams.get('t'),'6');
 assert.deepEqual(errors,[]);
 console.log('PASS: two tabs, clipboard, 390px, language, album, movement, three misses, first-claw win, retry, invalid link and untouched v1 save.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
