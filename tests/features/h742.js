// CIS done automatically (made-up subbie) – James (Dec 2026): "CIS deductions are applied to subcontractor invoices
// automatically, and the domestic VAT reverse charge too." Sam (a CIS subbie at 20%, VAT registered) sends a £1,200
// invoice with £200 of materials and no VAT (reverse charge); on James's Trades' invoices it says pay £1,000 and keep
// £200 for HMRC, with £240 reverse charge VAT; paid, the reverse charge goes in the VAT return by itself.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({vtBoxes});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 const today=await p.evaluate(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
 /* Sam: CIS at 20%, VAT registered; his invoice */
 await p.evaluate(t=>{const S=window.__S;S.team.emp1=Object.assign({},S.team.emp1,{details:Object.assign({},(S.team.emp1||{}).details||{},{empType:'cis',cisStatus:'net',vatNo:'GB123456789',fullName:'Sam Test'})});
  S.cisSubs=Object.assign({subs:{}},S.cisSubs||{});S.cisSubs.subs.emp1=Object.assign({},S.cisSubs.subs.emp1||{},{rate:'20',app:true});
  S.data.invoices.emp1=(S.data.invoices.emp1||[]).concat([{id:'iv-c1',number:'TEST-77',invDate:t,amount:1200,mat:200,vat:0,cis:true,status:'paid',paidAt:Date.now(),sentAt:Date.now(),site:'4 Rolle Road, Exmouth',fileName:'inv.pdf'}]);window.render()},today);
 await p.evaluate(()=>{const S=window.__S;S.otab='invoices';S.f.inv='all';window.render()});await p.waitForTimeout(700);
 const card=await p.locator('.inv-cis').count()?await p.innerText('.inv-cis'):'';
 ok(/pay £1,000\.00/.test(card)&&/keep £200\.00 for HMRC \(20% of £1,000\.00 labour\)/.test(card),'the invoice says: pay £1,000, keep £200 for HMRC (20% of the £1,000 labour) ('+card+')');
 ok(/reverse charge VAT £240\.00/.test(card),'…and £240 reverse charge VAT goes on the VAT return');
 await p.locator('.inv-cis').first().scrollIntoViewIfNeeded();await p.screenshot({path:'h742-invoice.png'});
 /* the VAT return picks it up */
 const B=await p.evaluate(t=>{const r=window.__T().vtBoxes(t.slice(0,8)+'01',t);return {b1:r.B[1],b4:r.B[4],rc:(r.rc||[]).map(x=>x.what+' '+x.vat)}},today);
 ok(B.rc.some(x=>/Reverse charge VAT: .*TEST-77 240/.test(x)),'the VAT return has the reverse charge for invoice TEST-77 (£240) by itself ('+B.rc.join('; ')+')');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h742: '+bad+' FAILED':'h742: all passed');
 await b.close();process.exit(bad?1:0)})();
