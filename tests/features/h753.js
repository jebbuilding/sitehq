// 📇 Business address book (made-up data) – James (Dec 2026): "in materials and merchant and somewhere on my side should
// have business address book they can access and so can i". Beside 🏪 Merchants there's 📇 Address book: James adds the
// businesses he deals with (building control, engineers, utilities…), and sees his merchants and subcontractor
// companies in the same A–Z list, with a search. Each business is seen by everyone, chosen trades or only him; the
// trades get the ones they may see in their own 📇 Address book, with Call / Email / Map.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}','function detailsDone(d) {return true}').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const mk=async(owner,vp)=>{
  const ctx=await b.newContext({viewport:vp});ctx.setDefaultTimeout(10000);
  await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
  const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(owner)+page_src+'</body></html>';
  await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
  const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
  await p.goto('https://sitehq.test/');await p.waitForTimeout(2500);await p.keyboard.press('Escape');
  return p;
 };
 const go=async(p,tab)=>{await p.evaluate(t=>{const o=document.getElementById('ohq');if(o)o.hidden=true;const S=window.__S;if(S.owner&&!window.__tradeView)S.otab='suppliers';else S.tab='suppliers';S.f.merTab=t;window.render()},tab);await p.waitForTimeout(600)};
 /* ---- James ---- */
 const o=await mk(true,{width:1180,height:950});
 await o.evaluate(async()=>{const db=window.__S.db;
  await db.doc('todos/sup-t1').set({kind:'supplier',name:'Test Timber Yard',cat:'Timber',phone:'01395 000111',branch:'1 Test Road, Exmouth',vis:'all',updated:5});
  await db.doc('todos/firm-t1').set({kind:'firm',name:'Test Sparks Ltd',trades:'Electrician',phone:'01395 000222',status:'now'});
 });
 await go(o,'mer');
 ok(await o.isVisible('.mer-t[data-v="book"]'),'📇 Address book sits beside 🏪 Merchants');
 await o.click('.mer-t[data-v="book"]');await o.waitForTimeout(500);
 ok(await o.isVisible('#bb-add'),'it opens, with + Add a business');
 await o.click('#bb-add');await o.waitForTimeout(400);
 await o.fill('#bb-name','Test Building Control');await o.selectOption('#bb-cat','Building control');
 await o.fill('#bb-contact','Test Inspector');await o.fill('#bb-phone','01395 000333');await o.fill('#bb-email','bc@example.test');await o.fill('#bb-address','Test Council Offices, Exmouth');
 await o.click('#f-save');await o.waitForTimeout(700);
 const rec=await o.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>k.startsWith('todos/bb-')).map(([k,v])=>v)[0]);
 ok(rec&&rec.kind==='bizbook'&&rec.vis==='all'&&rec.phone==='01395 000333','saved, seen by everyone unless he says otherwise');
 await o.click('#f-cancel').catch(()=>{});
 const names=await o.$$eval('.bb-card b',x=>x.map(e=>e.textContent));
 ok(names.includes('Test Building Control')&&names.some(n=>/Test Timber Yard/.test(n))&&names.includes('Test Sparks Ltd'),'his merchants and subcontractor companies are in the same list ('+names.join(', ')+')');
 ok(await o.isVisible('.bb-card[data-src="bb"] a[href="tel:01395000333"]'),'…with 📞 Call');
 await o.fill('#bb-q','building');await o.waitForTimeout(300);
 ok((await o.$$eval('.bb-card b',x=>x.map(e=>e.textContent))).join()==='Test Building Control','search finds it');
 await o.fill('#bb-q','');await o.waitForTimeout(300);
 await o.screenshot({path:'h753-owner.png'});
 /* the trades get a copy */
 for(let i=0;i<30&&!(await o.evaluate(()=>Object.keys(window.__st).some(k=>k.startsWith("sheets/emp1/signoffs/bb-"))));i++)await o.waitForTimeout(1000);
 const cp=await o.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>/^sheets\/emp1\/signoffs\/bb-/.test(k)).map(([k,v])=>v)[0]);
 ok(cp&&cp.type==='bizcard'&&cp.name==='Test Building Control','Sam gets a copy of it');
 /* only me: taken away again */
 await o.click('.bb-card[data-src="bb"] .bb-edit');await o.waitForTimeout(400);
 await o.selectOption('#bb-vis','me');await o.click("#f-save");for(let i=0;i<40&&await o.evaluate(()=>Object.keys(window.__st).some(k=>k.startsWith("sheets/emp1/signoffs/bb-")));i++)await o.waitForTimeout(1000);
 ok(!(await o.evaluate(()=>Object.keys(window.__st).some(k=>/^sheets\/emp1\/signoffs\/bb-/.test(k)))),'set to Only me, Sam\'s copy goes');
 /* ◧ Two screens: only James and managers (James: "2 screens is only for me and managers") */
 ok(await o.isVisible('#dual-btn'),'◧ Two screens for James');
 const asRole=async r=>{await o.evaluate(r=>{const S=window.__S;S.settings=Object.assign({},S.settings,{access:{office:{people:{owner:r}}}});window.render()},r);await o.waitForTimeout(400)};
 await asRole('accounts');ok(!(await o.isVisible('#dual-btn')),'…not for an accounts person');
 await asRole('manager');ok(await o.isVisible('#dual-btn'),'…but yes for a manager');
 /* ---- Sam ---- */
 const t=await mk(false,{width:390,height:844});
 await t.evaluate(c=>window.__S.db.doc('sheets/emp1/signoffs/bb-x1').set(c),Object.assign({},cp,{bbId:'x1'}));await t.waitForTimeout(500);
 await go(t,'mer');
 ok(await t.isVisible('.mer-t[data-v="book"]'),'Sam has 📇 Address book in his Merchants');
 await t.click('.mer-t[data-v="book"]');await t.waitForTimeout(500);
 const tn=await t.innerText('.bb-list');
 ok(/Test Building Control/.test(tn)&&await t.isVisible('.bb-card a[href="tel:01395000333"]')&&!(await t.isVisible('#bb-add')),'…with what James shared, to ring (and no adding or editing)');
 ok(!/Test Sparks Ltd/.test(tn),'…and not James\'s subcontractor companies');
 await t.screenshot({path:'h753-trade.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h753: '+bad+' FAILED':'h753: all passed');
 await b.close();process.exit(bad?1:0)})();
