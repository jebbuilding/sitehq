// Year-end pack for the accountant (James, Dec 2026 – "build them"; made-up company and figures). A limited company,
// year end 31 March. In the last finished year: £50,000 in from a client, £8,000 of materials, a van bought for
// £12,000, a £10,000 dividend (voucher 1), and one payment not sorted. Invoice INV-41 (£6,000) was sent before the
// year end and paid after it, so it was owed at the year end. 📦 Year-end pack → the PDF has the profit and loss
// (income £50,000, costs £20,045 with the van in vans and the £45 not sorted, profit £29,955), the bank at the year end, INV-41 owed to
// you, the van under big purchases, the dividend with its voucher, and "1 bank payment not sorted". Writes h793-pack.pdf.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const now=new Date();const pad=n=>String(n).padStart(2,'0');
let endY=now.getFullYear();if(`${endY}-03-31`>=`${endY}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`)endY--;
const TO=`${endY}-03-31`,FROM=`${endY-1}-04-01`;
const d=(m,dd,y)=>`${pad(dd)}/${pad(m)}/${y}`;
const extra=`store["todos/acct"]={kind:"acct",bizType:"ltd",yearEnd:"03-31"};store["todos/sd-h793"]={kind:"sale",type:"invoice",number:"41",date:"${endY}-03-10",client:"Mrs Test",lines:[{d:"Work",a:5000,vc:"S20",k:"lab"}],status:"awaiting",payments:[{date:"${endY}-04-20",amt:6000}]};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({YEP});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const csv=['Date,Type,Description,Paid out,Paid in,Balance',
 `${d(6,1,endY-1)},FPI,BIG JOB LTD,,50000.00,50000.00`,
 `${d(7,1,endY-1)},DEB,BUILDERS YARD,8000.00,,42000.00`,
 `${d(8,1,endY-1)},DEB,VAN DEALER,12000.00,,30000.00`,
 `${d(9,1,endY-1)},FPO,J BRAY DIV,10000.00,,20000.00`,
 `${d(10,1,endY-1)},DEB,MYSTERY SHOP,45.00,,19955.00`].join('\r\n');
fs.writeFileSync('h793-bank.csv',csv);
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1300}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});return r.abort();});
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const S=window.__S;await S.db.doc('settings/app').update({company:Object.assign({},(S.settings||{}).company,{name:'Test Building Ltd',companyNo:'01234567'})});});
 await p.click('#tabs .tab[data-t=accounts]');await p.waitForTimeout(300);
 await p.click('#ac-tabs button[data-v=bank]');await p.waitForTimeout(200);
 await p.click('#ac-newacc');await p.waitForTimeout(200);await p.fill('#aa-n','Business account');await p.fill('#aa-b','Test Bank');await p.fill('#aa-l','1234');await p.click('#f-save');await p.waitForTimeout(400);
 await p.setInputFiles('#main .ac-file','h793-bank.csv');await p.waitForTimeout(1200);
 await p.evaluate(async()=>{const S=window.__S;for(const k of Object.keys(window.__st)){const r=window.__st[k];if(!r||r.kind!=='acctx')continue;const tx=r.tx.map(t=>{const x=Object.assign({},t);delete x.cat;delete x.link;return Object.assign(x,/BIG JOB/.test(t.desc)?{cat:'sales'}:/BUILDERS/.test(t.desc)?{cat:'mat',rcpt:'r1'}:/VAN/.test(t.desc)?{cat:'veh',rcpt:'r2'}:/BRAY/.test(t.desc)?{cat:'draw',drw:'div',divNo:1}:{});});await S.db.doc(k).update({tx});}});
 await p.waitForTimeout(400);
 await p.click('#ac-yep');await p.waitForTimeout(300);
 ok(await p.inputValue('#yep-end')===TO,'the last finished year end is filled in: '+TO);
 await p.click('#yep-csv');await p.click('#f-save');await p.waitForTimeout(1500);
 ok(await p.isVisible('#fileview')&&/Year-end pack/.test(await p.innerText('#fv-title')),'the pack opens to look at');
 const raw=await p.evaluate(async([f,t])=>{const r=await window.__T().YEP.pdf(f,t);const u=new Uint8Array(await r.blob.arrayBuffer());let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return s;},[FROM,TO]);
 fs.writeFileSync('h793-pack.pdf',Buffer.from(raw,'latin1'));
 ok(/Year-end pack/.test(raw)&&/Test Building Ltd/.test(raw)&&/1 April \d{4} to 31 March \d{4}/.test(raw),'the pack for the year, with the company');
 ok(/50,000\.00/.test(raw)&&/20,045\.00/.test(raw)&&/Profit before tax/.test(raw)&&/29,955\.00/.test(raw),'income £50,000, costs £20,045 (the £45 not sorted counts), profit £29,955');
 ok(/Vans, fuel and travel/.test(raw)&&/12,000\.00/.test(raw),'the van in the costs and under big purchases');
 ok(/41 Mrs Test/.test(raw)&&/6,000\.00/.test(raw),'INV-41 (paid after the year end) owed to you at the year end');
 ok(/voucher 1/.test(raw)&&/10,000\.00/.test(raw),'the dividend with its voucher');
 ok(/1 bank payment not sorted/.test(raw),'one bank payment still to sort');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h793: ${bad} failed`:'h793: all passed');await b.close();process.exit(bad?1:0);
})();
