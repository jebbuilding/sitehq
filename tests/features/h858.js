// 📊 Payroll overview with the Employment Allowance, and ticking payslips to email, print or save (James, 23 Dec 2026,
// made-up figures: "I need to see it as a better overview and have where I can include my employee NI allowance" and "I
// need to be able to add which payslips to email, print or save"). Clock fixed at 15 Dec 2026, Sam and Ali paid monthly.
// The overview's total = employees + HMRC + pension; the allowance comes off employer's NI only, from the month picked,
// until it's gone, and off what's owed to HMRC everywhere. Writes h858-over.png, h858-year.png, h858-slips.png,
// h858-mail.png, h858-phone.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra=`store["todos/payroll"]={kind:"payroll",freq:"monthly",people:{emp1:{on:true,basis:"salary",salary:30000,taxCode:"1257L",wk1:true,letter:"A",eePen:5,erPen:3},emp2:{on:true,basis:"salary",salary:36000,taxCode:"1257L",wk1:true,letter:"A",eePen:5,erPen:3}}};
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
 await ctx.route(/^https?:\/\//,r=>r.request().url().includes('jspdf')?r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')}):r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:'<!doctype html><html><head><meta charset=utf8>'+clock+'</head><body>'+fake(true)+page_src+'</body></html>'}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 const w=n=>p.waitForTimeout(n);const main=()=>p.innerText('#main');const st=k=>p.evaluate(k=>window.__st[k]&&JSON.parse(JSON.stringify(window.__st[k])),k);
 const view=async v=>{await p.evaluate(v=>{const S=window.__S;S.otab='accounts';S.f.act='pay';S.f.pyrv=v;window.render()},v);await w(400);};
 const dls=()=>p.evaluate(()=>(window.__dl||[]).map(x=>x.filename));
 const n=s=>+String(s).replace(/[^\d.]/g,'');const card=async c=>n(await p.innerText('.pyo-'+c+' .pyo-big'));
 try{await p.goto('https://sitehq.test/');await w(2000);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const S=window.__S,db=S.db;const none={ty:2026,from:'none',ok:true};
  await db.doc('sheets/emp1').update({details:Object.assign({},(S.team.emp1||{}).details||{},{empType:'employed',email:'sam@example.com'})});
  await db.doc('sheets/emp2').set(Object.assign({name:'Ali Test',status:'approved',role:'trade'},S.team.emp2||{},{name:'Ali Test',details:{fullName:'Ali Test',empType:'employed',email:''}}));
  const c=window.__st['todos/payroll'];await db.doc('todos/payroll').update({people:{emp1:Object.assign({},c.people.emp1,{start:none}),emp2:Object.assign({},c.people.emp2,{start:none})}});});await w(500);
 await p.evaluate(()=>{const S=window.__S;S.otab='accounts';S.f.act='pay';delete S.f.pyrv;window.render()});await w(500);
 ok(/Overview/.test(await p.innerText('#pyr-tabs [aria-pressed=true]')),'payroll opens on the overview');
 /* £2,500 and £3,000 a month: employer's NI 15% over £417 = 312.45 + 387.45 = 699.90; pension 3% = 165 */
 let t=await main();ok(/not finished yet/.test(t)&&/5,500\.00/.test(t),'the pay run coming up: £5,500 before tax');
 let A=await card('a'),B=await card('b'),C=await card('c');const tot=n(await p.innerText('.pyo-top b'));
 ok(Math.abs(A+B+C-tot)<0.011&&Math.abs(tot-(5500+699.90+165))<0.011,'employees + HMRC + pension = what it costs: '+[A,B,C,tot].join(' / '));
 ok(/699\.90/.test(await p.innerText('.pyo-b'))&&C===440,'your NI £699.90, pension £440 (£275 theirs, £165 yours)');
 /* allowance: £500 left */
 await p.click('#pyo-ea');await w(300);ok(await p.inputValue('#pyo-am')==='10500.00','it offers £10,500');
 await p.fill('#pyo-us','11000');await p.click('#f-save');await w(300);ok(/More is used/.test(await p.innerText('#f-err')),'more used than the allowance is refused');
 await p.fill('#pyo-us','9500');await p.click('#f-save');await w(600);
 ok(Math.abs(await card('b')-(B-699.90))<0.011&&/£1,000\.00 left/.test(await p.innerText('.pyo-ea')),'it comes off your NI on the next pay run, £1,000 still left until it\'s finished');
 await p.screenshot({path:'h858-over.png',fullPage:true});
 /* finish two months: 699.90 then the last 300.10 */
 for(let i=0;i<2;i++){await p.click('#pyr-tabs [data-v=over]');await w(300);await p.click('#pyo-run');await w(400);await p.click('#pyr-fin');await tick(p);await w(900);}
 const ids=await p.evaluate(()=>Object.keys(window.__st).filter(k=>/^todos\/payrun-/.test(k)).sort());ok(ids.length===2,'two pay runs finished: '+ids.join(', '));
 await view('hmrc');const allow=(await p.locator('.pyr-tbl tbody tr:not(.pyr-nil) td:nth-child(5)').allInnerTexts()).map(n);
 ok(allow.length===2&&allow[0]===699.9&&allow[1]===300.1,'the allowance stops when it\'s used up: '+allow.join(', '));
 await view('over');if(await p.isVisible('#pyo-w'))await p.click('#pyo-w [data-v=year]');await w(300);
 A=await card('a');B=await card('b');C=await card('c');const y=n(await p.innerText('.pyo-top b'));
 ok(Math.abs(A+B+C-y)<0.011&&Math.abs(y-(2*6364.9-1000))<0.011,'the year so far adds up, £1,000 allowance off: '+y);
 ok(/£0\.00 left/.test(await p.innerText('.pyo-ea')),'nothing left of the allowance');
 const cost=(await p.locator('.pyo-m tbody td:nth-child(2)').allInnerTexts()).map(n);ok(Math.abs(cost.reduce((a,x)=>a+x,0)-y)<0.011,'month by month adds to the same');
 ok(n(await p.innerText('.pyo-e tfoot tr:last-child td:nth-child(2)'))===y,'so does each employee');
 await p.screenshot({path:'h858-year.png',fullPage:true});
 /* from a later month: the first is left alone */
 await p.click('#pyo-ea');await w(300);const ms=await p.evaluate(()=>window.__S.payRuns.map(r=>r.n).sort((a,b)=>a-b));await p.selectOption('#pyo-fr',String(ms[1]));await p.click('#f-save');await w(500);
 await view('hmrc');const a2=(await p.locator('.pyr-tbl tbody tr:not(.pyr-nil) td:nth-child(5)').allInnerTexts()).map(n);ok(a2[0]===0&&a2[1]===699.9,'taken off only from the month picked: '+a2.join(', '));
 /* payslips */
 await p.evaluate(()=>{const S=window.__S;const r=S.payRuns[0];S.f.pyrPick={ty:r.taxYear,n:r.n}});await view('run');await p.locator('.pyr-runb').first().click();await w(500);
 ok(/2 of 2 payslips ticked/.test(await main()),'both ticked to start');
 await p.click('.pss-save');await w(300);await p.click('#f-save');await w(2500);
 let D=(await dls()).filter(x=>/^Payslip /.test(x));ok(D.length===2&&/Ali/.test(D.join())&&/Sam/.test(D.join()),'⬇ a PDF each: '+D.join(' | '));
 await p.click('.pss-save');await w(300);await p.check('input[name=pss-how][value=one]');await p.click('#f-save');await w(2000);ok((await dls()).some(x=>/^Payslips /.test(x)),'or one PDF of them all');
 await p.uncheck('.pss-c[data-id=emp2]');await w(400);ok(/1 of 2 payslips ticked/.test(await main()),'Ali unticked');
 const before=(await dls()).length;await p.click('.pss-save');await w(1800);const one=(await dls()).slice(before);ok(one.length===1&&/Sam/.test(one[0]),'only Sam\'s saves');
 await p.evaluate(()=>{window.__fr=[];const o=Node.prototype.appendChild;Node.prototype.appendChild=function(x){if(x&&x.tagName==='IFRAME')window.__fr.push(1);return o.call(this,x)}});
 await p.click('.pss-print');await w(3000);ok(await p.evaluate(()=>window.__fr.length)>0,'🖨️ goes to the printer');
 await p.click('.pss-all');await w(300);await p.click('.pss-all');await w(300);ok(await p.isDisabled('.pss-mail'),'nothing ticked, nothing to send');await p.click('.pss-all');await w(300);
 ok(await p.evaluate(()=>{const b=document.getElementById('pdfbar-f');if(!b)return false;const c=getComputedStyle(b);return c.color!==getComputedStyle(document.body).backgroundColor||/, 0\)|transparent/.test(c.backgroundColor)}),'the Save to… button on the saved bar can be read');
 await p.screenshot({path:'h858-slips.png',fullPage:true});
 /* email: catch the mail link */
 await p.evaluate(()=>{window.__mail=[];HTMLAnchorElement.prototype.click=function(){window.__mail.push(this.href)};const g=window.__S;});
 await p.click('.pss-mail');await w(1500);await p.click('.pss-m[data-id=emp2] .pss-go');await w(300);ok(/Ali Test's email/.test(await p.innerText('#f-err')),'no address for Ali: it asks');
 await p.screenshot({path:'h858-mail.png'});
 await p.click('.pss-one summary');await p.fill('#pss-ato','sam@example.com');await p.click('#pss-ago');await w(300);ok(/see everyone's pay/.test(await p.innerText('#f-err')),'all of them can\'t go to an employee');
 const n0=(await dls()).length;p.on('framenavigated',()=>{});
 await p.click('.pss-m[data-id=emp1] .pss-go');await w(1500);const got=(await dls()).slice(n0);ok(got.length===1&&/Sam/.test(got[0]),'Sam\'s email has only his own payslip');
 const run=await p.evaluate(()=>Object.values(window.__st).filter(x=>x&&x.emailed)[0]);ok(run&&run.emailed.emp1&&run.emailed.emp1.to==='sam@example.com'&&!run.emailed.emp2,'and it\'s noted who it went to');
 await p.click('#f-save');await w(400);ok(/Emailed .* to sam@example\.com/.test(await main()),'the pay run shows it');
 await p.setViewportSize({width:390,height:844});await view('over');await w(300);ok(await p.evaluate(()=>document.documentElement.scrollWidth)<=391,'fits a phone');await p.screenshot({path:'h858-phone.png',fullPage:true});
 }catch(e){console.log('ERR',e.message.slice(0,500));bad++;await p.screenshot({path:'h858-err.png'}).catch(()=>{});}
 console.log(bad?'FAILED '+bad:'ALL OK');await b.close();process.exit(bad?1:0);})();
