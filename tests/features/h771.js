// James (Dec 2026, made-up data): "every time i try to untick a box in setup whats in + add it re ticks its self and when i
// tick another the tick disappears" – the Setup page is redrawn when a live update comes in. His ticks must survive a redraw,
// and each tick saves itself.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:950}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await ctx.route(/^https?:\/\//,r=>r.abort());
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.evaluate(()=>{window.__S.f.stab='setup';window.__S.otab='setup';window.render()});await p.waitForTimeout(400);
 const redraw=()=>p.evaluate(()=>window.__S.db.doc('settings/app').update({liveTest:Date.now()}));
 await p.uncheck('.qa-tick[value=photo]');await redraw();await p.waitForTimeout(150);
 ok(!(await p.isChecked('.qa-tick[value=photo]')),'unticking Photo stays unticked when a live update redraws the page');
 await p.check('.qa-tick[value=dw]');await p.check('.qa-tick[value="tab:planner"]');await redraw();await p.waitForTimeout(150);
 ok(await p.isChecked('.qa-tick[value=dw]')&&await p.isChecked('.qa-tick[value="tab:planner"]')&&!(await p.isChecked('.qa-tick[value=photo]')),'ticking two more: all his choices are still there after another redraw');
 await p.waitForTimeout(1500);
 const k=await p.evaluate(()=>window.__st['settings/app'].qaItems);
 ok(Array.isArray(k)&&!k.includes('photo')&&k.includes('dw')&&k.includes('tab:planner'),'saved by itself, no button needed: '+JSON.stringify(k));
 await p.evaluate(()=>window.render());await p.waitForTimeout(200);
 ok(!(await p.isChecked('.qa-tick[value=photo]'))&&await p.isChecked('.qa-tick[value=dw]'),'and shows the saved choice after the next redraw');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h771: ${bad} failed`:'h771: all passed');await b.close();process.exit(bad?1:0);
})();
