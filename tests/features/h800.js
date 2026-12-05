// No PAYE reference in CIS (James, Dec 2026: "in cis they wouldn't have paye ref number this needs removing from
// everywhere"; made-up figures). CIS returns › Subcontractors › Your contractor details asks only for the Accounts
// Office reference and your UTR; a subbie's payment and deduction statement has no PAYE reference line; the payment
// note doesn't mention PAYE.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({cisPdfStart});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1000,height:1300}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await ctx.route(/^https?:\/\//,r=>{if(r.request().url().includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});return r.abort();});
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const S=window.__S;S.otab='cis';S.f.cisv='subs';window.render()});await p.waitForTimeout(500);
 const m=await p.innerText('#main');
 ok(/Your contractor details/.test(m)&&await p.isVisible('#cis-aoref')&&await p.isVisible('#cis-cutr'),'contractor details: Accounts Office reference and your UTR');
 ok(!/PAYE/i.test(m)&&!(await p.$('#cis-eref')),'no PAYE reference anywhere on the CIS page');
 await p.fill('#cis-cutr','1234567890');await p.dispatchEvent('#cis-cutr','change');await p.waitForTimeout(300);
 const raw=await p.evaluate(async()=>{const P=await window.__T().cisPdfStart();P.who({name:'Test Sub Ltd',utr:'9876543210',rate:20},40);const u=new Uint8Array(P.doc.output('arraybuffer'));let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return s;});
 ok(/Subcontractor's UTR/.test(raw)&&/9876543210/.test(raw)&&!/PAYE/.test(raw),'the subbie\'s statement: their UTR, no PAYE reference');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h800: ${bad} failed`:'h800: all passed');await b.close();process.exit(bad?1:0);
})();
