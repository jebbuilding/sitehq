// Trades send James a sticky note (made-up people and sites). James, Dec 2026: "allow the trades to sent me a sticky note
// but they dont have sticky notes them selves". 📌 Send James a note on a site's page in the trades' app writes to their
// own sheet; it shows on James's Today and that site's page 👷 From them; ✓ tears it off into Deleted items. Writes h836*.png.
const fs=require('fs');const {chromium}=require('playwright');
let src0=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const DD='function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}';
const mk=(extra)=>{let src=src0.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));return fake;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const SITE='4 Rolle Road, Exmouth';
(async()=>{const b=await chromium.launch();
 try{
 /* the trade */
 const fk2=mk('');
 const DDt=page_src.replace(DD,'function detailsDone(d){return true}');
 const ctx2=await b.newContext({viewport:{width:390,height:844}});ctx2.setDefaultTimeout(8000);
 await ctx2.addInitScript(()=>{try{localStorage.setItem('jeb.instLater','true')}catch(e){}});
 const html2='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fk2(false)+DDt+'</body></html>';
 await ctx2.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html2}):r.abort());
 const t=await ctx2.newPage();t.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await t.goto('https://sitehq.test/');await t.waitForTimeout(2500);await t.keyboard.press('Escape');
 await t.evaluate(s=>{const S=window.__S;S.tab='plans';S.f.folder=s;S.f.stab='';window.render()},SITE);await t.waitForTimeout(600);
 ok(await t.isVisible('#main .stk-send'),'the trades\' site page has 📌 Send … a note');
 ok(await t.locator('#main .stk-add,#main .stk-off,#main .stk-board').count()===0,'but no sticky notes of their own');
 await t.click('#main .stk-send');await t.waitForTimeout(400);
 await t.fill('#stk-t','Need more plasterboard Thursday');await t.click('.stk-col.stk-p');
 await t.screenshot({path:'h836-send.png'});
 await t.click('#f-save');await t.waitForTimeout(1200);
 const sent=await t.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>/^sheets\/[^/]+\/signoffs\/stk-/.test(k)).map(([k,v])=>Object.assign({k},v)));
 ok(sent.length===1&&sent[0].type==='sticky'&&sent[0].text==='Need more plasterboard Thursday'&&sent[0].col==='p'&&sent[0].site===SITE,'it goes into their own sheet as a note, with the site and colour');
 const me=await t.evaluate(()=>window.__S.me);
 await ctx2.close();
 /* James */
 const fk=mk('');
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fk(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async([me,v])=>{await window.__S.db.doc('sheets/'+me+'/signoffs/stk-t1').set(v)},[me,Object.assign({},sent[0],{k:undefined})]);await p.waitForTimeout(600);
 await p.evaluate(()=>{window.__S.otab='today';window.render()});await p.waitForTimeout(400);
 const st=await p.innerText('#stk-today');
 ok(/Need more plasterboard/.test(st)&&/From /.test(st),'James\'s Today shows it, 👷 From them');
 ok(await p.locator('#stk-today .stk-note.stk-p').count()===1&&await p.locator('#stk-today .stk-p .stk-ed,#stk-today .stk-p .stk-mv').count()===0,'in their colour; he can\'t change their words');
 await p.locator('#stk-today').screenshot({path:'h836-today.png'});
 await p.click('#stk-today .stk-p .stk-off');await p.waitForTimeout(800);
 ok(!(await p.evaluate(me=>window.__st['sheets/'+me+'/signoffs/stk-t1'],me))&&!/plasterboard/.test(await p.innerText('#stk-today')),'✓ tears it off');
 ok(await p.evaluate(()=>Object.entries(window.__st).some(([k,v])=>/^todos\/bin-/.test(k)&&JSON.stringify(v).includes('plasterboard'))),'into Deleted items');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?`h836: ${bad} failed`:'h836: all passed');await b.close();process.exit(bad?1:0);
})();
