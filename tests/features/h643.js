// Where everyone lives (made-up people and places): Employees › 🗺️ Map of where everyone lives – a pin for each person
// from their home postcode, with the jobs or merchants; tapping a person shows how far they are from head office, their
// nearest job and merchant, and 🚗 Route.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra=`store["sites/sm1"]={name:"5 Map Lane, Exmouth",lat:50.62,lon:-3.41};
store["todos/sup-t1"]={kind:"supplier",name:"Test Timber",address:"1 Yard Road, Exeter EX2 7AA"};
store["todos/sup-t2"]={kind:"supplier",name:"Test Builders Merchant",cat:"Builders merchant",loc:"Exmouth",branch:"3 Trade Park, Exmouth EX8 4AA",branches:[{name:"Exeter",address:"4 Depot Way, Exeter EX2 8BB"}]};
store["todos/sup-t3"]={kind:"supplier",name:"Test No Postcode",branch:"Somewhere in town"};
store["offapp/t-sub1"]={role:"sub",details:{fullName:"Pat Testsub",trade:"Plasterer",postcode:"EX8 3CC"}};
store["todos/firm-t1"]={kind:"firm",name:"Test Roofing Ltd",trades:"Roofing",address:"2 Test Park, Exmouth EX8 5BB"};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.includes('api.postcodes.io/postcodes/')){const pc=decodeURIComponent(u.split('/postcodes/')[1]);const ll=/EX2/.test(pc)?[50.70,-3.50]:[50.63,-3.38];return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({result:{latitude:ll[0],longitude:ll[1]}})})}r.abort()});
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const S=window.__S;const w=Object.keys(S.team||{})[0];const d=Object.assign({},(S.team[w]||{}).details||{},{postcode:'EX8 1AA',trade:'Carpenter'});await S.db.doc('sheets/'+w).update({details:d});const co=Object.assign({},(S.settings||{}).company||{},{lat:50.62,lon:-3.40});await S.db.doc('settings/app').update({company:co})});
 await p.waitForTimeout(600);
 await p.evaluate(()=>{const S=window.__S;S.otab='people';window.render()});await p.waitForTimeout(500);
 ok(await p.isVisible('#pp-map'),'Employees has 🗺️ Map of where everyone lives');
 await p.click('#pp-map');await p.waitForTimeout(1500);
 ok(await p.locator('.sm-pin.emp').count()>=1,'a pin where each person lives');
 ok(await p.locator('.sm-pin.live').count()>=1,'with the live jobs');
 await p.click('#sm-f button[data-v="mers"]');await p.waitForTimeout(300);
 ok(await p.locator('.sm-pin.mer').count()===3&&await p.locator('.sm-pin.live').count()===0,'or the merchants instead – each merchant from its address, and each of its other branches (James: "no merchants comes up")');
 const mn=await p.evaluate(()=>[...document.querySelectorAll('.sm-pin.mer')].map(b=>b.getAttribute('aria-label')).join(', '));
 ok(/Test Builders Merchant – Exmouth/.test(mn)&&/Test Builders Merchant – Exeter/.test(mn),'…named by branch ('+mn+')');
 ok(/Merchants not on the map[^]*Test No Postcode/.test(await p.innerText('body')),'…and it says which merchants have no postcode to put them on the map');
 await p.click('#sm-f button[data-v="meronly"]');await p.waitForTimeout(300);
 ok(await p.locator('.sm-pin.mer').count()===3&&await p.locator('.sm-pin.emp').count()===0,'Just the merchants: all of them, without the team');
 await p.screenshot({path:'h643-merchants.png'});
 await p.click('#sm-f button[data-v="all"]');await p.waitForTimeout(300);
 await p.evaluate(()=>document.querySelector('.sm-pin.emp').click());await p.waitForTimeout(300);
 const card=await p.innerText('#sm-card');console.log(card.replace(/\n+/g,' | '));
 ok(/Head office/.test(card)&&/Nearest job/.test(card)&&/Nearest merchant: Test /.test(card),'tapping a person: head office, nearest job and merchant');
 ok(await p.locator('#sm-card a',{hasText:'Route'}).count()===1,'with 🚗 Route');
 await p.screenshot({path:'h643-team.png'});
 /* James (Nov 2026): "I need it for subcontractors and companies as well" */
 const names=await p.evaluate(()=>[...document.querySelectorAll('.sm-pin.emp')].map(b=>b.getAttribute('aria-label')));
 ok(names.some(n=>/Pat Testsub/.test(n))&&names.some(n=>/Test Roofing Ltd/.test(n)),'subcontractors not on the app and the companies are on the map too ('+names.join(', ')+')');
 await p.evaluate(()=>[...document.querySelectorAll('.sm-pin.emp')].find(b=>/Test Roofing/.test(b.getAttribute('aria-label'))).click());await p.waitForTimeout(300);
 ok(/Company · Roofing · based near EX8 5BB/.test(await p.innerText('#sm-card')),'a company shows where it is based');
 /* James (Nov 2026): "head office is not at the right location but in the town centre of Exmouth" – with no position
    set in Company details, head office goes where the postcode in its address is */
 await p.evaluate(()=>{const v=document.getElementById('viewer-close');if(v)v.click()});await p.waitForTimeout(300);
 await p.evaluate(async()=>{const S=window.__S;const co=Object.assign({},(S.settings||{}).company||{},{lat:'',lon:'',address:'Unit 1, Test Yard, Exmouth EX8 4ZZ'});await S.db.doc('settings/app').update({company:co});S.wxFeed={places:[{name:'Exmouth',lat:50.6197,lon:-3.4137}]}});await p.waitForTimeout(500);
 await p.click('#pp-map');await p.waitForTimeout(1500);
 const hq=await p.evaluate(()=>window.__S.coHomeLL);
 await p.evaluate(()=>document.querySelector('.sm-pin.emp').click());await p.waitForTimeout(300);
 const card2=await p.innerText('#sm-card');
 ok(hq&&hq[0]===50.63&&hq[1]===-3.38&&/Head office\s*\n?\s*0(\.0)? mi/.test(card2),'head office is put at its postcode (EX8 4ZZ), not Exmouth town centre – the person living there is 0 miles away ('+card2.replace(/\n+/g,' | ')+')');
 /* 📧 Invite to the app on the card of someone not on the app (our own hosting) */
 await p.evaluate(()=>{const v=document.getElementById('viewer-close');if(v)v.click();const S=window.__S;S.invites={invite:async()=>({}),resend:async()=>({})};S.otab='people';S.f.prole='sub';window.render()});await p.waitForTimeout(500);
 const inv=p.locator('.pp-inv[data-w="off:t-sub1"]');
 ok(await inv.count()===1,'a subcontractor not on the app has 📧 Invite to the app on their card');
 await p.evaluate(()=>document.querySelector('.pp-inv[data-w="off:t-sub1"]').click());await p.waitForTimeout(500);
 ok(await p.locator('#dt-inv').isChecked()&&/Pat Testsub/.test(await p.innerText('#sheet')),'it opens their details with Invite them to the app ticked');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h643: ${bad} failed`:'h643: all passed');await b.close();process.exit(bad?1:0);
})();
