// Trades' invoices: the name links to their page, and filters by person, date and amount (James, Dec 2026: "trade
// invoices should link to their account and I should be able to filter them by person, date, amount"; made-up
// invoices). Two subbies, Sam (3 invoices) and Pat (1). Person = Pat shows just Pat's; date from/to and amount from/up to
// narrow it; "Showing N invoices · £total" and Clear filters; Biggest first sorts. Tapping "👤 Sam Test ›" on a card (and
// inside the invoice) opens Sam's page, whose "🧾 Their invoices (3)" goes back to the list filtered to Sam.
// Writes h783-filters.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let page_src=fs.readFileSync('timesheets.html','utf8');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
ok(page_src.includes('const S = {\n  db: null'),'test hooks found');
page_src=page_src.replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
(async()=>{const b=await chromium.launch();
 try{
  const ctx=await b.newContext({viewport:{width:1000,height:1100}});ctx.setDefaultTimeout(8000);await ctx.route(/^https?:\/\//,r=>r.abort());
  const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
  await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
  await p.evaluate(async()=>{const S=window.__S;
   await S.db.doc('sheets/emp1').update({name:'Sam Test',details:Object.assign({},(S.team.emp1||{}).details||{},{empType:'selfemp',fullName:'Sam Test'})});
   await S.db.doc('sheets/sub783').set({name:'Pat Test',details:{empType:'selfemp',fullName:'Pat Test'}});
   for(const x of (S.data.invoices.emp1||[])) await S.db.doc('sheets/emp1/invoices/'+x.id).delete();
   const iv=(n,d,a,t)=>({number:n,invDate:d,amount:a,status:'sent',sentAt:t,fileName:'inv.pdf'});
   await S.db.doc('sheets/emp1/invoices/a1').set(iv('S-1','2026-10-05',400,1));
   await S.db.doc('sheets/emp1/invoices/a2').set(iv('S-2','2026-11-10',1500,2));
   await S.db.doc('sheets/emp1/invoices/a3').set(iv('S-3','2026-12-01',250,3));
   await S.db.doc('sheets/sub783/invoices/b1').set(iv('P-1','2026-11-20',900,4));
   });await p.waitForTimeout(1200);
  await p.evaluate(()=>{const S=window.__S;S.otab='invoices';S.f.inv='all';window.render()});await p.waitForTimeout(600);
  const nums=async()=>p.$$eval('#main .inv .job',els=>els.map(e=>(e.textContent.match(/[SP]-\d/)||[''])[0]));
  ok((await nums()).length===4,'all four invoices to start with');
  await p.selectOption('#if-who','sub783');await p.waitForTimeout(300);
  ok(JSON.stringify(await nums())==='["P-1"]','Person = Pat shows only Pat\'s invoice');
  ok(/Showing 1 invoice · £900\.00/.test(await p.innerText('.inv-fsum')),'it says how many and the total');
  await p.selectOption('#if-who','emp1');await p.waitForTimeout(300);
  await p.fill('#if-from','2026-11-01');await p.dispatchEvent('#if-from','change');await p.waitForTimeout(300);
  ok(JSON.stringify(await nums())==='["S-3","S-2"]','date from 1 Nov drops October\'s');
  await p.fill('#if-to','2026-11-30');await p.dispatchEvent('#if-to','change');await p.waitForTimeout(300);
  ok(JSON.stringify(await nums())==='["S-2"]','date to 30 Nov leaves November\'s only');
  await p.click('#if-clear');await p.waitForTimeout(300);
  ok((await nums()).length===4,'Clear filters brings them all back');
  await p.fill('#if-min','500');await p.dispatchEvent('#if-min','change');await p.waitForTimeout(300);
  ok(JSON.stringify((await nums()).sort())==='["P-1","S-2"]','amount from £500');
  await p.fill('#if-max','1000');await p.dispatchEvent('#if-max','change');await p.waitForTimeout(300);
  ok(JSON.stringify(await nums())==='["P-1"]','amount up to £1,000');
  await p.screenshot({path:'h783-filters.png'});
  await p.click('#if-clear');await p.waitForTimeout(300);
  await p.selectOption('#if-sort','big');await p.waitForTimeout(300);
  ok(JSON.stringify(await nums())==='["S-2","P-1","S-1","S-3"]','Biggest first');
  /* the name links to their page */
  await p.click('.inv[data-i="a2"] .inv-who');await p.waitForTimeout(400);
  ok(await p.isVisible('.cmp-box')&&/Sam Test/.test(await p.innerText('.cmp-box')),'tapping the name on the card opens Sam\'s page');
  ok(/Their invoices \(3\)/.test(await p.innerText('.cmp-box .cmp-inv')),'Sam\'s page has 🧾 Their invoices (3)');
  await p.click('.cmp-box .cmp-inv');await p.waitForTimeout(500);
  ok(JSON.stringify(await nums())==='["S-3","S-2","S-1"]'||JSON.stringify((await nums()).sort())==='["S-1","S-2","S-3"]','…which goes to the invoices, filtered to Sam');
  ok(await p.$eval('#if-who',e=>e.value)==='emp1','with Person set to Sam');
  await p.click('.inv[data-i="a1"] .v-view');await p.waitForTimeout(400);
  await p.click('#sheet .inv-who');await p.waitForTimeout(400);
  ok(await p.isVisible('.cmp-box')&&await p.isHidden('#sheet'),'the name inside the invoice opens their page too');
  await ctx.close();
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h783: ${bad} failed`:'h783: all passed');await b.close();process.exit(bad?1:0);
})();
