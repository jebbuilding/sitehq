// Accident book (made-up data) – James (Dec 2026): "does the accident report be able to download or save and print and it
// needs somewhere to be stored on the app maybe a new tab that only me and managers see". 🚑 Accident book is an owner
// tab listing every report (van accidents on their own); each opens with ⬇️ Download or save PDF and 🖨️ Print; the van
// accident PDF is titled as one; the tab is an office area ticked for managers; trades don't get the tab.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {')
 .replace('async function printBlob(blob, name) {','async function printBlob(blob, name) {window.__printed={name,size:blob.size};return;')
 .replace('function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}','function detailsDone(d) {return true}');
const JSPDF=fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const INC=[
 {id:'inc-v1',type:'incident',kind:'vehicle',date:'2026-11-30',time:'08:12',site:'Test Road roundabout',what:'Test: a car went into the back of the van.',name:'Test Trade',status:'open',created:1,
  vac:{how:'hitme',van:{name:'Test van',reg:'TE57 VAN'},them:{name:'Test Driver',reg:'XY99 ZZZ'},weather:'wet',light:'day',hurt:'no'}},
 {id:'inc-i1',type:'incident',kind:'injury',date:'2026-11-28',time:'10:00',site:'Test Site',what:'Test: cut finger on a test saw.',person:'Test Trade',injury:'Small cut',name:'Test Trade',status:'open',created:2},
];
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1000,height:1100}});ctx.setDefaultTimeout(10000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html=(own)=>'<!doctype html><html><head><meta charset=utf8></head><body>'+fake(own)+page_src+'</body></html>';
 let own=true;
 await ctx.route(/^https?:\/\//,r=>r.request().url().includes('jspdf')?r.fulfill({status:200,contentType:'application/javascript',body:JSPDF}):r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html(own)}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async(INC)=>{for(const x of INC){const {id,...d}=x;await window.__S.db.doc('sheets/emp1/signoffs/'+id).set(d)}},INC);
 await p.waitForTimeout(600);
 await p.evaluate(()=>{window.__S.otab='accidents';window.render()});await p.waitForTimeout(500);
 ok((await p.textContent('#h1')).includes('Accident book'),'🚑 Accident book tab opens');
 ok(await p.locator('#main .incrow').count()===2,'both reports are in the book');
 await p.click('.acb-seg button[data-k="van"]');await p.waitForTimeout(300);
 ok(await p.locator('#main .incrow').count()===1&&/Van or road accident/.test(await p.innerText('#main .incrow')),'🚐 Van and road shows just the van accident');
 await p.screenshot({path:'h756-book.png'});
 await p.click('#main .incrow');await p.waitForTimeout(500);
 ok(await p.isVisible('#iv-pdf')&&await p.isVisible('#iv-print'),'the report has Download/save and Print');
 await p.click('#iv-pdf');await p.waitForTimeout(2500);
 const dl=await p.evaluate(()=>(window.__dl||[]).map(r=>r.filename));
 ok(dl.some(f=>/^Van accident 2026-11-30/.test(f)),'the PDF is saved, named as a van accident: '+dl.join(','));
 const txt=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];return r?await r.data.text():''});
 ok(/Van \/ road accident report/.test(txt),'the PDF is titled Van / road accident report');
 await p.click('#iv-print');await p.waitForTimeout(2500);
 const pr=await p.evaluate(()=>window.__printed);
 ok(pr&&/^Van accident/.test(pr.name)&&pr.size>1000,'Print sends the PDF to the printer');
 ok(page_src.includes('manager: ["jobs", "people", "paper", "estim", "hol", "accidents"]'),'managers get the Accident book as an office area');
 /* a trade never gets the tab */
 own=false;const t=await ctx.newPage();t.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await t.goto('https://sitehq.test/');await t.waitForTimeout(2200);await t.keyboard.press('Escape');
 ok(await t.locator('[data-t="accidents"]').count()===0,'trades have no Accident book tab');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h756: '+bad+' FAILED':'h756: all passed');
 await b.close();process.exit(bad?1:0)})();
