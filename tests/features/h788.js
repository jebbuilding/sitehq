// 💷 Money on Today – one line, "N money things to look at", no figures; tapping it lists them (James, Dec 2026 – the accounts joined up: "all"; made-up clients and figures). Owed:
// INV-31 Mrs Ash £1,200 sent 60 days ago (overdue). A CIS subbie, last month's CIS return not filed. VAT returns not
// marked as filed. A bank statement with three payments, none sorted, one for materials with no receipt. A limited
// company with money coming in, so there's tax to put aside. The card lists each; tapping one opens the right page.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const pad=n=>String(n).padStart(2,'0');const isoD=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());const uk=x=>pad(x.getDate())+'/'+pad(x.getMonth()+1)+'/'+x.getFullYear();
const D=(n)=>{const x=new Date();x.setDate(x.getDate()-n);return x;};
const extra=`store["todos/sd-h788"]={kind:"sale",type:"invoice",number:"31",date:"${isoD(D(60))}",client:"Mrs J Ash",lines:[{d:"Work",a:1000,vc:"S20",k:"lab"}],status:"awaiting",payments:[]};`+
 `store["todos/cissubs"]={kind:"cissubs",subs:{emp1:{cis:true,rate:"20"}}};`+
 `store["todos/acct"]={kind:"acct",bizType:"ltd"};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const csv=['Date,Type,Description,Paid out,Paid in,Balance',
 `${uk(D(9))},FPI,BIG JOB LTD,,30000.00,30000.00`,
 `${uk(D(8))},DEB,BUILDERS YARD,240.00,,29760.00`,
 `${uk(D(7))},DEB,CAFE,6.50,,29753.50`].join('\r\n');
fs.writeFileSync('h788-bank.csv',csv);
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1200}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await ctx.route(/^https?:\/\//,r=>r.abort());
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.click('#tabs .tab[data-t=accounts]');await p.waitForTimeout(300);
 await p.click('#ac-tabs button[data-v=bank]');await p.waitForTimeout(200);
 await p.click('#ac-newacc');await p.waitForTimeout(200);await p.fill('#aa-n','Business account');await p.fill('#aa-b','Test Bank');await p.fill('#aa-l','1234');await p.click('#f-save');await p.waitForTimeout(400);
 await p.setInputFiles('#main .ac-file','h788-bank.csv');await p.waitForTimeout(1200);
 /* the builders' yard one is materials, with no receipt; the rest left unsorted */
 await p.evaluate(async()=>{const S=window.__S;const all=Object.values(window.__st).filter(v=>v&&v.kind==='acctx');for(const r of all){const k=Object.keys(window.__st).find(x=>window.__st[x]===r);const tx=r.tx.map(t=>/BUILDERS/.test(t.desc)?Object.assign({},t,{cat:'mat'}):t);await S.db.doc(k).update({tx});}});
 await p.waitForTimeout(400);
 await p.click('#nl-tog');await p.waitForTimeout(600);
 if(!(await p.isVisible('.nl-today')))await p.evaluate(()=>{const S=window.__S;S.otab='today';window.render();});await p.waitForTimeout(400);
 const note=await p.innerText('#mny-note');
 ok(/5 money things to look at/.test(note)&&!/£/.test(note),'Today has one line, 5 money things to look at, with no figures: '+note);
 await p.locator('#mny-note').screenshot({path:'h788-note.png'});
 await p.click('#mny-note');await p.waitForTimeout(300);
 const card=await p.innerText('.dimbox .mny-card');
 ok(/1 invoice overdue – £1,200\.00 owed to you/.test(card),'overdue: 1 invoice, £1,200 owed');
 ok(/CIS return for .+ – due/.test(card),'last month\'s CIS return, with its due day');
 ok(/VAT return/.test(card),'the VAT return(s) not filed');
 ok(/2 bank payments not sorted/.test(card),'2 bank payments not sorted');
 ok(/1 payment out with no receipt/.test(card),'1 payment out with no receipt');
 ok(/Put aside for tax, VAT.* so far\s*£[1-9]/.test(card),'what to put aside, in pounds: '+(card.match(/Put aside[^\n]*\n?[^\n]*/)||[''])[0]);
 await p.locator('.dimbox').screenshot({path:'h788-money.png'});
 await p.click('.mny-row[data-k=od]');await p.waitForTimeout(400);
 ok(await p.evaluate(()=>window.__S.otab==='accounts'&&window.__S.f.act==='gp'),'tapping the overdue line opens Getting paid');
 await p.evaluate(()=>{const S=window.__S;S.otab='today';window.render();});await p.waitForTimeout(400);await p.click('#mny-note');await p.waitForTimeout(300);
 await p.click('.mny-row[data-k=cis]');await p.waitForTimeout(400);
 ok(await p.evaluate(()=>window.__S.otab==='cis'&&window.__S.f.cisv==='month'),'tapping the CIS line opens that month\'s CIS return');
 await p.evaluate(()=>{const S=window.__S;S.otab='today';window.render();});await p.waitForTimeout(400);await p.click('#mny-note');await p.waitForTimeout(300);
 await p.click('#mny-aside');await p.waitForTimeout(400);
 ok(await p.evaluate(()=>window.__S.otab==='accounts'&&window.__S.f.act==='tx'),'tapping put aside opens 💰 Tax');
 ok(!(await p.locator('.dimask').count()),'and the list closes');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h788: ${bad} failed`:'h788: all passed');await b.close();process.exit(bad?1:0);
})();
