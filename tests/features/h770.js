// New enquiry (made-up client): the steps along the top with "Still to get", who owns it (landlord when renting), the
// house (asbestos reminder before 2000), who's in the house – saved, on the client page and in the 📄 Job PDF; and
// the note labels say where things go (James, Dec 2026).
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra='';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({viewClient});function render() {');
const JSPDF=fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8');
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().includes('jspdf')?r.fulfill({status:200,contentType:'application/javascript',body:JSPDF}):r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{window.__S.otab='clients';window.__S.f.clv='book';window.render()});await p.waitForTimeout(500);
 if(!(await p.isVisible('#cl-enq'))){await p.click('.cl-tab[data-v=book]').catch(()=>{});await p.waitForTimeout(400);}
 await p.click('#cl-enq');await p.waitForTimeout(400);await p.click('#ne-new');await p.waitForTimeout(700);
 /* the steps */
 ok(await p.locator('.ces-b').count()===5,'the enquiry has its 5 steps along the top');
 const miss0=await p.innerText('#ces-miss');
 ok(/Still to get: their name, a phone or email, the address, the postcode, what they want done/.test(miss0)&&/who owns it/.test(miss0)&&/the visit date/.test(miss0),'"Still to get" lists what\'s missing');
 await p.screenshot({path:'h770-steps.png'});
 await p.fill('#cf-main .cfm-f','Sam');await p.fill('#cf-main .cfm-l','Housefield');await p.fill('#cf-phone','07700 900770');await p.waitForTimeout(200);
 ok(await p.evaluate(()=>document.querySelector('.ces-b[data-k=who]').classList.contains('done')),'👤 Who ticks ✓ once there\'s a name and a phone');
 await p.click('.ces-b[data-k=house]');await p.waitForTimeout(600);
 ok(await p.evaluate(()=>{const r=document.getElementById('ehs').getBoundingClientRect();return r.top<500&&r.bottom>0}),'tapping 🏠 The house jumps to it');
 ok(/the short version/.test(await p.innerText('label[for=cf-desc]'))&&/Job notes/.test(await p.innerText('label[for=cf-desc]')),'What they want done says it\'s the short version, details go in Job notes');
 /* the house */
 await p.selectOption('#ehs-own','tenant');await p.waitForTimeout(150);
 ok(await p.isVisible('#ehs-llname'),'renting asks for the landlord');
 await p.fill('#ehs-llname','Pat Landlord');await p.fill('#ehs-llphone','07700 900771');await p.selectOption('#ehs-llok','waiting');
 await p.selectOption('#ehs-type','Terraced');await p.selectOption('#ehs-built','1919');await p.waitForTimeout(150);
 ok(await p.isVisible('#ehs-asb'),'built before 2000 shows the asbestos reminder');
 await p.selectOption('#ehs-listed','cons');
 await p.check('#ehs-o-pets');await p.check('#ehs-o-wfh');await p.fill('#ehs-onote','Dog in the garden');
 await p.locator('#ehs').scrollIntoViewIfNeeded();await p.screenshot({path:'h770-house.png'});
 await p.fill('#cf-desc','Loft conversion');
 await p.click('#f-save');await p.waitForTimeout(1200);
 const rec=await p.evaluate(()=>{const e=Object.entries(window.__st).find(([k,v])=>v&&v.kind==='client'&&v.name==='Sam Housefield');return e?Object.assign({id:e[0].split('/')[1]},e[1]):null});
 const h=rec&&rec.house||{};
 ok(h.own==='tenant'&&h.landlord==='Pat Landlord'&&h.llOk==='waiting'&&h.type==='Terraced'&&h.built==='1919'&&h.listed==='cons'&&(h.occ||[]).join()==='pets,wfh'&&h.occNote==='Dog in the garden','it\'s all saved on the client');
 /* client page */
 await p.evaluate(()=>{document.querySelectorAll('.viewer-close,#fv-close').forEach(x=>x.click())});
 await p.evaluate(id=>{const c=(window.__S.clients||[]).find(x=>x.id===id);window.__T().viewClient(c)},rec.id);await p.waitForTimeout(800);
 const t=await p.innerText('#viewer');
 ok(/Renting/.test(t)&&/Pat Landlord/.test(t)&&/Terraced, built 1919/.test(t)&&/conservation area/.test(t)&&/Pets, Works from home – Dog in the garden/.test(t)&&/check before cutting/.test(t),'the client page shows the owner, the house and who\'s in it');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h770: '+bad+' FAILED':'h770: all passed');
 await b.close();process.exit(bad?1:0)})();
