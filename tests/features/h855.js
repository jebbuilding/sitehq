// 📅 Staff month (James, Dec 2026, made-up figures: "for employed staff i need to see the totals for the month that they
// have worked and it auto goes over to the accounts so I can see an overview and add in days or change things as needed").
// The clock is fixed at 15 Dec 2026. November: Sam, £15 an hour, 5 days worked, 2 days' holiday, 1 sick, 13 working days
// with nothing logged → 40 h, £840. + Add days puts the 13 in at once; extras; the monthly pay run and the Accounts
// overview have the same figures; a later change is flagged. Writes h855-all.png, h855-one.png, h855-add.png,
// h855-over.png, h855-phone.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra=`store["todos/payroll"]={kind:"payroll",freq:"monthly",people:{emp1:{on:true,basis:"hours",taxCode:"1257L",letter:"A",eePen:5,erPen:3}}};
store["todos/payrates"]={kind:"payrates",per:{emp1:15}};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
const clock='<script>(()=>{const R=Date,off=new R(2026,11,15,10,0,0)-R.now();window.Date=class extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+off)}static now(){return R.now()+off}};})()</'+'script>';
/* the checks before finishing (sales/pay-checks.js): tick the lot */
const tick=async p=>{await p.waitForTimeout(300);const n=await p.locator('.pck-t').count();for(let i=0;i<n;i++)await p.locator('.pck-t').nth(i).check();if(n)await p.click('#f-save');};
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1150,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','1')}catch(e){}});
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:'<!doctype html><html><head><meta charset=utf8>'+clock+'</head><body>'+fake(true)+page_src+'</body></html>'}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 const main=()=>p.innerText('#main');const w=n=>p.waitForTimeout(n);
 try{await p.goto('https://sitehq.test/');await w(2000);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const S=window.__S,db=S.db;
  await db.doc('sheets/emp1').update({details:Object.assign({},(S.team.emp1||{}).details||{},{empType:'employed'})});
  for(const d of ['02','03','04','05','06'])await db.doc('sheets/emp1/entries/n'+d).set({type:'hours',date:'2026-11-'+d,job:'12 Marine Way, Exmouth',start:'08:00',finish:'16:30',breakMin:30,hours:8,approved:d!=='06',created:1});
  await db.doc('sheets/emp1/signoffs/l1').set({type:'leave',leaveType:'holiday',from:'2026-11-09',to:'2026-11-10',status:'approved',created:1});
  await db.doc('sheets/emp1/signoffs/l2').set({type:'leave',leaveType:'sick',from:'2026-11-11',to:'2026-11-11',status:'approved',created:1});
  await db.doc('sheets/emp1/signoffs/l3').set({type:'leave',leaveType:'holiday',from:'2026-11-12',to:'2026-11-12',status:'pending',created:1});
 });await w(600);
 await p.evaluate(()=>{const S=window.__S;S.otab='timesheets';window.render()});await w(400);
 if(await p.locator('#smo-ts').count())await p.evaluate(()=>document.getElementById('smo-ts').click());else ok(false,'the button on Timesheets');
 await w(500);ok(await p.isVisible('#smo-prev'),'📅 Staff month totals on Timesheets opens it in Accounts › Payroll');
 let t=await main();ok(/December 2026/.test(t)&&/2 bank holidays/.test(t),'December so far, with the two bank holidays');
 await p.click('#smo-prev');await w(300);
 let r=await p.innerText('.smo-row[data-id=emp1]');
 ok(/5 days · 40(\.0+)? h worked/.test(r)&&/2 days holiday/.test(r)&&/1 day sick/.test(r)&&/£840\.00/.test(r),'November: 5 days, 40 h, 2 days holiday, 1 sick, £840 – '+r.replace(/\n/g,' | '));
 ok(/13 working days with nothing logged/.test(r)&&/Sick pay not put in/.test(r),'the 13 empty working days and the sick pay flagged (a holiday not approved yet isn\'t counted)');
 await w(500);await p.screenshot({path:'h855-all.png',fullPage:true});
 await p.click('.smo-row[data-id=emp1]');await w(400);
 await p.click('#smo-appr');await w(500);
 ok(await p.evaluate(()=>window.__st['sheets/emp1/entries/n06'].approved===true)&&!(await p.isVisible('#smo-appr')),'✅ Approve all approves the one left');
 await p.click('#smo-add');await w(500);
 ok(await p.isDisabled('#smo-days [data-d="2026-11-03"]'),'a day already logged can\'t be picked again');
 await p.click('#smo-allm');ok(/13 days × 8(\.0+)? h = 104/.test(await p.innerText('#smo-calc')),'picks the 13 ringed days: 104 hours');
 await p.selectOption('#smo-site',{index:1});await w(4000);await p.screenshot({path:'h855-add.png'});
 await p.click('#f-save');await w(900);
 ok(!/13 new/.test(await p.evaluate(()=>(document.getElementById('nfpop')||{}).innerText||'')),'no alert for days he put in himself');
 t=await main();ok(/£2,400\.00/.test(t)&&/144/.test(t),'added: 144 h worked, £2,400');
 await p.click('#smo-adj');await w(500);await p.click('.pln-add[data-t=bonus]');await p.fill('.pln-row:last-child .pln-i[data-k=a]','£100');await p.click('.pln-add[data-t=ssp]');await w(200);
 ok(await p.inputValue('.pln-row:last-child .pln-i[data-k=q]')==='1'&&await p.inputValue('.pln-row:last-child .pln-i[data-k=r]')==='24.65','sick pay fills in the 1 day off sick at £24.65 (£123.25 over 5 days)');
 await p.click('#f-save');await w(700);
 t=await main();ok(/£2,524\.65/.test(t)&&/Bonus/.test(t)&&/Statutory sick pay/.test(t)&&!/Sick pay not put in/.test(t),'bonus £100 and a day of sick pay: £2,524.65');
 await w(3500);await p.screenshot({path:'h855-one.png',fullPage:true});
 /* the pay run */
 await p.click('#pyr-tabs button[data-v=run]');await w(400);await p.click('#pyr-prev');await w(400);
 const row=await p.innerText('.pyr-p');
 ok(/Basic: 144 hours/.test(row)&&/Holiday pay: 16 hours/.test(row)&&/£2,524\.65/.test(row),'the pay run has it by itself: 144 hours, 16 of holiday, the extras, £2,524.65');
 ok(await p.inputValue('#pyr-pdate')==='2026-11-30','pay day the last of the month');
 await p.click('#pyr-fin');await tick(p);await w(400);await p.selectOption('#pyr-sf','none');await p.click('#f-save');await w(500);await p.click('#pyr-fin');await tick(p);await w(700);
 const run=await p.evaluate(()=>window.__st['todos/payrun-2026-m08']);ok(run&&run.workFrom==='2026-11-01'&&run.workTo==='2026-11-30'&&run.lines[0].gross===2524.65,'finished for 1–30 November');
 await p.click('#pyr-tabs button[data-v=month]');await w(400);if(await p.isVisible('#smo-back')){await p.click('#smo-back');await w(300);}
 r=await p.innerText('.smo-row[data-id=emp1]');ok(/On a finished pay run/.test(r)&&!/Changed since/.test(r),'the month says it\'s on a finished pay run');
 /* change a day through the squares */
 await p.click('.smo-row[data-id=emp1]');await w(300);await p.click('.tsc[data-d="2026-11-03"]');await w(400);await p.click('.tdo-edit');await w(500);
 await p.fill('#f-finish','18:30');await p.click('#f-save');await w(700);
 t=await main();ok(/£2,554\.65/.test(t)&&/Changed since the pay run \(that paid £2,524\.65\)/.test(t),'two hours more on the 3rd: £2,554.65, and flagged as changed since the pay run');
 await p.click('#smo-back');await w(300);await p.click('#smo-csv');await w(300);
 ok(await p.evaluate(()=>(window.__dl||[]).some(x=>x.filename==='Staff November 2026.csv'&&/Sam Test/.test(x.data)&&/2554\.65/.test(x.data))),'⬇ the spreadsheet');
 await p.evaluate(()=>{const S=window.__S;S.f.act='over';window.render()});await w(500);
 const c=await p.innerText('.smo-card');ok(/November 2026/.test(c)&&/£2,554\.65/.test(c),'on the Accounts overview');
 await p.locator('.smo-card').scrollIntoViewIfNeeded();await w(500);await p.screenshot({path:'h855-over.png'});
 await p.click('#smo-open');await w(300);ok(/December 2026/.test(await main()),'📅 See the month opens this month');await p.click('#smo-prev');await p.setViewportSize({width:390,height:844});await p.click('.smo-row[data-id=emp1]');await w(500);
 ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'fits a phone');await p.screenshot({path:'h855-phone.png',fullPage:true});
 }catch(e){console.log('FAIL',e.message);bad++;await p.screenshot({path:'h855-fail.png'}).catch(()=>{});}
 console.log(bad?`h855: ${bad} failed`:'h855: all passed');await b.close();process.exit(bad?1:0);
})();
