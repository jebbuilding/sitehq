// Cost plus statements (all made-up): a cost-plus job at 9 Test Close for Mr Cost Test. Sam works 8 h + 6 h (costs
// £30/h, charged at his £40/h day-work rate), a Jewson receipt (£120 inc £20 VAT) and a Test Timber receipt (£50, no
// VAT) are booked to it with photos, and a subbie's £500 invoice comes in. The statement: zero-rated £50 → £57.50,
// standard-rated £600 → £690 + £138 VAT, labour 14 h £560 + £112 VAT – £1,557.50 due. Both sign it (locked), the PDF
// has the statement and a copy of each receipt, and Make the invoice puts a £1,307.50 + VAT draft in Accounts with
// every cost ticked off.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const pad=n=>String(n).padStart(2,'0');const isoD=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());
const D=(n)=>{const x=new Date();x.setDate(x.getDate()-n);return x;};
const J='9 Test Close, Exmouth';
const extra=`store["todos/c9"]={kind:"client",name:"Mr Cost Test",email:"cost@example.com",site:"${J}",work:"Kitchen extension",stage:"won",created:1};
store["sites/sx"]={name:"${J}"};
store["sheets/emp1/entries/jx1"]={type:"hours",date:"${isoD(D(3))}",job:"${J}",start:"08:00",finish:"16:30",breakMin:30,hours:8,created:1};
store["sheets/emp1/entries/jx2"]={type:"hours",date:"${isoD(D(2))}",job:"${J}",start:"08:00",finish:"14:30",breakMin:30,hours:6,created:2};
store["sheets/emp1/invoices/ix"]={number:"77",invDate:"${isoD(D(1))}",amount:500,site:"${J}",status:"approved",sentAt:1};
store["todos/rc-j1"]={kind:"acrcpt",supplier:"Jewson",date:"${isoD(D(2))}",total:120,vat:20,cat:"mat",paid:"card",status:"done",site:"${J}",assetId:"a1",created:1};
store["todos/rc-j3"]={kind:"acrcpt",supplier:"Test Timber",date:"${isoD(D(2))}",total:50,vat:0,cat:"mat",paid:"card",status:"done",site:"${J}",assetId:"a2",created:3};
store["todos/jcset"]={kind:"jcset",cost:{emp1:30},defCost:0};
store["todos/jc-x"]={kind:"jobcost",site:"${J}",mode:"costplus",labMode:"rates",labPct:15,matPct:15,subPct:15,invoiced:{}};`;
src=src.replace('store["sheets/"+E]={name:"Sam Test",updated:Date.now()};','store["sheets/"+E]={name:"Sam Test",updated:Date.now(),details:{empType:"employed"}};');
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
/* a small picture for the receipt photos */
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAHklEQVR4nGP8z0AaYCJR/aiGUQ2jGkY1jGoYmRoAJ9IBH7pS5/gAAAAASUVORK5CYII=','base64');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const OUT='C:/Users/User/AppData/Local/Temp/claude/0ed65cd00fdfb1af/00cdeb7f-6da0-486e-8003-08318ed39e60/scratchpad/';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1180,height:1000},deviceScaleFactor:1.5});ctx.setDefaultTimeout(8000);await ctx.grantPermissions(["clipboard-read","clipboard-write"]).catch(()=>{});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();
   if(u.includes('/_blob/'))return r.fulfill({status:200,contentType:'image/png',body:PNG});
   if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});
   if(u.includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});
   r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 const lastToast=()=>p.evaluate(()=>{const t=[...document.querySelectorAll('.toast')];return t.length?t[t.length-1].textContent:''});
 const st=()=>p.evaluate(()=>window.__st);
 const sign=async(k)=>{await p.click(`.cps-sign[data-k=${k}]`);await p.waitForTimeout(300);await p.check('.cps-ok');
   const bx=await p.locator('.cps-pad').boundingBox();await p.mouse.move(bx.x+20,bx.y+20);await p.mouse.down();await p.mouse.move(bx.x+120,bx.y+60,{steps:8});await p.mouse.move(bx.x+200,bx.y+30,{steps:8});await p.mouse.up();
   await p.click('.cps-go');await p.waitForTimeout(600);};
 try{await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 /* on the job's own page (Money on this job): fixed price or cost plus, and the statements */
 await p.evaluate(s=>{const o=document.getElementById('ohq');if(o)o.hidden=true;const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},J);await p.waitForTimeout(600);
 ok(await p.getAttribute('#jb-mode button[data-v=costplus]','aria-pressed')==='true'&&await p.isVisible('#jb-cps'),'the job page shows it is Cost plus, with 📋 Cost plus statements');
 await p.locator('#jb-mode').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'cps-job-switch.png'});
 await p.click('#jb-mode button[data-v=fixed]');await p.waitForTimeout(600);
 ok(Object.values(await st()).find(x=>x&&x.kind==='jobcost').mode==='fixed'&&!(await p.isVisible('#jb-cps')),'tap Fixed price: the job is fixed price (no statements button)');
 await p.click('#jb-mode button[data-v=costplus]');await p.waitForTimeout(600);
 ok(Object.values(await st()).find(x=>x&&x.kind==='jobcost').mode==='costplus','and back to Cost plus');
 await p.click('#tabs .tab[data-t=accounts]');await p.waitForTimeout(300);
 await p.click('#ac-tabs button[data-v=jobs]');await p.waitForTimeout(300);
 await p.click(`.jc-row[data-s="${J}"]`);await p.waitForTimeout(400);
 ok(await p.isVisible('#jc-cps'),'a cost-plus job has 📋 Cost plus statements');await p.locator('#jc-cps').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'cps-0-jobcosts.png'});
 await p.click('#jc-cps');await p.waitForTimeout(400);
 ok(/No statements yet/.test(await p.innerText('#viewer-body')),'none yet');
 await p.click('#cps-new');await p.waitForTimeout(300);
 ok(await p.inputValue('#cps-from')===isoD(D(3)),'it starts from the first cost not invoiced ('+await p.inputValue('#cps-from')+')');
 await p.click('#f-save');await p.waitForTimeout(800);
 let v=await p.innerText('#viewer-body');
 ok(/Cost plus statement 1/.test(v)&&/Test Timber/.test(v)&&/Jewson/.test(v)&&/Sam Test/.test(v),'statement 1 lists the receipts, the subbie and Sam');
 const vcs=await p.evaluate(()=>[...document.querySelectorAll('#viewer-body .cps-vc')].map(s=>s.closest('tr').children[1].innerText+'='+s.value));
 ok(vcs.some(x=>/Test Timber.*=Z0/.test(x))&&vcs.some(x=>/Jewson.*=S20/.test(x)),'each invoice has its VAT rate: Test Timber 0% (no VAT on it), Jewson 20% ('+vcs.join(', ')+')');
 ok(/Zero-rated items\s+£50\.00\s+£7\.50\s+£57\.50\s+0% £0\.00\s+£57\.50/.test(v),'zero-rated: £50 + £7.50 = £57.50, no VAT');
 ok(/Standard-rated items\s+£600\.00\s+£90\.00\s+£690\.00\s+20% £138\.00\s+£828\.00/.test(v),'standard-rated: £600 + £90 = £690 + £138 VAT');
 ok(/Labour\s+£420\.00\s+£140\.00\s+£560\.00\s+20% £112\.00\s+£672\.00/.test(v),'labour: 14 h at £40 = £560 (costs £420) + £112 VAT');
 ok(/Amount due this statement\s+£1,557\.50/.test(v),'amount due £1,557.50');
 /* more VAT rates: Jewson at 5% gets its own row; labour on reverse charge shows no VAT; then back */
 await p.selectOption('.cps-vc[data-k="r|rc-j1|0"]','R5');await p.waitForTimeout(500);
 v=await p.innerText('#viewer-body');
 ok(/5% items\s+£100\.00\s+£15\.00\s+£115\.00\s+5% £5\.75\s+£120\.75/.test(v)&&/Standard-rated items\s+£500\.00/.test(v),'Jewson at 5%: its own row, £115 + £5.75 VAT; standard-rated is just the subbie now');
 await p.selectOption('#cps-labvc','RC20');await p.waitForTimeout(500);
 v=await p.innerText('#viewer-body');
 ok(/Labour\s+£420\.00\s+£140\.00\s+£560\.00\s+Reverse charge 20% £0\.00\s+£560\.00/.test(v)&&/customer must account to HMRC/.test(v),'labour on reverse charge: no VAT added, with the HMRC note');
 await p.screenshot({path:OUT+'cps-vat.png'});
 await p.selectOption('.cps-vc[data-k="r|rc-j1|0"]','S20');await p.waitForTimeout(500);await p.selectOption('#cps-labvc','S20');await p.waitForTimeout(500);
 ok(/Amount due this statement\s+£1,557\.50/.test(await p.innerText('#viewer-body')),'back to 20%: £1,557.50 again');
 await p.fill('#cps-notes','Skip hire to follow on the next statement.');await p.locator('#cps-notes').blur();await p.waitForTimeout(400);
 await sign('coSig');
 ok(await p.locator('.cps-sign').count()===1&&/Signed/.test(await lastToast()),'James signs; the client still to sign');
 await sign('clSig');
 v=await p.innerText('#viewer-body');
 const rec=Object.values(await st()).find(x=>x&&x.kind==='cpstate');
 ok(rec&&rec.status==='signed'&&rec.coSig&&rec.clSig&&/^data:image\/png/.test(rec.clSig.sig)&&rec.notes==='Skip hire to follow on the next statement.','both signed: saved with the notes and both signatures');
 ok(/locked/.test(v)&&await p.locator('#cps-notes').count()===0&&await p.locator('.cps-z').count()===0,'locked: no more changes');
 await p.screenshot({path:OUT+'cps-statement.png',fullPage:false});
 await p.click('#cps-pdf');await p.waitForTimeout(2500);
 const dl=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];if(!r)return null;const t=await r.data.text();return{name:r.filename,pages:(t.match(/\/Type \/Page\b/g)||[]).length,imgs:(t.match(/\/Subtype \/Image/g)||[]).length}});
 ok(dl&&dl.name==='Cost plus statement 1 - 9 Test Close, Exmouth.pdf'&&dl.pages>=3,'PDF '+(dl&&dl.name)+': '+(dl&&dl.pages)+' pages (statement, then a copy of each receipt)');
 if(dl){const r=await p.evaluate(async()=>{const r=window.__dl.slice(-1)[0];const u=new Uint8Array(await r.data.arrayBuffer());let s='';u.forEach(x=>s+=String.fromCharCode(x));return btoa(s)});fs.writeFileSync(OUT+'cps-statement.pdf',Buffer.from(r,'base64'));}
 await p.waitForTimeout(2600);await p.evaluate(()=>{const b=document.getElementById("pdfbar");if(b)b.remove()});
 /* email it: address, subject and message first; each invoice as its own file too */
 const n0=await p.evaluate(()=>(window.__dl||[]).length);
 await p.click('#cps-send');await p.waitForTimeout(300);
 ok(await p.inputValue('#cpm-to')==='cost@example.com'&&/Cost plus statement 1/.test(await p.inputValue('#cpm-sub'))&&/£1,557.50/.test(await p.inputValue('#cpm-body')),'Send shows the client\x27s email, the subject and a message with the amount due');
 await p.check('#cpm-sep');await p.screenshot({path:OUT+'cps-email.png'});
 await p.click('#f-save');await p.waitForTimeout(3000);
 const sent=await p.evaluate(n0=>(window.__dl||[]).slice(n0).map(r=>r.filename),n0);
 ok(sent.length===3&&sent[0]==='Cost plus statement 1 - 9 Test Close, Exmouth.pdf','emailed: the statement PDF and each invoice as its own file ('+sent.join(', ')+')');
 ok(Object.values(await st()).find(x=>x&&x.kind==='cpstate').sentTo==='cost@example.com'&&/Emailed/.test(await p.innerText('#viewer-body')),'noted on the statement: emailed to cost@example.com');
 await p.evaluate(()=>{const b=document.getElementById("pdfbar");if(b)b.remove()});await p.click('#cps-inv');await p.waitForTimeout(1200);
 ok(/Draft invoice made/.test(await lastToast()),await lastToast());
 const all=Object.values(await st());
 const inv=all.find(x=>x&&x.kind==='sale'&&x.type==='invoice'&&x.site===J);
 const net=inv?inv.lines.reduce((a,l)=>a+(+l.a||0),0):0;
 ok(inv&&Math.abs(net-1307.5)<0.01&&inv.clientId==='c9'&&inv.lines.some(l=>l.vc==='Z0'&&Math.abs(l.a-57.5)<0.01),'draft invoice: £1,307.50 + VAT for Mr Cost Test, the zero-rated part at 0%');
 const jc=all.find(x=>x&&x.kind==='jobcost');
 ok(jc&&Object.keys(jc.invoiced).length===5&&all.find(x=>x&&x.kind==='cpstate').status==='invoiced','every cost ticked off as invoiced; the statement shows Invoiced');
 if(await p.isVisible('#f-cancel'))await p.click('#f-cancel').catch(()=>{});
 await p.evaluate(()=>{window.__S&&0});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h708: '+bad+' FAILED':'h708: all passed');
 await b.close();process.exit(bad?1:0)})();
