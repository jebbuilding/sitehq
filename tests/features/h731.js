// My notes on the timesheet (made-up data) – James (Dec 2026): "in timesheets allow them to input notes for them to go
// back on". Sam adds a 📝 note to today on the 📋 Full timesheet; it shows under the day and is saved (signoffs, type
// daynote); after James approves the day the note can still be changed; a weekend day with only a note still shows;
// the 📅 Timesheet square has 📝 and the day sheet shows the note; clearing it removes it.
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
 await t.evaluate(()=>{window.__S.tab='time';window.__S.f.tsmode='full';window.render()});await t.waitForTimeout(600);
 const today=await t.evaluate(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
 const nb=t.locator(`#main .tsf-nadd[data-d="${today}"]`);
 ok(await nb.count()===1,'each day on the full timesheet has 📝 Note');
 await nb.click();await t.waitForTimeout(400);
 ok(await t.isVisible('#tn-text'),'it opens a note for the day');
 await t.fill('#tn-text','Test note: boarded the loft, 12 sheets used');
 await t.screenshot({path:'h731-write.png'});
 await t.click('#f-save');await t.waitForTimeout(1500);
 ok(/Test note: boarded the loft/.test(await t.innerText('#main .tsf')),'the note shows under the day');
 const saved=()=>t.evaluate(d=>Object.entries(window.__st).filter(([k,v])=>/\/signoffs\/dn-/.test(k)&&v&&v.date===d).map(([k,v])=>v),today);
 let rec=await saved();
 ok(rec.length===1&&rec[0].type==='daynote'&&/12 sheets/.test(rec[0].text),'saved with the day (signoffs, daynote)');
 await t.locator('#main .tsf-note').first().scrollIntoViewIfNeeded();await t.screenshot({path:'h731-full.png'});
 /* still changeable once approved */
 await t.evaluate(d=>{window.__S.mine.entries.filter(e=>e.date===d).forEach(e=>e.approved=true);window.render()},today);await t.waitForTimeout(400);
 await t.click(`#main .tsf-note[data-d="${today}"]`);await t.waitForTimeout(400);
 ok(await t.isVisible('#tn-text')&&/12 sheets/.test(await t.inputValue('#tn-text')),'after James approves the day the note still opens to change');
 await t.fill('#tn-text','Test note: boarded the loft, 14 sheets used');await t.click('#f-save');await t.waitForTimeout(1500);
 rec=await saved();
 ok(rec.length===1&&/14 sheets/.test(rec[0].text)&&/14 sheets/.test(await t.innerText('#main .tsf')),'changed and saved');
 /* a weekend day with just a note */
 const sat=await t.evaluate(()=>{const d=new Date();d.setDate(1);const t0=new Date().toDateString();while(d.getDay()!==6||d.toDateString()===t0)d.setDate(d.getDate()+1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
 await t.evaluate(d=>{window.__S.mine.signoffs.push({id:'dn-'+d,type:'daynote',date:d,text:'Test weekend note'});window.render()},sat);await t.waitForTimeout(300);
 ok(/Test weekend note/.test(await t.innerText('#main .tsf')),'a weekend day with only a note still shows');
 /* calendar view */
 await t.click('.tsmode button[data-v=ts]');await t.waitForTimeout(400);
 ok(await t.locator(`.tsc[data-d="${today}"] .tsnote`).count()===1,'📅 Timesheet: the day has 📝');
 await t.click(`.tsc[data-d="${today}"]`);await t.waitForTimeout(400);
 ok(/My note:.*14 sheets/.test(await t.innerText('#sheet'))&&await t.isVisible('#tsd-n'),'the day sheet shows the note, with Change my note');
 await t.click('#tsd-n');await t.waitForTimeout(400);
 await t.fill('#tn-text','');await t.click('#f-save');await t.waitForTimeout(1500);
 rec=await saved();
 ok(rec.length===1&&!rec[0].text&&await t.locator(`.tsc[data-d="${today}"] .tsnote`).count()===0,'clearing it removes the note');
 const over=await t.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 ok(over<=1,'fits a phone ('+over+'px)');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h731: '+bad+' FAILED':'h731: all passed');
 await b.close();process.exit(bad?1:0)})();
