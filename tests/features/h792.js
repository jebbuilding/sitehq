// Dividend paperwork (James, Dec 2026 – "build them"; made-up company and figures). A limited company with £60,000 in
// and £10,000 of materials; "J BRAY DIV" £15,000 marked a dividend. 🙋 Your own pay lists it under the paperwork with
// "No minutes or voucher yet". 👥 Shareholders: James Bray 60 shares, Pat Bray 40. 📄 Minutes & voucher, total
// £25,000 (the £15,000 was James's share) → voucher no. 1 saved on the bank line, and the PDF has the minutes and a
// voucher each: James £15,000.00, Pat £10,000.00, £250.00 a share. Writes h792-div.pdf and h792-pay.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const pad=n=>String(n).padStart(2,'0');const uk=x=>pad(x.getDate())+'/'+pad(x.getMonth()+1)+'/'+x.getFullYear();
const D=(n)=>{const x=new Date();x.setDate(x.getDate()-n);return x;};
const extra=`store["todos/acct"]={kind:"acct",bizType:"ltd"};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({DVP});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const csv=['Date,Type,Description,Paid out,Paid in,Balance',
 `${uk(D(9))},FPI,BIG JOB LTD,,60000.00,60000.00`,
 `${uk(D(8))},DEB,BUILDERS YARD,10000.00,,50000.00`,
 `${uk(D(7))},FPO,J BRAY DIV,15000.00,,35000.00`].join('\r\n');
fs.writeFileSync('h792-bank.csv',csv);
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1400}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});return r.abort();});
 const txs=async()=>Object.values(await p.evaluate(()=>window.__st)).filter(v=>v&&v.kind==='acctx').flatMap(v=>v.tx);
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const S=window.__S;await S.db.doc('settings/app').update({company:Object.assign({},(S.settings||{}).company,{name:'Test Building Ltd',companyNo:'01234567',address:'1 Test Street, Exmouth'})});});await p.waitForTimeout(300);
 await p.click('#tabs .tab[data-t=accounts]');await p.waitForTimeout(300);
 await p.click('#ac-tabs button[data-v=bank]');await p.waitForTimeout(200);
 await p.click('#ac-newacc');await p.waitForTimeout(200);await p.fill('#aa-n','Business account');await p.fill('#aa-b','Test Bank');await p.fill('#aa-l','1234');await p.click('#f-save');await p.waitForTimeout(400);
 await p.setInputFiles('#main .ac-file','h792-bank.csv');await p.waitForTimeout(1200);
 await p.evaluate(async()=>{const S=window.__S;for(const k of Object.keys(window.__st)){const r=window.__st[k];if(!r||r.kind!=='acctx')continue;const tx=r.tx.map(t=>Object.assign({},t,/BIG JOB/.test(t.desc)?{cat:'sales'}:/BUILDERS/.test(t.desc)?{cat:'mat'}:{cat:'draw',drw:'div'}));await S.db.doc(k).update({tx});}});
 await p.waitForTimeout(400);
 await p.evaluate(()=>{const S=window.__S;S.otab='accounts';S.f.act='tx';window.render();});await p.waitForTimeout(400);
 let card=await p.innerText('.ypy-card');
 ok(/Dividends this tax year – the paperwork/.test(card)&&/No minutes or voucher yet/.test(card),'the dividend listed with no paperwork yet');
 await p.click('#dvp-holders');await p.waitForTimeout(300);
 await p.fill('#dvp-n0','James Bray');await p.fill('#dvp-s0','60');await p.fill('#dvp-n1','Pat Bray');await p.fill('#dvp-s1','40');
 await p.click('#f-save');await p.waitForTimeout(500);
 ok(/Shareholders: James Bray \(60\), Pat Bray \(40\)/.test(await p.innerText('.ypy-card')),'shareholders saved: James 60, Pat 40');
 await p.click('.dvp-go');await p.waitForTimeout(300);
 await p.fill('#dvp-tot','25000');
 await p.click('#f-save');await p.waitForTimeout(1500);
 const t=(await txs()).find(x=>/J BRAY DIV/.test(x.desc));
 ok(t.divNo===1&&t.divTotal===25000&&t.divBy==='James Bray'&&t.divKind==='interim','saved on the bank line: voucher no. 1, £25,000 interim, signed James Bray');
 ok(/✓ Voucher no\. 1, declared/.test(await p.innerText('.ypy-card')),'the card says voucher no. 1');
 const raw=await p.evaluate(async(k)=>{const t=window.__S.acctx.flatMap(m=>m.tx.map(x=>Object.assign({rec:m.id},x))).find(x=>/J BRAY DIV/.test(x.desc));const r=await window.__T().DVP.pdf(t);const u=new Uint8Array(await r.blob.arrayBuffer());let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return {s,name:r.name};});
 fs.writeFileSync('h792-div.pdf',Buffer.from(raw.s,'latin1'));
 const txt=raw.s;
 ok(/Minutes of a meeting of the directors/.test(txt)&&/Test Building Ltd/.test(txt)&&/01234567/.test(txt),'the minutes, with the company and its number');
 ok(/interim dividend of \\243250\.00 a share on the 100 ordinary shares/.test(txt)||/interim dividend of .250\.00 a share on the 100/.test(txt),'£250.00 a share on 100 shares');
 ok(/Dividend voucher no\. 1-1/.test(txt)&&/Dividend voucher no\. 1-2/.test(txt),'a voucher for each shareholder');
 ok(/15,000\.00/.test(txt)&&/10,000\.00/.test(txt)&&/25,000\.00/.test(txt),'James £15,000.00, Pat £10,000.00, £25,000.00 in all');
 await p.evaluate(()=>{['viewer','fileview'].forEach(i=>{const v=document.getElementById(i);if(v)v.hidden=true;});});
 if(await p.isVisible('#nl-tog'))await p.evaluate(()=>document.getElementById('nl-tog').click());await p.waitForTimeout(300);
 await p.evaluate(()=>{const S=window.__S;S.otab='accounts';S.f.act='tx';window.render();});await p.waitForTimeout(400);
 await p.locator('.ypy-card').screenshot({path:'h792-pay.png'});
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h792: ${bad} failed`:'h792: all passed');await b.close();process.exit(bad?1:0);
})();
