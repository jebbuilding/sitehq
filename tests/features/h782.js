// Trade invoices: labour and materials, and the CIS deductions (James, Dec 2026: "if a trade sends me an invoice and they
// are cis registered have it under deductions so i know how much to pay them" and "the trade invoice might be labour and
// materials. make sure that can be input on their side"; made-up invoices). A trade (not marked CIS in their own details)
// sends a £1,000 invoice with £300 materials – the form has the materials and VAT boxes and shows "Labour £700.00 +
// materials £300.00"; saved with the materials, not marked CIS. On James's side, Sam (a CIS subbie in his CIS list at
// 20%, though the invoice wasn't sent as CIS) has a £1,200 invoice with £200 materials: the card says pay £1,000; the
// invoice page has 🏛️ Deductions – total, materials, labour £1,000, CIS at 20% −£200, pay them £1,000, keep £200 – and
// the Not paid tiles add "To pay after CIS". Writes h782-ded.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let page_src=fs.readFileSync('timesheets.html','utf8');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const DD='function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}';
ok(page_src.includes(DD),'test hooks found');
page_src=page_src.replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
(async()=>{const b=await chromium.launch();
 try{
 /* the trade's side */
 {const ctx=await b.newContext({viewport:{width:1000,height:1000}});ctx.setDefaultTimeout(10000);await ctx.route(/^https?:\/\//,r=>r.abort());
  const t=await ctx.newPage();t.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
  await t.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(false)+page_src.replace(DD,'function detailsDone(d){return true}')+'</body></html>');await t.waitForTimeout(2500);await t.keyboard.press('Escape');
  await t.evaluate(async()=>{const S=window.__S;const d=Object.assign({},(S.myProfile&&S.myProfile.details)||{},{empType:'self',cisStatus:'no'});await S.db.doc('sheets/'+S.me).update({details:d})});await t.waitForTimeout(500);
  await t.evaluate(()=>{const S=window.__S;S.tab='invoices';window.render()});await t.waitForTimeout(500);
  await t.click('#addI');await t.waitForTimeout(400);
  ok(await t.isVisible('#i-mat')&&await t.isVisible('#i-vat'),'a trade not under CIS can still put the materials (and VAT) in their invoice');
  await t.fill('#i-num','T-782');await t.fill('#i-amt','1000');await t.fill('#i-mat','300');await t.waitForTimeout(200);
  const lab=await t.innerText('#i-lab');
  ok(/Labour £700\.00 \+ materials £300\.00 = £1,000\.00/.test(lab),'it shows the labour as they type ('+lab+')');
  await t.setInputFiles('#i-file',{name:'inv.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n%%EOF')});
  await t.click('#f-save');await t.waitForTimeout(1500);
  const v=await t.evaluate(()=>Object.values(window.__st).find(x=>x&&x.number==='T-782'));
  ok(v&&v.mat===300&&!v.cis,'saved with the materials, not marked CIS');
  await ctx.close();}
 /* James's side */
 {const ctx=await b.newContext({viewport:{width:1000,height:1100}});ctx.setDefaultTimeout(8000);await ctx.route(/^https?:\/\//,r=>r.abort());
  const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
  await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
  await p.evaluate(()=>{const S=window.__S;S.team.emp1=Object.assign({},S.team.emp1,{details:Object.assign({},(S.team.emp1||{}).details||{},{empType:'self',cisStatus:'',vatNo:'',fullName:'Sam Test'})});
   S.cisSubs=Object.assign({subs:{}},S.cisSubs||{});S.cisSubs.subs.emp1=Object.assign({},S.cisSubs.subs.emp1||{},{cis:true,rate:'20'});
   S.data.invoices.emp1=(S.data.invoices.emp1||[]).filter(x=>x.status==='paid').concat([{id:'iv-782',number:'TEST-782',invDate:'2026-12-01',amount:1200,mat:200,vat:0,status:'sent',sentAt:Date.now(),fileName:'inv.pdf'}]);
   S.otab='invoices';S.f.inv='open';window.render()});await p.waitForTimeout(700);
  const card=await p.innerText('.inv[data-i="iv-782"]').catch(()=>'');
  ok(/pay £1,000\.00/.test(card)&&/keep £200\.00 for HMRC/.test(card),'a subbie James has as CIS: the card says pay £1,000, keep £200 – even though it wasn\'t sent as CIS');
  const tl=await p.innerText('#main .totals').catch(e=>'ERR '+e.message);ok(/To pay after CIS/i.test(tl),'the Not paid tiles add "To pay after CIS"');
  await p.click('.inv[data-i="iv-782"] .v-view');await p.waitForTimeout(500);
  const d=await p.innerText('.inv-ded').catch(()=>'');
  ok(/Invoice total\s*£1,200\.00/.test(d)&&/Less materials\s*−£200\.00/.test(d)&&/Labour\s*£1,000\.00/.test(d)&&/CIS deduction at 20%\s*−£200\.00/.test(d)&&/Pay them\s*£1,000\.00/.test(d)&&/Keep for HMRC\s*£200\.00/.test(d),'the invoice page has 🏛️ Deductions: total, materials, labour, CIS at 20%, pay them £1,000');
  await p.locator('.inv-ded').scrollIntoViewIfNeeded();await p.screenshot({path:'h782-ded.png'});
  await ctx.close();}
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h782: ${bad} failed`:'h782: all passed');await b.close();process.exit(bad?1:0);
})();
