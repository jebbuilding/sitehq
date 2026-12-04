// SOS log (James, Dec 2026: "can we keep a log of sos somewhere when they click on where, who and what they did on it";
// made-up people and places). A trade opens 🆘 SOS (phone at a made-up spot) and taps Ring 999: it's kept on their record
// as sosLog with the time, the location and "Rang 999"; opening SOS again adds a second entry, the first kept. On
// James's side, 📋 SOS log on his SOS screen lists them newest first – who, when, the map link and what they tapped –
// and James opening SOS himself is logged too (todos, kind soslog) without alerting him. Writes h779-log.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const geo=()=>{const pos={coords:{latitude:50.6197,longitude:-3.4135,accuracy:8},timestamp:Date.now()};Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition:(ok)=>setTimeout(()=>ok(pos),50),watchPosition:(ok)=>{setTimeout(()=>ok(pos),50);return 1},clearWatch(){}}});};
(async()=>{const b=await chromium.launch();let log=null;
 try{
 /* the trade */
 {const ctx=await b.newContext({viewport:{width:390,height:800}});ctx.setDefaultTimeout(8000);await ctx.route(/^https?:\/\//,r=>r.abort());
  const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
  await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(false)+page_src+'</body></html>');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
  await p.evaluate(geo);
  await p.click('#sosbtn');await p.waitForTimeout(800);
  await p.$eval('.sos-box [data-sos="999"]',a=>{a.addEventListener('click',e=>e.preventDefault(),{once:true});a.click();});await p.waitForTimeout(800);
  let r=await p.evaluate(()=>(window.__st['sheets/emp1']||{}).sosLog||{});
  let L=Object.values(r);
  ok(L.length===1&&L[0].lat&&Math.abs(L[0].lat-50.6197)<1e-4&&(L[0].acts||[]).some(x=>x.k==='999'),'the trade\'s SOS is logged: when, where (the phone\'s location) and "Rang 999"');
  await p.click('.sos-x');await p.waitForTimeout(300);
  await p.click('#sosbtn');await p.waitForTimeout(800);await p.click('.sos-x');await p.waitForTimeout(500);
  r=await p.evaluate(()=>(window.__st['sheets/emp1']||{}).sosLog||{});L=Object.values(r);
  ok(L.length===2&&L.some(x=>(x.acts||[]).some(a=>a.k==='999')),'opening it again adds a second entry and keeps the first');
  log=r;await ctx.close();}
 /* James */
 {const ctx=await b.newContext({viewport:{width:900,height:1000}});ctx.setDefaultTimeout(8000);await ctx.route(/^https?:\/\//,r=>r.abort());
  const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
  await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
  await p.evaluate(l=>window.__S.db.doc('sheets/emp1').update({sosLog:l}),log);await p.waitForTimeout(600);
  await p.evaluate(()=>{const a=document.getElementById('sos-alert');if(a)a.remove();});
  await p.click('#sosbtn');await p.waitForTimeout(800);
  ok(await p.isVisible('#sos-logb'),'James\'s SOS screen has 📋 SOS log');
  const own=await p.evaluate(()=>Object.values(window.__st).filter(v=>v&&v.kind==='soslog').length);
  ok(own===1,'James opening SOS himself is logged (todos, kind soslog)');
  ok(!(await p.$('#sos-alert')),'…without alerting him about himself');
  await p.click('#sos-logb');await p.waitForTimeout(600);
  const t=await p.innerText('.sosl-list').catch(()=>'');
  const n=await p.locator('.sosl-row').count();
  ok(n===3,'the log lists all three uses ('+n+')');
  ok(/Rang 999/.test(t)&&/50\.61970,-3\.41350/.test(t),'…with what was tapped and where the phone was');
  ok(/You/.test(t),'…and James\'s own as You');
  ok(await p.locator('#sosl-f option').count()===3,'it can be filtered by person');
  await p.screenshot({path:'h779-log.png'});
  await ctx.close();}
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h779: ${bad} failed`:'h779: all passed');await b.close();process.exit(bad?1:0);
})();
