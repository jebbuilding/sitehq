// Vans and plant joined up with the accounts (James, Dec 2026 – "all"; made-up vans and figures). Two vans: the
// Transit WF21 ABC (a service 200 days ago, £300, at 40,000 miles) and the Connect YX19 XYZ. The bank: "SHELL
// WF21ABC" £80 (its plate → the Transit), "BP GARAGE" £60 (no plate → not on a van yet) and "HSS HIRE" £150 (hire).
// A hire check says the HSS breaker went to 4 Rolle Road 5 days ago, so the hire payment is suggested for that job.
// 💷 What each van costs: the Transit £380 over the year; 🛣 Add mileage 44,000 → 4,000 miles, about 10p a mile; the BP
// one is put on the Connect with the picker.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const pad=n=>String(n).padStart(2,'0');const isoD=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());const uk=x=>pad(x.getDate())+'/'+pad(x.getMonth()+1)+'/'+x.getFullYear();
const D=(n)=>{const x=new Date();x.setDate(x.getDate()-n);return x;};
const extra=`store["equipment/vc1"]={kind:"vehicle",name:"Transit",info:{reg:"WF21 ABC"},log:[{id:"l1",date:"${isoD(D(200))}",what:"Service",miles:"40000",cost:"300",key:"service"}]};`+
 `store["equipment/vc2"]={kind:"vehicle",name:"Connect",info:{reg:"YX19 XYZ"}};`+
 `store["sheets/emp1/checks/hc789"]={kind:"hire",stage:"before",hireCo:"HSS Hire",asset:"Breaker",site:"4 Rolle Road, Exmouth",date:"${isoD(D(5))}",created:1};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {')
 .replace('function eqmView() {','window.__eqm=()=>eqmView();function eqmView() {').replace('function acJobWhy(t, all) {','window.__ajw=(t)=>acJobWhy(t);function acJobWhy(t, all) {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
ok(page_src.includes('window.__eqm=')&&page_src.includes('window.__ajw='),'test hooks found');
const csv=['Date,Type,Description,Paid out,Paid in,Balance',
 `${uk(D(4))},DEB,SHELL WF21ABC,80.00,,9920.00`,
 `${uk(D(3))},DEB,BP GARAGE,60.00,,9860.00`,
 `${uk(D(2))},DEB,HSS HIRE,150.00,,9710.00`].join('\r\n');
fs.writeFileSync('h789-bank.csv',csv);
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1200}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await ctx.route(/^https?:\/\//,r=>r.abort());
 const st=()=>p.evaluate(()=>window.__st);
 const txs=async()=>Object.values(await st()).filter(v=>v&&v.kind==='acctx').flatMap(v=>v.tx);
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.click('#tabs .tab[data-t=accounts]');await p.waitForTimeout(300);
 await p.click('#ac-tabs button[data-v=bank]');await p.waitForTimeout(200);
 await p.click('#ac-newacc');await p.waitForTimeout(200);await p.fill('#aa-n','Business account');await p.fill('#aa-b','Test Bank');await p.fill('#aa-l','1234');await p.click('#f-save');await p.waitForTimeout(400);
 await p.setInputFiles('#main .ac-file','h789-bank.csv');await p.waitForTimeout(1200);
 await p.evaluate(async()=>{const S=window.__S;for(const k of Object.keys(window.__st)){const r=window.__st[k];if(!r||r.kind!=='acctx')continue;const tx=r.tx.map(t=>Object.assign({},t,{cat:/HSS/.test(t.desc)?'hire':'veh'}));await S.db.doc(k).update({tx});}});
 await p.waitForTimeout(400);
 const hss=(await txs()).find(t=>/HSS/.test(t.desc));
 const why=await p.evaluate(t=>window.__ajw(t),hss);
 ok(why&&why.site==='4 Rolle Road, Exmouth'&&/hire check/.test(why.why),'the HSS hire payment → 4 Rolle Road, from the hire check: '+JSON.stringify(why));
 await p.evaluate(()=>window.__eqm());await p.waitForTimeout(400);
 await p.click('#eqm-cost');await p.waitForTimeout(400);
 const van=async(id)=>p.innerText(`.vco-van[data-e="${id}"]`);
 let t1=await van('vc1');
 ok(/Last 12 months\s*£380\.00/.test(t1),'Transit: £80 fuel (its plate) + £300 service = £380 over the year');
 ok(/1 bank payment £80\.00 · services and MOTs £300\.00/.test(t1),'Transit: what it\'s made of');
 ok(/Not on a van yet \(1\)/.test(await p.innerText('.vco')),'the BP payment (no plate, two vans) is not on a van yet');
 await p.click('.vco-mi[data-e="vc1"]');await p.waitForTimeout(300);
 await p.fill('#vco-m','44000');await p.click('#f-save');await p.waitForTimeout(900);
 t1=await van('vc1');
 ok(/A mile\s*£0\.10/.test(t1)&&/4,000 miles/.test(t1),'after a reading of 44,000: 4,000 miles, about 10p a mile');
 const k=await p.getAttribute('.vco-pick','data-k');
 await p.selectOption('.vco-pick','vc2');await p.waitForTimeout(900);
 ok((await txs()).find(t=>/BP GARAGE/.test(t.desc)).van==='vc2','BP payment put on the Connect');
 ok(/Last 12 months\s*£60\.00/.test(await van('vc2'))&&!/Not on a van yet/.test(await p.innerText('.vco')),'the Connect now £60, nothing left over');
 if(await p.isVisible('#nl-tog'))await p.evaluate(()=>document.getElementById('nl-tog').click());
 await p.evaluate(()=>window.__eqm());await p.waitForTimeout(300);await p.click('#eqm-cost');await p.waitForTimeout(400);
 await p.locator('.vco').screenshot({path:'h789-vans.png'});
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h789: ${bad} failed`:'h789: all passed');await b.close();process.exit(bad?1:0);
})();
