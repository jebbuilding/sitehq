// Worktop designer, more shapes (made-up kitchen) – James (Dec 2026): "sometimes worktops aren't at 90 degrees or start
// off set to the first one … and things like Belfast sinks", "different size pencil rounds", "allow me to add photos".
// A 135° inside corner (Run 1 goes through, so its front runs on to Run 2's wall: 3600; Run 2 starts on Run 1's front:
// 1751), the same corner as a mitre; Run 2 stepped forward 300 instead (not joined – both full length, its own ends);
// a Belfast sink as a notch in the front edge (with a warning when it leaves too little behind); the pencil round
// sizes; photos with notes; all on the PDF.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
src=src.replace('upload:async(b)=>(window.__last=b,','upload:async(b)=>{const id="up"+Math.random().toString(36).slice(2);window.__blobs[id]=b;return {id,url:"",sizeBytes:b.size,contentType:b.type}},_x:async(b)=>(window.__last=b,');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {')
 .replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;')
 .replace('async function getFileBlob(id) {','async function getFileBlob(id) {if(window.__blobs[id])return window.__blobs[id];');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 ok(page_src.includes('if(window.__blobs[id])return window.__blobs[id];')&&page_src.includes('const blobUrl=id=>window.__blobs'),'test patches applied');
 const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 const LIBS=[['jspdf.plugin.autotable','autotablepkg/package/dist/jspdf.plugin.autotable.min.js'],['jspdf.umd','jspdfpkg/package/dist/jspdf.umd.min.js']];
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});const l=LIBS.find(([k])=>u.includes(k));if(l)return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(l[1],'utf8')});return r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='draw';window.render()});await p.waitForTimeout(500);
 await p.click('#dw-wtd');await p.waitForTimeout(400);await p.click('#wtd-new');await p.waitForTimeout(400);
 const set=async(sel,v)=>{const e=p.locator(sel);await e.fill(String(v));await e.dispatchEvent('input');await e.dispatchEvent('change');await p.waitForTimeout(250);};
 const sizes=()=>p.evaluate(()=>[...document.querySelectorAll('#wtd .wtd-run-h .who')].map(e=>e.textContent));
 await set('#wtd-name','Test Cottage');
 await set('#wtd [data-r="0"][data-f=len]','3000');
 await p.click('#wtd-radd');await p.waitForTimeout(400);
 await set('#wtd [data-r="1"][data-f=len]','2000');
 let s=await sizes();
 ok(/3000 × 600/.test(s[0])&&/1400 × 600/.test(s[1]),'a square corner as before: 3000 and 1400 ('+s.join(' | ')+')');
 /* 135° */
 ok(await p.inputValue('#wtd [data-r="1"][data-f=ang]')==='90','the corner angle starts at 90°');
 await set('#wtd [data-r="1"][data-f=ang]','135');
 s=await sizes();
 ok(/3600 × 600/.test(s[0])&&/175[12] × 600/.test(s[1]),'a 135° corner: Run 1 runs on to the angled wall (3600), Run 2 starts on its front (1751) ('+s.join(' | ')+')');
 await p.selectOption('#wtd [data-r="1"][data-f=jt]','mitre');await p.waitForTimeout(400);
 s=await sizes();
 ok(/^cut size 3000 × 600/.test(s[0])&&/2000 × 600/.test(s[1])&&await p.locator('#wtd-plan polygon.wtd-pc').count()===2,'the 135° corner as a mitre: both full length along the wall ('+s.join(' | ')+')');
 await p.locator('#wtd-plan').screenshot({path:'h728-135.png'});
 /* offset */
 await p.selectOption('#wtd [data-r="1"][data-f=jt]','butt');await p.waitForTimeout(400);
 await set('#wtd [data-r="1"][data-f=ang]','90');
 await p.selectOption('#wtd [data-r="1"][data-f=join]','straight');await p.waitForTimeout(400);
 await set('#wtd [data-r="1"][data-f=offB]','300');await p.waitForTimeout(400);
 s=await sizes();
 ok(/3000 × 600/.test(s[0])&&/2000 × 600/.test(s[1])&&await p.locator('#wtd [data-r="1"][data-f=sEnd]').count()===1&&await p.locator('#wtd [data-r="0"][data-f=eEnd]').count()===1&&await p.locator('#wtd-plan .wtd-joint').count()===0,'Run 2 stepped forward 300 (a chimney breast): not joined, both full length, each end chosen ('+s.join(' | ')+')');
 const yy=await p.evaluate(()=>[...document.querySelectorAll('#wtd-plan polygon.wtd-pc')].map(e=>Math.min(...e.getAttribute('points').split(' ').map(q=>+q.split(',')[1]))));
 ok(Math.abs((yy[1]-yy[0])-300)<1,'…and drawn 300 forward of Run 1 ('+yy.map(Math.round).join(', ')+')');
 await p.locator('#wtd-plan').screenshot({path:'h728-step.png'});
 await set('#wtd [data-r="1"][data-f=offB]','0');
 await p.selectOption('#wtd [data-r="1"][data-f=join]','in');await p.waitForTimeout(400);
 /* Belfast sink */
 await p.click('#wtd .wtd-cadd[data-r="0"][data-t=belf]');await p.waitForTimeout(400);
 await set('#wtd [data-r="0"][data-c="0"][data-cf=at]','1200');
 await set('#wtd [data-r="0"][data-c="0"][data-cf=model]','Test Butler 600');
 const notch=await p.evaluate(()=>document.querySelectorAll('#wtd-plan polygon.wtd-pc')[0].getAttribute('points').split(' ').length);
 ok(notch>=8&&!(await p.locator('#wtd-warns .notice').count()),'a Belfast sink cuts a notch out of the front edge of Run 1 ('+notch+' points)');
 await set('#wtd [data-r="0"][data-c="0"][data-cf=d]','570');
 ok(/less than 60 mm of worktop behind it/.test(await p.innerText('#wtd-warns')),'cut back 570 of 600 deep: it warns there is too little left behind');
 await set('#wtd [data-r="0"][data-c="0"][data-cf=d]','440');
 await p.locator('#wtd-plan').screenshot({path:'h728-belfast.png'});
 /* pencil rounds */
 const opts=await p.evaluate(()=>[...document.querySelectorAll('#wtd [data-r="0"][data-f=front] option')].map(o=>o.value));
 ok(['2','3','5','10'].every(n=>opts.includes('Pencil round '+n+' mm'))&&await p.inputValue('#wtd [data-r="0"][data-f=front]')==='Pencil round 3 mm','pencil rounds 2, 3, 5 and 10 mm (3 mm to start)');
 await p.selectOption('#wtd [data-r="0"][data-f=front]','Pencil round 10 mm');await p.waitForTimeout(400);
 /* photos */
 const png=await p.evaluate(async()=>{const cv=document.createElement('canvas');cv.width=400;cv.height=300;const g=cv.getContext('2d');g.fillStyle='#8a6';g.fillRect(0,0,400,300);g.fillStyle='#fff';g.fillRect(60,60,200,120);return cv.toDataURL('image/png').split(',')[1]});
 await p.locator('#wtd .wtd-phin[multiple]').setInputFiles({name:'kitchen.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await p.waitForTimeout(1500);
 ok(await p.locator('#wtd .wtd-ph img').count()===1,'📷 a photo added to the design');
 await set('#wtd input[data-ph="0"]','Test wall behind the sink');
 await p.waitForTimeout(1200);
 const rec=await p.evaluate(()=>Object.entries(window.__st).filter(([k])=>/^todos\/wtd-/.test(k)).map(([,v])=>v)[0]);
 ok(rec&&rec.photos&&rec.photos.length===1&&rec.photos[0].cap==='Test wall behind the sink'&&rec.runs[0].cuts[0].t==='belf'&&rec.runs[0].front==='Pencil round 10 mm','saved: the photo and its note, the Belfast sink, the 10 mm pencil round');
 /* PDF */
 await p.evaluate(()=>document.getElementById('wtd-pdf').click());await p.waitForTimeout(3000);
 const pdf=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];if(!r)return null;const ab=await r.data.arrayBuffer();let s='';new Uint8Array(ab).forEach(c=>s+=String.fromCharCode(c));return btoa(s)});
 ok(!!pdf,'📄 PDF made');
 if(pdf){fs.writeFileSync('h728.pdf',Buffer.from(pdf,'base64'));const t=Buffer.from(pdf,'base64').toString('latin1');
  ok(/Belfast \/ butler sink/.test(t)&&/notch 560 wide x/.test(t)&&/BELFAST SINK/.test(t)&&/open at the front/.test(t),'the PDF lists the Belfast sink notch');
  ok(/Not chosen yet - please price the options/.test(t),'the material not chosen yet: the PDF asks them to price the options');
  ok(/Pencil round 10 mm/.test(t)&&/10 mm radius/.test(t),'…the 10 mm pencil round with its edge drawing');
  ok(/Photos/.test(t)&&/Test wall behind the sink/.test(t)&&/\/Subtype \/Image/.test(t),'…and the photo with its note');}
 const dxf=await p.evaluate(async()=>{document.getElementById('wtd-dxf').click();await new Promise(r=>setTimeout(r,500));return await (window.__dl||[]).slice(-1)[0].data.text()});
 ok(/Belfast sink notch 560x440/.test(dxf),'the DXF labels the Belfast sink notch');
 /* an angled corner on the PDF */
 await set('#wtd [data-r="1"][data-f=ang]','120');
 await p.waitForTimeout(800);
 await p.evaluate(()=>document.getElementById('wtd-pdf').click());await p.waitForTimeout(3000);
 const pdf2=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];const ab=await r.data.arrayBuffer();let s='';new Uint8Array(ab).forEach(c=>s+=String.fromCharCode(c));return btoa(s)});
 fs.writeFileSync('h728-120.pdf',Buffer.from(pdf2,'base64'));
 ok(/Inside corner \\\(120/.test(Buffer.from(pdf2,'base64').toString('latin1')),'a 120° corner is written in the joins');
 await p.setViewportSize({width:820,height:1180});await p.waitForTimeout(400);
 const over=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 ok(over<=1,'fits an iPad upright ('+over+'px)');
 await p.screenshot({path:'h728-ipad.png'});
 /* James (Dec 2026): "do drawing like we did for scaffolding and add into client details and next to scaffold on site" */
 await p.click('#viewer-close');await p.waitForTimeout(800);
 await p.evaluate(s=>{const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},'4 Rolle Road, Exmouth');await p.waitForTimeout(600);
 ok(await p.isVisible('#jb-wtd')&&await p.isVisible('#jb-scaf'),'a job has 🪨 Worktops next to 🏗️ Design scaffold');
 await p.locator('#jb-wtd').scrollIntoViewIfNeeded();await p.screenshot({path:'h728-job.png'});
 await p.click('#jb-wtd');await p.waitForTimeout(800);
 ok(/4 Rolle Road/.test(await p.inputValue('#wtd-name'))&&await p.inputValue('#wtd-site')==='4 Rolle Road, Exmouth'&&/Sue Jones/.test(await p.inputValue('#wtd-client'))&&await p.inputValue('#wtd-mt')==='Not chosen yet','…it opens a worktop design for the job, the client filled in, the material not chosen yet');
 await p.click('#viewer-close');await p.waitForTimeout(800);
 await p.evaluate(()=>document.querySelector('#tabs .tab[data-t=clients]').click());await p.waitForTimeout(500);
 await p.click('.cl-tab[data-v=book]');await p.waitForTimeout(400);
 await p.click('#cl-new');await p.waitForTimeout(500);
 ok(await p.isVisible('#cf-wtd')&&await p.isVisible('#cf-scf'),'the client form has 🪨 Worktop design next to 🏗️ Scaffold design');
 await p.fill('#cf-main .cfm-f','Robin');await p.fill('#cf-main .cfm-l','Testclient');await p.fill('#cf-ano','7');await p.fill('#cf-astreet','Example Road');await p.fill('#cf-atown','Exmouth');await p.fill('#cf-phone','07700 900123');await p.fill('#cf-email','robin@example.com');
 await p.click('#cf-wtd');await p.waitForTimeout(1500);
 const cl=Object.entries(await p.evaluate(()=>window.__st)).find(([k,v])=>v&&v.kind==='client'&&v.name==='Robin Testclient');
 ok(!!cl,'the client is saved first');
 ok(await p.isVisible('#wtd')&&/Robin Testclient/.test(await p.inputValue('#wtd-client'))&&await p.inputValue('#wtd input[data-c=cPhone]')==='07700 900123'&&await p.inputValue('#wtd input[data-c=cEmail]')==='robin@example.com'&&/7 Example Road/.test(await p.inputValue('#wtd input[data-c=cAddr]'))&&cl&&await p.inputValue('#wtd-cl')===cl[0].replace('todos/',''),'…then the worktop design opens with all their details, linked to them');
 await p.screenshot({path:'h728-client.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h728: '+bad+' FAILED':'h728: all passed');
 await b.close();process.exit(bad?1:0)})();
