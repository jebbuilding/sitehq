// ＋ Add has everything (James, Dec 2026: "not all tabs are in what in + add"; made-up data): Setup › What's in + Add lists
// 📌 Sticky note, 👷 Book trades and every page inside the sections (Open a page); + Add has Sticky note, Book trades and
// 📘 Building regulations without ticking them; each opens the right thing.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:950}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 try{await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{window.__S.f.stab='setup';window.__S.otab='setup';window.render()});await p.waitForTimeout(400);
 ok(await p.locator('.qa-tick[value=sticky]').count()===1&&await p.locator('.qa-tick[value=book]').count()===1,'Setup › What\'s in + Add has 📌 Sticky note and 👷 Book trades');
 const subs=await p.$$eval('.qa-tick[value^="sub:"]',a=>a.map(x=>x.value));
 ok(subs.includes('sub:bregs')&&subs.includes('sub:scaf')&&subs.length>20,'…and Open a page lists the pages inside the sections ('+subs.length+')');
 await p.evaluate(()=>{window.__S.otab='today';window.render()});await p.waitForTimeout(400);
 await p.click('#nl-add');await p.waitForTimeout(300);
 const ks=await p.$$eval('.qa-b',a=>a.map(x=>x.dataset.k));
 ok(ks.includes('sticky')&&ks.includes('book')&&ks.includes('sub:bregs'),'+ Add has Sticky note, Book trades and Building regulations without ticking them');
 await p.screenshot({path:'h834-add.png'});
 await p.click('.qa-b[data-k=sticky]');await p.waitForTimeout(400);
 ok(await p.isVisible('#stk-t'),'📌 Sticky note opens a new note');
 await p.click('#f-cancel');await p.waitForTimeout(300);
 await p.click('#nl-add');await p.waitForTimeout(300);await p.click('.qa-b[data-k=book]');await p.waitForTimeout(400);
 ok(await p.locator('.bkt-site').count()>=1,'👷 Book trades asks which site');
 await p.click('.bkt-site');await p.waitForTimeout(500);
 ok(await p.isVisible('#bkt-who'),'…then the booking form for it');
 await p.click('#f-cancel');await p.waitForTimeout(300);
 await p.click('#nl-add');await p.waitForTimeout(300);await p.click('.qa-b[data-k="sub:bregs"]');await p.waitForTimeout(500);
 ok(await p.locator('.brg-card').count()>=19,'📘 Building regulations opens the page');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h834: ${bad} failed`:'h834: all passed');await b.close();process.exit(bad?1:0);
})();
