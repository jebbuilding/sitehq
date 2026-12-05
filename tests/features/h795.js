// The employee folder (James, Dec 2026: "in Employee folder give prompts … employment reference, P60 … but open into the
// folder first so it doesn't clutter up the important information"; made-up people). Sam Test, employed carpenter who
// drives. His card on the team page has one 📁 Employee folder button (no list of documents on the card) with how many
// things are missing. The folder: ✍️ Employment reference and 📄 Confirmation of employment; what should be on file
// (contract, right to work, P45, payslips, driving licence – all missing); 📤 Add opens the upload for that kind. A
// reference to "ABC Construction Ltd" from his first timesheet day → a PDF on file in his folder, saying he's reliable.
// Writes h795-folder.png and h795-ref.pdf.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({EMF});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:900,height:1200}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});return r.abort();});
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const S=window.__S;const d=Object.assign({},(S.team.emp1||{}).details,{empType:'employed',trade:'Carpenter',driving:'Yes',fullName:'Sam Test'});await S.db.doc('sheets/emp1').update({role:'employee',details:d});});
 await p.waitForTimeout(400);
 if(await p.isVisible('#nl-tog'))await p.evaluate(()=>document.getElementById('nl-tog').click());await p.waitForTimeout(300);
 await p.evaluate(()=>{window.__S.otab='people';window.__S.f.prole='';window.render()});await p.waitForTimeout(500);
 await p.evaluate(()=>{const d=document.querySelector('details[data-id="__pemp1"]');if(d)d.open=true});await p.waitForTimeout(200);
 const card=p.locator('details[data-id="__pemp1"]');
 await card.screenshot({path:'h795-card.png'});
 ok(await card.locator('.emf-open').count()===1&&await card.locator('.pdbox').count()===0,'his card has one 📁 Employee folder button, no list of documents');
 const now=new Date();const want=(now.getMonth()>4||(now.getMonth()===4&&now.getDate()>=31))?6:5;ok(new RegExp(want+' things missing').test(await card.innerText()),'the card says '+want+' things are missing (P60 too from 31 May)');
 await card.locator('.emf-open').click();await p.waitForTimeout(400);
 const f=await p.innerText('.emf');
 ok(/Employment reference/.test(f)&&/Confirmation of employment/.test(f),'the folder: ✍️ Employment reference and 📄 Confirmation of employment');
 ok(/Employment contract/.test(f)&&/Right to work/.test(f)&&/P45/.test(f)&&/Payslips/.test(f)&&/Driving licence/.test(f)&&(want===5||/P60/.test(f)),'what should be on file: contract, right to work, P45, payslips, driving licence');
 await p.screenshot({path:'h795-folder.png'});
 await p.click('.emf-add[data-k=p45]');await p.waitForTimeout(300);
 ok(await p.inputValue('#pd-kind')==='p45','📤 Add on the P45 opens the upload set to P45');
 await p.click('#f-cancel');await p.waitForTimeout(300);
 await p.click('#emf-ref');await p.waitForTimeout(300);
 ok(await p.inputValue('#emf-job')==='Carpenter','his trade is filled in as the job');
 await p.fill('#emf-to','ABC Construction Ltd');
 if(!(await p.inputValue('#emf-from')))await p.fill('#emf-from','2025-03-03');
 await p.click('#f-save');await p.waitForTimeout(1500);
 ok(await p.isVisible('#fileview')&&/Reference – Sam Test/.test(await p.innerText('#fv-title')),'the reference opens to look at');
 const docs=Object.entries(await p.evaluate(()=>window.__st)).filter(([k,v])=>k.startsWith('sheets/emp1/signoffs/pd-')&&v.kind==='reference');
 ok(docs.length===1&&docs[0][1].note==='For ABC Construction Ltd'&&docs[0][1].photos.length===1,'a copy kept in his folder');
 const raw=await p.evaluate(async()=>{const r=await window.__T().EMF.pdf('emp1','reference',{to:'ABC Construction Ltd',job:'Carpenter',from:'2025-03-03',q:['rel','again'],more:''});const u=new Uint8Array(await r.blob.arrayBuffer());let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return s;});
 fs.writeFileSync('h795-ref.pdf',Buffer.from(raw,'latin1'));
 ok(/ABC Construction Ltd/.test(raw)&&/Sam Test has worked for/.test(raw)&&/as a Carpenter/.test(raw)&&/3 March 2025/.test(raw)&&/reliable and on time/.test(raw)&&/work with Sam again/.test(raw),'the letter: to ABC, worked as a carpenter from 3 March 2025, reliable, would work with him again');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h795: ${bad} failed`:'h795: all passed');await b.close();process.exit(bad?1:0);
})();
