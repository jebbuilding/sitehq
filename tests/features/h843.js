// 📑 Make a copy of an estimate or invoice (made-up clients). James, Dec 2026: "in invoices and estimates allow me to do copyies".
// The copy has the lines, wording and client, the next number, today's date, is a draft with no payments, emails, versions or
// signing, and isn't saved until Save. A final invoice copies as a one-off. Writes h843*.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1100}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const db=window.__S.db;
   await db.doc('todos/salesset').set({kind:'salesset',head:'Test Builders Ltd\n1 Test Street',nextEst:40,nextInv:20});
   await db.doc('todos/est-t1').set({kind:'sale',type:'estimate',number:'E31',ver:2,versions:[{ver:1,net:2000}],client:'Sue Tester',email:'sue@example.com',status:'signed',signedName:'Sue Tester',signedAt:5,emails:[{at:5,to:'sue@example.com'}],date:'2026-11-01',title:'Garden wall',intro:'Our own opening words',lines:[{d:'Build garden wall',a:2400,vc:'S20',k:'lab'},{d:'Bricks',a:600,vc:'S20',k:'mat'}],payments:[],created:2});
   await db.doc('todos/inv-t1').set({kind:'sale',type:'invoice',ik:'final',fromId:'est-t1',number:'7',client:'Sue Tester',email:'sue@example.com',status:'paid',date:'2026-12-01',title:'Garden wall',lines:[{d:'Works as per estimate',a:3000,vc:'S20',k:'lab'}],payments:[{date:'2026-12-05',amt:3600}],created:3});
 });await p.waitForTimeout(800);
 const sales=()=>p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>v&&v.kind==='sale').map(([k,v])=>Object.assign({id:k},v)));
 const open=async(re,est)=>{await p.evaluate(()=>{const S=window.__S;S.otab='sales';window.render()});await p.waitForTimeout(500);if(!est){await p.click('#sd-tabs button[data-v=inv]').catch(()=>{});await p.waitForTimeout(300);}if(est){await p.click('#sd-tabs button[data-v=est]').catch(()=>{});await p.waitForTimeout(300);}
   const rows=p.locator('.sd-row',{hasText:'Sue Tester'});const n=await rows.count();for(let i=0;i<n;i++){if(re.test(await rows.nth(i).innerText())){await rows.nth(i).click();break}}await p.waitForTimeout(500);};
 /* estimate */
 await open(/E31/,1);
 ok(await p.isVisible('#sd-copy'),'📑 Make a copy on a saved estimate');
 const n0=(await sales()).length;
 await p.click('#sd-copy');await p.waitForTimeout(600);
 ok(/A copy of estimate E31/.test(await p.innerText('.sd-copynote')),'the copy says what it was copied from');
 ok(await p.inputValue('#sd-no')==='40'&&await p.inputValue('#sd-client')==='Sue Tester','next number (40), same client to start with');
 ok((await sales()).length===n0,'not saved yet');
 await p.screenshot({path:'h843-copy.png'});
 await p.fill('#sd-client','Pat Copy');await p.fill('#sd-email','pat@example.com');
 await p.click('#sd-save');await p.waitForTimeout(700);
 let all=await sales();const c=all.find(x=>x.client==='Pat Copy');
 ok(all.length===n0+1&&c&&c.type==='estimate'&&c.number==='40','Save makes estimate 40 for Pat');
 ok(c.lines.length===2&&c.lines[1].d==='Bricks'&&c.title==='Garden wall'&&c.intro==='Our own opening words','with the lines and wording');
 ok(c.status==='draft'&&!c.signedAt&&!(c.emails||[]).length&&!(c.versions||[]).length&&!(+c.ver>1),'a fresh draft: not signed, not emailed, no versions');
 ok(all.find(x=>x.number==='E31').status==='signed','the original is left as it was');
 await p.click('#sd-close').catch(()=>{});await p.waitForTimeout(300);
 /* invoice */
 await open(/\b7\b|Garden wall/);
 await p.click('#sd-copy');await p.waitForTimeout(600);
 await p.click('#sd-save');await p.waitForTimeout(700);
 all=await sales();const ci=all.filter(x=>x.type==='invoice').find(x=>x.id!=='todos/inv-t1');
 ok(ci&&ci.number==='20'&&ci.ik==='oneoff'&&!ci.fromId&&!(ci.payments||[]).length&&ci.status==='draft','invoice copy: number 20, a one-off, no payments, a draft ('+JSON.stringify(ci&&{n:ci.number,ik:ci.ik,f:ci.fromId,s:ci.status})+')');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h843: ${bad} failed`:'h843: all passed');await b.close();process.exit(bad?1:0);
})();
