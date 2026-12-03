// New enquiry (made-up client): 🗒️ Job notes, 🏠 Room by room and 📋 Site checklist opened from the enquiry go back into
// the enquiry when closed – the phone's Back, Cancel or Save – not out to the client list (James, Dec 2026).
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('upload:async(b)=>(window.__last=b,{id:"up"+(c++),','upload:async(b)=>(window.__last=b,window.__blobs["up"+c]=b,{id:"up"+(c++),');
const extra='';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;').replace('function render() {','window.render=render;window.__T=()=>({viewClient,openClientForm});function render() {');
const JSPDF=fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8');
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().includes('jspdf')?r.fulfill({status:200,contentType:'application/javascript',body:JSPDF}):r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const S=window.__S;const co=Object.assign({},(S.settings||{}).company||{},{mobile:'07700 900001',phone:'01395 000000',email:'office@example.com',website:'www.example.com',address:'1 Test Yard, Exmouth',postcode:'EX8 1AA'});await S.db.doc('settings/app').update({company:co});});await p.waitForTimeout(500);

 const st=()=>p.evaluate(()=>window.__st);
 const cli=async n=>{const e=Object.entries(await st()).find(([k,v])=>v&&v.kind==='client'&&v.name===n);return e?Object.assign({id:e[0].split('/')[1]},e[1]):null};

 const inEnq=async()=>{await p.waitForTimeout(900);return p.evaluate(()=>{const sh=document.getElementById('sheet');return !!(sh&&!sh.hidden&&document.getElementById('cf-main')&&document.getElementById('cf-jbn'))})};
 await p.evaluate(()=>{window.__S.otab='clients';window.__S.f.clv='book';window.render()});await p.waitForTimeout(500);
 if(!(await p.isVisible('#cl-enq'))){await p.click('.cl-tab[data-v=book]').catch(()=>{});await p.waitForTimeout(400);}
 await p.click('#cl-enq');await p.waitForTimeout(400);await p.click('#ne-new');await p.waitForTimeout(600);
 await p.fill('#cf-main .cfm-f','Robin');await p.fill('#cf-main .cfm-l','Backtest');await p.fill('#cf-phone','07700 900763');
 /* 🗒️ Job notes, then the phone's Back */
 await p.locator('#cf-jbn').scrollIntoViewIfNeeded();await p.click('#cf-jbn');await p.waitForTimeout(2500);
 ok(await p.isVisible('#jbn-text'),'🗒️ Job notes opens from the enquiry');
 await p.fill('#jbn-text','Test: back button notes');await p.waitForTimeout(300);
 await p.goBack();
 ok(await inEnq(),'Back from Job notes goes back into the enquiry, not out to the list');
 ok(/Test: back button notes/.test(JSON.stringify(Object.values(await p.evaluate(()=>window.__st)).filter(v=>v&&v.name==='Robin Backtest'))),'…and the notes were saved');
 ok(await p.inputValue('#cf-phone')==='07700 900763','the enquiry still has its details');
 /* 🏠 Room by room, then Cancel */
 await p.locator('#cf-rms').scrollIntoViewIfNeeded();await p.click('#cf-rms');await p.waitForTimeout(2000);
 ok(await p.isVisible('.rms-quick'),'🏠 Room by room opens from the enquiry');
 await p.goBack();
 ok(await inEnq(),'Back from Room by room goes back into the enquiry');
 /* 📋 Site checklist, then Save */
 await p.locator('#cf-schk').scrollIntoViewIfNeeded();await p.click('#cf-schk');await p.waitForTimeout(2000);
 ok(await p.isVisible('.schk-grp'),'📋 Site checklist opens from the enquiry');
 await p.click('.schk-it[data-k=park] button[data-v="Yes"]');await p.click('#f-save');
 ok(await inEnq(),'Saving the checklist goes back into the enquiry');
 await p.screenshot({path:'h763-back.png'});
 /* and Back from the enquiry itself leaves it */
 await p.goBack();await p.waitForTimeout(800);
 ok(await p.evaluate(()=>document.getElementById('sheet').hidden),'Back from the enquiry closes it');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h763: '+bad+' FAILED':'h763: all passed');
 await b.close();process.exit(bad?1:0)})();
