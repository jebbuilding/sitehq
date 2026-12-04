// Drawings put to a job, with a type (James, Dec 2026: "drawings that are created and put to a job should be saved as a
// drawing/plan. also option for type of drawing it is a i need kitchen and worktop drawings"; he chose "only me until I
// share it"). Made-up site 5 Test Close: James's drawing "Test kitchen layout" gets type 🍳 Kitchen and the site; the
// site's 📐 Plans & drawings then shows "✏️ Your drawings for this job" (only he sees it) with it under Kitchen, and the
// site's worktop design under Worktop; a drawing already shared with the trades isn't listed twice; 👁 Who can see
// offers the folder Drawings › Kitchen. Nothing is written to the shared docs until he shares it.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const J='5 Test Close, Exmouth';
const extra=`store["sites/sx"]={name:"${J}"};store["todos/wtd-t1"]={kind:"worktop",name:"Test worktops",site:"${J}",runs:[]};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
let page_src=fs.readFileSync('timesheets.html','utf8');
ok(page_src.includes('const S = {\n  db: null')&&page_src.includes('function render() {'),'test hooks found');
page_src=page_src.replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({drawOpen,closeViewer});function render() {');
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1000,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{
   await window.__S.db.doc('sheets/owner/photos/dw1').set({kind:'sketch',assetId:'pv1',pageSrc:'src1',title:'Test kitchen layout',created:Date.now()});
   await window.__S.db.doc('sheets/owner/photos/dw2').set({kind:'sketch',assetId:'pv2',pageSrc:'src2',title:'Test shared plan',site:'5 Test Close, Exmouth',siteDoc:'d-x',created:Date.now()});});
 await p.waitForTimeout(800);
 const docsBefore=await p.evaluate(()=>Object.keys(window.__st).filter(k=>k.startsWith('docs/')).length);
 await p.evaluate(()=>window.__T().drawOpen(window.__S.mine.photos.find(x=>x.id==='dw1')));await p.waitForTimeout(500);
 ok(await p.isVisible('#dw-type'),'the drawing page has Type of drawing');
 ok(await p.$$eval('#dw-type option',o=>o.some(x=>/Kitchen/.test(x.textContent))&&o.some(x=>/Worktop/.test(x.textContent))),'…with Kitchen and Worktop');
 await p.selectOption('#dw-type','kitchen');
 await p.evaluate(j=>{const e=document.getElementById('dw-site');e.value=j;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'));},J);
 await p.click('#dw-saveinfo');await p.waitForTimeout(700);
 const r=await p.evaluate(()=>window.__st['sheets/owner/photos/dw1']);
 ok(r&&r.dtype==='kitchen'&&r.site==='5 Test Close, Exmouth','saved as a 🍳 Kitchen drawing on 5 Test Close ('+JSON.stringify(r&&{t:r.dtype,s:r.site})+')');
 await p.evaluate(()=>window.__T().closeViewer());
 await p.evaluate(s=>{const S=window.__S;S.otab='projects';S.f.projList=false;S.f.proj=s;S.f.pjSite=s;S.f.pjtab='plans';window.render()},J);await p.waitForTimeout(700);
 ok(await p.locator('.dwt-site').count()===1,'the site\'s Plans & drawings has ✏️ Your drawings for this job');
 const t=await p.innerText('.dwt-site').catch(()=>'');
 ok(/Only you see these/.test(t),'…marked only you see these');
 ok(/Kitchen\s*Test kitchen layout/.test(t),'the drawing is under 🍳 Kitchen');
 ok(/Worktop\s*🪨?\s*Test worktops/u.test(t),'the site\'s worktop design is under 🪨 Worktop');
 ok(!/Test shared plan/.test(t),'a drawing already shared with the trades isn\'t listed twice');
 ok(await p.evaluate(()=>Object.keys(window.__st).filter(k=>k.startsWith('docs/')).length)===docsBefore,'nothing put in the shared site documents');
 await p.screenshot({path:'h777-plans.png'});
 await p.click('.dwt-d');await p.waitForTimeout(500);
 ok(await p.isVisible('#dw-vis'),'tapping it opens the drawing');
 await p.click('#dw-vis');await p.waitForTimeout(500);
 ok(/Kitchen/.test(await p.evaluate(()=>{const b=document.getElementById('dv-fbox');return b?b.innerText+' '+[...b.querySelectorAll('input,select')].map(x=>x.value).join(' '):''})),'👁 Who can see offers the folder Drawings › Kitchen');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h777: ${bad} failed`:'h777: all passed');await b.close();process.exit(bad?1:0);
})();
