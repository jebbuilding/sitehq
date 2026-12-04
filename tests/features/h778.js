// Test reports with traffic lights (James, Dec 2026: "could you make a report I can use and input details from plumbing or
// electrical testing for recommendations for things need fixing or upgrading. Could also have a traffic light system
// also"; made-up client and findings). On the client's page 🚦 Test reports › ＋ Electrical: three things found – one
// 🔴 Fix now, one 🟠 Fix soon, one 🟢 OK / upgrade – with what was found, what we recommend and prices; saved as an
// owner-only record (todos, kind testrep); the list shows 🔴 1 🟠 1 🟢 1; the PDF has the counts, the items worst first,
// the prices total and the "not a certificate" line. Writes h778-report.pdf and h778-form.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let page_src=fs.readFileSync('timesheets.html','utf8');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
ok(page_src.includes('const S = {\n  db: null')&&page_src.includes('function render() {'),'test hooks found');
page_src=page_src.replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({viewClient,TRP});function render() {');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:900,height:1100}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await ctx.route(/^https?:\/\//,r=>{if(r.request().url().includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});r.abort()});
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.evaluate(()=>window.__T().viewClient(window.__S.clients.find(c=>c.id==='c1')));await p.waitForTimeout(600);
 ok(await p.isVisible('#cv-trp'),'the client\'s page has 🚦 Test reports');
 await p.click('#cv-trp');await p.waitForTimeout(400);
 ok(await p.locator('.trp-new').count()===4,'new report: Electrical, Plumbing / heating, Gas, Other');
 await p.click('.trp-new[data-t="elec"]');await p.waitForTimeout(400);
 await p.fill('#trp-by','Test Sparky');
 await p.fill('#trp-tests','Visual check, Zs on all circuits, RCD trip times');
 const add=async(where,light,issue,act,price)=>{await p.click('#trp-add');await p.waitForTimeout(250);const it=p.locator('.trp-item').last();await it.locator('.trp-where').fill(where);await it.locator('.trp-issue').fill(issue);await it.locator('.trp-act').fill(act);await it.locator('.trp-price').fill(price);await it.locator('.trp-l-'+light).click();await p.waitForTimeout(250);};
 await add('Garden socket','green','Old style outdoor socket, works fine','Upgrade to a weatherproof double socket','95');
 await add('Consumer unit','red','No RCD protection on the socket circuits','Replace the consumer unit with RCBOs','650');
 await add('Kitchen','amber','Socket behind the hob is too close','Move the socket 300 mm to the side','120');
 ok(/🔴 1/.test(await p.innerText('.trp-sumbar'))&&/🟠 1/.test(await p.innerText('.trp-sumbar'))&&/🟢 1/.test(await p.innerText('.trp-sumbar')),'the counts at the top: 🔴 1 🟠 1 🟢 1');
 ok(await p.inputValue('.trp-item:nth-child(1) .trp-where')==='Garden socket'&&await p.inputValue('.trp-item:nth-child(3) .trp-act')==='Move the socket 300 mm to the side','what was typed stays when a light is tapped');
 await p.fill('#trp-sum','Test summary: safe to use, the red item needs doing first.');
 await p.screenshot({path:'h778-form.png',fullPage:true});
 await p.click('#f-save');await p.waitForTimeout(700);
 const recs=await p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>k.startsWith('todos/trp-')&&v.kind==='testrep').map(([k,v])=>v));
 ok(recs.length===1&&recs[0].clientId==='c1'&&recs[0].type==='elec'&&recs[0].items.length===3&&recs[0].items[1].light==='red'&&recs[0].by==='Test Sparky','saved as an owner-only test report on the client ('+recs.length+')');
 await p.evaluate(()=>window.__T().TRP.open(window.__S.clients.find(c=>c.id==='c1')));await p.waitForTimeout(400);
 const row=await p.innerText('.trp-row').catch(()=>'');
 ok(/Electrical/.test(row)&&/3 things found/.test(row)&&/🔴 1/.test(row),'the list shows it: Electrical · 3 things found · 🔴 1 🟠 1 🟢 1');
 const s=await p.evaluate(async()=>{const S=window.__S;const c=S.clients.find(c=>c.id==='c1');const r=S.testReps.find(x=>x.clientId==='c1');const o=await window.__T().TRP.pdf(c,r);const u=new Uint8Array(await o.blob.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return {s,fn:o.fn};});
 fs.writeFileSync('h778-report.pdf',Buffer.from(s.s,'latin1'));
 ok(/Electrical test report/.test(s.s)&&/Electrical test report/.test(s.fn),'the PDF: Electrical test report ('+s.fn+')');
 const iR=s.s.indexOf('Consumer unit'),iA=s.s.indexOf('Kitchen'),iG=s.s.indexOf('Garden socket');
 ok(iR>0&&iA>iR&&iG>iA,'the items worst first: red, amber, green');
 ok(/FIX NOW/.test(s.s)&&/FIX SOON/.test(s.s)&&/OK \/ UPGRADE/.test(s.s),'each item has its traffic light');
 ok(/Recommended: Replace the consumer unit with RCBOs/.test(s.s),'what we recommend');
 ok(/865\.00/.test(s.s),'the prices total £865.00');
 ok(/It is not a certificate/.test(s.s),'it says it isn\'t a certificate');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h778: ${bad} failed`:'h778: all passed');await b.close();process.exit(bad?1:0);
})();
