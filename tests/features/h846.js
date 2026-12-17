// Accounts › Overview › Owed: who owes what (made-up clients and trades). James, Dec 2026: "in accounts overviw. it has owed
// but i should be able to click on it to see who and what is owed". Tap a figure: each person with their total and each
// invoice; tap one to open it. Writes h846.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra=`store["sheets/emp1/invoices/i1"]={number:"S-14",amount:640,site:"4 Rolle Road, Exmouth",status:"approved",sentAt:Date.now()-86400000*3,lines:[{d:"Second fix",a:640}]};
store["sheets/emp1/invoices/i2"]={number:"S-15",amount:200,status:"paid",sentAt:Date.now()-86400000*20};
store["todos/sd-o1"]={kind:"sale",type:"invoice",ik:"oneoff",number:"31",client:"Owen Owes",status:"awaiting",sentAt:Date.now()-86400000*40,date:"2026-11-01",dueDate:"2026-11-15",title:"New porch",lines:[{d:"Porch",a:1000,vc:"S20",k:"lab"}],payments:[]};
store["todos/sd-o2"]={kind:"sale",type:"invoice",ik:"oneoff",number:"32",client:"Owen Owes",status:"awaiting",sentAt:Date.now(),date:"2026-12-10",title:"Gutters",lines:[{d:"Gutters",a:100,vc:"S20",k:"lab"}],payments:[]};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:1100}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await ctx.route(/^https?:\/\//,r=>r.abort());
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const S=window.__S;S.otab='accounts';S.f.act='over';window.render()});await p.waitForTimeout(600);
 const d1=p.locator('details.aow[data-k=__aow1]'),d2=p.locator('details.aow[data-k=__aow2]');
 ok(/Customers owe you/.test(await d1.innerText())&&/tap to see who/.test(await d1.innerText()),'Customers owe you – tap to see who');
 await d1.locator('summary').click();await p.waitForTimeout(300);
 let t=await d1.innerText();
 ok(/Owen Owes/.test(t)&&/INV-31/.test(t)&&/INV-32/.test(t)&&/overdue/.test(t),'Owen Owes, with invoices 31 (overdue) and 32 ('+t.replace(/\s+/g,' ')+')');
 await d2.locator('summary').click();await p.waitForTimeout(300);
 t=await d2.innerText();
 ok(/Sam Test/.test(t)&&/S-14/.test(t)&&/£640\.00/.test(t)&&!/S-15/.test(t),'You owe trades: Sam Test, invoice S-14 £640 (the paid one isn\'t there)');
 await p.locator('details.aow').first().locator('..').screenshot({path:'h846.png'});
 await p.evaluate(()=>window.render());await p.waitForTimeout(300);
 ok(await d1.evaluate(e=>e.open)&&await d2.evaluate(e=>e.open),'they stay open when the page redraws');
 await d1.locator('.aow-sale').first().click();await p.waitForTimeout(600);
 ok(await p.isVisible('#sd-no')&&/^3[12]$/.test(await p.inputValue('#sd-no')),'tap an invoice: it opens');
 await p.click('#sd-close');await p.waitForTimeout(400);
 await p.evaluate(()=>{const S=window.__S;S.otab='accounts';S.f.act='over';window.render()});await p.waitForTimeout(500);
 await p.locator('.aow-tinv').first().click();await p.waitForTimeout(600);
 ok(/S-14|640/.test(await p.evaluate(()=>{const v=document.querySelector('#viewer-body,.sheet,#sheet');return v?v.innerText:''})),'tap Sam\'s invoice: it opens');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h846: ${bad} failed`:'h846: all passed');await b.close();process.exit(bad?1:0);
})();
