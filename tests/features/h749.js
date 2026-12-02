// Costing sheet suggestions as you type (made-up price list and team) – James (Dec 2026): "in regards to materials can
// you have a drop down and shows the item from me typing it from a material cost data base", "same for labour data done
// by there name", "and plant". Typing in What on a material line lists matching items from the price list (the
// estimator's materials, kept in SiteHQ) with their unit and price; tapping one puts its name, price and unit in. A
// plant line puts plant and hire first. A labour line lists the team by name with their day rate. Anything priced on
// an earlier costing is offered too.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 /* a made-up price list, as the estimator keeps it */
 await p.evaluate(async()=>{const db=window.__S.db;const m=(id,v)=>db.doc('todos/ejp~materials~'+id).set(Object.assign({kind:'ejp',ejpPath:'materials/'+id},v));
  await m('t1',{name:'Test dense block 100mm',unit:'nr',price:1.85,category:'Blocks',supplier:'Test Merchant'});
  await m('t2',{name:'Test lightweight block 100mm',unit:'nr',price:2.4,category:'Blocks',supplier:'Test Merchant'});
  await m('t3',{name:'Test mini digger hire',unit:'day',price:120,category:'Plant hire',supplier:'Test Hire Co'});
  await m('t4',{name:'Test digger bucket teeth',unit:'nr',price:15,category:'Sundries',supplier:'Test Merchant'});
 });
 /* a made-up day rate on someone in the team */
 const who=await p.evaluate(async()=>{const S=window.__S;const id=Object.keys(S.team).find(i=>i!==S.me&&S.team[i].name);const rec=Object.assign({},S.team[id],{details:Object.assign({},S.team[id].details,{dayRate:185})});await S.db.doc('sheets/'+id).set(rec);return S.team[id].name});
 await p.waitForTimeout(400);
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='estim';window.render()});await p.waitForTimeout(500);
 await p.click('#csh-new');await p.waitForTimeout(600);
 const st=n=>p.locator('#csh .csh-stage').nth(n);
 await st(2).locator('summary .csh-sn').click();
 /* materials */
 await st(2).locator('.csh-add[data-k=mat]').click();await p.waitForTimeout(200);
 let row=st(2).locator('.csh-row').last();
 await row.locator('.csh-d').fill('');await row.locator('.csh-d').type('block 100');await p.waitForTimeout(300);
 const sug=await row.locator('.csh-sug').innerText().catch(()=>'');
 ok(/Test dense block 100mm/.test(sug)&&/Test lightweight block 100mm/.test(sug)&&/£1\.85/.test(sug)&&/nr · Blocks · Test Merchant/.test(sug)&&!/digger/.test(sug),'typing "block 100" lists the matching price list items with unit, supplier and price');
 await p.screenshot({path:'h749-materials.png'});
 await row.locator('.csh-sg').filter({hasText:'Test dense block'}).click();await p.waitForTimeout(400);
 row=st(2).locator('.csh-row').last();
 ok((await row.locator('.csh-d').inputValue())==='Test dense block 100mm'&&(await row.locator('.csh-r').inputValue())==='1.85'&&(await row.locator('.csh-u').inputValue())==='nr','tapping one puts in its name, price (£1.85) and unit (nr)');
 ok(await p.evaluate(()=>document.activeElement&&document.activeElement.classList.contains('csh-q')),'…and moves on to How many');
 /* plant */
 await st(2).locator('.csh-add[data-k=plant]').click();await p.waitForTimeout(200);
 row=st(2).locator('.csh-row').last();
 await row.locator('.csh-d').type('digger');await p.waitForTimeout(300);
 const ps=await row.locator('.csh-sg .csh-sgn').allInnerTexts();
 ok(/Test mini digger hire/.test(ps[0]||'')&&ps.some(x=>/bucket teeth/.test(x)),'a plant line puts plant & hire first ('+ps.join(' / ')+')');
 await row.locator('.csh-sg').first().click();await p.waitForTimeout(400);
 row=st(2).locator('.csh-row').last();
 ok((await row.locator('.csh-r').inputValue())==='120'&&(await row.locator('.csh-u').inputValue())==='day','…the digger at £120 a day');
 /* labour by name */
 await st(2).locator('.csh-add[data-k=lab]').click();await p.waitForTimeout(200);
 row=st(2).locator('.csh-row').last();
 await row.locator('.csh-d').focus();await p.waitForTimeout(300);
 const ls=await row.locator('.csh-sug').innerText().catch(()=>'');
 ok(ls.includes(who)&&/£185\.00/.test(ls),'a labour line lists the team by name with their day rate ('+who+' £185)');
 await row.locator('.csh-d').type(who.split(' ')[0]);await p.waitForTimeout(300);
 await row.locator('.csh-sg').filter({hasText:who}).click();await p.waitForTimeout(400);
 row=st(2).locator('.csh-row').last();
 ok((await row.locator('.csh-d').inputValue())===who&&(await row.locator('.csh-r').inputValue())==='185'&&(await row.locator('.csh-u').inputValue())==='day','tapping a name puts in them at £185 a day');
 await p.screenshot({path:'h749-labour.png'});
 /* earlier costings */
 await p.waitForTimeout(1200);
 await p.click('#csh-back');await p.waitForTimeout(500);
 await p.click('#csh-new');await p.waitForTimeout(600);
 await st(0).locator('summary .csh-sn').click();
 await st(0).locator('.csh-add[data-k=mat]').click();await p.waitForTimeout(200);
 row=st(0).locator('.csh-row').last();
 await row.locator('.csh-d').type('mini dig');await p.waitForTimeout(300);
 ok(/Test mini digger hire/.test(await row.locator('.csh-sug').innerText().catch(()=>'')),'items are found on the next sheet too');
 await row.locator('.csh-d').press('Escape');await p.waitForTimeout(200);
 ok(!(await row.locator('.csh-sug').count())&&await p.isVisible('#csh'),'Escape closes the list (and only the list)');
 /* subcontractors: the companies and the self-employed trades */
 await p.evaluate(async()=>{await window.__S.db.doc('todos/firm-t749').set({kind:'firm',name:'Test Roofing Ltd',trades:'Roofer',rate:'£280 a day',status:'now'})});await p.waitForTimeout(400);
 await st(0).locator('.csh-add[data-k=sub]').click();await p.waitForTimeout(200);
 row=st(0).locator('.csh-row').last();
 await row.locator('.csh-d').focus();await p.waitForTimeout(300);
 const ss=await row.locator('.csh-sug').innerText().catch(()=>'');
 ok(/Test Roofing Ltd/.test(ss)&&/Roofer · £280 a day/.test(ss)&&/£280\.00/.test(ss),'a subcontractor line lists the companies and trades with their rate');
 await row.locator('.csh-d').type('roof');await p.waitForTimeout(300);
 await row.locator('.csh-sg').filter({hasText:'Test Roofing Ltd'}).click();await p.waitForTimeout(400);
 row=st(0).locator('.csh-row').last();
 ok((await row.locator('.csh-d').inputValue())==='Test Roofing Ltd'&&(await row.locator('.csh-r').inputValue())==='280'&&(await row.locator('.csh-u').inputValue())==='day','tapping one puts in the company at £280 a day');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h749: '+bad+' FAILED':'h749: all passed');
 await b.close();process.exit(bad?1:0)})();
