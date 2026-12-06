// 📄 PDF and 🖨 Print for photos, marked-up photos and trades' drawings (James, Dec 2026: "The photos on drawing also
// needs to be able to go on pdf and print"; made-up details). A photo with a mark-up sent back on it: the photo page
// has 📄 PDF and 🖨 Print, and so does the mark-up; each makes a one-page PDF (logo, title, the picture, its details),
// and Print sends it to the print box. Writes h814-photo.pdf, h814-markup.pdf, h814-viewer.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {').replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;').replace('async function printBlob(blob, name) {','async function printBlob(blob, name) {window.__printed=(window.__printed||[]).concat([[name,blob.size]]);return;');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 const LIBS=[['jspdf.plugin.autotable','autotablepkg/package/dist/jspdf.plugin.autotable.min.js'],['jspdf.umd','jspdfpkg/package/dist/jspdf.umd.min.js']];
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});const l=LIBS.find(([k])=>u.includes(k));if(l)return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(l[1],'utf8')});return r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{
  const mk=(col,w,h)=>new Promise(res=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=col;g.fillRect(0,0,w,h);g.strokeStyle='#c00';g.lineWidth=12;g.strokeRect(60,60,w-120,h-120);c.toBlob(res,'image/jpeg',.85)});
  window.__blobs.php1=await mk('#8a6',900,1200);window.__blobs.mk1=await mk('#68a',900,1200);
  await window.__S.db.doc('sheets/emp1/photos/php1').set({site:'12 Marine Way, Exmouth',category:'General photo',caption:'Drain run by the back door',assetId:'php1',takenAt:Date.now()-3600e3,date:new Date().toISOString().slice(0,10),created:Date.now()-3500e3,markups:[{assetId:'mk1',note:'Move the gully 300 left',created:Date.now()}]});
 });
 await p.waitForTimeout(800);
 await p.evaluate(()=>{const S=window.__S;S.otab='photos';S.f.site='';S.f.who='';S.f.stage='';S.f.pwhen='all';window.render()});await p.waitForTimeout(800);
 await p.click('.ph[data-p="php1"]');await p.waitForTimeout(600);
 ok(await p.locator('#viewer .phpdf-pdf[data-k="main"]').count()===1&&await p.locator('#viewer .phpdf-print[data-k="main"]').count()===1,'the photo page has 📄 PDF and 🖨 Print');
 ok(await p.locator('#viewer .phpdf-pdf[data-k="mk0"]').count()===1,'and so does the mark-up sent back on it');
 await p.screenshot({path:'h814-viewer.png'});
 const n0=await p.evaluate(()=>(window.__dl||[]).length);
 await p.click('#viewer .phpdf-pdf[data-k="main"]');await p.waitForFunction(n=>(window.__dl||[]).length>n,n0,{timeout:15000});
 const d1=await p.evaluate(async()=>{const r=window.__dl[window.__dl.length-1];const b=r.data;return {fn:r.filename,size:b.size,txt:await b.text().then(t=>t.slice(0,9)),b64:await new Promise(res=>{const f=new FileReader();f.onload=()=>res(f.result.split(',')[1]);f.readAsDataURL(b)})}});
 fs.writeFileSync('h814-photo.pdf',Buffer.from(d1.b64,'base64'));
 ok(/^%PDF/.test(d1.txt)&&d1.size>20000&&/Drain run/.test(d1.fn),'📄 PDF makes a PDF with the photo in it ('+d1.fn+', '+Math.round(d1.size/1024)+' KB)');
 await p.click('#viewer .phpdf-pdf[data-k="mk0"]');await p.waitForFunction(n=>(window.__dl||[]).length>n+1,n0,{timeout:15000});
 const d2=await p.evaluate(async()=>{const r=window.__dl[window.__dl.length-1];return {fn:r.filename,b64:await new Promise(res=>{const f=new FileReader();f.onload=()=>res(f.result.split(',')[1]);f.readAsDataURL(r.data)})}});
 fs.writeFileSync('h814-markup.pdf',Buffer.from(d2.b64,'base64'));
 ok(/marked up/.test(d2.fn),'the mark-up makes its own PDF ('+d2.fn+')');
 await p.evaluate(()=>{const b=document.getElementById('pdfbar');if(b)b.remove()});await p.click('#viewer .phpdf-print[data-k="main"]');await p.waitForFunction(()=>(window.__printed||[]).length>0,null,{timeout:15000});
 const pr=await p.evaluate(()=>window.__printed[0]);
 ok(/\.pdf$/.test(pr[0])&&pr[1]>20000,'🖨 Print sends the PDF to the print box');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h814: ${bad} failed`:'h814: all passed');await b.close();process.exit(bad?1:0);
})();
