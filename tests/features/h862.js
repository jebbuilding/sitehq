// 👛 Payroll checks itself before a pay run can be finished (James, 23 Dec 2026, made-up figures: "can you not get it how
// it should be without the accountant"): wrong-looking pay has to be ticked, and what was ticked is kept; a tax code or tax
// year SiteHQ can't work out stops it. Clock fixed at 15 Dec 2026. Writes h862-ask.png, h862-phone.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra=`store["todos/payroll"]={kind:"payroll",freq:"monthly",people:{emp1:{on:true,basis:"salary",salary:36000,taxCode:"1257L",letter:"A",eePen:5,erPen:3},emp2:{on:true,basis:"salary",salary:36000,taxCode:"1257L",wk1:true,letter:"A",eePen:5,erPen:3}}};
store["todos/payrates"]={kind:"payrates",per:{emp1:15}};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
const clock='<script>(()=>{const R=Date,off=new R(2026,11,15,10,0,0)-R.now();window.Date=class extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+off)}static now(){return R.now()+off}};})()</'+'script>';
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1150,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','1')}catch(e){}});
 await ctx.route(/^https?:\/\//,r=>r.request().url().includes('jspdf')?r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')}):r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:'<!doctype html><html><head><meta charset=utf8>'+clock+'</head><body>'+fake(true)+page_src+'</body></html>'}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 const w=n=>p.waitForTimeout(n);const main=()=>p.innerText('#main');const st=k=>p.evaluate(k=>window.__st[k]&&JSON.parse(JSON.stringify(window.__st[k])),k);
 const view=async v=>{await p.evaluate(v=>{const S=window.__S;S.otab='accounts';S.f.act='pay';S.f.pyrv=v;window.render()},v);await w(400);};
 const card=id=>p.innerText('.pyr-p[data-id='+id+']');
 const amt=(t,re)=>{const m=t.match(new RegExp(re+'\\s*(-?£[\\d,.]+)'));return m?+m[1].replace(/[£,]/g,''):null;};
 const save=async(re,f)=>{const b=await p.evaluate(async re=>{const x=(window.__dl||[]).filter(x=>new RegExp(re).test(x.filename)).pop();return x?[...new Uint8Array(await x.data.arrayBuffer())]:null},re);if(b)fs.writeFileSync(f,Buffer.from(b));return b?Buffer.from(b).toString('latin1'):'';};
 const set=async o=>{await p.evaluate(async o=>{const c=window.__st['todos/payroll'];const P=Object.assign({},c.people);for(const k in o.people||{})P[k]=Object.assign({},P[k],o.people[k]);await window.__S.db.doc('todos/payroll').set(Object.assign({},c,o,{people:P}))},o);await w(500);};
 try{await p.goto('https://sitehq.test/');await w(2000);await p.keyboard.press('Escape');

 await p.evaluate(async()=>{const S=window.__S,db=S.db;await db.doc("sheets/emp1").update({details:Object.assign({},(S.team.emp1||{}).details||{},{empType:"employed",dob:"1990-05-01"})});});
 const start=o=>({ty:2026,from:"us",ok:true,gross:24000,tax:3122.6,eeNI:1249.28,eePen:793.6,erPen:595.2,...o});
 const fin=async()=>{await p.click("#pyr-fin");await w(500);};
 const runs=()=>p.evaluate(()=>Object.keys(window.__st).filter(k=>/^todos\/payrun-/.test(k)).length);
 /* everything right: nothing to say */
 await p.evaluate(async()=>{const S=window.__S;await S.db.doc("sheets/emp1").update({details:Object.assign({},S.team.emp1.details,{ni:"QQ123456C"})})});
 await set({penHow:"ras",people:{emp1:{penBasis:"band",start:start()},emp2:{on:false}}});
 await view("run");let t=await card("emp1");ok(await p.locator(".pyr-p[data-id=emp1] .tag.bad").count()===0,"set up right: nothing to check – "+(await p.locator(".pyr-p[data-id=emp1] .tag.bad").allInnerTexts()).join(" | "));
 /* the settings aren't how the pension works, and the two pensions are mixed up */
 await set({penHow:"",people:{emp1:{penBasis:"",start:start({eePen:595.2,erPen:0,eeNI:900})}}});t=await card("emp1");
 ok(/Check their pension: £595\.20 came off earlier this year, but the way it's set up now it would have been about £1,200\.00/.test(t),"the pension taken so far doesn't fit the settings");
 ok(/nothing is in for earlier this year, and it would be about £720\.00/.test(t),"nothing in for the firm's own pension");
 ok(/National Insurance from earlier this year: £900\.00 doesn't go with £24,000\.00 of pay \(about £1,249\.28/.test(t),"nor does the NI");
 ok(/Say how your pension gets its tax relief/.test(t),"and it asks how the tax relief works");
 await fin();ok(await p.isVisible(".pck-t"),"finishing asks about each one");await p.screenshot({path:"h862-ask.png"});
 await p.click("#f-save");await w(300);ok(/Tick each one/.test(await p.innerText("#f-err"))&&await runs()===0,"it won't finish with any left unticked");
 await p.setViewportSize({width:390,height:844});await w(200);ok(await p.evaluate(()=>document.documentElement.scrollWidth)<=391,"fits a phone");ok(await p.evaluate(()=>[...document.querySelectorAll(".pck-l span")].every(e=>e.getBoundingClientRect().right<=390)),"every line can be read in full");await p.screenshot({path:"h862-phone.png"});await p.setViewportSize({width:1150,height:1000});
 await p.click("#f-cancel");await w(300);
 /* age and NI letter */
 await p.evaluate(async()=>{const S=window.__S;await S.db.doc("sheets/emp1").update({details:Object.assign({},S.team.emp1.details,{dob:"2007-05-01"})})});await w(300);
 await set({penHow:"ras",people:{emp1:{penBasis:"band",start:start()}}});t=await card("emp1");ok(/under 21, so their NI letter should probably be M/.test(t),"under 21 on letter A");
 /* a Scottish code stops it */
 await set({people:{emp1:{taxCode:"S1257L"}}});await fin();ok(/can't be finished yet/.test(await p.innerText("#form"))&&/can't work out tax code S1257L/.test(await p.innerText("#form"))&&!(await p.locator(".pck-t").count()),"a tax code it can't do stops it");await p.click("#f-save");await w(300);ok(await runs()===0,"nothing finished");
 /* so does a year it has no rates for */
 await set({people:{emp1:{taxCode:"1257L",wk1:true}}});await p.evaluate(()=>{window.__S.f.pyrPick={ty:2027,n:1};window.render()});await w(400);await fin();ok(/rates for 2026\/27, and this pay run is in 2027\/28/.test(await p.innerText("#form")),"next tax year stops it until the rates are in");await p.click("#f-cancel");await w(300);
 /* ticked, finished and kept */
 await set({people:{emp1:{wk1:false}}});await p.evaluate(()=>{window.__S.f.pyrPick=null;window.render()});await w(400);
 await fin();for(const x of await p.locator(".pck-t").all())await x.check();await p.click("#f-save");await w(1200);
 const r=await p.evaluate(()=>{const k=Object.keys(window.__st).find(k=>/^todos\/payrun-/.test(k));return k&&window.__st[k]});
 ok(r&&r.checks.length===1&&/: They're under 21/.test(r.checks[0])&&r.lines[0].net===2354.24,"finished, with what was ticked kept on it");
 }catch(e){console.log("ERR",e.message);bad++;await p.screenshot({path:"h862-err.png"}).catch(()=>{});}
 console.log(bad?"FAILED "+bad:"ALL OK");await b.close();process.exit(bad?1:0);})();
