// 🗒️ Job notes (made-up client): New enquiry has 🗒️ Job notes (saves the enquiry first) – a big notepad that saves as
// you type, headings start a section; the client page shows how many words. 🏠 Room by room: ✏️ Draw this room opens
// the drawing pad, the drawing is attached to the room and kept in ✏️ Drawings; 🧮 For estimating and the Room by room
// PDF have the job notes and the drawing (James, Dec 2026).
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('upload:async(b)=>(window.__last=b,{id:"up"+(c++),','upload:async(b)=>(window.__last=b,window.__blobs["up"+c]=b,{id:"up"+(c++),');
const extra='';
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
 /* New enquiry: 🗒️ Job notes saves the enquiry and opens the notepad */
 await p.evaluate(()=>{window.__S.otab='clients';window.__S.f.clv='book';window.render()});await p.waitForTimeout(500);
 if(!(await p.isVisible('#cl-enq'))){await p.click('.cl-tab[data-v=book]').catch(()=>{});await p.waitForTimeout(400);}
 await p.click('#cl-enq');await p.waitForTimeout(400);await p.click('#ne-new');await p.waitForTimeout(600);
 await p.fill('#cf-main .cfm-f','Robin');await p.fill('#cf-main .cfm-l','Notestest');await p.fill('#cf-phone','07700 900762');
 await p.locator('#cf-jbn').scrollIntoViewIfNeeded();await p.click('#cf-jbn');await p.waitForTimeout(2500);
 let cl=await cli('Robin Notestest');
 ok(cl&&await p.isVisible('#jbn-text'),'🗒️ Job notes saves the enquiry and opens the notepad');
 await p.fill('#jbn-text','Test: wants the wall between kitchen and dining room out.');
 await p.click('.jbn-h >> text=Electrics');
 await p.keyboard.type('Test: old fuse board, needs a new one.');
 const tv=await p.inputValue('#jbn-text');
 ok(/dining room out\.\n\nElectrics:\nTest: old fuse board/.test(tv),'a heading starts a new section where you are typing');
 await p.waitForTimeout(2200);
 cl=await cli('Robin Notestest');
 ok(cl.jobNotes&&/Electrics:/.test(cl.jobNotes.text)&&/Saved/.test(await p.innerText('#jbn-st')),'it saves by itself as you type');
 await p.screenshot({path:'h762-notes.png'});
 await p.click('#jbn-done');await p.waitForTimeout(900);
 ok(await p.isVisible('#cf-jbn'),'Done goes back into the enquiry');await p.evaluate(()=>{const s=document.getElementById('sheet');if(s&&!s.hidden)document.getElementById('f-cancel').click()});await p.waitForTimeout(400);
 /* the client page */
 await p.evaluate(id=>window.__T().viewClient(window.__S.clients.find(c=>c.id===id)),cl.id);await p.waitForTimeout(700);
 ok(/Job notes · 1\d words/.test(await p.innerText('#cv-jbn')),'the client page shows 🗒️ Job notes with how many words ('+await p.innerText('#cv-jbn')+')');
 await p.click('#cv-jbn');await p.waitForTimeout(500);
 ok(/fuse board/.test(await p.inputValue('#jbn-text')),'…and opens them again');
 await p.click('#jbn-done');await p.waitForTimeout(800);
 /* 🏠 Room by room: ✏️ Draw this room */
 await p.click('#cv-rms');await p.waitForTimeout(500);
 await p.click('.rms-q[data-n="Kitchen"]');await p.waitForTimeout(300);
 const k=p.locator('.rms-room').first();
 await k.locator('.rms-todo').fill('Test: new kitchen');
 await k.locator('.rms-drawb').click();await p.waitForTimeout(1500);
 ok(await p.isVisible('.np .np-title')&&/Kitchen/.test(await p.inputValue('.np .np-title')),'✏️ Draw this room opens the drawing pad named after the room');
 await p.mouse.move(80,560);await p.mouse.down();for(let i=1;i<=10;i++)await p.mouse.move(80+i*20,560+i*8);await p.mouse.up();await p.waitForTimeout(300);await p.click('.np .np-save');await p.waitForTimeout(2500);
 ok(await k.locator('.rms-att').count()===1&&/Kitchen/.test(await k.locator('.rms-atts').innerText()),'the drawing is attached to the kitchen straight away');
 const sk=await p.evaluate(id=>Object.values(window.__st).filter(v=>v&&v.kind==='sketch'&&v.clientId===id).length,cl.id);
 ok(sk===1,'…and kept in ✏️ Drawings, marked as theirs');
 await k.locator('.rms-room .rms-btns, .rms-btns').first().scrollIntoViewIfNeeded().catch(()=>{});await p.screenshot({path:'h762-room.png'});
 await k.locator('.rms-attb').click();await p.waitForTimeout(600);
 ok(await p.locator('.rms-ai img').count()>=1,'📎 Attach lists their drawings with a picture');
 await p.click('.rms-ac');await p.waitForTimeout(200);
 await p.click('#rms-est');await p.waitForTimeout(400);
 const et=await p.innerText('.rms-estb');
 ok(/Job notes/.test(et)&&/fuse board/.test(et)&&/Drawing|Kitchen/.test(et),'🧮 For estimating has the job notes and the drawing');
 await p.click('#rms-eok');await p.waitForTimeout(200);
 await p.click('#rms-pdf');await p.waitForTimeout(3500);
 const pdf=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];return r?Array.from(new Uint8Array(await r.data.arrayBuffer())):null});
 if(pdf)fs.writeFileSync('h762-rooms.pdf',Buffer.from(pdf));
 const pb=pdf?Buffer.from(pdf).toString('latin1'):'';
 ok(/Job notes/.test(pb)&&/dining room out/.test(pb)&&/Electrics:/.test(pb)&&/Drawing: /.test(pb)&&(pb.match(/\/Subtype \/Image/g)||[]).length>=1,'the Room by room PDF has the job notes and the room drawing as a picture');
 await p.click('#f-save');await p.waitForTimeout(800);
 cl=await cli('Robin Notestest');
 ok(cl.rooms[0].att.length===1&&cl.rooms[0].att[0].t==='dw','the drawing is saved on the room');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h762: '+bad+' FAILED':'h762: all passed');
 await b.close();process.exit(bad?1:0)})();
