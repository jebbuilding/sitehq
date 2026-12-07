// Site documents for managers only (made-up site and trade): 👁 Who can see it has 👔 Managers – hidden from the trades,
// but anyone set as a Manager in Setup › People & access still sees it. Saved, the document's who is ["@managers"] and the
// list shows 👔 Managers; a trade who is a manager has it in the app, a trade who isn't doesn't.
const fs=require('fs');const {chromium}=require('playwright');
let src0=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const DD='function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}';
const docs='store["docs/dm1"]={site:"4 Rolle Road, Exmouth",cat:"specs",title:"Price breakdown",fileName:"Price breakdown.pdf",assetId:"a1",contentType:"application/pdf",uploaded:1};store["docs/dm2"]={site:"4 Rolle Road, Exmouth",cat:"specs",title:"Site rules",fileName:"Site rules.pdf",assetId:"a2",contentType:"application/pdf",uploaded:1};';
const mk=(extra)=>{let src=src0.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;'+seed+docs+extra);eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));return fake;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({cdmShare});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const tradePage=async(b,mgr)=>{
 const fk=mk('store["docs/dm1"].who=["@managers"];');
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fk(false)+page_src.replace(DD,'function detailsDone(d){return true}')+'</body></html>';
 const ctx=await b.newContext({viewport:{width:390,height:844}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.tradelook','true');localStorage.setItem('jeb.instLater','true')}catch(e){}});
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await p.goto('https://sitehq.test/');await p.waitForTimeout(2500);
 await p.evaluate(async(m)=>{await window.__S.db.doc('settings/app').update({access:{office:{people:m?{emp1:'manager'}:{}}}})},mgr);await p.waitForTimeout(800);
 const ids=await p.evaluate(()=>(window.__S.docs||[]).map(d=>d.id));
 await ctx.close();return ids;};
(async()=>{const b=await chromium.launch();
 try{
 /* owner: Who can see it › Managers */
 const fk=mk('');
 const ctx=await b.newContext({viewport:{width:1000,height:1000}});ctx.setDefaultTimeout(8000);await ctx.route(/^https?:\/\//,r=>r.abort());
 const o=await ctx.newPage();o.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await o.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fk(true)+page_src+'</body></html>');await o.waitForTimeout(2200);await o.keyboard.press('Escape');
 await o.evaluate(()=>window.__T().cdmShare(window.__S.docs.find(d=>d.id==='dm1')));await o.waitForTimeout(500);
 ok(await o.isVisible('#au-mgr'),'Who can see it has 👔 Managers');
 await o.uncheck('#au-all').catch(()=>{});await o.check('#au-mgr');await o.waitForTimeout(200);
 ok(/your managers/.test(await o.innerText('#au-sum')),'it says who will see it: you and your managers');
 await o.screenshot({path:'h828-who.png'});
 await o.click('#f-save');await o.waitForTimeout(1000);
 ok(JSON.stringify(await o.evaluate(()=>window.__st['docs/dm1'].who))==='["@managers"]','saved: managers only');
 await o.evaluate(()=>window.__T().cdmShare(window.__S.docs.find(d=>d.id==='dm1')));await o.waitForTimeout(500);
 ok(await o.isChecked('#au-mgr')&&!(await o.isChecked('#au-all'))&&!(await o.isChecked('#au-some')),'opened again, Managers is ticked and nothing else');
 await ctx.close();
 /* trades */
 const m=await tradePage(b,true);
 ok(m.includes('dm1')&&m.includes('dm2'),'a trade who is a manager sees it');
 const t=await tradePage(b,false);
 ok(!t.includes('dm1')&&t.includes('dm2'),'a trade who isn\'t a manager doesn\'t (but still sees the other documents)');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h828: ${bad} failed`:'h828: all passed');await b.close();process.exit(bad?1:0);
})();
