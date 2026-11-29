// Colours and samples in New enquiry (made-up client): Clients › 📝 New enquiry › someone new – under What they want done,
// 🎨 RAL colours, 🪵 Woods and 🟦 Glass samples. Picking RAL 7016 adds "Colour: RAL 7016 Anthracite grey"; a wood's
// ➕ Use this adds "Wood: European oak"; the glass samples open to look at. They are saved with the enquiry.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
const OUT='C:/Users/User/AppData/Local/Temp/claude/0ed65cd00fdfb1af/00cdeb7f-6da0-486e-8003-08318ed39e60/scratchpad/';
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000},deviceScaleFactor:1.5});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='clients';window.__S.f.clv='book';window.render()});await p.waitForTimeout(500);
 if(!(await p.isVisible('#cl-enq'))){await p.click('.cl-tab[data-v=book]').catch(()=>{});await p.waitForTimeout(400);}
 await p.click('#cl-enq');await p.waitForTimeout(400);
 await p.click('#ne-new');await p.waitForTimeout(600);
 ok(await p.isVisible('#cf-ral')&&await p.isVisible('#cf-wood')&&await p.isVisible('#cf-glass'),'New enquiry has 🎨 RAL colours, 🪵 Woods and 🟦 Glass samples');
 await p.fill('#cf-desc','Composite front door');
 await p.click('#cf-ral');await p.waitForTimeout(400);
 await p.click('.glc-sw[data-c="7016"]');await p.waitForTimeout(300);
 let d=await p.inputValue('#cf-desc');
 ok(/Composite front door\nColour: RAL 7016 Anthracite grey/.test(d),'RAL 7016 is added to What they want done ('+JSON.stringify(d)+')');
 await p.click('#cf-wood');await p.waitForTimeout(400);
 await p.click('.wds-sw[data-n="European oak"]');await p.waitForTimeout(300);
 ok(await p.isVisible('.wds-use'),'a wood has ➕ Use this');
 await p.click('.wds-use');await p.waitForTimeout(300);
 d=await p.inputValue('#cf-desc');
 ok(/\nWood: European oak$/.test(d),'European oak is added too');
 await p.click('#cf-glass');await p.waitForTimeout(400);
 ok(await p.isVisible('.glc-mask'),'the glass samples open to look at');
 await p.keyboard.press('Escape');await p.waitForTimeout(300);
 await p.locator('#cf-ral').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'enq-colours.png'});
 await p.fill('#cf-main .cfm-f','Robin');await p.fill('#cf-main .cfm-l','Coltest');await p.fill('#cf-phone','07700 900456');
 await p.click('#f-save');await p.waitForTimeout(1200);
 const rec=Object.values(await p.evaluate(()=>window.__st)).find(v=>v&&v.kind==='client'&&v.name==='Robin Coltest');
 ok(rec&&/RAL 7016/.test(rec.desc)&&/Wood: European oak/.test(rec.desc),'saved with the enquiry');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h713: '+bad+' FAILED':'h713: all passed');
 await b.close();process.exit(bad?1:0)})();
