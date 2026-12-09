// Sick, maternity and other leave from the timesheets (made-up people and sites). James, Dec 2026: "in timesheet i need to
// add things like sick and maternity". Owner: 🤒 Sick / leave on a person in Timesheets and on a day of their month sheet
// (type picked – Sick leave first – booked as approved leave and on the planner). Trade: 🤒 Off sick / leave on their
// Time page asks for it (Sick leave first). Writes h838*.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const DD='function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}';
const OLD='const smvIsOld = () => /(^|\\.)claude(usercontent)?\\.(ai|com)$/i.test(location.hostname || "");';
let page_src=fs.readFileSync('timesheets.html','utf8');
ok(page_src.includes('const S = {\n  db: null')&&page_src.includes(DD)&&page_src.split(OLD).length===2,'test hooks found');
page_src=page_src.replace(OLD,'const smvIsOld = () => window.__old === true;').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
const pad=n=>String(n).padStart(2,'0');const fmt=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const lastDay=(()=>{const d=new Date();d.setDate(d.getDate()-1);while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()-1);return fmt(d)})();
const before=(()=>{const d=new Date(lastDay+'T12:00');d.setDate(d.getDate()-1);while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()-1);return fmt(d)})();
const page=async(ctx,owner,old)=>{const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+(old?'<script>window.__old=true</script>':'')+fake(owner)+(owner?page_src:page_src.replace(DD,'function detailsDone(d){return true}'))+'</body></html>');await p.waitForTimeout(2300);await p.keyboard.press('Escape');return p;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1150,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.abort());
 const p=await page(ctx,true,false);
 await p.click('#nl-tog');await p.waitForTimeout(300);
 const leaves=()=>p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>/^sheets\/emp1\/signoffs\//.test(k)&&v.type==='leave').map(([k,v])=>Object.assign({k},v)));
 const n0=(await leaves()).length;
 await p.evaluate(()=>{const S=window.__S;S.otab='time';S.week=new Date();S.open.add('emp1');window.render()});await p.waitForTimeout(500);
 ok(await p.isVisible('details[data-id="emp1"] .tc-off'),'Timesheets: Sam has 🤒 Sick / leave');
 await p.click('details[data-id="emp1"] .tc-off');await p.waitForTimeout(400);
 ok(await p.evaluate(()=>document.querySelector('#hp-type [aria-pressed="true"]').dataset.v)==='sick','it opens with Sick leave picked');
 ok(await p.isVisible('#hp-type [data-v="maternity"]'),'Maternity leave is a choice too');
 await p.click('#hp-type [data-v="maternity"]');
 await p.screenshot({path:'h838-owner.png'});
 await p.click('#f-save');await p.waitForTimeout(800);
 let L=await leaves();
 const m=L.find(x=>x.leaveType==='maternity');
 ok(L.length===n0+1&&m&&m.status==='approved','booked as approved maternity leave');
 ok(await p.evaluate(id=>{const x=window.__st['plan/leave-'+id];return !!x&&/maternity/i.test(x.title)},m&&m.k.split('/').pop()),'and on the planner');
 ok(await p.evaluate(()=>window.__S.otab==='time'&&!document.querySelector('#viewer:not([hidden]) .hp')),'and you stay on Timesheets');
 /* the trade */
 const t=await page(ctx,false,false);
 await t.evaluate(()=>{const S=window.__S;S.tab='time';window.render()});await t.waitForTimeout(400);
 ok(await t.isVisible('#addOff'),'the trade\'s Time page has 🤒 Off sick / leave');
 await t.click('#addOff');await t.waitForTimeout(400);
 ok(await t.evaluate(()=>document.querySelector('#lv-type [aria-pressed="true"]').dataset.v)==='sick','it opens the time-off request with Sick leave picked');
 await t.screenshot({path:'h838-trade.png'});
 await t.click('#f-save');await t.waitForTimeout(800);
 ok(await t.evaluate(()=>Object.values(window.__st).some(v=>v.type==='leave'&&v.leaveType==='sick'&&v.status==='pending')),'and sends it to James');
 await t.close();
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h838: ${bad} failed`:'h838: all passed');await b.close();process.exit(bad?1:0);
})();
