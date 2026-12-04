// 💷 Pay run (James, Dec 2026 – the accounts joined up: "all"; made-up trades and invoices). Sam (CIS at 20%) has an
// approved £1,200 invoice with £200 materials (pay £1,000) and one only sent; Pat (not CIS) an approved £500 one. The
// invoices page has "💷 Pay run – 2 approved, £1,500.00 to pay". The pay run: invoices £1,700, CIS kept £200, to pay
// £1,500; unticking Pat's leaves £1,000. The payment file wants bank details first (sort code 6 numbers, account 8);
// then a CSV line per trade – name, sort code, account, amount after CIS, reference – and the invoices say "In the
// pay run". A bank statement with −£1,000 to Sam on the day marks Sam's invoice paid and links it; ✓ I've paid them
// marks Pat's paid. Writes h784-payrun.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let page_src=fs.readFileSync('timesheets.html','utf8');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
ok(page_src.includes('async function atpMatchBank() {'),'test hooks found');
page_src=page_src.replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {').replace('async function atpMatchBank() {','window.__atp=()=>atpMatchBank();async function atpMatchBank() {');
(async()=>{const b=await chromium.launch();
 try{
  const ctx=await b.newContext({viewport:{width:1000,height:1200}});ctx.setDefaultTimeout(8000);await ctx.route(/^https?:\/\//,r=>r.abort());
  const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
  await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2200);await p.keyboard.press('Escape');if(await p.isVisible('#nl-tog'))await p.click('#nl-tog');await p.waitForTimeout(300);
  await p.evaluate(async()=>{const S=window.__S;
   await S.db.doc('sheets/emp1').update({name:'Sam Test',details:Object.assign({},(S.team.emp1||{}).details||{},{empType:'selfemp',fullName:'Sam Test'})});
   await S.db.doc('sheets/sub784').set({name:'Pat Test',details:{empType:'selfemp',fullName:'Pat Test'}});
   await S.db.doc('todos/cissubs').set({kind:'cissubs',subs:{emp1:{cis:true,rate:'20'}}});
   for(const x of (S.data.invoices.emp1||[])) await S.db.doc('sheets/emp1/invoices/'+x.id).delete();
   const iv=(n,a,m,st,t)=>({number:n,invDate:'2026-11-28',amount:a,mat:m,vat:0,status:st,sentAt:t,fileName:'inv.pdf'});
   await S.db.doc('sheets/emp1/invoices/a1').set(iv('S-1',1200,200,'approved',1));
   await S.db.doc('sheets/emp1/invoices/a2').set(iv('S-2',300,0,'sent',2));
   await S.db.doc('sheets/sub784/invoices/b1').set(iv('P-1',500,0,'approved',3));
  });await p.waitForTimeout(1200);
  await p.evaluate(()=>{const S=window.__S;S.otab='invoices';S.f.inv='all';window.render()});await p.waitForTimeout(600);
  ok(/Pay run – 2 approved, £1,500\.00 to pay/.test(await p.innerText('#inv-payrun')),'the invoices page: 💷 Pay run – 2 approved, £1,500.00 to pay');
  await p.click('#inv-payrun');await p.waitForTimeout(500);
  const tot=async()=>p.innerText('#viewer-body .totals');
  let t=await tot();
  ok(/£1,700\.00\s*Invoices \(2 ticked\)/i.test(t)&&/£200\.00\s*CIS kept for HMRC/i.test(t)&&/£1,500\.00\s*To pay/i.test(t),'invoices £1,700, CIS kept £200, to pay £1,500');
  ok(!/S-2/.test(await p.innerText('#viewer-body')),'the invoice only sent (not approved) isn\'t in it');
  ok(/− CIS £200\.00 \(20% of labour £1,000\.00\)/.test(await p.innerText('.prn-who[data-w="emp1"]')),'Sam\'s shows the CIS taken off');
  await p.uncheck('.prn-tick[data-k="sub784|b1"]');await p.waitForTimeout(300);
  ok(/£1,000\.00\s*To pay/i.test(await tot()),'unticking Pat\'s leaves £1,000');
  await p.check('.prn-tick[data-k="sub784|b1"]');await p.waitForTimeout(300);
  const payDay=await p.$eval('#prn-day',e=>e.value);
  ok(new Date(payDay+'T12:00').getDay()===5,'paying next Friday ('+payDay+')');
  await p.click('#prn-file');await p.waitForTimeout(300);
  ok(/Add bank details for/.test(await p.evaluate(()=>[...document.querySelectorAll('.toast')].map(e=>e.textContent).join(' ')))&&!(await p.evaluate(()=>(window.__dl||[]).length)),'no file until there are bank details');
  for(const [w,sc,ac] of [['emp1','12-34-56','1234567'],['sub784','654321','87654321']]){
   await p.click(`.prn-who[data-w="${w}"] .prn-bed`);await p.waitForTimeout(200);
   await p.fill('#prb-s',sc);await p.fill('#prb-a',ac);await p.click('#prb-ok');await p.waitForTimeout(400);
   if(ac.length<8){ok(/6 numbers and an account number 8/.test(await p.innerText('#prb-err')),'an account number must be 8 numbers');await p.fill('#prb-a','12345678');await p.click('#prb-ok');await p.waitForTimeout(500);}
  }
  ok(/12-34-56 · 12345678/.test(await p.innerText('.prn-who[data-w="emp1"] .prn-bank')),'Sam\'s bank details saved');
  ok(await p.evaluate(()=>!!window.__st['todos/paybank']),'kept owner-only (todos/paybank)');
  await p.screenshot({path:'h784-payrun.png'});
  await p.click('#prn-file');await p.waitForTimeout(800);
  const dl=await p.evaluate(()=>{const r=(window.__dl||[]).slice(-1)[0];return r?[r.filename,typeof r.data==='string'?r.data:'']:null});
  ok(dl&&/Pay run .*\.csv/.test(dl[0]),'payment file: '+(dl&&dl[0]));
  ok(dl&&/"Sam Test","123456","12345678","1000\.00","[A-Z]+ S-1"/.test(dl[1])&&/"Pat Test","654321","87654321","500\.00","[A-Z]+ P-1"/.test(dl[1]),'a line per trade: name, sort code, account, amount after CIS, reference');
  ok(await p.evaluate(d=>window.__st['sheets/emp1/invoices/a1'].payRun===d&&window.__st['sheets/sub784/invoices/b1'].payRun===d,payDay),'the invoices are in the pay run for that day');
  /* the bank statement comes in: −£1,000 to Sam */
  await p.evaluate(async(d)=>{const S=window.__S;const m=d.slice(0,7);
   await S.db.doc('todos/acct').set({kind:'acct',accounts:[{id:'a1',name:'Business',bank:'Test Bank',opening:0}],rules:[]});
   await S.db.doc('todos/atx-a1-'+m).set({kind:'acctx',acc:'a1',month:m,tx:[{id:'t1',date:d,desc:'SAM TEST S-1',amt:-1000}]});},payDay);await p.waitForTimeout(800);
  const n=await p.evaluate(()=>window.__atp());await p.waitForTimeout(800);
  const a1=await p.evaluate(()=>window.__st['sheets/emp1/invoices/a1']);
  ok(n===1&&a1.status==='paid'&&a1.paidOn===payDay,'the bank payment marks Sam\'s invoice paid');
  ok(await p.evaluate(m=>{const r=window.__st['todos/atx-a1-'+m];return r.tx[0].link&&r.tx[0].link.id==='a1'&&r.tx[0].cat==='subs'},payDay.slice(0,7)),'and links the bank payment to it (Subcontractors)');
  ok(await p.evaluate(()=>window.__st['sheets/sub784/invoices/b1'].status)==='approved','Pat\'s isn\'t on the statement yet, so still to pay');
  await p.evaluate(()=>{document.querySelector('#viewer').hidden=true;window.render()});await p.waitForTimeout(300);
  await p.click('#inv-payrun');await p.waitForTimeout(500);
  await p.click('#prn-paid');await p.waitForTimeout(200);await p.click('#prn-yes');await p.waitForTimeout(1200);
  const b1=await p.evaluate(()=>window.__st['sheets/sub784/invoices/b1']);
  ok(b1.status==='paid'&&b1.paidOn===payDay&&b1.paidHow==='bank','✓ I\'ve paid them marks Pat\'s paid');
  ok(/Nothing to pay/.test(await p.innerText('#viewer-body')),'then nothing left to pay');
  await ctx.close();
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h784: ${bad} failed`:'h784: all passed');await b.close();process.exit(bad?1:0);
})();
