// One place for the self-employed (James, 22 Dec 2026: "in people i have self employed trades and self employed in
// employees. I only need one"). A CIS trade on the app is on Self-employed trades and not in People's employees, even
// when he was once set as an employee; his whole card opens from there and goes back; People has no second list.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:820,height:1100}});ctx.setDefaultTimeout(8000);await ctx.route(/^https?:\/\//,r=>r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 const go=async t=>{await p.evaluate(t=>{const S=window.__S;S.otab=t;S.f.prole=undefined;window.render()},t);await p.waitForTimeout(500);};
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{await window.__S.db.doc('sheets/emp1').update({role:'employee',details:{fullName:'Sam Test',empType:'cis',utr:'1234567890'}})});await p.waitForTimeout(400);
 await go('people');ok(await p.locator('details[data-id="__pemp1"]').count()===0,'a self-employed trade is not with the employees');
 const seg=await p.innerText('#pp-rf');ok(!/Subcontractors|Other companies/.test(seg)&&/Employees/.test(seg),'no second list of self-employed in People');
 await go('selfemp');ok(await p.locator('.cmp-person[data-k="app:emp1"]').count()===1,'he is on Self-employed trades, once');
 await p.click('.cmp-person[data-k="app:emp1"]');await p.waitForTimeout(300);await p.click('.cmp-card');await p.waitForTimeout(500);
 ok(await p.locator('details.card[data-id^="__p"]').count()===1&&await p.isVisible('.lv-go')&&await p.isVisible('.pp-day'),'Everything about them opens his whole card, and only his');
 await p.click('#pp-back');await p.waitForTimeout(400);ok(await p.locator('.cmp-person[data-k="app:emp1"]').count()===1,'and back');
 await go('people');ok(await p.locator('#pp-rf').count()===1,'People is the employees again');
 await p.evaluate(async()=>{await window.__S.db.doc('sheets/emp1').update({details:{fullName:'Sam Test',empType:'employed'}})});await p.waitForTimeout(400);
 await go('people');ok(await p.locator('details[data-id="__pemp1"]').count()===1,'set as employed, he is in People');
 await go('selfemp');ok(await p.locator('.cmp-person[data-k="app:emp1"]').count()===0,'and not on Self-employed trades');
 }catch(e){console.log('❌ '+e.message.split('\n').slice(0,3).join(' '));bad++;}
 await b.close();console.log(bad?'FAILED '+bad:'ALL OK');process.exit(bad?1:0);})();
