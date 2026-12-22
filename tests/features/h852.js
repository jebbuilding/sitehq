// James uploads an invoice a trade sent him and links it to them (made-up; James, 22 Dec 2026: "i also need a way to
// upload trade invoices and link it to a trade"). Someone new is added in the same form; the invoice works like any
// other: CIS worked out, approved, in the pay run, paid, on the CIS return, on the job. One for a trade on the app goes
// with the invoices they send; the same number twice is stopped; it can be changed and deleted; the reader fills it in.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra='store["todos/firm-tr"]={kind:"firm",name:"Test Roofing Ltd",utr:"4444444444",cis:"net30",status:"now",docs:[]};';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const SITE='4 Rolle Road, Exmouth';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const F={name:'inv.png',mimeType:'image/png',buffer:png};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:820,height:1100}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.request().url()==='https://sitehq.test/'?r.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>'}):r.abort());
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','1')}catch(e){}});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 const st=k=>p.evaluate(k=>JSON.parse(JSON.stringify(window.__st[k]||null)),k);
 const find=n=>p.evaluate(n=>{const k=Object.keys(window.__st).find(k=>(/\/invoices\//.test(k)||/^todos\/tinv-/.test(k))&&window.__st[k].number===n);return k||''},n);
 const inv=async()=>{await p.evaluate(()=>{const S=window.__S;S.otab='invoices';S.f.inv='all';S.f.invWho='';window.render()});await p.waitForTimeout(400);};
 try{await p.goto('https://sitehq.test/');await p.waitForTimeout(2500);await p.keyboard.press('Escape');
 await inv();await p.click('#inv-up');await p.waitForTimeout(400);
 const groups=await p.locator('#tiu-who optgroup').evaluateAll(l=>l.map(x=>x.label));
 ok(groups.includes('On the app')&&groups.includes('Companies (no app access)'),'the list has people on the app and companies with no app access');
 await p.click('#f-save');ok(/Pick the invoice/.test(await p.innerText('#sheet')),'it asks for the file');
 /* someone new */
 await p.setInputFiles('#tiu-file',F);await p.waitForTimeout(600);
 await p.selectOption('#tiu-who','__new');await p.fill('#tiu-nname','Pat Mason');await p.fill('#tiu-nutr','3333333333');
 await p.fill('#tiu-num','PM1');
 await p.fill('#tiu-amt','1000');await p.fill('#tiu-mat','200');await p.waitForTimeout(100);
 ok(/Labour £800\.00 · CIS to keep £160\.00 · pay them £840\.00/.test(await p.innerText('#tiu-sum')),'CIS shown as he types: keep £160, pay £840');
 await p.waitForTimeout(3500);await p.locator('#tiu-who').scrollIntoViewIfNeeded();await p.screenshot({path:'h852-form.png'});
 await p.click('#f-save');await p.waitForTimeout(900);
 const k1=await find('PM1');const r1=await st(k1);
 ok(/^todos\/tinv-/.test(k1)&&/^sub-/.test(r1.who)&&r1.assetId&&r1.cis===true&&r1.status==='received','saved with its file, linked to Pat, in James\'s own records');
 ok(/Pat Mason/.test(await p.innerText('#main'))&&/pay £840\.00/.test(await p.innerText('#main')),'it is on Trades\' invoices under Pat\'s name');
 await p.waitForTimeout(3500);await p.screenshot({path:'h852-list.png'});
 /* the same again */
 await p.click('#inv-up');await p.waitForTimeout(300);await p.setInputFiles('#tiu-file',F);await p.selectOption('#tiu-who',r1.who);await p.fill('#tiu-num','pm1');await p.fill('#tiu-amt','1000');await p.click('#f-save');await p.waitForTimeout(300);
 ok(/already in the app/.test(await p.innerText('#sheet')),'the same invoice twice is stopped');await p.click('#f-cancel');await p.waitForTimeout(300);
 /* approve → pay run → paid */
 await p.locator('.inv',{hasText:'PM1'}).locator('.v-view').click();await p.waitForTimeout(300);
 ok(/Uploaded by you/.test(await p.innerText('#sheet')),'its page says James uploaded it');
 await p.click('#iv-next');await p.waitForTimeout(500);await p.click('#sheet #f-cancel');await p.waitForTimeout(300);
 ok((await st(k1)).status==='approved','approved');
 await p.click('#inv-payrun');await p.waitForTimeout(400);
 ok(/Pat Mason[\s\S]*£840\.00/.test(await p.innerText('.prn-page')),'in the pay run at £840');
 await p.click('#prn-paid');await p.waitForTimeout(200);await p.click('#prn-yes');await p.waitForTimeout(1000);
 ok((await st(k1)).status==='paid','the pay run marks it paid');
 await p.evaluate(async k=>{const n=new Date();const d=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');await window.__S.db.doc(k).update({paidOn:d});},k1);
 await p.evaluate(()=>{const x=document.getElementById('viewer');if(x)x.hidden=true;const S=window.__S;S.otab='cis';S.f.cisv='month';window.render()});await p.waitForTimeout(500);
 ok(/Pat Mason[\s\S]*£1,000\.00\s+£200\.00\s+£160\.00/.test(await p.innerText('.cis-tbl')),'on the CIS return: £1,000, £200 materials, £160 tax');
 /* someone on the app */
 await inv();await p.click('#inv-up');await p.waitForTimeout(300);await p.setInputFiles('#tiu-file',F);await p.selectOption('#tiu-who','emp1');
 ok(/they'll see this/.test(await p.innerText('#tiu-note')),'it says a trade on the app will see it');
 await p.fill('#tiu-num','SAM9');await p.fill('#tiu-amt','300');ok(!(await p.isVisible('#tiu-paid'))&&!(await p.isVisible('#tiu-nname')),'boxes not needed yet are hidden');await p.selectOption('#tiu-st','paid');await p.fill('#tiu-paid','2026-12-01');await p.click('#f-save');await p.waitForTimeout(800);
 const k2=await find('SAM9');ok(/^sheets\/emp1\/invoices\//.test(k2)&&(await st(k2)).paidOn==='2026-12-01','goes with Sam\'s own invoices, already paid');
 /* linked to the wrong one: change it to the company, then delete */
 await inv();await p.click('#inv-up');await p.waitForTimeout(300);await p.setInputFiles('#tiu-file',F);await p.selectOption('#tiu-who','emp1');await p.fill('#tiu-num','TR5');await p.fill('#tiu-amt','100');await p.click('#f-save');await p.waitForTimeout(800);
 await p.locator('.inv',{hasText:'TR5'}).locator('.v-view').click();await p.waitForTimeout(300);await p.click('#iv-change');await p.waitForTimeout(300);
 await p.selectOption('#tiu-who','firm-tr');await p.click('#f-save');await p.waitForTimeout(800);
 const k3=await find('TR5');const r3=await st(k3);ok(/^todos\/tinv-/.test(k3)&&r3.who==='firm-tr'&&r3.assetId&&(await p.evaluate(()=>Object.keys(window.__st).filter(k=>window.__st[k]&&window.__st[k].number==='TR5').length))===1,'moved to the company, once, with its file');
 ok(/£30\.00/.test(await p.locator('.inv',{hasText:'TR5'}).innerText()),'at the company\'s 30%');
 await p.locator('.inv',{hasText:'TR5'}).locator('.v-view').click();await p.waitForTimeout(300);await p.click('#iv-change');await p.waitForTimeout(300);await p.click('#f-del');await p.click('#f-del');await p.waitForTimeout(700);
 ok(!(await find('TR5'))&&await p.evaluate(()=>Object.values(window.__st).some(x=>x&&x.kind==='bin')),'deleted, and in Deleted items');
 /* the reader */
 await p.evaluate(()=>{const u=window.claude.use;window.claude.use=async n=>n==='sample'?{limits:async()=>({images:1}),json:async()=>({from:'Test Roofing',number:'R77',date:'2026-11-30',total:'£1,200.00',materials:300,vat:0,site:'',utr:'4444444444'})}:u.call(window.claude,n)});
 await inv();await p.click('#inv-up');await p.waitForTimeout(300);await p.setInputFiles('#tiu-file',F);await p.waitForTimeout(1200);
 ok(await p.inputValue('#tiu-who')==='firm-tr'&&await p.inputValue('#tiu-num')==='R77'&&await p.inputValue('#tiu-amt')==='1200'&&await p.inputValue('#tiu-mat')==='300'&&await p.inputValue('#tiu-date')==='2026-11-30','the app reads the invoice and picks who it is from');
 ok(/check it's right/.test(await p.innerText('#tiu-say')),'and says to check it');
 }catch(e){console.log('❌ '+e.message.split('\n').slice(0,3).join(' '));bad++;}
 await b.close();console.log(bad?'FAILED '+bad:'ALL OK');process.exit(bad?1:0);})();
