// Your own pay (James, Dec 2026 – the accounts joined up: "all"; made-up figures). A limited company: £60,000 in,
// £10,000 out on materials, so £50,000 profit, £9,500 corporation tax, £40,500 left. Paid out to "J BRAY DIV" £15,000
// and "J BRAY" £2,000, both sorted as drawings and not said yet. Marked as a dividend and a loan: tax on the dividend
// at a £12,570 salary (15,000 − 500) × 10.75% = £1,558.75; £33,000 in the bank covers what to keep aside. Then the
// dividend made £45,000: more than the profit after tax → warned; tax £37,700 × 10.75% + £6,800 × 35.75% = £6,483.75.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const pad=n=>String(n).padStart(2,'0');const uk=x=>pad(x.getDate())+'/'+pad(x.getMonth()+1)+'/'+x.getFullYear();
const D=(n)=>{const x=new Date();x.setDate(x.getDate()-n);return x;};
const extra=`store["todos/acct"]={kind:"acct",bizType:"ltd"};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const csv=['Date,Type,Description,Paid out,Paid in,Balance',
 `${uk(D(9))},FPI,BIG JOB LTD,,60000.00,60000.00`,
 `${uk(D(8))},DEB,BUILDERS YARD,10000.00,,50000.00`,
 `${uk(D(7))},FPO,J BRAY DIV,15000.00,,35000.00`,
 `${uk(D(6))},FPO,J BRAY,2000.00,,33000.00`].join('\r\n');
fs.writeFileSync('h790-bank.csv',csv);
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1400}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await ctx.route(/^https?:\/\//,r=>r.abort());
 const txs=async()=>Object.values(await p.evaluate(()=>window.__st)).filter(v=>v&&v.kind==='acctx').flatMap(v=>v.tx);
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.click('#tabs .tab[data-t=accounts]');await p.waitForTimeout(300);
 await p.click('#ac-tabs button[data-v=bank]');await p.waitForTimeout(200);
 await p.click('#ac-newacc');await p.waitForTimeout(200);await p.fill('#aa-n','Business account');await p.fill('#aa-b','Test Bank');await p.fill('#aa-l','1234');await p.click('#f-save');await p.waitForTimeout(400);
 await p.setInputFiles('#main .ac-file','h790-bank.csv');await p.waitForTimeout(1200);
 await p.evaluate(async()=>{const S=window.__S;for(const k of Object.keys(window.__st)){const r=window.__st[k];if(!r||r.kind!=='acctx')continue;const tx=r.tx.map(t=>Object.assign({},t,{cat:/BIG JOB/.test(t.desc)?'sales':/BUILDERS/.test(t.desc)?'mat':'draw'}));await S.db.doc(k).update({tx});}});
 await p.waitForTimeout(400);
 await p.evaluate(()=>{const S=window.__S;S.otab='accounts';S.f.act='tx';window.render();});await p.waitForTimeout(400);
 let card=await p.innerText('.ypy-card');
 ok(/Taken out this tax year\s*£17,000\.00/.test(card),'£17,000 taken out this tax year');
 ok(/Say what each one was \(2\)/.test(card),'two to say what they were');
 await p.click('.ypy-row:has-text("J BRAY DIV") button[data-v=div]');await p.waitForTimeout(500);
 await p.click('.ypy-row:has-text("J BRAY") button[data-v=loan]');await p.waitForTimeout(500);
 const t=await txs();
 ok(t.find(x=>x.desc.startsWith('J BRAY DIV')).drw==='div'&&t.find(x=>/^J BRAY( ·|$)/.test(x.desc)).drw==='loan','saved on the bank lines: dividend and loan');
 card=await p.innerText('.ypy-card');
 ok(/As dividends\s*£15,000\.00/.test(card)&&/Director's loan you owe the company\s*£2,000\.00/.test(card),'£15,000 dividends, £2,000 director\'s loan');
 ok(/Profit left after corporation tax\s*£40,500\.00/.test(card),'profit after corporation tax £40,500');
 ok(!/more than the profit left/.test(card),'£15,000 is within the profit: no warning');
 ok(/Tax on your dividends[^\n]*\s*£1,558\.75/.test(card),'tax on £15,000 of dividends with a £12,570 salary: (15,000 − 500) × 10.75% = £1,558.75');
 ok(/In the bank £33,000\.00 – to keep aside £[\d,.]+\s*✓ Enough/.test(card),'£33,000 in the bank covers what to keep aside');
 /* a much bigger dividend: more than the profit after tax */
 await p.evaluate(async()=>{const S=window.__S;for(const k of Object.keys(window.__st)){const r=window.__st[k];if(!r||r.kind!=='acctx')continue;const tx=r.tx.map(t=>t.desc.startsWith('J BRAY DIV')?Object.assign({},t,{amt:-45000}):t);await S.db.doc(k).update({tx});}});
 await p.waitForTimeout(500);await p.evaluate(()=>window.render());await p.waitForTimeout(300);
 card=await p.innerText('.ypy-card');
 ok(/more than the profit left after tax/.test(card),'£45,000 of dividends: warned it is more than the profit after tax');
 ok(/Tax on your dividends[^\n]*\s*£6,483\.75/.test(card),'tax on £45,000: £37,700 × 10.75% + £6,800 × 35.75% = £6,483.75');
 if(await p.isVisible('#nl-tog'))await p.evaluate(()=>document.getElementById('nl-tog').click());await p.waitForTimeout(300);
 await p.evaluate(()=>{const S=window.__S;S.otab='accounts';S.f.act='tx';window.render();});await p.waitForTimeout(400);
 await p.locator('.ypy-card').screenshot({path:'h790-pay.png'});
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h790: ${bad} failed`:'h790: all passed');await b.close();process.exit(bad?1:0);
})();
