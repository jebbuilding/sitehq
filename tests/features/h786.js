// Every cost on a job (James, Dec 2026 – the accounts joined up: "all"; made-up figures). Bank payments sorted as
// Materials or Hire with no job: "TRAVIS PERKINS" £240 two days after an order to Travis Perkins for 4 Rolle Road →
// "📍 4 Rolle Road? order PO9 to Travis Perkins"; "SKIP HIRE CO" today, when the only job on the timesheets is 12 Marine
// Way → "📍 12 Marine Way? the only job on the timesheets that day"; "B&Q" 40 days ago, nobody working → no guess.
// Bank › 📍 No job (3) lists them; "📍 Book 2 to the job suggested" books both; B&Q stays. Writes h786-nojob.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const pad=n=>String(n).padStart(2,'0');const isoD=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());
const D=(n)=>{const x=new Date();x.setDate(x.getDate()-n);return x;};
const M=isoD(D(0)).slice(0,7),M40=isoD(D(40)).slice(0,7),M2=isoD(D(2)).slice(0,7);
const tx={};const add=(d,o)=>{const m=d.slice(0,7);(tx[m]=tx[m]||[]).push(o);};
add(isoD(D(2)),{id:'t1',date:isoD(D(2)),desc:'TRAVIS PERKINS 4471',amt:-240,cat:'mat'});
add(isoD(D(0)),{id:'t2',date:isoD(D(0)),desc:'SKIP HIRE CO',amt:-180,cat:'hire'});
add(isoD(D(40)),{id:'t3',date:isoD(D(40)),desc:'B&Q 1234',amt:-60,cat:'mat'});
let extra='store["todos/acct"]={kind:"acct",accounts:[{id:"a1",name:"Business",bank:"Test Bank",opening:0}],rules:[]};'+
 'store["todos/po9"]={kind:"purchaseorder",number:"PO9",supName:"Travis Perkins",site:"4 Rolle Road, Exmouth",status:"sent",sentAt:'+D(4).getTime()+',created:'+D(4).getTime()+',lines:[{d:"Timber",q:10,p:20}],net:200};';
Object.entries(tx).forEach(([m,l])=>extra+=`store["todos/atx-a1-${m}"]={kind:"acctx",acc:"a1",month:"${m}",tx:${JSON.stringify(l)}};`);
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await ctx.route(/^https?:\/\//,r=>r.abort());
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.click('#tabs .tab[data-t=accounts]');await p.waitForTimeout(300);
 await p.click('#ac-tabs button[data-v=bank]');await p.waitForTimeout(300);
 ok(/📍 No job \(3\)/.test(await p.innerText('#ac-f')),'Bank has 📍 No job (3)');
 await p.click('#ac-f button[data-v=nojob]');await p.waitForTimeout(300);
 const row=async(txt)=>p.innerText(`.ac-tx:has-text("${txt}")`);
 ok(/📍 4 Rolle Road, Exmouth\?\s*order PO9 to Travis Perkins/.test(await row('TRAVIS PERKINS')),'Travis Perkins → 4 Rolle Road, from the order sent to them');
 ok(/📍 12 Marine Way, Exmouth\?\s*the only job on the timesheets that day/.test(await row('SKIP HIRE CO')),'the skip → 12 Marine Way, the only job on the timesheets that day');
 ok(!/📍/.test(await row('B&Q 1234')),'B&Q (nobody working that day) → no guess');
 ok(/Book 2 to the job suggested/.test(await p.innerText('#ac-nojall')),'📍 Book 2 to the job suggested');
 if(await p.isVisible('#nl-tog')){await p.evaluate(()=>document.getElementById('nl-tog').click());await p.waitForTimeout(500);await p.evaluate(()=>{const S=window.__S;S.otab='accounts';S.f.act='bank';S.f.acf='nojob';window.render()});await p.waitForTimeout(500);}
 await p.screenshot({path:'h786-nojob.png'});
 await p.click('#ac-nojall');await p.waitForTimeout(600);
 const all=Object.values(await p.evaluate(()=>window.__st)).filter(v=>v&&v.kind==='acctx').flatMap(v=>v.tx);
 ok(all.find(t=>t.id==='t1').site==='4 Rolle Road, Exmouth'&&all.find(t=>t.id==='t2').site==='12 Marine Way, Exmouth'&&!all.find(t=>t.id==='t3').site,'both booked to their job; B&Q left');
 ok(/📍 No job \(1\)/.test(await p.innerText('#ac-f')),'📍 No job (1) left');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h786: ${bad} failed`:'h786: all passed');await b.close();process.exit(bad?1:0);
})();
