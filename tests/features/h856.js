// 💷 Pay run with everything on it (James, Dec 2026, made-up figures: "payroll needs hours as I can't input more than hours. I
// need to do sick pay, leave, things like that and anything else and then makes their payslip and preview of it") and
// "in employee allow a way that it auto uploads their payslip from accounts or I can upload it with the right details for
// each month". Clock fixed at 15 Dec 2026, Sam on £15 an hour, paid monthly. November typed over to 100 h, overtime, sick
// pay, unpaid time, expenses, student loan → the sums, 👁 a preview that saves nothing, the payslip in Sam's documents
// on finishing, taken out on undoing, uploaded by hand with the details read; bank holidays off or worked; the
// Timesheets button. Writes h856-form.png, h856-run.png, h856-slips.png, h856-phone.png, h856-preview.pdf.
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
 await ctx.route(/^https?:\/\//,r=>r.request().url().includes('jspdf')?r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')}):r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:'<!doctype html><html><head><meta charset=utf8>'+clock+'</head><body>'+fake(true)+page_src+'</body></html>'}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 const w=n=>p.waitForTimeout(n);const main=()=>p.innerText('#main');const st=k=>p.evaluate(k=>window.__st[k]&&JSON.parse(JSON.stringify(window.__st[k])),k);
 const slipKeys=()=>p.evaluate(()=>Object.keys(window.__st).filter(k=>/^sheets\/emp1\/signoffs\/pd-slip-/.test(k)));
 const view=async v=>{await p.evaluate(v=>{const S=window.__S;S.otab='accounts';S.f.act='pay';S.f.pyrv=v;window.render()},v);await w(500);};
 const add=async(t,v)=>{await p.click('.pln-add[data-t='+t+']');await w(100);for(const [k,x] of Object.entries(v))await p.fill('.pln-row:last-child .pln-i[data-k='+k+']',x);};
 try{await p.goto('https://sitehq.test/');await w(2000);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const S=window.__S,db=S.db;await db.doc('sheets/emp1').update({details:Object.assign({},(S.team.emp1||{}).details||{},{empType:'employed'})});
  for(const d of ['02','03'])await db.doc('sheets/emp1/entries/n'+d).set({type:'hours',date:'2026-11-'+d,job:'12 Marine Way, Exmouth',start:'08:00',finish:'16:30',breakMin:30,hours:8,approved:true,created:1});});await w(500);
 await view('run');await p.click('#pyr-prev');await w(400);
 ok(/Basic: 16 hours/.test(await p.innerText('.pyr-p')),'November starts from the timesheets: 16 hours');
 await p.click('.pyr-ed');await w(500);await p.fill('#pln-hours','100');
 await add('ot',{q:'10'});ok(await p.inputValue('.pln-row:last-child .pln-i[data-k=r]')==='22.5','overtime comes up at time and a half');
 await add('ssp',{q:'2'});await add('unpaid',{q:'4'});await add('exp',{a:'30'});await add('slo',{a:'20'});
 let s=await p.innerText('#pln-sum');
 ok(/1,714\.30/.test(s),'100 h £1,500 + overtime £225 + 2 days sick £49.30 − 4 h unpaid £60 = £1,714.30');
 await add('bonus',{});await p.click('#f-save');await w(300);ok(/Fill in Bonus/.test(await p.innerText('#form')),'an empty line is not let through');
 await p.click('.pln-row:last-child .pln-x');await w(4000);await p.screenshot({path:'h856-form.png'});
 await p.click('#pln-look');await w(3000);
 ok(await p.isVisible('#fileview')&&/Preview/.test(await p.innerText('#fv-title')),'👁 the preview opens the payslip');
 await w(1500);await p.evaluate(()=>document.getElementById('fv-save').click());await w(500);
 const pdf=await p.evaluate(async()=>{const x=(window.__dl||[]).find(x=>/^Preview/.test(x.filename));return x?[...new Uint8Array(await x.data.arrayBuffer())]:null});if(pdf)fs.writeFileSync('h856-preview.pdf',Buffer.from(pdf));ok(pdf&&pdf.length>3000,'the preview is a real PDF');
 ok(!(await st('todos/payrun-2026-m08'))&&!(await slipKeys()).length,'and nothing is finished or sent to Sam yet');
 const it=await st('todos/payitems-2026-m08');ok(it&&it.people.emp1.hours===100&&it.people.emp1.items.length===5,'his typing is kept');
 await p.evaluate(()=>{const c=document.getElementById('fv-close');if(c)c.click()});await w(500);
 const card=await p.innerText('.pyr-p');const net=+card.match(/Take-home pay\s*£([\d,.]+)/)[1].replace(/,/g,'');
 const num=re=>+((card.match(re)||[])[1]||'0').replace(/,/g,'');const tax=num(/Tax\s*[-−]?£([\d,.]+)/),ni=num(/National Insurance\s*[-−]?£([\d,.]+)/),pen=num(/Pension\s*[-−]?£([\d,.]+)/);
 ok(tax===0&&ni>0&&Math.abs(1714.3-tax-ni-pen+30-20-net)<0.011,'take-home adds up: '+[tax,ni,pen,net].join(' / '));
 await p.screenshot({path:'h856-run.png',fullPage:true});
 /* paid since April somewhere else */
 await p.click('#pyr-fin');await tick(p);await w(500);ok(await p.isVisible('#pyr-sf')&&!(await st('todos/payrun-2026-m08')),'the pay run won\'t finish until it\'s answered: it asks');await p.click('#f-cancel');await w(400);
 /* one saved half-filled by the old version: still asked, the figure he typed kept */
 const pay0=await st('todos/payroll');await p.evaluate(async v=>{await window.__S.db.doc('todos/payroll').set(v)},Object.assign({},pay0,{people:{emp1:Object.assign({},pay0.people.emp1,{start:{ty:2026,from:'us',gross:9000,tax:0,eeNI:0,eePen:0}})}}));await w(500);
 await p.click('#pyr-fin');await tick(p);await w(500);ok(await p.inputValue('#pyr-s-gross')==='9000.00'&&await p.inputValue('#pyr-s-tax')==='','a half-filled one is asked for again, with what was typed');await p.click('#f-cancel');await w(400);
 ok(/were they paid earlier this tax year/.test(card),'it asks about pay earlier in the tax year');
 await p.click('.pyr-st');await w(400);await p.selectOption('#pyr-sf','us');await p.fill('#pyr-s-gross','14000');await p.press('#pyr-s-gross','Enter');await w(300);
 ok(await p.isVisible('#pyr-s-tax')&&await p.evaluate(()=>document.activeElement.id)==='pyr-s-tax','Enter goes to the next box, it doesn\'t save half of it');
 await p.click('#f-save');await w(300);ok(/income tax/.test(await p.innerText('#f-err')),'and it won\'t save without the tax');
 await p.fill('#pyr-s-tax','1333.40');await p.click('#f-save');await w(600);
 const c2=await p.innerText('.pyr-p');
 /* 15,714.30 so far − 8/12 of £12,579 (how HMRC counts 1257L) = 7,328.30 → whole £ 7,328 at 20% = 1,465.60, less 1,333.40 */
 ok(/Tax\s*-£132\.20/.test(c2)&&!/were they paid earlier/.test(c2),'with £14,000 paid and £1,333.40 tax before: £132.20 tax this month');
 const net2=+c2.match(/Take-home pay\s*£([\d,.]+)/)[1].replace(/,/g,'');ok(Math.abs(net-132.2-net2)<0.011,'and the take-home follows');
 ok(/Pay earlier this year ✓/.test(c2)&&/£14,000\.00 before tax, £1,333\.40 tax/.test(c2),'the button stays, with what was put in');
 await p.click('.pyr-st');await w(400);ok(await p.inputValue('#pyr-s-gross')==='14000.00'&&await p.inputValue('#pyr-s-tax')==='1333.40','and opens it again to change');
 await w(3500);await p.screenshot({path:'h856-start.png'});await p.click('#f-cancel');await w(400);
 await p.click('.pyr-ed');await w(400);await p.press('#pln-hours','Enter');await w(300);ok(await p.isVisible('#pln-hours'),'Enter doesn\'t shut the pay form either');await p.click('#f-cancel');await w(400);
 await p.click('#pyr-fin');await tick(p);await w(3500);
 const run=await st('todos/payrun-2026-m08'),k1=await slipKeys(),d1=await st(k1[0]||'x');
 ok(run&&run.lines[0].net===net2&&k1.length===1&&d1.ym==='2026-11'&&d1.net===net2&&d1.kind==='payslip'&&d1.byOwner,'finished: the payslip is in Sam\'s documents for November');
 ok(/in their documents/.test(await main()),'and the pay run says so');
 await view('hmrc');ok(/£20\.00/.test(await p.innerText('.pyr-tbl')),'the student loan is on the HMRC page');
 await view('run');
 await p.click('.pyr-undo');await w(200);await p.click('.pyr-undo');await w(900);
 ok(!(await st('todos/payrun-2026-m08'))&&!(await slipKeys()).length&&/Basic: 100 hours/.test(await main()),'undone: the payslip comes out, his figures stay');
 await p.click('#pyr-fin');await tick(p);await w(3500);
 /* the employee's page */
 await p.evaluate(()=>{const S=window.__S;S.otab='people';window.render()});await w(700);
 if(!(await p.locator('.pp-slips').count()))ok(false,'💷 Payslips on the employee');
 await p.evaluate(()=>document.querySelector('.pp-slips').click());await w(600);
 let v=await p.innerText('#viewer-body');ok(/November 2026/.test(v)&&/from your pay run/.test(v)&&/October 2026\s*No payslip/.test(v),'💷 Payslips: November there, October missing');
 await p.evaluate(()=>{const u=window.claude.use;window.claude.use=async n=>n==='sample'?{limits:async()=>({images:1}),json:async()=>({name:'Alex Other',payDate:'2026-10-31',month:'2026-10',gross:'£1,800.00',tax:'150.40',ni:'60.16',pension:'',net:'1589.44'})}:u.call(window.claude,n)});
 await p.click('.psl-add[data-m="2026-10"]');await w(500);
 const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
 await p.setInputFiles('#psl-file',{name:'oct.png',mimeType:'image/png',buffer:PNG});await w(1500);
 ok(await p.inputValue('#psl-gross')==='1800.00'&&await p.inputValue('#psl-pd')==='2026-10-31'&&/Alex Other/.test(await p.innerText('#psl-msg')),'uploading reads the figures and warns the name is someone else\'s');
 await p.click('#f-save');await w(1500);
 const up=(await slipKeys()).filter(k=>!/payrun/.test(k));const u=up[0]&&await st(up[0]);
 ok(u&&u.ym==='2026-10'&&u.net===1589.44&&u.photos.length===1,'saved for October');
 v=await p.innerText('#viewer-body');ok(/1,589\.44/.test(v)&&/3,514\.30/.test(v),'both add up for the year');
 await w(600);await p.screenshot({path:'h856-slips.png'});await p.setViewportSize({width:390,height:844});await w(500);
 ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'fits a phone');await p.screenshot({path:'h856-phone.png'});await p.setViewportSize({width:1150,height:1000});
 await p.evaluate(()=>{const x=document.querySelector('#viewer-close,#viewer .x,#v-close');if(x)x.click()});await w(500);
 /* bank holidays */
 await p.evaluate(()=>{const S=window.__S;S.otab='people';window.render()});await w(600);
 await p.evaluate(()=>document.querySelector('.pp-ts').click());await w(700);
 ok(/December 2026/.test(await p.innerText('body'))&&/Bank holiday/i.test(await p.innerText('body')),'⏱️ Timesheets opens the month, with the bank holidays on it');
 await view('month');ok(/2 bank holidays/.test(await main()),'Staff month counts the two bank holidays');
 await p.evaluate(()=>window.__S.db.doc('settings/app').set(Object.assign({},window.__st['settings/app'],{holidays:Object.assign({},(window.__st['settings/app']||{}).holidays,{bankWork:{emp1:['2026-12-25']}})})));await w(600);
 ok(/1 bank holiday\b/.test(await main()),'working Christmas Day: one');
 /* what Sam sees */
 const slip=await st((await slipKeys())[0]);
 src=src.replace(extra,extra+'store["sheets/emp1/signoffs/pd-slip-x"]='+JSON.stringify(slip)+';');eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
 const DD='function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}';
 await ctx.route('https://sitehq.test/t',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:'<!doctype html><html><head><meta charset=utf8>'+clock+'</head><body>'+fake(false)+page_src.replace(DD,'function detailsDone(d){return true}')+'</body></html>'}));
 const q=await ctx.newPage();q.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await q.goto('https://sitehq.test/t');await q.waitForTimeout(2000);
 await q.evaluate(()=>{const S=window.__S;S.tab='details';window.render()});await q.waitForTimeout(700);
 const mine=q.locator('#pd-mine .pdoc',{hasText:'Payslip'});
 ok(await mine.count()===1&&await mine.locator('.pd-open').count()===1&&await mine.locator('.pd-del').count()===0,'Sam sees it in their own documents and can\'t remove it');
 }catch(e){console.log('FAIL',e.message);bad++;await p.screenshot({path:'h856-fail.png'}).catch(()=>{});}
 console.log(bad?`h856: ${bad} failed`:'h856: all passed');await b.close();process.exit(bad?1:0);
})();
