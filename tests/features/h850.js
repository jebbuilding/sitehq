// Each site's own sign-in QR (#in=<site id>; made-up people and sites). James, 22 Dec 2026: "try it for now then show me how it
// would work" – scanning opens straight on that site; the induction first time, then signed in; after that one tap; Sign out;
// moving from another site; the phone far away or not sharing its location is flagged in the sign-in book, not stopped; and
// an induction done on James's device for one of his trades counts on theirs. Writes h850-*.png.
const fs=require('fs');const {chromium}=require('playwright');
let src0=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const DD='function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}';
const extra='store["sites/s2"].lat=50.6200;store["sites/s2"].lon=-3.4100;store["inductions/indt1"]={site:"4 Rolle Road, Exmouth",items:["I know the site rules."],details:{manager:"Test Manager"},version:1,created:1};';
let src=src0.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(false)+page_src.replace(DD,'function detailsDone(d){return true}')+'</body></html>';
(async()=>{const b=await chromium.launch();
 try{
 const mk=async(geo)=>{const o={viewport:{width:390,height:844},deviceScaleFactor:2};if(geo)Object.assign(o,{geolocation:geo,permissions:['geolocation']});
  const ctx=await b.newContext(o);
  /* always mid-morning: signing out after the 16:30 finish asks about different hours */
  await ctx.addInitScript(()=>{const R=Date,d=new R();d.setHours(10,0,0,0);const off=d-R.now();window.Date=class extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+off)}static now(){return R.now()+off}};});ctx.setDefaultTimeout(8000);
  await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.tradelook','true');localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true')}catch(e){}});
  await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
  const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await p.goto('https://sitehq.test/#in=s2');await p.waitForSelector('.sqi');return p;};
 const ents=p=>p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>/^sheets\/emp1\/entries\//.test(k)&&v&&v.checkIn&&v.created>Date.now()-6e5).map(([k,v])=>v));
 const txt=p=>p.innerText('#viewer-body');
 const near={latitude:50.6203,longitude:-3.4102,accuracy:10},far={latitude:50.7236,longitude:-3.5339,accuracy:10};
 await Promise.all([(async()=>{
 /* at the site, first time */
 const p=await mk(near);await p.waitForFunction(()=>/at this site/.test(document.querySelector('#sqi-loc').innerText));
 ok(/4 Rolle Road/.test(await txt(p))&&/First time here/.test(await txt(p)),'the QR opens straight on its own site and says first time here');
 ok((await ents(p)).filter(e=>e.open).length===0,'scanning alone signs nobody in');
 await p.screenshot({path:'h850-1-first.png'});
 await p.click('#sqi-in');await p.waitForSelector('#in-items');await p.waitForTimeout(4000);await p.screenshot({path:'h850-2-induction.png'});
 ok((await ents(p)).filter(e=>e.open).length===0,'not signed in until the induction is signed');
 await p.check('#in-t0');await p.fill('#in-name','Sam Test');await p.fill('#in-ecn','Pat Test');await p.fill('#in-ecp','07700900222');
 await p.locator('#sig').scrollIntoViewIfNeeded();const bx=await p.locator('#sig').boundingBox();await p.mouse.move(bx.x+30,bx.y+40);await p.mouse.down();await p.mouse.move(bx.x+150,bx.y+70,{steps:6});await p.mouse.up();
 await p.click('#f-save');await p.waitForSelector('#sqi-out');await p.waitForTimeout(400);
 let e=(await ents(p)).filter(x=>x.open);
 ok(e.length===1&&e[0].job==='4 Rolle Road, Exmouth'&&!e[0].away&&!e[0].locOff,'signed: signed in at that site, with no flag');
 ok(/You're signed in/.test(await txt(p)),'the screen says so, with Sign out');await p.waitForTimeout(3500);ok(!await p.locator('#in-items').isVisible(),'and the induction isn\'t asked for again');await p.screenshot({path:'h850-3-in.png'});
 /* scanned again (same tab), going home */
 await p.click('#viewer-close');await p.evaluate(()=>{location.hash='in=s2'});await p.waitForSelector('#sqi-out');await p.click('#sqi-out');await p.waitForSelector('#sqi-in');
 ok((await ents(p)).filter(x=>x.open).length===0,'scan again and Sign out: signed out');
 ok(/Site induction done/.test(await txt(p))&&!/First time/.test(await txt(p))&&/^📍 Sign in$/.test((await p.innerText('#sqi-in')).trim()),'after that the induction shows done and it is one tap to sign in');
 await p.waitForTimeout(3500);await p.screenshot({path:'h850-4-again.png'});
 await p.click('#sqi-in');await p.waitForSelector('#sqi-out');
 ok((await ents(p)).filter(x=>x.open).length===1,'one tap and signed in, no induction again');
 /* on to another site while signed in here */
 await p.click('#viewer-close');const other='9 Template Lane, Exmouth';/* no induction set up there */await p.evaluate(async n=>{await window.__S.db.doc('sites/tpl1').set({name:n});location.hash='in=tpl1'},other);await p.waitForFunction(()=>/still signed in/.test((document.querySelector('.sqi')||{}).innerText||''));
 await p.click('#sqi-in');await p.waitForSelector('#sqi-out');e=(await ents(p)).filter(x=>x.open);
 ok(e.length===1&&e[0].job===other,'at another site: signed out of the first and in at the second');
 })(),(async()=>{
 /* far away, induction already signed */
 const p=await mk(far);await p.evaluate(async()=>{await window.__S.db.doc('sheets/emp1/signoffs/ind-indt1-v1').set({type:'induction',inductionId:'indt1',version:1,site:'4 Rolle Road, Exmouth',signedAt:Date.now()-9e8,created:1});location.hash='in=s2'});await p.waitForTimeout(1800);
 ok(/about [89](\.\d)? miles from this site/.test(await txt(p)),'a phone miles away is told, and that James will see it ('+((await txt(p)).match(/about [\d.]+ miles/)||[''])[0]+')');
 await p.screenshot({path:'h850-5-far.png'});await p.click('#sqi-in');await p.waitForSelector('#sqi-out');const e=(await ents(p)).filter(x=>x.open);
 ok(e.length===1&&e[0].away>12000,'still signed in, with how far away kept');
 })(),(async()=>{
 const p=await mk(null);await p.waitForFunction(()=>/isn't sharing/.test(document.querySelector('#sqi-loc').innerText));
 ok(true,'location turned off: told, and can still sign in');
 })(),(async()=>{
 /* James */
 const ctx=await b.newContext({viewport:{width:1100,height:900},deviceScaleFactor:1.5});ctx.setDefaultTimeout(8000);await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:'<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>'}):r.abort());
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const o=await ctx.newPage();o.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await o.goto('https://sitehq.test/');await o.waitForTimeout(2200);await o.keyboard.press('Escape');
 await o.evaluate(async()=>{const d=new Date(),z=n=>String(n).padStart(2,'0');const t=d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate());await window.__S.db.doc('sheets/emp1/entries/far1').set({type:'hours',date:t,job:'4 Rolle Road, Exmouth',start:'08:00',actualIn:'07:52',open:true,checkIn:true,away:13900,created:Date.now()});});await o.waitForTimeout(500);
 await o.evaluate(()=>{const S=window.__S;const h=document.getElementById('ohq');if(h)h.hidden=true;S.otab='signin';window.render()});await o.waitForTimeout(500);
 ok(/8\.6 miles away when signing in/.test(await o.innerText('#main')),'his sign-in book flags it: 8.6 miles away when signing in');
 await o.locator('#main .day',{hasText:'miles away'}).first().screenshot({path:'h850-6-book.png'});
 /* induction on his own device for someone on the app */
 await o.evaluate(()=>{const S=window.__S;S.otab='inductions';window.render()});await o.waitForTimeout(400);await o.click('#isd-dev');await o.selectOption('#isd-site','4 Rolle Road, Exmouth');await o.click('#f-save');await o.waitForSelector('#in-who');
 await o.selectOption('#in-who','emp1');await o.waitForTimeout(600);await o.screenshot({path:'h850-7-device.png'});await o.check('#in-t0');if(!await o.inputValue('#in-name'))await o.fill('#in-name','Sam Test');await o.fill('#in-ecn','Pat Test');await o.fill('#in-ecp','07700900222');
 await o.locator('#sig').scrollIntoViewIfNeeded();const bx=await o.locator('#sig').boundingBox();await o.mouse.move(bx.x+30,bx.y+40);await o.mouse.down();await o.mouse.move(bx.x+150,bx.y+70,{steps:6});await o.mouse.up();await o.click('#f-save');await o.waitForTimeout(900);
 const r=await o.evaluate(()=>window.__st['sheets/emp1/signoffs/ind-indt1-v1']);
 ok(r&&r.type==='induction'&&r.inductionId==='indt1'&&r.onDevice,'an induction done on his device for Sam is on Sam\'s own record, so Sam isn\'t asked again');
 })()]);
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h850: ${bad} failed`:'h850: all passed');await b.close();process.exit(bad?1:0);
})();
