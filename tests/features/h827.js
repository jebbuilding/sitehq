// Another job from 📝 New enquiry (made-up clients): picking someone who already has a job on opens ＋ Another job for
// them (their first job is left alone – work, stage and estimate) and the new job is saved with its own stage; someone
// whose last job is done gets a fresh enquiry on their record as before.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({sdEdit});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{await window.__S.db.doc('todos/cj827').set({kind:'client',name:'Gail Hooper',phone:'07700 900827',address:'5 Exeter Road, Exmouth',postcode:'EX8 1ZZ',stage:'won',work:'Kitchen',desc:'New kitchen',quote:'18000',created:Date.now()});await window.__S.db.doc('todos/cd827').set({kind:'client',name:'Dan Old',phone:'07700 900828',stage:'done',work:'Porch',created:Date.now()});});
 await p.waitForTimeout(600);
 await p.evaluate(()=>{const S=window.__S;S.otab='clients';S.f.clf='all';window.render()});await p.waitForTimeout(400);
 await p.click('#cl-enq');await p.waitForTimeout(400);await p.fill('#ne-q','Gail');await p.waitForTimeout(300);
 await p.click('.ne-pick[data-id=cj827]');await p.waitForTimeout(800);
 ok(await p.isVisible('#mj-work')&&/Another job for Gail Hooper/.test(await p.innerText('#sheettitle')),'Gail has a kitchen on – New enquiry opens Another job for her');
 await p.fill('#mj-work','Garden wall');await p.fill('#mj-desc','Rebuild the front wall');await p.selectOption('#mj-stage','enquiry');
 await p.screenshot({path:'h827-another.png'});
 await p.click('#f-save');await p.waitForTimeout(1200);
 const g=await p.evaluate(()=>window.__st['todos/cj827']);
 ok(g.work==='Kitchen'&&g.stage==='won'&&g.quote==='18000','her kitchen job is left as it was');
 await p.screenshot({path:'h827-saved.png'});ok((g.moreJobs||[]).length===1&&g.moreJobs[0].work==='Garden wall'&&g.moreJobs[0].stage==='enquiry','the garden wall is a second job, at its own stage');
 await p.evaluate(()=>{const S=window.__S;S.otab='clients';window.render()});await p.waitForTimeout(400);
 await p.keyboard.press('Escape');await p.waitForTimeout(300);await p.keyboard.press('Escape');await p.waitForTimeout(300);await p.click('#cl-enq');await p.waitForTimeout(400);await p.fill('#ne-q','Dan');await p.waitForTimeout(300);
 await p.click('.ne-pick[data-id=cd827]');await p.waitForTimeout(800);
 ok(await p.isVisible('#cf-desc')&&!(await p.isVisible('#mj-work')),'Dan\'s last job is done – a fresh enquiry on his record, as before');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?`h827: ${bad} failed`:'h827: all passed');await b.close();process.exit(bad?1:0);
})();
