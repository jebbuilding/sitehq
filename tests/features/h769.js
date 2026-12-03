// New enquiry (made-up client): 📖 Brochures & suppliers and 🏪 Merchants open over the enquiry without losing what's
// typed; ➕ adds a supplier to What they want done; an enquiry closed without saving is kept and offered next time;
// saving clears it (James, Dec 2026).
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra='';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{await window.__S.db.doc('todos/m769').set({kind:'supplier',name:'Test Timber Merchants',branch:'Exmouth',phone:'01395 000769'})}).catch(()=>{});
 const newEnq=async()=>{await p.evaluate(()=>{window.__S.otab='clients';window.__S.f.clv='book';window.render()});await p.waitForTimeout(500);
   if(!(await p.isVisible('#cl-enq'))){await p.click('.cl-tab[data-v=book]').catch(()=>{});await p.waitForTimeout(400);}
   await p.click('#cl-enq');await p.waitForTimeout(400);await p.click('#ne-new');await p.waitForTimeout(700);};
 await newEnq();
 await p.fill('#cf-main .cfm-f','Robin');await p.fill('#cf-main .cfm-l','Draftson');await p.fill('#cf-phone','07700 900769');
 await p.fill('#cf-desc','New porch');
 /* 📖 Brochures & suppliers over the enquiry */
 await p.locator('#cf-bro').scrollIntoViewIfNeeded();await p.click('#cf-bro');await p.waitForTimeout(500);
 ok(await p.isVisible('.edr-box')&&await p.locator('.edr-it').count()>0,'📖 Brochures & suppliers opens over the enquiry, listing the suppliers');
 await p.screenshot({path:'h769-bro.png'});
 await p.evaluate(()=>{document.querySelector('.edr-it').open=true});await p.waitForTimeout(200);
 await p.locator('.edr-it').first().locator('.edr-add').click();await p.waitForTimeout(300);
 ok(/New porch\nSupplier: /.test(await p.inputValue('#cf-desc')),'➕ adds the supplier to What they want done');
 ok(await p.inputValue('#cf-main .cfm-f')==='Robin'&&await p.inputValue('#cf-phone')==='07700 900769','…and everything typed is still there');
 /* 🏪 Merchants, then Close */
 await p.click('#cf-mer');await p.waitForTimeout(400);
 ok(await p.isVisible('.edr-box')&&/Test Timber Merchants/.test(await p.innerText('.edr-box')),'🏪 Merchants opens over it too');
 await p.click('#edr-x');await p.waitForTimeout(300);
 ok(!(await p.isVisible('.edr-box'))&&await p.isVisible('#cf-main')&&await p.inputValue('#cf-main .cfm-l')==='Draftson','✕ Close goes back to the enquiry as it was');
 /* closed without saving: kept */
 await p.waitForTimeout(900);
 await p.click('#f-cancel');await p.waitForTimeout(600);
 const dr=await p.evaluate(()=>JSON.parse(localStorage.getItem('jeb.enqDraft')||'null'));
 ok(dr&&dr.name==='Robin Draftson','closing without saving keeps the enquiry as a draft');
 await newEnq();
 ok(await p.isVisible('#edr-offer')&&/Robin Draftson/.test(await p.innerText('#edr-offer')),'the next New enquiry offers to carry on with it');
 await p.screenshot({path:'h769-offer.png'});
 await p.click('#edr-go');await p.waitForTimeout(500);
 ok(await p.inputValue('#cf-main .cfm-f')==='Robin'&&await p.inputValue('#cf-phone')==='07700 900769'&&/Supplier: /.test(await p.inputValue('#cf-desc')),'↩ Carry on puts it all back');
 await p.click('#f-save');await p.waitForTimeout(1200);
 ok(await p.evaluate(()=>Object.values(window.__st).some(v=>v&&v.kind==='client'&&v.name==='Robin Draftson')),'saving it adds the client');
 ok(await p.evaluate(()=>!JSON.parse(localStorage.getItem('jeb.enqDraft')||'null')),'…and the draft is cleared');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h769: '+bad+' FAILED':'h769: all passed');
 await b.close();process.exit(bad?1:0)})();
