// 🆘 SOS (made-up data) – James (Dec 2026): "at the top of the page on the whole app and emergency sos button that brings
// up my details, emergency number and directions and there location"; "notifies me if they go onto it and for what for
// like call 999". A trade (Sam) taps 🆘 SOS at the top: a red screen with Ring 999, where he is (GPS + "Read this to
// them"), the nearest A&E with directions, his details and next of kin. Opening it, and each thing he taps, goes on his
// record; James's app shows a red alert at the top of whatever page he's on: who, when, what was tapped, Ring Sam,
// Where they are, ✓ Seen. James opening SOS himself records nothing.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const mk=async(owner,vp)=>{
  const ctx=await b.newContext({viewport:vp,geolocation:{latitude:50.6203,longitude:-3.4137},permissions:['geolocation']});ctx.setDefaultTimeout(10000);
  await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}
   /* ring/text links: note them instead of leaving the page */
   document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="tel:"],a[href^="sms:"],a[target=_blank]');if(a){e.preventDefault();(window.__rang=window.__rang||[]).push(a.getAttribute('href'))}},true);});
  const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(owner)+page_src+'</body></html>';
  await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
  const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
  await p.goto('https://sitehq.test/');await p.waitForTimeout(2500);await p.keyboard.press('Escape');
  return p;
 };
 /* ---- Sam, on his phone ---- */
 const t=await mk(false,{width:390,height:844});
 await t.evaluate(()=>window.__S.db.doc('sheets/emp1').update({details:{fullName:'Sam Test',mobile:'07700 900123',nokName:'Test Partner',nokPhone:'07700 900456',nokRel:'partner',medical:'Test asthma'}}));await t.waitForTimeout(500);
 ok(await t.isVisible('#sosbtn'),'🆘 SOS is at the top of the page for a trade');
 await t.click('#sosbtn');await t.waitForTimeout(1200);
 const txt=await t.innerText('.sos-box');
 ok(/Ring 999/.test(txt),'it opens a red screen with Ring 999');
 ok(/50\.62030, -3\.41370/.test(txt)&&/Read this to them/.test(txt),'…where he is, from the phone (and a sentence to read out)');
 ok(/Royal Devon|Exeter/i.test(txt)&&await t.isVisible('.sos-box [data-sos=dir]'),'…the nearest A&E with directions');
 ok(/Test asthma/.test(txt)&&/Test Partner/.test(txt),'…his details and next of kin');
 await t.screenshot({path:'h752-sos.png'});
 let rec=await t.evaluate(()=>(window.__st['sheets/emp1']||{}).sos);
 ok(rec&&rec.id&&rec.lat>50.6&&rec.acts.length===0,'opening it puts an SOS on his record, with where he is');
 await t.click('.sos-999');await t.waitForTimeout(300);await t.click('.sos-box [data-sos=nok]');await t.waitForTimeout(600);
 rec=await t.evaluate(()=>(window.__st['sheets/emp1']||{}).sos);
 ok(rec&&rec.acts.map(x=>x.k).join(',')==='999,nok','each thing he taps is added (Ring 999, next of kin)');
 ok((await t.evaluate(()=>window.__rang||[])).includes('tel:999'),'Ring 999 rings 999');
 /* ---- James, on the iPad, somewhere else in the app ---- */
 const o=await mk(true,{width:1180,height:950});
 ok(!(await o.isVisible('#sos-alert')),'no alert before anyone opens SOS');
 await o.evaluate(r=>window.__S.db.doc('sheets/emp1').update({sos:r,details:{fullName:'Sam Test',mobile:'07700 900123'}}),rec);await o.waitForTimeout(800);
 ok(await o.isVisible('#sos-alert'),'James gets a red alert at the top of his screen');
 const al=await o.innerText('#sos-alert');
 ok(/Sam Test opened SOS/.test(al)&&/Rang 999/.test(al)&&/Rang next of kin/.test(al),'…who, and what they tapped ('+al.replace(/\n/g,' | ')+')');
 ok(await o.isVisible('#sos-alert a[href="tel:07700900123"]')&&await o.isVisible('#sos-alert a[href*="maps.google.com/?q=50.62030,-3.41370"]'),'…Ring Sam and Where they are');
 await o.screenshot({path:'h752-alert.png'});
 await o.click('#sos-alert .sos-al-ok');await o.waitForTimeout(300);
 ok(!(await o.isVisible('#sos-alert')),'✓ Seen puts it away');
 await o.evaluate(r=>window.__S.db.doc('sheets/emp1').update({sos:Object.assign({},r,{acts:r.acts.concat({k:'dir',t:Date.now()})})}),rec);await o.waitForTimeout(800);
 ok(await o.isVisible('#sos-alert')&&/Directions to A&E/.test(await o.innerText('#sos-alert')),'…and it comes back if he taps something else');
 await o.click('#sos-alert .sos-al-ok');await o.waitForTimeout(300);
 ok(await o.isVisible('#sosbtn'),'James has 🆘 SOS too');
 await o.click('#sosbtn');await o.waitForTimeout(800);
 ok(await o.isVisible('.sos-box')&&!(await o.evaluate(()=>!!(window.__st['sheets/owner']||{}).sos)),'…and opening it himself records nothing');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h752: '+bad+' FAILED':'h752: all passed');
 await b.close();process.exit(bad?1:0)})();
