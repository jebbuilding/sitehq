// Full timesheet for trades (made-up data) – James (Dec 2026): "the employees can't see the full timesheets … they
// should be able to edit them through it". Sam opens ⏱️ Timesheets › 📋 Full timesheet: the month week by week with
// the site, start–finish, lunch and hours of each day and the week's total; taps today's entry and changes the finish
// time (the sheet shows the new time and hours); ＋ Add on an empty day opens the form on that date; an entry James has
// approved won't open (it says to ask James). Fits a phone.
const fs=require('fs');const {chromium}=require('playwright');
let src0=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const DD='function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}';
let page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
ok(page_src.split(DD).length===2,'details hook found');
const trade_src=page_src.replace(DD,'function detailsDone(d){return true}');
let src=src0.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});ctx.setDefaultTimeout(8000);
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(false)+trade_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 try{
 const t=await ctx.newPage();t.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await t.goto('https://sitehq.test/');await t.waitForTimeout(2200);await t.keyboard.press('Escape');
 await t.evaluate(()=>{window.__S.tab='time';window.render()});await t.waitForTimeout(600);
 ok(await t.locator('.tsmode button[data-v=full]').count()===1,'⏱️ Timesheets has 📋 Full timesheet');
 await t.click('.tsmode button[data-v=full]');await t.waitForTimeout(500);
 const today=await t.evaluate(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
 const ent=await t.evaluate(d=>(window.__S.mine.entries||[]).filter(e=>e.date===d&&e.type==='hours'&&!e.forName).map(e=>({id:e.id,start:e.start,finish:e.finish,hours:e.hours,job:e.job})),today);
 ok(ent.length>=1,'there is a timesheet for today to work with ('+JSON.stringify(ent[0]||{})+')');
 const txt=await t.innerText('#main .tsf');
 ok(/full timesheet/i.test(txt)&&/week /i.test(txt)&&new RegExp(ent[0].start+'–'+ent[0].finish).test(txt)&&/Today/.test(txt)&&/Change ›/.test(txt),'the full timesheet shows the weeks, today, the start–finish times and Change ›');
 await t.screenshot({path:'h729-full.png',fullPage:true});
 /* change today's finish */
 await t.click(`#main .tsf-row[data-id="${ent[0].id}"]`);await t.waitForTimeout(500);
 ok(await t.isVisible('#f-finish'),'tapping the entry opens it to change');
 await t.fill('#f-finish','17:30');await t.dispatchEvent('#f-finish','input');await t.dispatchEvent('#f-finish','change');await t.waitForTimeout(300);
 await t.screenshot({path:'h729-edit.png'});
 await t.click('#f-save');await t.waitForTimeout(1500);
 const after=await t.evaluate(id=>{const e=window.__S.mine.entries.find(x=>x.id===id);return e&&{finish:e.finish,hours:e.hours}},ent[0].id);
 ok(after&&after.finish==='17:30'&&after.hours>ent[0].hours,'saved: finish 17:30, more hours ('+JSON.stringify(after)+')');
 ok(await t.locator('.tsmode button[data-v=full][aria-pressed=true]').count()===1&&/–17:30/.test(await t.innerText('#main .tsf')),'back on the full timesheet, showing the new time');
 const sent=await t.evaluate(id=>Object.entries(window.__st).some(([k,v])=>/\/entries\//.test(k)&&k.endsWith(id)&&v&&v.finish==='17:30'),ent[0].id);
 ok(sent,'and it has gone through to James');
 /* add a day */
 const add=t.locator('#main .tsf-add').first();
 ok(await add.count()===1,'an empty day has ＋ Add hours');
 const d0=await add.getAttribute('data-d');
 await add.click();await t.waitForTimeout(500);
 ok(await t.isVisible('#f-start')&&await t.inputValue('#f-date')===d0,'＋ Add opens a timesheet on that day ('+d0+')');
 await t.click('#f-cancel');await t.waitForTimeout(400);
 /* approved: locked */
 await t.evaluate(id=>{const e=window.__S.mine.entries.find(x=>x.id===id);e.approved=true;window.render()},ent[0].id);await t.waitForTimeout(400);
 ok(/Approved ✓/.test(await t.innerText('#main .tsf')),'an approved day shows Approved ✓');
 await t.click(`#main .tsf-row[data-id="${ent[0].id}"]`);await t.waitForTimeout(500);
 ok(!(await t.isVisible('#f-finish').catch(()=>false))&&/Ask James/.test(await t.innerText('body')),'and won\'t open – ask James');
 const over=await t.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 ok(over<=1,'fits a phone ('+over+'px)');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h729: '+bad+' FAILED':'h729: all passed');
 await b.close();process.exit(bad?1:0)})();
