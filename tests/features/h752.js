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
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {').replace('function viewIncident(x, owner) {','window.__vi=viewIncident;function viewIncident(x, owner) {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const mk=async(owner,vp)=>{
  const ctx=await b.newContext({viewport:vp,geolocation:{latitude:50.6203,longitude:-3.4137},permissions:['geolocation']});ctx.setDefaultTimeout(10000);
  await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}
   /* ring/text links: note them instead of leaving the page */
   document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="tel:"],a[href^="sms:"],a[target=_blank]');if(a){e.preventDefault();(window.__rang=window.__rang||[]).push(a.getAttribute('href'))}},true);});
  const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(owner)+page_src+'</body></html>';
  await ctx.route(/^https?:\/\//,r=>/api\.open-meteo\.com/.test(r.request().url())?r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({current:{weather_code:61,temperature_2m:8,is_day:1}})}):r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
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
 ok(rec&&rec.acts.map(x=>x.k).slice(0,2).join(',')==='999,nok','each thing he taps is added (Ring 999, next of kin)');
 ok((await t.evaluate(()=>window.__rang||[])).includes('tel:999'),'Ring 999 rings 999');
 /* leaks and hit pipes or cables */
 const st=await t.innerText('.sos-box');
 ok(/A leak, or hit a pipe or cable/.test(st)&&await t.isVisible('.sos-box a[href="tel:0800111999"]')&&await t.isVisible('.sos-box a[href="tel:105"]')&&await t.isVisible('.sos-box a[href="tel:03443462020"]')&&/South West Water/.test(st),'SOS has gas, electric and water numbers for a leak or a hit pipe or cable');
 ok(!(await t.isVisible('.sos-uedit')),'…which a trade can\'t change');
 /* 🚐 Van accident (James: "for the trades that drive vans create a accident report …") */
 await t.evaluate(()=>window.__S.db.doc('equipment/van1').set({name:'Test van',kind:'vehicle',assignee:'emp1',info:{reg:'TE57 VAN',make:'Test Transit',insurer:'Test Insure Ltd',policy:'TP-123'}}));await t.waitForTimeout(400);
 await t.click('.sos-vac');await t.waitForTimeout(800);
 ok(await t.isVisible('#vac-how')&&!(await t.isVisible('.sos-mask')),'🚐 Van accident opens the report (the SOS screen steps aside)');
 const give=await t.innerText('#vac-give');
 ok(/Sam Test/.test(give)&&/TE57 VAN/.test(give)&&/Test Insure Ltd/.test(give)&&/TP-123/.test(give),'📋 Give them these: his name, the van reg, insurer and policy, from his van');
 ok(/Don't say whose fault/.test(await t.innerText('.vac-first')),'…reminds him what to do first');
 ok(await t.locator('.vac-shot').count()===7,'📷 7 photo prompts (the scene, our damage, theirs, their plate…)');
 ok(await t.isVisible('.vac-shot-h b:has-text("Our van – the damage")')&&await t.isVisible('.vac-shot-h b:has-text("Where it happened")')&&await t.isVisible('.vac-shot-h b:has-text("The other vehicle – the damage")'),'each photo box has its prompt in bold above the buttons (James: "have prompts in bold like van damage, area accident happened, other vehicle damage")');
 await t.waitForTimeout(800);
 const pr=id=>t.$eval(id+' [aria-pressed=true]',b=>b.dataset.v).catch(()=>'');
 ok((await pr('#vac-wx'))==='wet'&&(await pr('#vac-light'))==='day'&&await t.isVisible('#vac-wxnote'),'the weather and light are filled in from where he is (wet, daylight)');
 ok(/TE57 VAN/.test(await t.$eval('#vac-van',s=>s.options[s.selectedIndex].text))&&(await t.inputValue('#vac-date')).length===10&&/^\d\d:\d\d$/.test(await t.inputValue('#vac-time')),'…and his van, the date and the time');
 await t.screenshot({path:'h752-van.png'});
 await t.click('#vac-wx [data-v=dry]');
 await t.click('#vac-how [data-v=hitme]');
 await t.fill('#vac-t-name','Test Driver');await t.fill('#vac-t-reg','XY99 ZZZ');await t.fill('#vac-t-insurer','Other Test Insure');
 await t.click('#vac-tdc [data-v=yes]');ok(await t.isVisible('#vac-tdcn'),'Did they have a dash cam? Yes: ask them to keep the footage');
 ok(!(await t.isVisible('#vac-wbox')),'no witness boxes until you say there were witnesses');
 await t.click('#vac-wq [data-v=yes]');await t.waitForTimeout(200);
 ok(await t.locator('.vac-wit').count()===1,'Yes: a box for a witness');
 await t.fill('.vac-wit >> nth=0 >> .vac-wn','Test Witness');await t.fill('.vac-wit >> nth=0 >> .vac-wp','07700 900555');await t.fill('.vac-wit >> nth=0 >> .vac-ws','Test: saw them reverse');
 await t.click('#vac-wadd');await t.fill('.vac-wit >> nth=1 >> .vac-wn','Test Second');
 ok(await t.locator('.vac-wit').count()===2,'➕ Another witness');
 await t.locator('#vac-wbox').scrollIntoViewIfNeeded();await t.screenshot({path:'h752-witness.png'});
 await t.fill('#vac-where','Test Road, Exmouth');await t.fill('#vac-what','Test: they reversed into the van');
 const jpg=await t.evaluate(async()=>{const c=document.createElement('canvas');c.width=200;c.height=150;c.getContext('2d').fillRect(10,10,50,50);return Array.from(new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/jpeg',0.8))).arrayBuffer()))});
 await t.setInputFiles('#vac-p-plate',{name:'IMG_1.jpg',mimeType:'image/jpeg',buffer:Buffer.from(jpg)});await t.waitForTimeout(300);
 ok(/1 photo/.test(await t.innerText('#vac-n-plate')),'a photo added under "Their number plate"');
 await t.click('#vac-addx');await t.waitForTimeout(200);
 ok(await t.isVisible('#vac-xl-1'),'➕ Another photo adds a box asking what it is of (James: "allow them to do extra photos if needed")');
 await t.fill('#vac-xl-1','Test dashcam');
 await t.setInputFiles('#vac-xp-1',{name:'IMG_2.jpg',mimeType:'image/jpeg',buffer:Buffer.from(jpg)});await t.waitForTimeout(300);
 await t.click('#f-save');await t.waitForTimeout(2500);
 const vr=await t.evaluate(()=>Object.entries(window.__st).filter(([k])=>/^sheets\/emp1\/signoffs\/inc-/.test(k)).map(([,v])=>v)[0]);
 ok(vr&&vr.vac.weather==='dry'&&vr.type==='incident'&&vr.kind==='vehicle'&&vr.vac.them.reg==='XY99 ZZZ'&&vr.vac.van.reg==='TE57 VAN'&&(vr.photos||[]).length===2&&vr.photoLabels[0]==='Their number plate'&&vr.photoLabels[1]==='Test dashcam','sent to James as an accident report, with their details, our van and the labelled photo');
 ok(vr.vac.theirDashcam==='yes'&&vr.vac.wits.length===2&&vr.vac.wits[0].phone==='07700 900555'&&/Test Witness, 07700 900555, saw: Test: saw them reverse; Test Second/.test(vr.witnesses),'their dash cam and both witnesses are on the report');
 /* more photos after it's sent */
 await t.evaluate(()=>{const [k,v]=Object.entries(window.__st).find(([k])=>k.startsWith('sheets/emp1/signoffs/inc-'));window.__vi(Object.assign({who:'emp1',id:k.split('/').pop()},v),false)});await t.waitForTimeout(500);
 await t.fill('#iv-mlab','Test next day');
 await t.setInputFiles('#iv-more',{name:'IMG_3.jpg',mimeType:'image/jpeg',buffer:Buffer.from(jpg)});await t.waitForTimeout(2000);
 const vr2=await t.evaluate(()=>Object.entries(window.__st).filter(([k])=>/^sheets\/emp1\/signoffs\/inc-/.test(k)).map(([,v])=>v)[0]);
 ok(vr2.photos.length===3&&vr2.photoLabels[2]==='Test next day','📷 Add more photos on a report already sent');
 await t.evaluate(()=>{const c=document.querySelector('#viewer .viewer-close,#viewer [aria-label=Close]');if(c)c.click()});await t.waitForTimeout(300);
 rec=await t.evaluate(()=>(window.__st['sheets/emp1']||{}).sos);
 ok(rec.acts.some(x=>x.k==='vac'),'…and his SOS alert says he started a van accident report');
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
 ok(await o.isVisible('.sos-box .sos-biz')&&!/Your details/.test(await o.innerText('.sos-box')),'His SOS shows the business details, not his own (James: "in sos it should have the business details not my details")');
 await o.click('.sos-uedit');await o.waitForTimeout(300);await o.fill('#sos-u-water','01234 000999');await o.fill('#sos-u-wn','Test Water');await o.click('.sos-u-ok');await o.waitForTimeout(600);
 ok(await o.isVisible('.sos-box a[href="tel:01234000999"]')&&/Test Water/.test(await o.innerText('.sos-box'))&&(await o.evaluate(()=>(window.__st['settings/app'].emgNums||{}).water))==='01234 000999','James can change the leak numbers (✏️), for everyone');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h752: '+bad+' FAILED':'h752: all passed');
 await b.close();process.exit(bad?1:0)})();
