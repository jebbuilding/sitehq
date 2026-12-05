// The trades see parking, skips and hazards (James, Dec 2026: "you have job details on the side on the site page but
// when you go to the trades side they don't see the access, parking … skips, hazards. where is that information
// recorded from and why can't they see it"; made-up client). Sue Jones's 🏠 Property info (on her client record) has
// parking, where the skip can go and a hazard; no Job details have been written for 4 Rolle Road yet. The site page's
// Job details show them, and without opening Edit the trade's copy has them too (Access, parking & keys / Skips &
// waste / Hazards) – the keys and alarm stay with James. The trade's site page then shows all three. Fill in from Sue's
// record puts them in the boxes as well.
const fs=require('fs');const {chromium}=require('playwright');
let src0=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const SITE='4 Rolle Road, Exmouth';
const make=extra=>{const src=src0.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+(extra||''));eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));return fake;};
const DD='function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}';
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({syncSiteJobs,editSiteJob,siteClient});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1000,height:1300}});ctx.setDefaultTimeout(8000);await ctx.route(/^https?:\/\//,r=>r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+make()(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.evaluate(async(site)=>{const S=window.__S;const cl=window.__T().siteClient(site);await S.db.doc('todos/'+cl.id).update({prop:{parking:'On the drive, one van',skip:'Front lawn, left side',hazards:'Steep drive, dog in the garden',keyCode:'1234'}});},SITE);await p.waitForTimeout(500);
 const st0=await p.evaluate(()=>Object.keys(window.__st).filter(k=>k.startsWith('todos/sj-')).length);
 ok(st0===0,'no Job details written for the site yet');
 await p.evaluate(async()=>{await window.__T().syncSiteJobs();});await p.waitForTimeout(800);
 const copy=Object.entries(await p.evaluate(()=>window.__st)).find(([k,v])=>/^sheets\/emp1\/signoffs\/sj-/.test(k)&&v&&v.site==='4 Rolle Road, Exmouth');
 const j=(copy&&copy[1].job)||{};
 ok(copy&&j.access==='Parking: On the drive, one van'&&j.waste==='Front lawn, left side'&&j.safety==='Steep drive, dog in the garden','the trade has a copy with parking, the skip and the hazard (without James opening Edit)');
 ok(!JSON.stringify(copy?copy[1]:{}).includes('1234'),'the key code isn\'t in it');
 await p.evaluate(async(site)=>{await window.__T().editSiteJob(site);},SITE);await p.waitForTimeout(500);
 ok(await p.inputValue('#sj-access')==='Parking: On the drive, one van'&&await p.inputValue('#sj-waste')==='Front lawn, left side'&&await p.inputValue('#sj-safety')==='Steep drive, dog in the garden','Edit job details: the boxes are filled in from her record');
 await p.click('#f-cancel');
 /* the trade's side, with that copy */
 const ex='store["sheets/emp1/signoffs/'+copy[0].split('/').pop()+'"]='+JSON.stringify(copy[1])+';';
 const ctx2=await b.newContext({viewport:{width:430,height:1400}});ctx2.setDefaultTimeout(8000);await ctx2.route(/^https?:\/\//,r=>r.abort());
 const t=await ctx2.newPage();t.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await t.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+make(ex)(false)+page_src.replace(DD,'function detailsDone(d){return true}')+'</body></html>');await t.waitForTimeout(2500);await t.keyboard.press('Escape');
 await t.evaluate(()=>{window.__S.tab='plans';window.render()});await t.waitForTimeout(500);
 await t.click('#main .folder:has-text("4 Rolle Road")');await t.waitForTimeout(600);
 const m=await t.innerText('#main');
 ok(/Access, parking & keys\s*Parking: On the drive, one van/.test(m)&&/Skips & waste\s*Front lawn, left side/.test(m)&&/Hazards & things to watch\s*Steep drive, dog in the garden/.test(m),'the trade\'s site page shows the parking, the skip and the hazard');
 await t.screenshot({path:'h799-trade.png'});
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h799: ${bad} failed`:'h799: all passed');await b.close();process.exit(bad?1:0);
})();
