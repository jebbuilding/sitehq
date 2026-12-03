// New enquiry, the camera and room by room (made-up client; Chromium's pretend camera): in 📝 New enquiry, 📷 Take photo
// opens the app's own camera on the back camera (facingMode environment) – three photos in a row, ✕ drops one, ✓ Done
// puts the two into the enquiry's photos. 🏠 Room by room saves the enquiry and opens the rooms: + Kitchen, + Bedroom
// twice (Bedroom 2), sizes work out the areas, photos from the camera are saved on the room straight away, Save keeps
// it all on the client; the client's page shows 🏠 Room by room · 3; 📄 Make the PDF. Where the camera can't open, the
// phone's own camera is offered (James, Dec 2026: "when i open the tab to take photo it opens the camera on me instead
// of the main camera. Also be able to take more than one photo at a time … for each room with the room name what needs
// doing, add photos and room sizes").
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('upload:async(b)=>(window.__last=b,{id:"up"+(c++),','upload:async(b)=>(window.__last=b,window.__blobs["up"+c]=b,{id:"up"+(c++),');
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;').replace('function render() {','window.render=render;window.__T=()=>({viewClient});function render() {');
const JSPDF=fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8');
(async()=>{const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}
  /* note what the camera is asked for */
  const g=navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  if(g)navigator.mediaDevices.getUserMedia=(c)=>{(window.__camAsk=window.__camAsk||[]).push(JSON.stringify(c));return g(c)};});
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().includes('jspdf')?r.fulfill({status:200,contentType:'application/javascript',body:JSPDF}):r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='clients';window.__S.f.clv='book';window.render()});await p.waitForTimeout(500);
 if(!(await p.isVisible('#cl-enq'))){await p.click('.cl-tab[data-v=book]').catch(()=>{});await p.waitForTimeout(400);}
 await p.click('#cl-enq');await p.waitForTimeout(400);
 await p.click('#ne-new');await p.waitForTimeout(600);
 await p.fill('#cf-main .cfm-f','Robin');await p.fill('#cf-main .cfm-l','Roomtest');await p.fill('#cf-phone','07700 900457');
 /* the camera */
 const camb=p.locator('#sheet .cfmedia .camb');await camb.scrollIntoViewIfNeeded();await camb.click();await p.waitForTimeout(1500);
 ok(await p.isVisible('.qcam .qcam-v'),'📷 Take photo opens the app\'s own camera');
 const ask=await p.evaluate(()=>window.__camAsk||[]);
 ok(ask.length&&/"facingMode":\{"ideal":"environment"\}/.test(ask[0]),'it asks for the back camera ('+ask[0]+')');
 await p.waitForFunction(()=>{const v=document.querySelector('.qcam-v');return v&&v.videoWidth>0},null,{timeout:8000});
 for(let i=0;i<3;i++){await p.click('.qcam-shot');await p.waitForTimeout(400);}
 ok(await p.locator('.qcam .qcam-th').count()===3&&/3 photos/.test(await p.innerText('.qcam-n')),'three photos in a row, a small picture of each');
 await p.screenshot({path:'h758-camera.png'});
 await p.click('.qcam .qcam-th[data-i="1"]');await p.waitForTimeout(200);
 ok(await p.locator('.qcam .qcam-th').count()===2,'✕ drops one');
 await p.click('.qcam-done');await p.waitForTimeout(500);
 ok(!(await p.$('.qcam'))&&await p.evaluate(()=>document.getElementById('cf-ph').files.length)===2,'✓ Done puts both into the enquiry\'s photos');
 /* room by room */
 await p.locator('#cf-rms').scrollIntoViewIfNeeded();
 ok(await p.isVisible('#cf-rms'),'🏠 Room by room is under What they want done');
 await p.click('#cf-rms');await p.waitForTimeout(2500);
 ok(await p.isVisible('.rms-quick'),'it saves the enquiry and opens the rooms');
 const cl0=Object.entries(await p.evaluate(()=>window.__st)).find(([k,v])=>v&&v.kind==='client'&&v.name==='Robin Roomtest');
 ok(cl0&&(cl0[1].media||[]).length===2,'the enquiry was saved with the 2 photos');
 await p.click('.rms-q[data-n="Kitchen"]');await p.waitForTimeout(300);
 await p.click('.rms-q[data-n="Bedroom"]');await p.waitForTimeout(300);
 await p.click('.rms-q[data-n="Bedroom"]');await p.waitForTimeout(300);
 const names=await p.$$eval('.rms-room .rms-name',a=>a.map(x=>x.value));
 ok(names.join('|')==='Kitchen|Bedroom|Bedroom 2','Kitchen, Bedroom, and a second bedroom is Bedroom 2 ('+names.join(', ')+')');
 const k=p.locator('.rms-room').first();
 await k.locator('.rms-todo').fill('Test: new units and worktops, replaster the back wall');
 await k.locator('.rms-l').fill('3.6');await k.locator('.rms-w').fill('4.2');
 let calc=await k.locator('.rms-calc').innerText();
 ok(/Floor and ceiling 15\.1 m² each/.test(calc)&&/Round the edge 15\.6 m/.test(calc)&&/Add the height/.test(calc),'length and width give the floor and the length round the edge ('+calc+')');
 await k.locator('.rms-h').fill('2.4');
 calc=await k.locator('.rms-calc').innerText();
 ok(/Walls 37\.4 m²/.test(calc),'the height gives the walls ('+calc+')');
 ok(/3 rooms · floor 15\.1 m² · walls 37\.4 m²/.test(await p.innerText('#rms-tot')),'the totals at the top');
 await k.locator('.rms-cam').click();await p.waitForTimeout(1200);
 await p.waitForFunction(()=>{const v=document.querySelector('.qcam-v');return v&&v.videoWidth>0},null,{timeout:8000});
 await p.click('.qcam-shot');await p.waitForTimeout(400);await p.click('.qcam-shot');await p.waitForTimeout(400);
 await p.click('.qcam-done');await p.waitForTimeout(2500);
 ok(await k.locator('.rms-ph').count()===2,'two photos from the camera on the kitchen');
 let cl=Object.values(await p.evaluate(()=>window.__st)).find(v=>v&&v.kind==='client'&&v.name==='Robin Roomtest');
 ok(cl&&cl.rooms&&cl.rooms[0].photos.length===2&&cl.rooms[0].l==='3.6','the photos are saved on the room straight away, with the sizes');
 await k.scrollIntoViewIfNeeded();await p.screenshot({path:'h758-rooms.png'});
 await p.click('#rms-pdf');await p.waitForTimeout(3000);
 const dl=await p.evaluate(()=>(window.__dl||[]).map(r=>r.filename));
 ok(dl.some(f=>/^Room by room Robin Roomtest\.pdf$/.test(f)),'📄 Make the PDF ('+dl.join(', ')+')');
 const pdf=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];if(!r)return '';const bf=new Uint8Array(await r.data.arrayBuffer());window.__pdfB=Array.from(bf);return bf.length});
 if(pdf){const bytes=await p.evaluate(()=>window.__pdfB);fs.writeFileSync('h758-rooms.pdf',Buffer.from(bytes));}
 const pb=fs.existsSync('h758-rooms.pdf')?fs.readFileSync('h758-rooms.pdf','latin1'):'';ok((pb.match(/\/Subtype \/Image/g)||[]).length===2,'the PDF has the kitchen\'s two photos');
 ok(await p.locator('.rms-room .camrow').count()===0,'one Take photos and one Choose photos on each room');
 await p.click('#f-save');await p.waitForTimeout(1000);
 cl=Object.values(await p.evaluate(()=>window.__st)).find(v=>v&&v.kind==='client'&&v.name==='Robin Roomtest');
 ok(cl.rooms.length===3&&/new units/.test(cl.rooms[0].todo)&&cl.rooms[0].h==='2.4'&&cl.rooms[2].name==='Bedroom 2','Save keeps all three rooms on the client');
 /* the client's page */
 await p.evaluate(()=>window.__T().viewClient(window.__S.clients.find(c=>c.name==='Robin Roomtest')));await p.waitForTimeout(700);
 ok(/Room by room · 3/.test(await p.innerText('#cv-rms')),'the client page shows 🏠 Room by room · 3');
 await p.evaluate(()=>document.getElementById('viewer-close').click());await p.waitForTimeout(300);
 /* where the camera can't open */
 await p.evaluate(()=>{navigator.mediaDevices.getUserMedia=()=>Promise.reject(new Error('NotAllowed'))});
 await p.evaluate(()=>window.render());await p.waitForTimeout(300);
 await p.click('#cl-enq').catch(()=>{});await p.waitForTimeout(400);
 if(await p.isVisible('#ne-new')){await p.click('#ne-new');await p.waitForTimeout(600);
  const cb=p.locator('#sheet .cfmedia .camb');await cb.scrollIntoViewIfNeeded();await cb.click();await p.waitForTimeout(800);
  ok(await p.isVisible('.qcam-msg')&&await p.isVisible('.qcam-alt input[capture]'.replace(' input[capture]','')),'where the camera can\'t open, it offers the phone\'s own camera and photos');
  await p.click('.qcam-x');await p.waitForTimeout(200);ok(!(await p.$('.qcam')),'✕ Cancel closes it');}
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h758: '+bad+' FAILED':'h758: all passed');
 await b.close();process.exit(bad?1:0)})();
