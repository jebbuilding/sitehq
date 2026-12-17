// Deleting trades' receipts (made-up people and shops). James, Dec 2026: "its not deleting receipts from trades when i ask it
// to". A receipt filed from a trade's app came straight back under "From your trades" when deleted (their copy stayed);
// now their copy goes too. 🗑 Delete on a trade's receipt that isn't filed yet. All go to
// Deleted items for 30 days.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const pad=n=>String(n).padStart(2,'0');const isoD=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());
const D=(n)=>{const x=new Date();x.setDate(x.getDate()-n);return x;};
const extra=`store["sheets/emp1/invoices/r1"]={kind:"receipt",type:"materials",amount:30,supplier:"Toolstation",date:"${isoD(D(2))}",site:"4 Rolle Road, Exmouth",paidBy:"card"};
store["sheets/emp1/invoices/r2"]={kind:"receipt",type:"fuel",amount:55,supplier:"Test Fuel",date:"${isoD(D(3))}",paidBy:"card"};
store["sheets/emp1/invoices/r3"]={kind:"receipt",type:"tools",amount:12,supplier:"Test Hire",date:"${isoD(D(1))}",paidBy:"card"};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1400,height:1000}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await ctx.route(/^https?:\/\//,r=>r.abort());
 const st=()=>p.evaluate(()=>window.__st);
 const bin=()=>p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>v&&v.kind==='bin').length);
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.click('#tabs .tab[data-t=accounts]');await p.waitForTimeout(300);
 await p.click('#ac-tabs button[data-v=rcpt]');await p.waitForTimeout(400);
 ok(/From your trades \(3\)/.test(await p.innerText('#main')),'three receipts from Sam wait under From your trades');
 /* file one, then delete it: it must not come back */
 await p.locator('.ac-trc .jf-item',{hasText:'Toolstation'}).locator('.ac-trf').click();await p.waitForTimeout(900);
 ok(await p.inputValue('#rr-s')==='Toolstation','filed and open');
 const b0=await bin();
 await p.click('#rr-del');await p.waitForTimeout(200);await p.click('#rr-del');await p.waitForTimeout(800);
 let s=await st();
 ok(!s['sheets/emp1/invoices/r1']&&!Object.values(s).some(v=>v&&v.kind==='acrcpt'&&v.supplier==='Toolstation'),'Delete takes away the filed receipt and Sam\'s copy');
 ok(!/Toolstation/.test(await p.innerText('#main')),'so it doesn\'t come back under From your trades');
 ok((await bin())>b0,'it\'s in Deleted items');
 /* delete one that isn't filed */
 const row=p.locator('.ac-trc .jf-item',{hasText:'Test Fuel'});
 await row.locator('.ac-trdel').click();await p.waitForTimeout(200);
 ok(/Tap again/.test(await row.locator('.ac-trdel').innerText()),'🗑 Delete asks for a second tap');
 await p.locator('.ac-trc').screenshot({path:'h845-trades.png'});
 await row.locator('.ac-trdel').click();await p.waitForTimeout(800);
 s=await st();
 ok(!s['sheets/emp1/invoices/r2']&&!/Test Fuel/.test(await p.innerText('#main')),'a trade\'s receipt that isn\'t filed can be deleted too');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h845: ${bad} failed`:'h845: all passed');await b.close();process.exit(bad?1:0);
})();
