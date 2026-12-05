// Chart of accounts – add, change, delete (James, Dec 2026: "i need to be able to add change or delete items in chart
// of accounts"; made-up). + Add a heading "Scaffolding hire" 5300 under Direct costs: it's listed and offered when
// sorting a bank line. ✏️ Materials renamed "Building materials" and renumbered 5010: the new name is used everywhere.
// 🗑 Advertising deleted (asks twice): greyed with Deleted, gone from the pick lists; ↩ Bring back puts it back.
// Writes h803-coa.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({AC_CATS,acCatName});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1200}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 const cats=()=>p.evaluate(()=>window.__T().AC_CATS.map(c=>c[1]));
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 if(await p.isVisible('#nl-tog'))await p.evaluate(()=>document.getElementById('nl-tog').click());await p.waitForTimeout(300);
 await p.evaluate(()=>{const S=window.__S;S.otab='accounts';S.f.act='coa';window.render()});await p.waitForTimeout(500);
 await p.click('#coa-add');await p.waitForTimeout(300);
 await p.fill('#coa-n','Scaffolding hire');await p.fill('#coa-no','5300');await p.selectOption('#coa-g','dir');await p.click('#f-save');await p.waitForTimeout(700);
 const t1=await p.innerText('#main');
 ok(/5300\s+Scaffolding hire/.test(t1)&&/Direct costs[\s\S]*Scaffolding hire[\s\S]*Overheads/.test(t1),'+ a new heading, 5300 under Direct costs');
 ok((await cats()).includes('Scaffolding hire'),'offered when sorting a bank line or receipt');
 ok(await p.evaluate(()=>{const r=window.__st['todos/coa'];return r&&r.added.length===1&&r.added[0].kind==='out'}),'saved (owner-only, todos/coa), counted as a cost');
 await p.click('.coa-ed[data-k=mat]');await p.waitForTimeout(300);
 await p.fill('#coa-n','Building materials');await p.fill('#coa-no','5010');await p.click('#f-save');await p.waitForTimeout(700);
 ok(/5010\s+Building materials/.test(await p.innerText('#main'))&&await p.evaluate(()=>window.__T().acCatName('mat'))==='Building materials','✏️ Materials renamed and renumbered, the new name used everywhere');
 await p.click('.coa-ed[data-k=mat]');await p.waitForTimeout(300);await p.fill('#coa-no','5100');await p.click('#f-save');await p.waitForTimeout(300);
 ok(/already has number 5100/.test(await p.innerText('#sheet')),'two headings can\'t share a number');
 await p.click('#f-cancel');await p.waitForTimeout(300);
 await p.click('.coa-ed[data-k=adv]');await p.waitForTimeout(300);
 await p.click('#f-del');await p.waitForTimeout(100);ok(/Tap again/.test(await p.innerText('#f-del')),'delete asks to be sure');
 await p.click('#f-del');await p.waitForTimeout(800);
 ok(/Advertising and marketing\s*Deleted/.test(await p.innerText('#main'))&&!(await cats()).includes('Advertising and marketing'),'🗑 deleted: greyed, gone from the pick lists');
 await p.screenshot({path:'h803-coa.png',fullPage:true});
 await p.click('.coa-back[data-k=adv]');await p.waitForTimeout(700);
 ok((await cats()).includes('Advertising and marketing')&&!/Advertising and marketing\s*Deleted/.test(await p.innerText('#main')),'↩ Bring back');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h803: ${bad} failed`:'h803: all passed');await b.close();process.exit(bad?1:0);
})();
