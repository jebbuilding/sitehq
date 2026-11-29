// Payment plan on an estimate (made-up job): estimate 3001 for £10,000 + VAT. 💷 Set up a payment plan starts at 20/30/30/20;
// changing a stage to 25% shows it doesn't add up, the last to 15% fixes it. Invoice the deposit makes a £2,000 deposit
// invoice tied to the stage; the plan shows it against the deposit and offers the next stage (£3,000). The last stage is
// the final invoice, which works out the rest. The plan is printed on the estimate PDF as the payment terms.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra='store["todos/sd-e1"]={kind:"sale",type:"estimate",number:"3001",date:"2026-11-01",client:"Mr Test",title:"Kitchen extension",site:"12 Marine Way, Exmouth",status:"accepted",lines:[{d:"Building work",a:6000,vc:"S20",k:"lab"},{d:"Materials",a:4000,vc:"S20",k:"mat"}],payments:[]};';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
let page_src=fs.readFileSync('timesheets.html','utf8');
page_src=page_src.replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({sdEdit,sdSales});function render() {');
const OUT='C:/Users/User/AppData/Local/Temp/claude/0ed65cd00fdfb1af/00cdeb7f-6da0-486e-8003-08318ed39e60/scratchpad/';
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000},deviceScaleFactor:1.5});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>{if(r.request().url().includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 const openEst=async()=>{await p.evaluate(()=>{const e=window.__T().sdSales().find(x=>x.id==='sd-e1');window.__T().sdEdit(e)});await p.waitForTimeout(600);};
 await openEst();
 ok(await p.isVisible('#ppl-set')&&/Set up a payment plan/.test(await p.innerText('.ppl-card')),'the estimate offers 💷 Set up a payment plan');
 await p.click('#ppl-set');await p.waitForTimeout(500);
 const names=await p.evaluate(()=>[...document.querySelectorAll('.ppl-n')].map(i=>i.value+' '+document.querySelector('.ppl-p[data-i="'+i.dataset.i+'"]').value));
 ok(names.join('|')==='Deposit 20|Stage payment – to wall plate 30|Stage payment – first fix 30|On completion 20','it starts as 20/30/30/20 ('+names.join(', ')+')');
 ok(/Adds up to 100%/.test(await p.innerText('#ppl-sum'))&&/£2,000\.00/.test(await p.innerText('#ppl-rows')),'adds up to 100%, the deposit is £2,000');
 await p.fill('.ppl-p[data-i="0"]','25');await p.waitForTimeout(150);
 ok(/Adds up to 105%/.test(await p.innerText('#ppl-sum')),'25% deposit: it says 105%');
 await p.click('#f-save');await p.waitForTimeout(300);
 ok(/make them 100%/.test(await p.innerText('#sheet')),'and won\'t save until it\'s 100%');
 await p.fill('.ppl-p[data-i="3"]','15');await p.waitForTimeout(150);
 await p.screenshot({path:OUT+'ppl-1-edit.png'});
 await p.click('#f-save');await p.waitForTimeout(900);
 const plan=Object.values(await p.evaluate(()=>window.__st)).find(x=>x&&x.kind==='payplan');
 ok(plan&&plan.estId==='sd-e1'&&plan.stages.map(s=>s.pct).join(',')==='25,30,30,15','saved: 25/30/30/15 for estimate 3001');
 await openEst();
 let card=await p.innerText('.ppl-card');
 ok(/Deposit · 25%\s*£2,500\.00/.test(card)&&/On completion · 15%\s*£1,500\.00/.test(card)&&await p.isVisible('#ppl-go'),'the plan on the estimate: deposit £2,500 … completion £1,500, with 🧾 Invoice deposit');
 await p.locator('.ppl-card').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'ppl-2-card.png'});
 await p.click('#ppl-go');await p.waitForTimeout(1200);
 const sales=()=>p.evaluate(()=>Object.values(window.__st).filter(x=>x&&x.kind==='sale'&&x.type==='invoice'));
 let inv=await sales();
 ok(inv.length===1&&inv[0].ik==='deposit'&&inv[0].fromId==='sd-e1'&&inv[0].planStage===plan.stages[0].id&&Math.abs(inv[0].lines[0].a-2500)<0.01&&/Deposit \(25%\) on estimate 3001/.test(inv[0].lines[0].d),'deposit invoice: £2,500, tied to the deposit stage');
 if(await p.isVisible('#f-cancel'))await p.click('#f-cancel');await p.waitForTimeout(300);
 await openEst();
 card=await p.innerText('.ppl-card');
 ok(/Deposit · 25% INV-?\d+ Draft/.test(card)&&/Invoice stage payment – to wall plate \(30%\)/.test(card),'the deposit shows its invoice; next up: the wall plate stage');
 /* the rest, to the end */
 for(let i=0;i<3;i++){if(i===2)await p.evaluate(async()=>{for(const [k,v] of Object.entries(window.__st))if(v&&v.kind==='sale'&&v.type==='invoice')await window.__S.db.doc(k).update({status:'sent'})});await p.waitForTimeout(300);await openEst();await p.click('#ppl-go');await p.waitForTimeout(1100);if(await p.isVisible('#f-cancel'))await p.click('#f-cancel');await p.waitForTimeout(300);await openEst();}
 inv=await sales();
 const fin=inv.find(x=>x.ik==='final');
 const net=fin?fin.lines.filter(l=>!l.h).reduce((a,l)=>a+(+l.a||0),0):0;
 ok(inv.length===4&&fin&&Math.abs(net-1500)<0.01,'four invoices; the last is the final invoice for the remaining £1,500 ('+net+')');
 ok(/Every stage has been invoiced/.test(await p.innerText('.ppl-card')),'every stage invoiced');
 await p.click('#sd-pdf');await p.waitForTimeout(1800);await p.getByRole("button",{name:"Make it without"}).click().catch(()=>{});await p.waitForTimeout(1800);
 const pdf=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];return r?await r.data.text():''});
 if(pdf)fs.writeFileSync(OUT+'ppl-estimate.pdf',Buffer.from(await p.evaluate(async()=>{const r=window.__dl.slice(-1)[0];const u=new Uint8Array(await r.data.arrayBuffer());let s='';u.forEach(x=>s+=String.fromCharCode(x));return btoa(s)}),'base64'));
 ok(/Payment plan/.test(pdf)&&/Deposit: 25%/.test(pdf),'the estimate PDF has the payment plan as its terms');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h709: '+bad+' FAILED':'h709: all passed');
 await b.close();process.exit(bad?1:0)})();
