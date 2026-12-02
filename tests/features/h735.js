// Building control checklist (made-up job) – James (Dec 2026): "Building control and paperwork tracker for each job …
// foundations, DPC, drainage, insulation, completion, and any party wall notices. When a stage is due for inspection,
// SiteHQ reminds you, and a photo or certificate ticks it off." 4 Rolle Road gets a typical extension programme
// starting today; its 🏛️ Building control tile lists the stages with due dates from the programme; Party wall applies
// adds three steps; Foundations is booked; a photo on DPC ticks it (and is kept as a passed report); Not needed; and
// Today lists what's due to book.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
src=src.replace('upload:async(b)=>(window.__last=b,','upload:async(b)=>{const id="up"+Math.random().toString(36).slice(2);window.__blobs[id]=b;return {id,url:"",sizeBytes:b.size,contentType:b.type}},_x:async(b)=>(window.__last=b,');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const SITE='4 Rolle Road, Exmouth';
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 const job=async t=>{await p.evaluate(s=>{const o=document.getElementById('ohq');if(o)o.hidden=true;const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},SITE);await p.waitForTimeout(600);await p.evaluate(t=>document.querySelector(`.pjtile[data-t=${t}]`).click(),t);await p.waitForTimeout(600)};
 await job('programme');
 await p.dispatchEvent('.pg-new[data-t=extension]','click');await p.waitForTimeout(1500);
 await job('bc');
 ok(await p.locator('.bcq .bcq-row').count()===10,'the Building control tile has the checklist (10 stages)');
 const txt=await p.innerText('.bcq');
 ok(/Foundations – dug[\s\S]*Due .*\(Dig and pour foundations\)/.test(txt)&&/Completion inspection[\s\S]*\(the end of the job\)/.test(txt),'due dates come from the programme (foundations, completion)');
 await p.screenshot({path:'h735-list.png'});
 await p.click('#bcq-pw');await p.waitForTimeout(800);
 ok(await p.locator('.bcq .bcq-row').count()===13&&/Party wall notices served/.test(await p.innerText('.bcq')),'Party wall applies adds the three party wall steps');
 /* booked */
 await p.click('.bcq-row[data-k=found] .bcq-st[data-v=booked]');await p.waitForTimeout(400);
 await p.click('#f-save');await p.waitForTimeout(800);
 ok(/📅 Booked for/.test(await p.innerText('.bcq-row[data-k=found]')),'Foundations booked for a day');
 /* a photo ticks DPC off, and is kept as a passed report */
 await p.setInputFiles('.bcq-row[data-k=dpc] .bcq-file','fixtures/test.jpg');await p.waitForTimeout(2000);
 const rep=await p.evaluate(s=>(window.__S.bcReports||[]).filter(r=>r.site===s&&r.stage==='Damp proof course'&&r.result==='pass').length,SITE);
 ok(/✓ Damp proof course/.test(await p.innerText('.bcq-row[data-k=dpc]'))&&rep===1,'a photo on DPC ticks it off, and it is in the reports as passed');
 /* not needed */
 await p.click('.bcq-row[data-k=slab] .bcq-st[data-v=na]');await p.waitForTimeout(800);
 ok(/Not needed on this job/.test(await p.innerText('.bcq-row[data-k=slab]')),'Not needed');
 await p.waitForTimeout(500);
 const rec=await p.evaluate(()=>Object.entries(window.__st).filter(([k])=>/^todos\/bcl-/.test(k)).map(([,v])=>v)[0]);
 ok(rec&&rec.kind==='bccheck'&&rec.pw===true&&rec.items.found.st==='booked'&&rec.items.slab.st==='na','saved (todos/bcl-…, kind bccheck)');
 await p.locator('.bcq').screenshot({path:'h735-ticked.png'});
 /* Today */
 await p.evaluate(()=>{const S=window.__S;S.otab='today';window.render()});await p.waitForTimeout(800);
 const today=await p.locator('.bcq-today').count()?await p.innerText('.bcq-today'):'';
 ok(/Building control and paperwork/.test(today)&&/Commencement/.test(today)&&!/Foundations/.test(today),'Today lists what to book (commencement), not what is already booked ('+today.replace(/\n/g,' | ').slice(0,160)+')');
 await p.locator('.bcq-today').screenshot({path:'h735-today.png'});
 await p.click('.bcq-today .bcq-go');await p.waitForTimeout(800);
 ok(await p.locator('.bcq').count()===1,'tapping it opens the job\'s Building control tile');
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(400);
 const over=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 ok(over<=1,'fits a phone ('+over+'px)');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h735: '+bad+' FAILED':'h735: all passed');
 await b.close();process.exit(bad?1:0)})();
