// Run against the local preview with Chrome and Playwright available.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:390,height:600}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!m.location().url.endsWith('/favicon.ico'))errors.push(m.text())});
  const url=new URL(process.env.PREVIEW_URL||'http://127.0.0.1:8080');url.search='challenge=1&m=0&s=0&t=0';
  await p.goto(url.href);await p.waitForSelector('#grab:enabled');
  assert.equal(await p.locator('#machine').getAttribute('data-renderer'),'webgl');
  await p.click('#grab');await p.waitForSelector('#retry',{timeout:180000});assert.match(await p.locator('#missionText').innerText(),/挑战成功.*1\/3/);
  assert.equal(await p.evaluate(async()=>{
   const {stuffedToy}=await import('./plush.js'),{toys}=await import('./catalog.js');
   return toys.filter(d=>{const o=stuffedToy(d);return o.children.some(m=>m.isLineSegments)&&o.children.every(m=>m.geometry.attributes.position.array.every(Number.isFinite))}).length;
  }),30);assert.deepEqual(errors,[]);console.log('PASS: 30 finite plush models, WebGL first-claw win, no rendering errors.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
