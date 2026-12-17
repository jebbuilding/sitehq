// Accounts: what the number means, and ✕ Not needed (made-up trade and shops). James, Dec 2026: "in accounts its says i have
// 2 things to do but i dont know what plus i need to be abke to cancel it". The trades' receipts waiting to be filed (the
// number on the Accounts button) are on the health check; every line has ✕ Not needed, hidden till the number changes;
// the button's number goes too; Show brings them back. Writes h848.png.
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
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1300,height:1100}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await ctx.route(/^https?:\/\//,r=>r.abort());
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 const badge=()=>p.evaluate(()=>{const t=document.querySelector('#tabs .tab[data-t=accounts] .badge,#tabs .tab[data-t=accounts] .nb, [data-t=accounts] .bdg');return t?t.textContent.trim():''});
 const b0=await badge();
 await p.evaluate(()=>{const S=window.__S;S.otab='accounts';S.f.act='over';window.render()});await p.waitForTimeout(600);
 let t=await p.innerText('.ahc-card');
 ok(/3 receipts from your trades to file \(or delete\)/.test(t),'the health check says what the number is: 3 receipts from your trades to file');
 await p.locator('.ahc-card').screenshot({path:'h848.png'});
 const line=p.locator('.ahc-line',{hasText:'receipts from your trades'});
 await line.locator('.ahc-x').click();await p.waitForTimeout(600);
 t=await p.innerText('.ahc-card');
 ok(!/receipts from your trades/.test(t)&&/Show the 1 you said weren't needed/.test(t),'✕ Not needed hides it (Show brings it back)');
 ok(await p.evaluate(()=>window.__st['todos/ahcoff'].off['receipt from your trades to file (or delete)'])===3,'remembered');
 const b1=await p.evaluate(()=>{const S=window.__S;return [...document.querySelectorAll('[data-t=accounts]')].map(e=>e.innerText).join('|')});
 ok(!/\b3\b/.test(b1),'the Accounts button\'s number goes ('+b1.replace(/\s+/g,' ')+')');
 /* a new one comes in: it's back */
 await p.evaluate(async()=>{await window.__S.db.doc('sheets/emp1/invoices/r9').set({kind:'receipt',type:'fuel',amount:20,supplier:'New Fuel',date:'2026-12-16',paidBy:'card'})});await p.waitForTimeout(800);
 await p.evaluate(()=>{window.render()});await p.waitForTimeout(400);
 ok(/4 receipts from your trades/.test(await p.innerText('.ahc-card')),'when another comes in it shows again (4)');
 await p.locator('.ahc-line',{hasText:'receipts from your trades'}).locator('.ahc-x').click();await p.waitForTimeout(500);
 await p.click('.ahc-back');await p.waitForTimeout(500);
 ok(/4 receipts from your trades/.test(await p.innerText('.ahc-card')),'Show the ones you said weren\'t needed brings it back');
 await p.locator('.ahc-row',{hasText:'receipts from your trades'}).click();await p.waitForTimeout(500);
 ok(/From your trades \(4\)/.test(await p.innerText('#main')),'tap it: the receipts tab, with File it and 🗑 Delete');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h848: ${bad} failed`:'h848: all passed');await b.close();process.exit(bad?1:0);
})();
