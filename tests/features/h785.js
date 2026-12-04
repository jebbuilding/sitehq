// Client payments matched by themselves when a bank statement comes in (James, Dec 2026 – the accounts joined up:
// "all"; made-up clients and figures). Owed: INV-21 Mrs Ash £1,200, INV-22 Mr Birch £600, INV-23 Mr Cole £600 and
// INV-24 Mrs Cole £600 (each with VAT). The statement: "ASH J" £1,200 (surname, exact amount → INV-21); "PAYMENT 22" £300 (number,
// part payment → INV-22, still owed £300); "COLE" £600 (two Coles owe £600 → not sure, left as a suggestion);
// "SMITH" £999 (nothing fits → left). The list shows the two matched, and 🧾 Receipt opens the receipt.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const pad=n=>String(n).padStart(2,'0');const isoD=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());const uk=x=>pad(x.getDate())+'/'+pad(x.getMonth()+1)+'/'+x.getFullYear();
const D=(n)=>{const x=new Date();x.setDate(x.getDate()-n);return x;};
const sale=(id,n,cl,amt)=>`store["todos/${id}"]={kind:"sale",type:"invoice",number:"${n}",date:"${isoD(D(20))}",client:"${cl}",lines:[{d:"Work",a:${amt},vc:"S20",k:"lab"}],status:"awaiting",payments:[]};`;
const extra=sale('sd-a',21,'Mrs J Ash',1000)+sale('sd-b',22,'Mr Birch',500)+sale('sd-c',23,'Mr Cole',500)+sale('sd-d',24,'Mrs Cole',500);
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const csv=['Date,Type,Description,Paid out,Paid in,Balance',
 `${uk(D(6))},FPI,ASH J,,1200.00,6200.00`,
 `${uk(D(5))},FPI,PAYMENT 22,,300.00,6500.00`,
 `${uk(D(4))},FPI,COLE,,600.00,7100.00`,
 `${uk(D(3))},FPI,SMITH,,999.00,7999.00`].join('\r\n');
fs.writeFileSync('h785-bank.csv',csv);
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await ctx.route(/^https?:\/\//,r=>r.abort());
 const lastToast=()=>p.evaluate(()=>{const t=[...document.querySelectorAll('.toast')];return t.length?t[t.length-1].textContent:''});
 const st=()=>p.evaluate(()=>window.__st);
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.click('#tabs .tab[data-t=accounts]');await p.waitForTimeout(300);
 await p.click('#ac-tabs button[data-v=bank]');await p.waitForTimeout(200);
 await p.click('#ac-newacc');await p.waitForTimeout(200);await p.fill('#aa-n','Business account');await p.fill('#aa-b','Test Bank');await p.fill('#aa-l','1234');await p.click('#f-save');await p.waitForTimeout(400);
 await p.setInputFiles('#main .ac-file','h785-bank.csv');await p.waitForTimeout(1200);
 ok(/2 client payments matched/.test(await lastToast()),'two matched: '+await lastToast());
 const box=await p.innerText('.asa-box');
 ok(/INV-21 · Mrs J Ash[\s\S]*now paid/.test(box),'Mrs Ash: surname and the exact amount → INV-21, now paid');
 ok(/INV-22 · Mr Birch[\s\S]*still owed £300\.00/.test(box),'"PAYMENT 22" £300 → INV-22, part paid, £300 still owed');
 ok(!/Cole/.test(box)&&!/SMITH/i.test(box),'the Cole payment (two Coles owe £600) and Smith\'s are left alone');
 if(await p.isVisible('#nl-tog'))await p.evaluate(()=>document.getElementById('nl-tog').click());await p.waitForTimeout(500);await p.screenshot({path:'h785-matched.png'});
 const s=await st();
 ok(s['todos/sd-a'].payments.length===1&&s['todos/sd-a'].payments[0].amt===1200&&s['todos/sd-b'].payments[0].amt===300,'payments recorded on the invoices');
 ok(!s['todos/sd-c'].payments.length&&!s['todos/sd-d'].payments.length,'nothing on either Cole invoice');
 const tx=Object.values(s).filter(v=>v&&v.kind==='acctx').flatMap(v=>v.tx);
 ok(tx.find(t=>t.desc.startsWith('ASH J')).link.id==='sd-a'&&tx.find(t=>t.desc.startsWith('ASH J')).cat==='sales'&&!tx.find(t=>t.desc.startsWith('COLE')).link,'the bank lines linked and sorted as Sales; Cole\'s not');
 await p.click('.asa-rc >> nth=0');await p.waitForTimeout(800);
 ok(/Receipt/i.test(await p.innerText('body'))&&await p.isHidden('.asa-box'),'🧾 Receipt opens the receipt');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h785: ${bad} failed`:'h785: all passed');await b.close();process.exit(bad?1:0);
})();
