// + Add (made-up data): Setup lets James pick any tab to go in + Add, and + Add opens it; 🗒️ Quick note has
// ✍️ Write, 📷 Picture and 🎤 Speak, and keeps the pictures with the note (James, Dec 2026).
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('upload:async(b)=>(window.__last=b,{id:"up"+(c++),','upload:async(b)=>(window.__last=b,window.__blobs["up"+c]=b,{id:"up"+(c++),');
const extra='';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;').replace('function render() {','window.render=render;window.__T=()=>({qaOpen,smpPeople,smpBarHtml});function render() {');
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP4z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==','base64');
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 /* Setup: every tab can be picked */
 await p.evaluate(()=>{window.__S.otab='setup';window.render()});await p.waitForTimeout(700);
 const n=await p.evaluate(()=>document.querySelectorAll('.qa-tabs .qa-tick').length);
 ok(n>=30,'Setup › What\'s in + Add lists every tab to pick from ('+n+')');
 await p.evaluate(()=>{const t=document.querySelector('.qa-tick[value="tab:planner"]');t.checked=true;document.getElementById('qa-save').click()});await p.waitForTimeout(500);
 ok(await p.evaluate(()=>(window.__S.settings.qaItems||[]).includes('tab:planner')),'ticking 📅 Calendar and saving keeps it');
 await p.evaluate(()=>{const t=document.querySelector('.qa-set .qa-tick');t&&t.closest('details')&&(t.closest('details').open=true);const c=document.querySelector('.qa-tabs');c&&c.scrollIntoView()});await p.screenshot({path:'h768-setup.png'});
 await p.evaluate(()=>window.__T().qaOpen());await p.waitForTimeout(400);
 ok(await p.isVisible('.qa-b[data-k="tab:planner"]'),'+ Add has 📅 Calendar');
 await p.click('.qa-b[data-k="tab:planner"]');await p.waitForTimeout(600);
 ok(await p.evaluate(()=>window.__S.otab==='planner'),'…and tapping it opens the Calendar');
 /* Quick note: write, picture, speak */
 await p.evaluate(()=>window.__T().qaOpen());await p.waitForTimeout(400);
 await p.click('.qa-b[data-k="note"]');await p.waitForTimeout(800);
 ok(await p.isVisible('#qn-write')&&await p.isVisible('#qn-picl')&&await p.isVisible('#qn-talk'),'🗒️ Quick note has ✍️ Write, 📷 Picture and 🎤 Speak');
 await p.setInputFiles('#qn-pick',{name:'a.png',mimeType:'image/png',buffer:PNG});await p.waitForTimeout(1200);
 ok(await p.evaluate(()=>document.querySelectorAll('#qn-phs .qn-ph').length===1),'a picture shows on the note');ok(await p.evaluate(()=>{const i=document.querySelector('#qn-phs img');return i&&i.complete&&i.naturalWidth>0}),'…as a picture');
 await p.screenshot({path:'h768-note.png'});
 await p.click('#f-save');await p.waitForTimeout(800);
 const rec=await p.evaluate(()=>Object.values(window.__st).find(v=>v&&v.kind==='qnote'));
 ok(rec&&rec.photos&&rec.photos.length===1&&!rec.text,'a picture on its own saves as a note, with the picture');
 /* the map: James's own home is in Who's nearest */
 await p.evaluate(()=>{const S=window.__S;S.myProfile=Object.assign({},S.myProfile||{},{details:Object.assign({},(S.myProfile||{}).details||{},{postcode:'EX8 2ZZ'})})});
 const me=await p.evaluate(()=>window.__T().smpPeople().find(x=>x.k==='me'));
 ok(me&&me.pc==='EX8 2ZZ','the site map\'s Who\'s nearest has 🏠 You (home) from your own details');
 ok(await p.evaluate(()=>/🏠 You \(home\)/.test(window.__T().smpBarHtml())),'…in the list');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h768: '+bad+' FAILED':'h768: all passed');
 await b.close();process.exit(bad?1:0)})();
