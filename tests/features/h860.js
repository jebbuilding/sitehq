// 👛 Payroll matches an accountant's payslip to the penny (James, 23 Dec 2026: "take home should come to…", made-up
// figures here): the tax-free pay is worked out HMRC's way, and earlier pay and tax that don't go together are pointed out.
// Clock fixed at 15 Dec 2026. Writes h860-start.png.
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
 /* £3,000 a month: 8 months is £24,000, less 8 x £1,048.26 = £15,613 at 20% = £3,122.60; 9 months £17,565 = £3,513.00 */
 const start=o=>({ty:2026,from:"us",ok:true,gross:24000,tax:3122.6,eeNI:1249.28,eePen:793.6,erPen:595.2,...o});
 await set({penHow:"ras",people:{emp1:{penBasis:"band",start:start()},emp2:{on:false}}});
 await view("run");let t=await card("emp1");
 ok(amt(t,"Tax")===-390.4,"tax £390.40, to HMRC's penny (it was £390.60) – "+amt(t,"Tax"));
 ok(amt(t,"National Insurance")===-156.16&&amt(t,"Pension")===-99.2,"NI £156.16; pension £99.20: 5% of £2,480, less the 20% the provider adds");
 ok(amt(t,"Take-home pay")===2354.24,"take-home £2,354.24 – "+amt(t,"Take-home pay"));
 ok(!/Check the figures from earlier/.test(t),"no warning when the earlier pay and tax go together");
 /* two digits swapped in the pay */
 await set({people:{emp1:{start:start({gross:20400})}}});t=await card("emp1");
 ok(/Check the figures from earlier this year: on £20,400\.00 the tax to month 8 should be about £2,402\.60, not £3,122\.60/.test(t),"a pay figure typed wrong is pointed out");
 await p.click(".pyr-p[data-id=emp1] .pyr-st");await w(400);
 ok(await p.isVisible("#pyr-sodd .notice"),"and in the form");await p.screenshot({path:"h860-start.png"});
 ok(await p.inputValue("#pyr-s-erPen")==="595.20","there's a box for your own pension too");
 await p.fill("#pyr-s-gross","24000");await w(100);ok(!(await p.locator("#pyr-sodd .notice").count()),"it goes as soon as it's put right");
 await p.click("#f-save");await w(600);t=await card("emp1");ok(amt(t,"Take-home pay")===2354.24,"and the pay comes right");
 /* month 1 codes are taxed on the month alone, so nothing to compare */
 await set({people:{emp1:{wk1:true,start:start({gross:20400})}}});t=await card("emp1");ok(!/Check the figures/.test(t)&&amt(t,"Tax")===-390.2,"month 1: £390.20 and no warning – "+amt(t,"Tax"));
 }catch(e){console.log("ERR",e.message);bad++;}
 console.log(bad?"FAILED "+bad:"ALL OK");await b.close();process.exit(bad?1:0);})();
