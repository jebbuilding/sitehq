// Accounts additions (James, Dec 2026, made-up figures): 👛 Payroll – Sam on £15 an hour, tax code 1257L week 1,
// letter A, 5% / 3% pension, 40 hours from the closed week: £600 gross, £71.60 tax, £28.64 NI, £30 pension, £469.76
// take-home, £75.60 employer's NI; ✅ Finish makes the pay run and a payslip PDF; 🧾 HMRC and pension shows £175.84 to
// pay and the FPS spreadsheet. 👥 Rates: his charge-out rate saved to the day-work rates, and what's made an hour.
// 🚜 Fixed assets: a £20,000 van bought two years ago over 4 years is worth about £10,000; sold for £12,000 shows a
// profit. 📒 Chart of accounts lists the numbered headings with depreciation. 💰 Tax (sole trader): the MTD quarters
// as a spreadsheet. Today: 🔕 quietens the "Time off to answer" tile until something new; 🔔 brings it back.
// Writes h802-payroll.png, h802-rates.png, h802-assets.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra=`store["todos/payroll"]={kind:"payroll",freq:"weekly",people:{emp1:{on:true,basis:"hours",taxCode:"1257L",wk1:true,letter:"A",eePen:5,erPen:3}}};
store["todos/payrates"]={kind:"payrates",per:{emp1:15}};`;
/* a fixed day with no bank holiday near, and none of the made-up timesheets: the closed week is all there is */
const clock='<script>(()=>{const R=Date,off=new R(2026,10,18,10,0,0)-R.now();window.Date=class extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+off)}static now(){return R.now()+off}};})()</'+'script>';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({PYR,FXA});function render() {');
/* the checks before finishing (sales/pay-checks.js): tick the lot */
const tick=async p=>{await p.waitForTimeout(300);const n=await p.locator('.pck-t').count();for(let i=0;i<n;i++)await p.locator('.pck-t').nth(i).check();if(n)await p.click('#f-save');};
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:1100}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});return r.abort();});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 const dl=async(re)=>(await p.evaluate(()=>(window.__dl||[]).map(x=>({f:x.filename,t:typeof x.data==='string'?x.data:'[blob]'})))).filter(x=>re.test(x.f));
 const ac=async(t)=>{await p.evaluate(t=>{const S=window.__S;S.otab='accounts';S.f.act=t;window.render()},t);await p.waitForTimeout(500);};
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8>'+clock+'</head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 if(await p.isVisible('#nl-tog'))await p.evaluate(()=>document.getElementById('nl-tog').click());await p.waitForTimeout(300);
 await p.evaluate(async()=>{for(const e of window.__S.data.entries.emp1||[])await window.__S.db.doc('sheets/emp1/entries/'+e.id).delete()});await p.waitForTimeout(400);
 /* the closed week, its Friday inside this tax week */
 const per=await p.evaluate(async()=>{const T=window.__T();const d=new Date();const iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');const ty=d.getMonth()>3||(d.getMonth()===3&&d.getDate()>=6)?d.getFullYear():d.getFullYear()-1;let n=1;for(;n<=53;n++){const q=T.PYR.period(ty,'weekly',n);if(iso>=q.from&&iso<=q.to)break;}const q=T.PYR.period(ty,'weekly',n);await window.__S.db.doc('todos/wkc-t').set({kind:'weekclose',week:q.from,rows:[{id:'emp1',name:'Sam Test',hours:40,rate:15,gross:600}]});return {ty,n};});
 await p.waitForTimeout(600);
 await ac('pay');await p.click('#pyr-tabs button[data-v=run]');await p.waitForTimeout(400);
 const row=(await p.innerText('.pyr-p'))+(await p.innerText('.sd-boxes'));
 ok(/£600\.00/.test(row)&&/£71\.60/.test(row)&&/£28\.64/.test(row)&&/£30\.00/.test(row)&&/£469\.76/.test(row)&&/£75\.60/.test(row),'pay run: £600 gross, £71.60 tax, £28.64 NI, £30 pension, £469.76 take-home, £75.60 your NI');
 await p.screenshot({path:'h802-payroll.png',fullPage:true});
 await p.click('#pyr-fin');await tick(p);await p.waitForTimeout(800);
 const id=`todos/payrun-${per.ty}-w${String(per.n).padStart(2,'0')}`;
 const run=await p.evaluate(id=>window.__st[id],id);
 ok(run&&run.lines.length===1&&run.lines[0].net===469.76,'the pay run is saved, its figures frozen');
 await p.click('.pyr-ps');await p.waitForTimeout(2500);
 ok((await dl(/^Payslip Sam Test.*\.pdf$/)).length===1,'📄 a payslip PDF');
 await p.click('#pyr-tabs button[data-v=hmrc]');await p.waitForTimeout(400);
 ok(/£175\.84/.test(await p.innerText('.pyr-tbl')),'🧾 £175.84 to pay HMRC that month');
 await p.click('.pyr-fcsv');await p.waitForTimeout(300);
 const fps=await dl(/^FPS/);ok(fps.length===1&&/600\.00/.test(fps[0].t)&&/71\.60/.test(fps[0].t),'⬇ the FPS figures');
 /* rates */
 await ac('rates');
 ok(await p.inputValue('.rts-pay[data-w=emp1]')==='15','👥 Rates: his pay rate from Close the week');
 await p.fill('.rts-ch[data-w=emp1]','40');await p.press('.rts-ch[data-w=emp1]','Tab');await p.waitForTimeout(500);
 ok(await p.evaluate(()=>window.__st['todos/dwrates']&&window.__st['todos/dwrates'].per.emp1===40),'his charge-out rate saved to the day-work rates');
 ok(/£40/.test(await p.inputValue('.rts-ch[data-w=emp1]').then(v=>'£'+v))&&/£\d/.test(await p.innerText('.rts-tbl tbody tr td:last-child')),'what you make an hour shows');
 await p.screenshot({path:'h802-rates.png',fullPage:true});
 /* fixed assets */
 await ac('fa');
 const two=await p.evaluate(()=>{const d=new Date();d.setFullYear(d.getFullYear()-2);return d.toISOString().slice(0,10)});
 await p.click('#fxa-add');await p.waitForTimeout(300);
 await p.fill('#fxa-n','Test van');await p.selectOption('#fxa-t','van');await p.fill('#fxa-b',two);await p.fill('#fxa-c','20000');await p.fill('#fxa-y','4');
 await p.click('#f-save');await p.waitForTimeout(800);
 const card=await p.innerText('.fxa-card');
 const w=+((card.match(/Worth now\s*£([\d,\.]+)/)||[])[1]||'0').replace(/,/g,'');
 ok(w>9900&&w<10100,'🚜 a £20,000 van two years into four is worth about £10,000 ('+w+')');
 await p.screenshot({path:'h802-assets.png',fullPage:true});
 await p.click('.fxa-sell');await p.waitForTimeout(300);await p.fill('#fxa-sp','12000');await p.click('#f-save');await p.waitForTimeout(800);
 ok(/Profit £1,9\d\d|Profit £2,0\d\d/.test(await p.innerText('.fxa-card')),'sold for £12,000: about £2,000 profit');
 /* chart of accounts */
 await ac('coa');
 const coa=await p.innerText('#main');
 ok(/4000\s+Sales/.test(coa)&&/5100\s+Subcontractors/.test(coa)&&/8000\s+Depreciation/.test(coa),'📒 numbered headings, depreciation included');
 /* MTD */
 await p.evaluate(()=>window.__S.db.doc('todos/acct').set({kind:'acct',bizType:'sole',accounts:[],rules:[]}));await p.waitForTimeout(500);
 await ac('tx');
 await p.click('#tx-qcsv');await p.waitForTimeout(300);
 const q=await dl(/^MTD/);ok(q.length===1&&/Turnover/.test(q[0].t)&&/Q4/.test(q[0].t),'💰 MTD: the four quarters as a spreadsheet');
 /* Today: quieten a tile */
 await p.evaluate(()=>{const S=window.__S;S.otab='today';window.render()});await p.waitForTimeout(500);
 const tiles=await p.$$eval('.nl-needs .nl-tile',t=>t.map(x=>x.dataset.t));
 ok(tiles.includes('planner'),'Today shows Time off to answer');
 await p.click('.nl-qb[data-q=planner]');await p.waitForTimeout(400);
 ok(!(await p.$$eval('.nl-needs .nl-tile',t=>t.map(x=>x.dataset.t))).includes('planner')&&await p.locator('#nl-qshow').count()===1,'🔕 quietened until something new');
 await p.click('#nl-qshow');await p.waitForTimeout(400);
 ok((await p.$$eval('.nl-needs .nl-tile',t=>t.map(x=>x.dataset.t))).includes('planner'),'🔔 Show brings it back');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h802: ${bad} failed`:'h802: all passed');await b.close();process.exit(bad?1:0);
})();
