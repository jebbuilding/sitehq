// 🦺 H&S QR (made-up site 4 Rolle Road with a RAMS filed): the site's QR card has 🦺 H&S QR poster (a PDF with the QR
// code, the site, 999 and the nearest A&E); the code's link (the website, #hs=<site id>) opens the site's Health & safety
// page: In an emergency, the RAMS and H&S documents, Read the site induction, and the company details.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra='store["sites/s2"].lat=50.62;store["sites/s2"].lon=-3.41;store["docs/hr1"]={site:"4 Rolle Road, Exmouth",cat:"rams",title:"RAMS – roof work (test)",fileName:"rams.pdf",assetId:"a31",contentType:"application/pdf",uploaded:1};';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
const OUT='C:/Users/User/AppData/Local/Temp/claude/0ed65cd00fdfb1af/00cdeb7f-6da0-486e-8003-08318ed39e60/scratchpad/';
const SITE='4 Rolle Road, Exmouth';
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000},deviceScaleFactor:1.5});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();
   if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});
   if(u.includes('qrcode'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('qrlib/package/qrcode.js','utf8')});
   if(u.includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});
   r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(s=>{const o=document.getElementById('ohq');if(o)o.hidden=true;const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},SITE);await p.waitForTimeout(600);
 ok(await p.isVisible('.hsq-poster'),'the site\'s QR card has 🦺 H&S QR poster');
 await p.locator('.hsq-poster').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'hsq-card.png'});
 await p.click('.hsq-poster');await p.waitForTimeout(2500);
 const dl=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];return r?{n:r.filename,t:await r.data.text()}:null});
 ok(dl&&dl.n==='H&S QR poster - 4 Rolle Road, Exmouth.pdf'&&/HEALTH & SAFETY/.test(dl.t)&&/Royal Devon/.test(dl.t),'the poster PDF: '+(dl&&dl.n)+' with 999 and the nearest A&E');
 /* the QR code's link opens the page */
 const p2=await ctx.newPage();p2.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p2.goto('https://sitehq.test/#hs=s2');await p2.waitForTimeout(4000);
 const v=await p2.innerText('#viewer-body').catch(()=>'');
 ok(/Health & safety/.test(v)&&/In an emergency/.test(v)&&/RAMS – roof work \(test\)/.test(v),'the link (#hs=s2) opens the site\'s Health & safety page: emergency, the RAMS');
 await p2.screenshot({path:OUT+'hsq-page.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h718: '+bad+' FAILED':'h718: all passed');
 await b.close();process.exit(bad?1:0)})();
