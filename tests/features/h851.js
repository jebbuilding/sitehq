// Self-employed people and companies registered for CIS with no access to the app (made-up; James, 22 Dec 2026): "i need
// to be able to register self employed people within the app mostly for cis returns but without them having access to
// the app … same for companies". From Self-employed trades James registers Pat Brick with a UTR; a company with CIS set
// in Companies, and someone already in People as not on the app and CIS, are on the CIS subcontractors by themselves;
// one record each (no doubles), changes in CIS go back to the company; a bill for the company lands on the return at
// its rate; deleting the company keeps its name and tax on the return; nobody gets a login.

const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra='store["offapp/t-dee"]={role:"sub",roleCompany:"",created:1,details:{fullName:"Dee Plaster",empType:"cis",utr:"2222222222",mobile:"07700 900444"}};'+
 'store["offapp/t-lee"]={role:"sub",roleCompany:"",created:1,details:{fullName:"Lee Garden",empType:"selfemp"}};'+
 'store["todos/firm-dup"]={kind:"firm",name:"Pat Brick",utr:"1111111111",cis:"net20",status:"now",docs:[]};';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:820,height:1100}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.request().url()==='https://sitehq.test/'?r.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>'}):r.abort());
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','1')}catch(e){}});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 const go=async(t,f)=>{await p.evaluate(([t,f])=>{const S=window.__S;S.otab=t;Object.assign(S.f,f||{});window.render()},[t,f]);await p.waitForTimeout(400);};
 const st=k=>p.evaluate(k=>JSON.parse(JSON.stringify(window.__st[k]||null)),k);
 try{await p.goto('https://sitehq.test/');await p.waitForTimeout(2500);await p.keyboard.press('Escape');
 await go('selfemp');
 ok(/no access to the app/.test(await p.innerText('.cmp')),'Self-employed trades says they need no access to the app');
 await p.click('#cmp-addself');await p.waitForTimeout(300);
 ok(/don't get access to the app/.test(await p.innerText('#sheet'))&&await p.isChecked('#cs-cis'),'the short form says no app access, with CIS ticked');
 await p.fill('#cs-name','Pat Brick');await p.fill('#cs-utr','11111 11111');await p.click('#f-save');await p.waitForTimeout(300);
 ok(/already on your books/.test(await p.innerText('#sheet')),'someone already on the books isn\'t added twice');
 await p.fill('#cs-name','Pat Mason');await p.fill('#cs-utr','33333 33333');await p.fill('#cs-nino','QQ123456C');await p.fill('#cs-trade','Bricklayer');
 await p.waitForTimeout(3500);await p.screenshot({path:'h851-form.png'});
 await p.click('#f-save');await p.waitForTimeout(500);
 ok(/Pat Mason[\s\S]*no app access/.test(await p.innerText('.cmp')),'Pat is on the Self-employed trades list, with no app access');
 await p.waitForTimeout(3500);await p.screenshot({path:'h851-self.png'});
 /* a company */
 await go('firms');await p.click('#cmp-add');await p.waitForTimeout(300);
 await p.fill('#cmp-name','Test Roofing Ltd');await p.fill('#cmp-utr','4444444444');await p.selectOption('#cmp-cis','net30');await p.click('#f-save');await p.waitForTimeout(500);
 const fid=await p.evaluate(()=>window.__S.firms.find(f=>f.name==='Test Roofing Ltd').id);
 /* all on CIS */
 await go('cis',{cisv:'subs'});let t=await p.innerText('#main');
 const cards=(await p.locator('.cis-subcard').allInnerTexts());
 const card=n=>cards.find(x=>x.startsWith(n))||'';
 ok(/No app access/.test(card('Pat Mason'))&&/3333333333/.test(card('Pat Mason')),'Pat is on the CIS subcontractors');
 ok(/30%/.test(card('Test Roofing Ltd'))&&/Limited company/.test(card('Test Roofing Ltd'))&&/4444444444/.test(card('Test Roofing Ltd')),'the company is there too, at 30%, without typing it again');
 ok(/2222222222/.test(card('Dee Plaster')),'and Dee, already in People as CIS and not on the app');
 ok(!card('Lee Garden')&&/Others on your books[\s\S]*Lee Garden/.test(t),'Lee (not CIS) is offered under Others on your books');
 await p.screenshot({path:'h851-cis.png',fullPage:true});
 /* verified in CIS: goes back to the company */
 await p.click('.cis-edsub[data-id="'+fid+'"]');await p.waitForTimeout(300);
 await p.selectOption('#cs-rate','20');await p.fill('#cs-vdate','2026-12-01');await p.fill('#cs-vno','V555');await p.fill('#cs-phone','07700 900555');await p.fill('#cs-crn','00112233');await p.click('#f-save');await p.waitForTimeout(500);
 const fm=await st('todos/'+fid);
 ok(fm.cis==='net20'&&fm.phone==='07700 900555'&&fm.companyNo==='00112233'&&fm.kind==='firm'&&fm.name==='Test Roofing Ltd','what HMRC said goes on the company\'s own record');
 ok(!(await p.locator('.cis-vrow[data-id="'+fid+'"]').count()),'and it is off the To verify list');
 /* cleared on the company = cleared on CIS */
 await p.evaluate(async id=>{await window.__S.db.doc('todos/'+id).update({phone:''})},fid);await p.waitForTimeout(400);
 await p.click('.cis-edsub[data-id="'+fid+'"]');await p.waitForTimeout(300);ok(await p.inputValue('#cs-phone')==='','a box cleared on the company is cleared here');await p.click('#f-cancel');await p.waitForTimeout(300);
 /* Lee onto CIS, then off */
 await p.click('.cis-addbook[data-w="off:t-lee"]');await p.waitForTimeout(300);await p.click('#f-save');await p.waitForTimeout(400);
 ok(await p.locator('.cis-edsub[data-id="off:t-lee"]').count()===1,'Lee added to CIS in one tap and Save');
 await p.click('.cis-edsub[data-id="off:t-lee"]');await p.waitForTimeout(300);await p.uncheck('#cs-cis');await p.click('#f-save');await p.waitForTimeout(400);
 ok(await p.locator('.cis-edsub[data-id="off:t-lee"]').count()===0&&(await st('offapp/t-lee')).details.fullName==='Lee Garden','and taken off again, still on the books');
 /* a bill for the company */
 const m=await p.evaluate(async id=>{const d=new Date();if(d.getDate()>=6)d.setMonth(d.getMonth()+1,1);const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');const n=new Date();const day=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');
  await window.__S.db.doc('todos/cis-'+k).set({kind:'cismonth',month:k,pays:{},extra:[{who:id,inv:'TR1',date:day,status:'paid',paidOn:day,lab:1000,mat:0,vat:0}]});return k},fid);
 await p.waitForTimeout(400);await go('cis',{cisv:'month',cism:m});
 ok(/Test Roofing Ltd[\s\S]*£1,000\.00\s+£0\.00\s+£200\.00/.test(await p.innerText('.cis-tbl')),'their bill is on the CIS return: £1,000, £200 tax');
 await p.click('#cis-add');await p.waitForTimeout(400);
 const opts=await p.locator('#cb-who option').allInnerTexts();
 ok(['Pat Mason','Dee Plaster','Test Roofing Ltd'].every(n=>opts.some(o=>o.startsWith(n))),'all of them can be picked on a new bill');
 await p.evaluate(()=>{const x=document.querySelector('#viewer .vclose, #vclose, .viewer [aria-label=Close]');if(x)x.click();});await p.waitForTimeout(300);

 }catch(e){console.log('❌ '+e.message.split('\n').slice(0,3).join(' '));bad++;}
 /* fresh page: a deleted company's tax stays on the return; the poster */
 const q=await ctx.newPage();q.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 try{await q.goto('https://sitehq.test/');await q.waitForTimeout(2500);await q.keyboard.press('Escape');
 await q.evaluate(async()=>{const S=window.__S;const d=new Date();if(d.getDate()>=6)d.setMonth(d.getMonth()+1,1);const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');const n=new Date();const day=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');
  await S.db.doc('todos/firm-old').set({kind:'firm',name:'Old Test Ltd',utr:'5555555555',cis:'net30',status:'now',docs:[]});
  await S.db.doc('todos/cis-'+k).set({kind:'cismonth',month:k,pays:{},extra:[{who:'firm-old',inv:'O1',date:day,status:'paid',paidOn:day,lab:100,mat:0,vat:0}]});S.otab='firms';S.f.cism=k;window.render();});
 await q.waitForTimeout(500);await q.click('.cmp-open[data-firm=firm-old]');await q.waitForTimeout(300);await q.click('#f-del');await q.click('#f-del');await q.waitForTimeout(700);
 ok(!(await q.evaluate(()=>window.__st['todos/firm-old'])),'the company is deleted');
 await q.evaluate(()=>{const S=window.__S;S.otab='cis';S.f.cisv='month';window.render()});await q.waitForTimeout(400);
 ok(/Old Test Ltd[\s\S]*£100\.00\s+£0\.00\s+£30\.00/.test(await q.innerText('.cis-tbl')),'its name and 30% tax stay on the return');
 await q.evaluate(()=>{const S=window.__S;S.f.cisv='year';window.render()});await q.waitForTimeout(400);
 ok(/Old Test Ltd/.test(await q.innerText('#main')),'and on the year');
 ok(await q.evaluate(()=>!Object.keys(window.__st).some(k=>/^sheets\/(sub-|firm-|off:)/.test(k))),'nobody registered this way has an app record');
 }catch(e){console.log('❌ '+e.message.split('\n').slice(0,3).join(' '));bad++;}
 await b.close();console.log(bad?'FAILED '+bad:'ALL OK');process.exit(bad?1:0);})();
