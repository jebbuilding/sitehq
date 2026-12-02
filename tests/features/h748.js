// Deleting jobs in the Job Pack Estimator (made-up jobs) – James (Dec 2026): "i need to be able to delete estimates or
// any in the estimator". Each job on the estimator's home page has 🗑 Delete (tap twice); a deleted job goes to
// 🗑 Deleted jobs, kept for 30 days, where ↩ Put it back brings it back as it was, or Delete for good (tap twice)
// removes it. Deleting the job that's open moves on to another; deleting the last one leaves a blank job.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1180,height:900}});ctx.setDefaultTimeout(10000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='estim';window.render()});await p.waitForTimeout(500);
 await p.click('#ejp-go');await p.waitForTimeout(2500);
 const fr=p.frames().find(f=>f!==p.mainFrame());
 fr.on&&0;
 await fr.evaluate(()=>{const a=blankJob();a.title='Test job A';a.client='Test Client A';const b2=blankJob();b2.title='Test job B';S.jobs=[a,b2];S.cur=a.id;save();setTab('home')});
 await p.waitForTimeout(500);
 const titles=async()=>fr.$$eval('.jobcard .jc-title',x=>x.map(e=>e.textContent));
 ok((await titles()).join('|')==='Test job A|Test job B'&&(await fr.locator('[data-del-job]').count())===2,'each job on the home page has 🗑 Delete');
 const del=fr.locator('.jobwrap').filter({hasText:'Test job A'}).locator('[data-del-job]');
 await del.click();await p.waitForTimeout(200);
 ok((await titles()).length===2&&/Tap again/.test(await del.innerText()),'one tap asks again (nothing deleted yet)');
 await del.click();await p.waitForTimeout(600);
 ok((await titles()).join('|')==='Test job B','the second tap deletes it');
 ok(await fr.evaluate(()=>S.cur===S.jobs[0].id),'…the open job moves on to one that\'s left');
 ok(/Deleted jobs \(1\)/.test(await fr.innerText('#binOpen')),'🗑 Deleted jobs (1) shows');
 await fr.click('#binOpen');await p.waitForTimeout(300);
 const bin=await fr.innerText('.binlist');
 ok(/Test job A/.test(bin)&&/Test Client A/.test(bin)&&/deleted \d/.test(bin),'it lists the deleted job, who for and when');
 await p.screenshot({path:'h748-deleted.png'});
 await fr.click('[data-bin-back="0"]');await p.waitForTimeout(500);
 ok((await titles()).includes('Test job A')&&!(await fr.locator('#binOpen').count()),'↩ Put it back brings it back');
 /* delete for good */
 const del2=fr.locator('.jobwrap').filter({hasText:'Test job B'}).locator('[data-del-job]');
 await del2.click();await del2.click();await p.waitForTimeout(500);
 await fr.click('#binOpen');await p.waitForTimeout(300);
 const gone=fr.locator('[data-bin-gone="0"]');await gone.click();await p.waitForTimeout(200);
 ok(/can't be put back/.test(await gone.innerText()),'Delete for good asks again');
 await gone.click();await p.waitForTimeout(500);
 ok(!(await fr.locator('#binOpen').count())&&(await titles()).join('|')==='Test job A','…then it\'s gone');
 ok(await fr.evaluate(()=>!(JSON.parse(localStorage.getItem('jpe.bin')||'[]')).length),'…from the device too');
 /* the last job */
 const del3=fr.locator('[data-del-job]').first();await del3.click();await del3.click();await p.waitForTimeout(600);
 ok(await fr.evaluate(()=>S.jobs.length===1&&S.jobs[0].title!=='Test job A'),'deleting the last job leaves a blank one');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h748: '+bad+' FAILED':'h748: all passed');
 await b.close();process.exit(bad?1:0)})();
