// 📧 Group email (made-up people). James, Dec 2026: "send custom or saved pre made emails to a mailing list of either clients,
// active site or any others … But I dont want each client to see the email address of the last client". Jobs & clients ›
// 📧 Group email: groups, untick, other addresses, 🚫 Never, saved emails, everyone in BCC To: the company email, batches of 50.
// Writes h839*.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {').replace('location.href = `mailto:${encodeURIComponent(to)}?bcc=','window.__mail = `mailto:${encodeURIComponent(to)}?bcc=');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const S=window.__S;const db=S.db;
   await db.doc('todos/c3').set({kind:'client',name:'Pat Green',email:'pat@example.com',stage:'onsite',site:'12 Marine Way, Exmouth',contacts:[{name:'Lou Green',email:'lou@example.com'}],notes:[],created:3});
   await db.doc('todos/c4').set({kind:'client',name:'Ann Old',email:'ann@example.com',stage:'done',notes:[],created:4});
   const st=window.__st['settings/app']||{};await db.doc('settings/app').update({company:Object.assign({},st.company||{},{email:'office@example.com'})});
 });await p.waitForTimeout(800);
 await p.evaluate(()=>{const S=window.__S;S.otab='sec-jobs';S.f.jbt='more';window.render()});await p.waitForTimeout(500);
 await p.click('.nl-sub[data-s=gml]');await p.waitForTimeout(600);
 const names=async()=>p.$$eval('#gml-list .gml-on:checked',x=>x.map(c=>c.dataset.e));
 let n=await names();
 ok(n.length===2&&n.includes('pat@example.com')&&n.includes('lou@example.com'),'starts with 🏗 Active sites: the client and their other contact ('+n+')');
 await p.click('.gml-g[data-g=won]');await p.waitForTimeout(300);
 n=await names();
 ok(n.includes('sue@example.com')&&!n.includes('ann@example.com'),'✅ Accepted adds Sue; Completed isn\'t ticked so Ann isn\'t in');
 await p.uncheck('.gml-on[data-e="lou@example.com"]');await p.waitForTimeout(200);
 await p.fill('#gml-extra','jo@example.com, not-an-email');await p.waitForTimeout(300);
 n=await names();
 ok(!n.includes('lou@example.com')&&n.includes('jo@example.com')&&n.length===3,'untick one, add another address (a bad one is ignored)');
 await p.click('.gml-nv[data-e="sue@example.com"]');await p.waitForTimeout(600);
 ok(await p.evaluate(()=>(window.__st['todos/gmlout']||{}).emails.includes('sue@example.com')),'🚫 Never is remembered');
 ok(!(await names()).includes('sue@example.com')&&await p.locator('.gml-back[data-e="sue@example.com"]').count()===1,'and Sue is left out, with ↩ Put back');
 await p.fill('#gml-sub','Christmas closing');await p.fill('#gml-msg','Hello,\n\nWe close on 23 Dec and are back on 4 Jan.\n\nIf you\'d rather not get these, just reply and say.');
 await p.click('#gml-save');await p.waitForTimeout(400);
 await p.fill('#gml-nm','Christmas closing');await p.click('#f-save');await p.waitForTimeout(800);
 const tp=await p.evaluate(()=>Object.values(window.__st).filter(v=>v.kind==='gmltpl'));
 ok(tp.length===1&&tp[0].name==='Christmas closing'&&/23 Dec/.test(tp[0].body),'💾 Saved to use again');
 ok(await p.evaluate(()=>[...document.querySelectorAll('#gml-tpl option')].some(o=>/Christmas closing/.test(o.textContent)&&o.selected)),'and it\'s picked under Start from');
 await p.locator('#gml-list').screenshot({path:'h839-page.png'});
 await p.click('.gml-go');await p.waitForTimeout(600);
 const m=await p.evaluate(()=>window.__mail||'');
 const u=new URL(m.replace('mailto:','http://x/'));
 const to=decodeURIComponent(m.slice(7).split('?')[0]);const bcc=(u.searchParams.get('bcc')||'').split(',');
 ok(to==='office@example.com','To: the company email only ('+to+')');
 ok(bcc.length===2&&bcc.includes('pat@example.com')&&bcc.includes('jo@example.com'),'everyone else in BCC ('+bcc+')');
 ok(u.searchParams.get('subject')==='Christmas closing'&&/23 Dec/.test(u.searchParams.get('body')),'with the subject and message');
 ok(await p.evaluate(()=>Object.values(window.__st).some(v=>v.kind==='gmlsent'&&v.count===2&&v.subject==='Christmas closing')),'and it\'s noted under Sent before');
 /* a big list goes in batches */
 await p.fill('#gml-extra',Array.from({length:60},(_,i)=>'p'+i+'@example.com').join('\n'));await p.waitForTimeout(400);
 ok(await p.locator('.gml-go').count()===2&&/batch 1 of 2/.test(await p.innerText('.gml-go >> nth=0')),'62 people: two batches');
 await p.locator('#gml-send').screenshot({path:'h839-batches.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?`h839: ${bad} failed`:'h839: all passed');await b.close();process.exit(bad?1:0);
})();
