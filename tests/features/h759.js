// New enquiry, the rest (made-up client): the address in parts (number or name, street, second line, town, county) –
// joined into the one line the app uses, and an old one-line address split when it's opened; the same in ⚡ Quick
// enquiry. 📋 Site checklist (saves the enquiry first): answers, a note, the asbestos warning for an older house.
// 🏠 Room by room: 📎 Attach a notebook page and a worktop design to the kitchen; 🧮 For estimating shows the work,
// sizes, areas, what's attached, the totals and the site answers; the PDF has the attached page and the checklist.
// ✉️ Thank you & card: the message, the card picture, 📤 Send shares the card and a contact file (.vcf), noted on the
// client (James, Dec 2026).
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('upload:async(b)=>(window.__last=b,{id:"up"+(c++),','upload:async(b)=>(window.__last=b,window.__blobs["up"+c]=b,{id:"up"+(c++),');
const extra='store["todos/cold1"]={kind:"client",name:"Test Oldaddress",phone:"07700900999",address:"Rose Cottage, Church Lane, Littleham, Exmouth, Devon",postcode:"EX8 2QQ",stage:"enquiry",notes:[],created:1};';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;').replace('function render() {','window.render=render;window.__T=()=>({viewClient,openClientForm});function render() {');
const JSPDF=fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8');
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().includes('jspdf')?r.fulfill({status:200,contentType:'application/javascript',body:JSPDF}):r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const S=window.__S;const co=Object.assign({},(S.settings||{}).company||{},{mobile:'07700 900001',phone:'01395 000000',email:'office@example.com',website:'www.example.com',address:'1 Test Yard, Exmouth',postcode:'EX8 1AA'});await S.db.doc('settings/app').update({company:co});});await p.waitForTimeout(500);
 const st=()=>p.evaluate(()=>window.__st);
 const cli=async n=>{const e=Object.entries(await st()).find(([k,v])=>v&&v.kind==='client'&&v.name===n);return e?Object.assign({id:e[0].split('/')[1]},e[1]):null};
 /* an old one-line address, split */
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__T().openClientForm(window.__S.clients.find(c=>c.name==='Test Oldaddress'))});await p.waitForTimeout(600);
 const parts=await p.evaluate(()=>['no','street','line2','town','county'].map(k=>document.getElementById('cf-a'+k).value));
 ok(parts.join('|')==='Rose Cottage|Church Lane|Littleham|Exmouth|Devon','an address saved on one line opens in its parts ('+parts.join(' / ')+')');
 await p.click('#f-cancel');await p.waitForTimeout(300);
 /* New enquiry */
 await p.evaluate(()=>{window.__S.otab='clients';window.__S.f.clv='book';window.render()});await p.waitForTimeout(500);
 if(!(await p.isVisible('#cl-enq'))){await p.click('.cl-tab[data-v=book]').catch(()=>{});await p.waitForTimeout(400);}
 await p.click('#cl-enq');await p.waitForTimeout(400);await p.click('#ne-new');await p.waitForTimeout(600);
 await p.fill('#cf-main .cfm-f','Robin');await p.fill('#cf-main .cfm-l','Cardtest');await p.fill('#cf-phone','07700 900458');await p.fill('#cf-email','robin@example.com');
 await p.selectOption('#cf-work',{index:1}).catch(()=>{});
 await p.fill('#cf-ano','12');await p.fill('#cf-astreet','Test Street');await p.fill('#cf-atown','Exmouth');await p.fill('#cf-acounty','Devon');await p.fill('#cf-pc','ex8 1zz');
 await p.locator('#cf-ano').scrollIntoViewIfNeeded();await p.screenshot({path:'h759-address.png'});
 await p.locator('#cf-schk').scrollIntoViewIfNeeded();await p.click('#cf-schk');await p.waitForTimeout(2500);
 let cl=await cli('Robin Cardtest');
 ok(cl&&cl.address==='12 Test Street, Exmouth, Devon'&&cl.postcode==='EX8 1ZZ'&&cl.addr&&cl.addr.town==='Exmouth'&&cl.addr.no==='12','saved: the parts, and the one line "12 Test Street, Exmouth, Devon" ('+(cl&&cl.address)+')');
 /* site checklist */
 ok(await p.isVisible('.schk-grp'),'📋 Site checklist saves the enquiry and opens');
 await p.click('.schk-it[data-k=park] button[data-v="Yes"]');
 await p.click('.schk-it[data-k=skip] button[data-v="On the road (permit)"]');
 ok(!(await p.$('.schk-it[data-k=stop]'))&&await p.isVisible('#pr-stopcock'),'the checklist has the property services box (stop cock there, not twice)');
 await p.fill('#pr-stopcock','Test: under the kitchen sink');
 ok(!(await p.isVisible('.schk-asb')),'no asbestos warning yet');
 await p.click('.schk-it[data-k=age] button[data-v="Before 1950"]');
 ok(await p.isVisible('.schk-asb'),'built before 1950: the asbestos warning shows');
 await p.locator('.schk-it[data-k=age]').scrollIntoViewIfNeeded();await p.screenshot({path:'h759-checklist.png'});
 await p.click('#f-save');await p.waitForTimeout(800);
 cl=await cli('Robin Cardtest');
 ok(cl.siteCheck&&cl.siteCheck.park.v==='Yes'&&cl.siteCheck.skip.v==='On the road (permit)'&&/kitchen sink/.test((cl.prop||{}).stopcock)&&cl.siteCheck.age.v==='Before 1950','the answers are saved');
 /* things to attach: a notebook page and a worktop design */
 await p.evaluate(async id=>{const c=document.createElement('canvas');c.width=300;c.height=400;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,300,400);g.fillStyle='#000';g.font='30px sans-serif';g.fillText('Test page',40,80);
  window.__blobs.pg1=await new Promise(r=>c.toBlob(r,'image/png'));
  const S=window.__S;const cl=S.clients.find(x=>x.id===id);await S.db.doc('todos/'+id).update({media:(cl.media||[]).concat([{id:'pg1',kind:'page',note:'Test kitchen sketch',at:Date.now()}])});
  await S.db.doc('todos/wt-test').set({kind:'worktop',clientId:id,name:'Test worktops',updated:Date.now(),runs:[]});},cl.id);
 await p.waitForTimeout(800);
 ok(await p.isVisible("#cf-schk"),"saving the checklist goes back into the enquiry");await p.evaluate(()=>{const s=document.getElementById('sheet');if(s&&!s.hidden)document.getElementById('f-cancel').click()});await p.waitForTimeout(400);
 await p.evaluate(id=>window.__T().viewClient(window.__S.clients.find(c=>c.id===id)),cl.id);await p.waitForTimeout(700);
 ok(/Site checklist · 3\/15/.test(await p.innerText('#cv-schk')),'the client page shows 📋 Site checklist · 3/15 ('+await p.innerText('#cv-schk')+')');
 await p.click('#cv-rms');await p.waitForTimeout(500);
 ok(await p.isVisible('.rms-q[data-n="Whole house"]'),'Whole house can be added too');
 await p.click('.rms-q[data-n="Kitchen"]');await p.waitForTimeout(300);
 const k=p.locator('.rms-room').first();
 await k.locator('.rms-todo').fill('Test: new kitchen');await k.locator('.rms-l').fill('3');await k.locator('.rms-w').fill('4');await k.locator('.rms-h').fill('2.5');
 await k.locator('.rms-attb').click();await p.waitForTimeout(600);
 ok(await p.locator('.rms-ai').count()===2,'📎 Attach lists their notebook page and worktop design');
 await p.click('.rms-ai >> nth=0');await p.click('.rms-ai >> nth=1');await p.screenshot({path:'h759-attach.png'});
 await p.click('.rms-ok');await p.waitForTimeout(300);
 ok(await k.locator('.rms-att').count()===2&&/Test worktops/.test(await k.locator('.rms-atts').innerText()),'both show on the kitchen');
 /* for estimating */
 await p.click('#rms-est');await p.waitForTimeout(400);
 const et=await p.innerText('.rms-estb');
 ok(/Test: new kitchen/.test(et)&&/3 × 4 × 2\.5 m/.test(et)&&/12\.0 m²/.test(et)&&/35\.0 m²/.test(et)&&/14\.0 m/.test(et),'🧮 For estimating: the work, sizes, floor 12, walls 35, skirting 14');
 ok(/Test worktops/.test(et)&&/Test kitchen sketch/.test(et)&&/Room for a skip/.test(et)&&/asbestos/i.test(et),'…what\'s attached, and the site answers that change the price');
 await p.screenshot({path:'h759-estimating.png'});
 await p.click('#rms-eok');await p.waitForTimeout(200);
 await p.click('#rms-pdf');await p.waitForTimeout(3000);
 const pdf=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];return r?Array.from(new Uint8Array(await r.data.arrayBuffer())):null});
 if(pdf)fs.writeFileSync('h759-rooms.pdf',Buffer.from(pdf));
 const pb=pdf?Buffer.from(pdf).toString('latin1'):'';
 ok(/Attached/.test(pb)&&/Site checklist/.test(pb)&&/Property services/.test(pb)&&/kitchen sink/.test(pb)&&(pb.match(/\/Subtype \/Image/g)||[]).length>=1,'the PDF has what\'s attached (the page as a picture) and the site checklist');
 await p.click('#f-save');await p.waitForTimeout(800);
 cl=await cli('Robin Cardtest');
 ok(cl.rooms[0].att.length===2&&cl.rooms[0].att.some(a=>a.t==='wtd'),'saved on the room');
 /* thank you & card */
 await p.evaluate(id=>window.__T().viewClient(window.__S.clients.find(c=>c.id===id)),cl.id);await p.waitForTimeout(700);
 await p.click('#cv-card');await p.waitForTimeout(1500);
 ok(/Thank you for getting in touch with JEB Building Services/.test(await p.inputValue('#crd-msg')),'the thank-you message is written for you');
 ok(await p.evaluate(()=>{const i=document.getElementById('crd-img');return i&&i.naturalWidth===1050}),'the card picture is made from the company details');
 await p.screenshot({path:'h759-card.png'});
 await p.click('.crd-seg button[data-k=card]');
 ok(/Here are my details/.test(await p.inputValue('#crd-msg')),'📇 Just my card changes the message');
 await p.evaluate(()=>{navigator.canShare=()=>true;navigator.share=async d=>{window.__shared={title:d.title,text:d.text,files:await Promise.all(d.files.map(async f=>({name:f.name,type:f.type,text:/vcard/.test(f.type)?await f.text():''})))}}});
 await p.click('#crd-share');await p.waitForTimeout(1500);
 const sh=await p.evaluate(()=>window.__shared);
 ok(sh&&sh.files.length===2&&/card\.png$/.test(sh.files[0].name)&&/\.vcf$/.test(sh.files[1].name),'📤 Send shares the card and a contact file ('+(sh?sh.files.map(f=>f.name).join(', '):'')+')');
 ok(sh&&/FN:James Bray/.test(sh.files[1].text)&&/TEL;TYPE=CELL:07700 900001/.test(sh.files[1].text)&&/ORG:JEB Building Services/.test(sh.files[1].text),'the contact file has the name, mobile and company');
 cl=await cli('Robin Cardtest');
 ok(cl.cardSentAt&&cl.notes.some(n=>/Sent my card/.test(n.text)),'noted on the client');
 await p.click('#crd-close');await p.waitForTimeout(200);
 /* quick enquiry */
 await p.evaluate(()=>{const v=document.getElementById('viewer');if(v&&!v.hidden)document.getElementById('viewer-close').click()});await p.waitForTimeout(300);
 await p.evaluate(()=>{window.__S.otab='clients';window.render()});await p.waitForTimeout(400);
 await p.click('#cl-quick');await p.waitForTimeout(500);
 ok(await p.isVisible('#qe-ano')&&await p.isVisible('#qe-atown'),'⚡ Quick enquiry has the address in parts too');
 await p.fill('#qe-name','Test Quickaddr');await p.fill('#qe-ano','Rose Cottage');await p.fill('#qe-astreet','Church Lane');await p.fill('#qe-atown','Topsham');
 await p.click('#f-save');await p.waitForTimeout(1200);
 const q=await cli('Test Quickaddr');
 ok(q&&q.address==='Rose Cottage, Church Lane, Topsham'&&q.addr.street==='Church Lane','a house name gets its own part of the line ('+(q&&q.address)+')');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h759: '+bad+' FAILED':'h759: all passed');
 await b.close();process.exit(bad?1:0)})();
