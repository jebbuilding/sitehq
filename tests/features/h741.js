// The client's progress (made-up job) – James (Dec 2026): "Customers follow their project in the app and get updates
// without calling for them. It would show photos and stage updates, with no prices." Sue's portal has a shared
// programme (two stages done, one on now, more to come) and two photos; her home page has 🏗️ How your job's going:
// how far through, what's on now and next, what's just finished, the newest photos – and no £ anywhere on it.
const fs=require('fs');const {chromium}=require('playwright');
let src0=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const prog={site:'4 Rolle Road, Exmouth',updated:1,stages:[{name:'Test strip out',from:day(-20),to:day(-15),done:true},{name:'Test first fix',from:day(-14),to:day(-8),done:true},{name:'Test plastering',from:day(-2),to:day(3),done:false},{name:'Test second fix',from:day(4),to:day(9),done:false},{name:'Test decorating',from:day(10),to:day(15),done:false}]};
const extra='store["todos/c1"].portalUid="u9";store["portal/u9"].programme='+JSON.stringify(prog)+';'+
 'store["portal/u9/docs/d1"]={title:"Test kitchen walls",fileName:"a.jpg",assetId:"ph1",contentType:"image/jpeg",folder:"photos",sharedAt:2};'+
 'store["portal/u9/docs/d2"]={title:"Test new sockets",fileName:"b.jpg",assetId:"ph2",contentType:"image/jpeg",folder:"photos",sharedAt:3};';
const src=src0.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra).replace("id:async()=>${owner?'\"owner\"':'\"emp1\"'}",'id:async()=>"u9"');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(false)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2500);await p.keyboard.press('Escape');
 const has=await p.locator('.pt-prog').count();
 ok(has===1,'Sue\'s portal home has 🏗️ How your job\'s going');
 const t=has?await p.innerText('.pt-prog'):'';
 ok(/2 of 5 stages done/.test(t)&&/Now:\s*Test plastering/.test(t)&&/Next:\s*Test second fix/.test(t)&&/Finished:\s*Test first fix/.test(t),'how far through (2 of 5), now, next and just finished ('+t.replace(/\n/g,' | ').slice(0,160)+')');
 ok(await p.locator('.pt-prog .pt-progpics img').count()===2,'the newest photos shared with her');
 ok(!/£/.test(t),'no prices on it');
 const bw=await p.evaluate(()=>document.querySelector('.pt-prog .pt-progbar i').style.width);
 ok(bw==='40%','the bar is 40% full');
 await p.locator('.pt-prog').scrollIntoViewIfNeeded();await p.screenshot({path:'h741-progress.png'});
 await p.click('.pt-prog .pt-go[data-v=cal]');await p.waitForTimeout(600);
 ok(/Your job programme/.test(await p.innerText('body')),'📅 The full programme opens her Dates');
 const over=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 ok(over<=1,'fits a phone ('+over+'px)');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h741: '+bad+' FAILED':'h741: all passed');
 await b.close();process.exit(bad?1:0)})();
