// New enquiry ideas (James, Dec 2026, made-up clients): 1 the "already in your address book" warning (phone, name), Someone
// different, Use their record; 2 🔥 Hot / 🌤 Warm / ❄️ Cold sets the follow-up date and shows in the address book; 4 📲 Ask
// before the visit writes the message and opens WhatsApp; 6 📏 sizes on a room photo; 7 ✏️ Draw this room starts as a
// floor plan of the room to scale when its length and width are in.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('upload:async(b)=>(window.__last=b,{id:"up"+(c++),','upload:async(b)=>(window.__last=b,window.__blobs["up"+c]=b,{id:"up"+(c++),');
const extra='store["todos/known1"]={kind:"client",name:"Sue Testknown",phone:"07700 900987",email:"sue.testknown@example.com",address:"7 Test Road, Exmouth",postcode:"EX8 3TT",stage:"done",work:"Bathroom",notes:[],created:1700000000000};';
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

 /* 1. already known */
 await p.evaluate(()=>{window.__S.otab='clients';window.__S.f.clv='book';window.render()});await p.waitForTimeout(500);
 if(!(await p.isVisible('#cl-enq'))){await p.click('.cl-tab[data-v=book]').catch(()=>{});await p.waitForTimeout(400);}
 await p.click('#cl-enq');await p.waitForTimeout(400);await p.click('#ne-new');await p.waitForTimeout(600);
 ok(await p.$('#ckw')&&!(await p.isVisible('#ckw')),'New enquiry: no warning to start with');
 await p.fill('#cf-phone','07700900987');await p.waitForTimeout(700);
 const kw=await p.innerText('#ckw').catch(()=>'');
 ok(/Already in your address book: Sue Testknown/.test(kw)&&/same phone/.test(kw)&&/Bathroom/.test(kw),'typing a known phone number: Already in your address book: Sue Testknown (same phone, last job Bathroom)');
 await p.locator('#ckw').scrollIntoViewIfNeeded();await p.screenshot({path:'h764-known.png'});
 await p.click('.ckw-no');await p.waitForTimeout(200);
 ok(!(await p.isVisible('#ckw')),'➕ Add separately anyway hides it');
 await p.fill('#cf-email','sue.testknown@example.com');await p.waitForTimeout(700);
 ok(!(await p.isVisible('#ckw')),'…and it stays hidden for her');
 await p.click('#f-cancel');await p.waitForTimeout(300);
 await p.click('#cl-enq');await p.waitForTimeout(400);await p.click('#ne-new');await p.waitForTimeout(600);
 await p.fill('#cf-main .cfm-f','Sue');await p.fill('#cf-main .cfm-l','Testknown');await p.waitForTimeout(700);
 ok(/same name/.test(await p.innerText('#ckw').catch(()=>'')),'the same name is spotted too');
 await p.click('.ckw-use');await p.waitForTimeout(500);await p.click('#njf-rec');await p.waitForTimeout(700);
 ok(await p.inputValue('#cf-phone')==='07700 900987','👤 Use their record opens the enquiry on her record');
 await p.click('#f-cancel');await p.waitForTimeout(300);
 /* 2. hot / warm / cold */
 await p.click('#cl-enq');await p.waitForTimeout(400);await p.click('#ne-new');await p.waitForTimeout(600);
 await p.fill('#cf-main .cfm-f','Robin');await p.fill('#cf-main .cfm-l','Heattest');await p.fill('#cf-phone','07700 900764');
 await p.locator('.eht').scrollIntoViewIfNeeded();await p.click('.eht-hot');
 const d2=await p.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+2);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
 ok(await p.inputValue('#cf-follow')===d2,'🔥 Hot sets Follow up on to 2 days\'s time');
 await p.click('.eht-cold');
 ok((await p.inputValue('#cf-follow'))>d2&&await p.getAttribute('.eht-hot','aria-pressed')==='false','❄️ Cold moves it to a month');
 await p.click('.eht-hot');await p.screenshot({path:'h764-heat.png'});
 await p.click('#f-save');await p.waitForTimeout(1500);
 const cl=await p.evaluate(()=>{const e=Object.entries(window.__st).find(([k,v])=>v&&v.name==='Robin Heattest');return Object.assign({id:e[0].split('/')[1]},e[1])});
 ok(cl.heat==='hot'&&cl.follow===d2,'saved as hot, follow up in 2 days');
 await p.evaluate(()=>{const v=document.getElementById('viewer');if(v&&!v.hidden)document.getElementById('viewer-close').click()});await p.waitForTimeout(300);
 await p.evaluate(()=>{window.__S.otab='clients';window.__S.f.clv='';window.__S.f.clf='see';window.render()});await p.waitForTimeout(500);
 ok(/🔥 Hot/.test(await p.innerText('#main')),'the address book shows 🔥 Hot next to them');
 /* 4. ask before the visit */
 await p.evaluate(id=>window.__T().viewClient(window.__S.clients.find(c=>c.id===id)),cl.id);await p.waitForTimeout(700);
 await p.click('#cv-pvq');await p.waitForTimeout(400);
 const m=await p.inputValue('#pvq-msg');
 ok(/^Hi Robin,/.test(m)&&/photos of the area/.test(m)&&/budget/.test(m)&&/parking, pets/.test(m),'📲 Ask before the visit writes the message (photos, what, budget, when, parking/pets)');
 await p.screenshot({path:'h764-ask.png'});
 await p.evaluate(()=>{window.__went=[];const o=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){window.__went.push(this.href)}});
 await p.click('.pvq-go button[data-h=WhatsApp]');await p.waitForTimeout(600);
 const went=await p.evaluate(()=>window.__went);
 ok(went.length===1&&/^https:\/\/wa\.me\/447700900764\?text=Hi%20Robin/.test(went[0]),'🟢 WhatsApp opens with their number and the message');
 const cl2=await p.evaluate(id=>window.__st['todos/'+id],cl.id);
 ok(cl2.preAskAt&&cl2.notes.some(n=>/Asked for photos/.test(n.text)),'noted on the client');
 await p.click('.pvq-x');await p.waitForTimeout(200);
 /* 6 and 7: Room by room – sizes on a photo, a quick floor plan */
 await p.evaluate(async id=>{const c=document.createElement('canvas');c.width=400;c.height=300;const g=c.getContext('2d');g.fillStyle='#bbb';g.fillRect(0,0,400,300);window.__blobs.ph1=await new Promise(r=>c.toBlob(r,'image/jpeg'));
  await window.__S.db.doc('todos/'+id).update({rooms:[{id:'r1',name:'Kitchen',todo:'',l:'3.6',w:'4.2',h:'2.4',photos:['ph1']}]});},cl.id);await p.waitForTimeout(600);
 await p.evaluate(id=>window.__T().viewClient(window.__S.clients.find(c=>c.id===id)),cl.id);await p.waitForTimeout(700);
 await p.click('#cv-rms');await p.waitForTimeout(600);
 await p.click('.rms-phm');await p.waitForTimeout(1500);
 ok(await p.getAttribute('.mk-t[data-t=dim]','aria-pressed')==='true','📏 on a room photo opens the mark-up on ↔ Measure');
 await p.evaluate(()=>{window.prompt=()=>'2.4 m'});
 const bx=await p.locator('#mk-cv').boundingBox();
 await p.mouse.move(bx.x+60,bx.y+bx.height/2);await p.mouse.down();for(let i=1;i<=8;i++)await p.mouse.move(bx.x+60+i*25,bx.y+bx.height/2);await p.mouse.up();await p.waitForTimeout(600);
 const dlg=await p.$('.dimask input');if(dlg){await dlg.fill('2.4 m');await p.keyboard.press('Enter');await p.waitForTimeout(400);}
 await p.screenshot({path:'h764-measure.png'});
 await p.click('#mk-done');await p.waitForTimeout(1500);
 const ph=await p.evaluate(id=>window.__st['todos/'+id].rooms[0].photos,cl.id);
 ok(ph.length===1&&ph[0]!=='ph1','the photo with its size takes the place of the plain one');
 await p.click('.rms-drawb');await p.waitForTimeout(2000);
 await p.screenshot({path:'h764-plan.png'});
 ok(await p.isVisible('.np'),'✏️ Draw this room with sizes in opens the drawing pad');
 await p.click('.np .np-save');await p.waitForTimeout(2500);
 ok(!(await p.isVisible('.np'))&&await p.locator('.rms-att').count()===1,'the quick floor plan saves straight away (it is not empty) and is attached to the kitchen');
 /* SOS on James's side: Tell the office says what his trades see */
 await p.evaluate(()=>{const n=document.querySelector('.np');if(n)n.remove();document.querySelectorAll('.dimask').forEach(d=>d.remove());const s=document.getElementById('sheet');if(s&&!s.hidden)document.getElementById('f-cancel').click()});await p.waitForTimeout(300);
 await p.evaluate(()=>{document.getElementById('sosbtn').hidden=false;document.getElementById('sosbtn').click()});await p.waitForTimeout(800);
 ok(/Tell the office/.test(await p.innerText('.sos-box'))&&/Your trades see 📞 Ring/.test(await p.innerText('.sos-box')),'SOS › Tell the office on James\'s phone says what his trades see there');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h764: '+bad+' FAILED':'h764: all passed');
 await b.close();process.exit(bad?1:0)})();
