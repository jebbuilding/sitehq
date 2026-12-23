// 👛 Payroll, the last pieces (James, 23 Dec 2026, made-up figures: "Yes, build them" and "can you separate bank holidays in
// payroll and payslips"): bank holidays on their own line; student and postgraduate loans worked out; a director's NI over
// the whole year; pension on qualifying earnings and how it gets its tax relief; the minimum wage warning; maternity pay
// claimed back; someone who's left still gets their last pay, then the figures for their P45. Clock fixed at 15 Dec 2026.
// Writes h859-run.png, h859-emp.png, h859-hmrc.png, h859-phone.png, h859-slip.pdf, h859-p45.pdf.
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
 const card=id=>p.innerText('.pyr-p[data-id='+id+']');
 const amt=(t,re)=>{const m=t.match(new RegExp(re+'\\s*(-?£[\\d,.]+)'));return m?+m[1].replace(/[£,]/g,''):null;};
 const save=async(re,f)=>{const b=await p.evaluate(async re=>{const x=(window.__dl||[]).filter(x=>new RegExp(re).test(x.filename)).pop();return x?[...new Uint8Array(await x.data.arrayBuffer())]:null},re);if(b)fs.writeFileSync(f,Buffer.from(b));return b?Buffer.from(b).toString('latin1'):'';};
 const set=async o=>{await p.evaluate(async o=>{const c=window.__st['todos/payroll'];const P=Object.assign({},c.people);for(const k in o.people||{})P[k]=Object.assign({},P[k],o.people[k]);await window.__S.db.doc('todos/payroll').set(Object.assign({},c,o,{people:P}))},o);await w(500);};
 try{await p.goto('https://sitehq.test/');await w(2000);await p.keyboard.press('Escape');
 const none={ty:2026,from:'none',ok:true};
 await p.evaluate(async()=>{const S=window.__S,db=S.db;
  await db.doc('sheets/emp1').update({details:Object.assign({},(S.team.emp1||{}).details||{},{empType:'employed',dob:'1990-05-01',ni:'QQ123456C',address:'1 Test Lane\nExmouth',postcode:'EX8 1AA'})});
  await db.doc('sheets/emp2').set(Object.assign({status:'approved',role:'trade'},S.team.emp2||{},{name:'Ali Test',details:{fullName:'Ali Test',empType:'employed',dob:'1980-01-01'}}));
  for(const e of S.data.entries.emp1||[])await db.doc('sheets/emp1/entries/'+e.id).delete();
  await db.doc('sheets/emp1/entries/n1').set({type:'hours',date:'2026-12-01',job:'12 Marine Way, Exmouth',start:'08:00',finish:'16:30',breakMin:30,hours:8,approved:true,created:1});
  await db.doc('sheets/emp1/signoffs/l1').set({type:'leave',leaveType:'holiday',from:'2026-12-02',to:'2026-12-02',status:'approved',created:1});
  await db.doc('todos/payrates').set({kind:'payrates',per:{emp1:15}});});
 await set({people:{emp1:{basis:'hours',start:none},emp2:{director:true,start:{ty:2026,from:'us',ok:true,gross:21000,tax:2000,eeNI:674.4,eePen:0}}}});
 await view('run');let t=await card('emp1');
 ok(/Basic: 8 hours/.test(t)&&/Holiday pay: 8 hours/.test(t)&&/Bank holiday pay: 16 hours/.test(t)&&/£480\.00/.test(t),'8 worked, 8 holiday, 16 bank holiday, each on its own: £480');
 await p.click('.pyr-p[data-id=emp1] .pyr-ed');await w(400);ok(await p.getAttribute('#pln-bank','placeholder')==='16'&&await p.getAttribute('#pln-hol','placeholder')==='8','the pay form has a box for each');
 await p.fill('#pln-hours','144');await p.fill('#pln-bank','8');await p.click('#f-save');await w(500);t=await card('emp1');
 ok(/Bank holiday pay: 8 hours/.test(t)&&/Pay before tax\s*£2,400\.00/.test(t),'typed over: 160 hours, £2,400');
 await view('month');ok(/£2,400\.00/.test(await main()),'Staff month agrees');
 /* one typed before the split keeps its total */
 await p.evaluate(async()=>{const k=Object.keys(window.__st).find(k=>/^todos\/payitems-/.test(k));const r=window.__st[k];await window.__S.db.doc(k).set(Object.assign({},r,{people:Object.assign({},r.people,{emp1:{hours:144,hol:16,items:[]}})}))});await w(500);
 await view('run');t=await card('emp1');ok(/Holiday pay: 16 hours/.test(t)&&!/Bank holiday pay/.test(t)&&/£2,400\.00/.test(t),'holiday typed in before the split isn\'t paid twice');
 /* director: asked for the employer's NI, then the year's sums: 24,000 so far */
 await p.click('#pyr-fin');await tick(p);await w(500);ok(await p.isVisible('#pyr-s-erNI'),'a director paid before SiteHQ: it asks for the employer\'s NI too');
 await p.click('#f-save');await w(300);ok(/employer's National Insurance/.test(await p.innerText('#f-err')),'and won\'t save without it');
 await p.selectOption('#pyr-sf','p45');ok(!(await p.isVisible('#pyr-s-erNI'))&&!(await p.isVisible('#pyr-s-eeNI'))&&await p.isVisible('#pyr-s-tax'),'a P45 needs only the pay and tax');await p.selectOption('#pyr-sf','us');await p.fill('#pyr-s-erNI','2400');await p.click('#f-save');await w(600);
 t=await card('emp2');ok(amt(t,'National Insurance \\(director\\)')===-240,'the director\'s NI is over the year: £240 on £3,000 with £21,000 already paid – '+amt(t,'National Insurance \\(director\\)'));
 const er=await p.innerText('.sd-boxes');ok(/£747\.45/.test(er),'employer\'s: £450 for the director + £297.45 for Sam');
 await set({people:{emp2:{start:none}}});t=await card('emp2');ok(amt(t,'National Insurance \\(director\\)')===0,'nothing yet for one who\'s had nothing before');
 /* appointed in tax week 27 (5 Oct 2026): 26 weeks, limits 6,285 and 2,500 */
 await set({people:{emp2:{dirFrom:'2026-10-05',salary:96000}}});t=await card('emp2');ok(Math.abs(amt(t,'National Insurance \\(director\\)')+137.2)<0.01,'made a director part way through: £8,000 less £6,285, at 8% = £137.20 – '+amt(t,'National Insurance \\(director\\)'));
 await set({people:{emp2:{dirFrom:'',salary:36000}}});
 /* loans, pension, through the form */
 await view('emp');await p.click('.pyr-emp[data-id=emp1]');await w(400);ok(!(await p.isVisible('#pyr-dirf'))&&!(await p.isVisible('#pyr-leftd')),'the director and leaving dates only show when they\'re ticked');await p.selectOption('#pyr-sl','1');await p.check('#pyr-pgl');await p.selectOption('#pyr-penb','band');await p.screenshot({path:'h859-emp.png',fullPage:true});await p.click('#f-save');await w(600);
 await view('run');t=await card('emp1');
 ok(amt(t,'Student loan \\(Plan 1\\)')===-14&&amt(t,'Postgraduate loan')===-39,'loans on £2,400: plan 1 £14, postgraduate £39');
 ok(amt(t,'Pension')===-94,'pension on £520 to £4,189 only: 5% of £1,880 = £94');
 const tax0=amt(t,'Tax');
 const sums=a=>Math.abs(2400+amt(a,'Tax')+amt(a,'National Insurance')+amt(a,'Pension')-53-amt(a,'Take-home pay'))<0.011;ok(sums(t),'take-home adds up');
 await view('set');await p.selectOption('#pyr-penh','ras');await p.selectOption('#pyr-spsm','y');await p.click('#pyr-sset');await w(500);await view('run');t=await card('emp1');ok(amt(t,'Pension')===-75.2&&amt(t,'Tax')===tax0&&sums(t),'relief at source: 80% of it, £75.20, tax the same');
 await view('set');await p.selectOption('#pyr-penh','net');await p.click('#pyr-sset');await w(500);await view('run');t=await card('emp1');ok(amt(t,'Pension')===-94&&Math.abs(amt(t,'Tax')-tax0-18.8)<0.21&&sums(t),'before tax: £94, and 20% of it less tax');
 /* maternity for Sam, claimed back */
 await p.click('.pyr-p[data-id=emp1] .pyr-ed');await w(300);await p.click('.pln-add[data-t=mat]');await p.fill('.pln-row:last-child .pln-i[data-k=a]','500');await p.click('#f-save');await w(500);
 /* under the minimum wage, then right */
 await p.evaluate(()=>window.__S.db.doc('todos/payrates').set({kind:'payrates',per:{emp1:11}}));await w(400);ok(/£11\.00 an hour is under the minimum wage: £12\.71 for 21 and over/.test(await card('emp1')),'£11 an hour is flagged');
 await view('emp');ok(/under the minimum wage/.test(await main()),'in Employees too');
 await p.evaluate(()=>window.__S.db.doc('todos/payrates').set({kind:'payrates',per:{emp1:15}}));await w(400);await view('run');ok(!/minimum wage/.test(await card('emp1')),'£15 isn\'t');
 /* Sam leaves on 18 December: still in the pay run */
 await view('emp');await p.click('.pyr-emp[data-id=emp1]');await w(300);await p.check('#pyr-left');await p.fill('#pyr-leftd','2026-12-18');await p.click('#f-save');await w(600);
 ok(/Left 18\W?(Dec|12)/.test(await main()),'he\'s under Left');
 await view('run');t=await card('emp1');ok(/Left 18/.test(t)&&/Take-home/.test(t),'and still in this pay run, for his last pay');
 await p.screenshot({path:'h859-run.png',fullPage:true});
 await p.click('.pyr-p[data-id=emp1] .pyr-look');await w(2500);await p.evaluate(()=>document.getElementById('fv-save').click());await w(500);await save('^Preview','h859-slip.pdf');await p.evaluate(()=>document.getElementById('fv-close').click());await w(400);
 await p.click('#pyr-fin');await tick(p);await w(1200);
 const run=await p.evaluate(()=>Object.values(window.__st).find(x=>x&&x.kind==='payrun'));const s=run.lines.find(l=>l.id==='emp1');
 ok(s&&s.smp===500&&s.slo>0&&s.pgl>0&&s.txb<s.gross&&!('core' in s)&&!('autoSl' in s),'finished, with the loans, maternity pay and taxable pay kept');
 await view('hmrc');t=await main();ok(/Claimed back/i.test(t)&&/-£545\.00/.test(t),'£500 maternity pay claimed back at 109%: £545');await p.screenshot({path:'h859-hmrc.png',fullPage:true});
 const T=run.lines.reduce((a,l)=>a+l.tax+l.eeNI+l.erNI+(l.slo||0)+(l.pgl||0),0)-545;const pay=(T<0?'-':'')+'£'+Math.abs(T).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});ok(t.includes(pay),'to pay HMRC: '+pay);
 await view('over');if(await p.isVisible('#pyo-w'))await p.click('#pyo-w [data-v=year]');await w(300);const big=async c=>+(await p.innerText('.pyo-'+c+' .pyo-big')).replace(/[£,]/g,'');const tot=+(await p.innerText('.pyo-top b')).replace(/[£,]/g,'');
 ok(Math.abs(await big('a')+await big('b')+await big('c')-tot)<0.011&&Math.abs(await big('b')-T)<0.011,'the overview agrees');
 /* next pay run: he's gone from it */
 await view('run');await p.click('#pyr-next');await w(500);ok(await p.locator('.pyr-p[data-id=emp1]').count()===0&&await p.locator('.pyr-p[data-id=emp2]').count()===1,'he isn\'t in the next one');
 await view('emp');await p.click('.pyr-p45');await w(2500);ok((await save('^P45 figures','h859-p45.pdf')).length>3000,'📄 the figures for his P45');
 /* back again */
 await p.click('.pyr-emp1[data-id=emp1]');await w(300);await p.uncheck('#pyr-left');await p.check('#pyr-on');await p.click('#f-save');await w(500);ok(await p.locator('.pyr-emp[data-id=emp1]').count()===1&&!(await st('todos/payroll')).people.emp1.left,'taken back on: he\'s an employee again');
 await p.setViewportSize({width:390,height:844});await p.click('.pyr-emp[data-id=emp1]');await w(400);ok(await p.evaluate(()=>document.documentElement.scrollWidth)<=391,'fits a phone');await p.screenshot({path:'h859-phone.png'});
 }catch(e){console.log('ERR',e.message.slice(0,500));bad++;await p.screenshot({path:'h859-err.png'}).catch(()=>{});}
 console.log(bad?'FAILED '+bad:'ALL OK');await b.close();process.exit(bad?1:0);})();
