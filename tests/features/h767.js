// Address boxes everywhere (made-up details): the estimate's address is House number or name / Street / Second line /
// Town / County / Postcode, saved as lines as before, and filled in from a client; business details too. Maps: an
// address with no postcode in it finds the client's postcode (James, Dec 2026).
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra='';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({sdEdit,gmapQ,openPlace});function render() {');
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{await window.__S.db.doc('todos/ca767').set({kind:'client',name:'Lee Boxes',address:'14 Mill Lane, Exmouth',postcode:'EX8 4ZZ',stage:'visit',created:Date.now()});});
 await p.waitForTimeout(500);
 /* an estimate: boxes, not one big box */
 await p.evaluate(()=>window.__T().sdEdit({type:'estimate'}));await p.waitForTimeout(800);
 const box='.ap-full:has(#sd-addr)';
 ok(await p.isVisible(box+' [data-ap=no]')&&await p.isVisible(box+' [data-ap=street]')&&await p.isVisible(box+' [data-ap=town]')&&await p.isVisible(box+' [data-ap=pc]'),'the estimate address has a box for each part');
 ok(!(await p.$('textarea#sd-addr')),'…and not the old one big box');
 await p.fill(box+' [data-ap=no]','Rose Cottage');await p.fill(box+' [data-ap=street]','Church Road');await p.fill(box+' [data-ap=town]','Lympstone');await p.fill(box+' [data-ap=pc]','ex8 9zz');
 ok(await p.inputValue('#sd-addr')==='Rose Cottage\nChurch Road\nLympstone\nEX8 9ZZ','…which the estimate keeps as lines, postcode in capitals');
 await p.locator(box).scrollIntoViewIfNeeded();await p.screenshot({path:'h767-est.png'});
 /* picking a client fills the boxes */
 await p.selectOption('#sd-cl','ca767');await p.waitForTimeout(300);
 const got=await p.evaluate(()=>[...document.querySelectorAll('.ap-full:has(#sd-addr) .ap-in')].map(i=>i.dataset.ap+'='+i.value).join('|'));
 ok(/no=14\|street=Mill Lane\|line2=\|town=Exmouth\|county=\|pc=EX8 4ZZ/.test(got),'picking the client fills the boxes ('+got+')');
 await p.click('#f-cancel').catch(()=>{});await p.waitForTimeout(400);
 /* maps: no postcode in the address, the client's is used */
 const u=await p.evaluate(()=>window.__T().gmapQ('14 Mill Lane, Exmouth'));
 ok(/EX8%204ZZ/.test(u),'maps get the postcode from the postcode box ('+u.slice(-40)+')');
 const u2=await p.evaluate(()=>window.__T().gmapQ('99 Nowhere Street'));
 ok(!/EX8/.test(u2),'…and leave an address nobody has alone');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h767: '+bad+' FAILED':'h767: all passed');
 await b.close();process.exit(bad?1:0)})();
