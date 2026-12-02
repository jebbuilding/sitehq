// Wording, numbers, VAT & bank (made-up data) – James (Dec 2026): "have a line between each input and it doesn't have my
// signature from my details. in set for invoices dont show payment terms to input", "estimates and invoices are crossed
// they should be below each other". The sheet is in blocks – Logo and signature, VAT, 📐 Estimates, 🧾 Invoices, Email
// wording – one box to a line with a line under each; the estimate boxes are together under Estimates and the invoice
// ones under Invoices; Invoices has Payment terms; his signature from My details shows (and goes on the invoice).
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
src=src.replace('upload:async(b)=>(window.__last=b,','upload:async(b)=>{const id="up"+Math.random().toString(36).slice(2);window.__blobs[id]=b;return {id,url:"",sizeBytes:b.size,contentType:b.type}},_x:async(b)=>(window.__last=b,');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {')
 .replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;')
 .replace('function sdSettings() {','window.__ss=sdSettings;function sdSettings() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1000,height:1100}});ctx.setDefaultTimeout(10000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 /* his signature is on his own record (My details), not in the estimate settings */
 await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=300;c.height=90;const g=c.getContext('2d');g.font='italic 40px serif';g.fillText('J Test',20,60);const bl=await new Promise(r=>c.toBlob(r,'image/png'));window.__blobs.sig1=bl;const S=window.__S;S.myProfile=Object.assign({},S.myProfile,{sigId:'sig1'});window.__ss()});
 await p.waitForTimeout(800);
 ok(await p.locator('#ss-sig img').count()===1&&/From My details/.test(await p.innerText('.sd-imgrow')),'his signature from My details shows');
 const order=await p.evaluate(()=>[...document.querySelectorAll('.ss-form .ss-h, .ss-form label[for]')].map(e=>e.classList.contains('ss-h')?'#'+e.textContent:e.getAttribute('for')).join(' '));
 const iE=order.indexOf('Estimates'),iI=order.indexOf('Invoices');
 const at=k=>order.indexOf(' '+k+' ');
 ok(iE>0&&iI>iE&&at('ss-ne')>iE&&at('ss-vd')>iE&&at('ss-ne')<iI&&at('ss-vd')<iI&&at('ss-ni')>iI&&at('ss-pd')>iI,'estimate boxes together under Estimates, invoice boxes under Invoices, one below the other');
 ok(await p.locator('.ss-form .grid2').count()===0,'one box to a line (none side by side)');
 const bb=await p.$eval('label[for="ss-vd"]',e=>getComputedStyle(e).borderBottomStyle);
 ok(bb==='solid','a line under each box');
 ok(await p.isVisible('#ss-iterms'),'Invoices has Payment terms');
 await p.fill('#ss-iterms','Test: payment within 14 days.');
 await p.locator('label[for="ss-ne"]').scrollIntoViewIfNeeded();await p.screenshot({path:'h755-settings.png'});
 await p.click('#f-save');await p.waitForTimeout(800);
 ok((await p.evaluate(()=>(window.__st['todos/salesset']||{}).invTerms))==='Test: payment within 14 days.','payment terms saved for invoices');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h755: '+bad+' FAILED':'h755: all passed');
 await b.close();process.exit(bad?1:0)})();
