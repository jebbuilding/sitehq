// Mileage in your own vehicle (James, Dec 2026 – "build them"; made-up trips and figures). A sole trader with £20,000
// in this tax year and 9,990 miles already claimed. + Add a trip: 30 miles to 12 Marine Way → 10 miles at 45p and
// 20 at 25p, so £4,505.00 for 10,020 miles (9,990 × 45p = £4,495.50, + £4.50 + £5.00). The profit the tax is worked
// out on drops to £15,495.00. Picking the same job again fills in its 30 miles. ✕ then Take off? takes a trip off. Writes h794-miles.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const now=new Date();const pad=n=>String(n).padStart(2,'0');
const tyStart=(now.getMonth()>3||(now.getMonth()===3&&now.getDate()>=6))?now.getFullYear():now.getFullYear()-1;
const D=(n)=>{const x=new Date();x.setDate(x.getDate()-n);return x;};const uk=x=>pad(x.getDate())+'/'+pad(x.getMonth()+1)+'/'+x.getFullYear();
const extra=`store["todos/acct"]={kind:"acct",bizType:"sole"};store["todos/mileage"]={kind:"mileage",trips:[{id:"m0",date:"${tyStart}-04-10",why:"Earlier trips",miles:9990}]};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const csv=['Date,Type,Description,Paid out,Paid in,Balance',`${uk(D(3))},FPI,BIG JOB LTD,,20000.00,20000.00`].join('\r\n');
fs.writeFileSync('h794-bank.csv',csv);
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1300}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await ctx.route(/^https?:\/\//,r=>r.abort());
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.click('#tabs .tab[data-t=accounts]');await p.waitForTimeout(300);
 await p.click('#ac-tabs button[data-v=bank]');await p.waitForTimeout(200);
 await p.click('#ac-newacc');await p.waitForTimeout(200);await p.fill('#aa-n','Business account');await p.fill('#aa-b','Test Bank');await p.fill('#aa-l','1234');await p.click('#f-save');await p.waitForTimeout(400);
 await p.setInputFiles('#main .ac-file','h794-bank.csv');await p.waitForTimeout(1200);
 await p.evaluate(async()=>{const S=window.__S;for(const k of Object.keys(window.__st)){const r=window.__st[k];if(!r||r.kind!=='acctx')continue;await S.db.doc(k).update({tx:r.tx.map(t=>Object.assign({},t,{cat:'sales'}))});}});
 await p.waitForTimeout(300);
 await p.evaluate(()=>{const S=window.__S;S.otab='accounts';S.f.act='tx';window.render();});await p.waitForTimeout(400);
 ok(/9,990 miles\s*£4,495\.50/.test(await p.innerText('.mlg-card')),'9,990 miles so far: £4,495.50');
 await p.click('#mlg-add');await p.waitForTimeout(300);
 await p.selectOption('#mlg-s','12 Marine Way, Exmouth');await p.fill('#mlg-m','30');await p.fill('#mlg-w','Site meeting');
 await p.click('#f-save');await p.waitForTimeout(600);
 const card=await p.innerText('.mlg-card');
 ok(/10,020 miles\s*£4,505\.00/.test(card),'after 30 more: 10 at 45p and 20 at 25p → £4,505.00 for 10,020 miles');
 ok(/Marine Way[\s\S]*30 mi/.test(card),'the trip is listed');
 ok(/Profit so far this tax year\s*£15,495\.00/.test(await p.innerText('#main')),'the profit for the tax drops to £15,495.00');
 const st=await p.evaluate(()=>window.__st['todos/mileage']);
 ok(st&&st.trips.length===2&&st.trips[1].miles===30&&st.trips[1].site==='12 Marine Way, Exmouth','saved in todos/mileage');
 await p.click('#mlg-add');await p.waitForTimeout(300);
 await p.selectOption('#mlg-s','12 Marine Way, Exmouth');await p.waitForTimeout(100);
 ok(await p.inputValue('#mlg-m')==='30','picking the same job fills in its 30 miles');
 await p.click('#f-cancel');await p.waitForTimeout(300);
 if(await p.isVisible('#nl-tog'))await p.evaluate(()=>document.getElementById('nl-tog').click());await p.waitForTimeout(300);
 await p.evaluate(()=>{const S=window.__S;S.otab='accounts';S.f.act='tx';window.render();});await p.waitForTimeout(400);
 await p.locator('.mlg-card').screenshot({path:'h794-miles.png'});
 await p.click('.mlg-del[data-id=m0]');await p.waitForTimeout(100);ok(/Take off?/.test(await p.innerText('.mlg-del[data-id=m0]')),'✕ asks to be sure first');await p.click('.mlg-del[data-id=m0]');await p.waitForTimeout(500);
 ok(/30 miles\s*£13\.50/.test(await p.innerText('.mlg-card')),'taking off the earlier trips leaves 30 miles, £13.50');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h794: ${bad} failed`:'h794: all passed');await b.close();process.exit(bad?1:0);
})();
