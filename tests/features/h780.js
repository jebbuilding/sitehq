// What the 📅 Calendar number is for (James, Dec 2026: "the app notifies me something is in the calendar i need to deal
// with but when i go on i don't know what it is"; made-up request). The number is a time-off request waiting for an
// answer; on a phone the Calendar opens on "where everyone is", which never said so. Now every view has "⚠ 1 time-off
// request to answer: Sam Test 3 Nov (dates gone by) ›"; tapping it lists the request with Approve / Decline, and once
// answered the number goes. Writes h780-cal.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let page_src=fs.readFileSync('timesheets.html','utf8');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
ok(page_src.includes('const S = {\n  db: null')&&page_src.includes('function render() {'),'test hooks found');
page_src=page_src.replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:900,height:1000}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await ctx.route(/^https?:\/\//,r=>r.abort());
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 const before=await p.evaluate(()=>(window.__S.badgeNow||{}).planner||0);
 await p.evaluate(()=>window.__S.db.doc('sheets/emp1/signoffs/lv-t1').set({type:'leave',status:'pending',leaveType:'holiday',from:'2026-11-03',to:'2026-11-03',created:Date.parse('2026-10-20'),who:'emp1'}));await p.waitForTimeout(700);
 await p.evaluate(()=>{const S=window.__S;S.otab='planner';S.f.pmode='where';window.render()});await p.waitForTimeout(600);
 ok(await p.evaluate(()=>(window.__S.badgeNow||{}).planner||0)===before+1,'the 📅 Calendar number counts the waiting request');
 const t=await p.innerText('#pb-reqline').catch(()=>'');
 ok(/time-off requests? to answer/.test(t)&&/3 Nov/.test(t)&&/dates gone by/.test(t),'the "where everyone is" view says what it is: '+JSON.stringify(t));
 await p.screenshot({path:'h780-cal.png'});
 for(const m of ['list','year','hol']){await p.evaluate(m=>{window.__S.f.pmode=m;window.render()},m);await p.waitForTimeout(300);ok(await p.isVisible('#pb-reqline'),'…and the '+m+' view');}
 await p.click('#pb-reqline');await p.waitForTimeout(500);
 ok(await p.isVisible('#viewer .lv-yes'),'tapping it lists the request with Approve / Decline');
 await p.click('#viewer .lv-yes');await p.waitForTimeout(600);
 if(await p.isVisible('#f-save').catch(()=>false)){await p.click('#f-save');await p.waitForTimeout(600);}
 ok(await p.evaluate(()=>window.__st['sheets/emp1/signoffs/lv-t1'].status)==='approved','approved');
 ok(await p.evaluate(()=>(window.__S.badgeNow||{}).planner||0)===before,'the Calendar number goes');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h780: ${bad} failed`:'h780: all passed');await b.close();process.exit(bad?1:0);
})();
