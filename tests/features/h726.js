// Worktop designer (made-up kitchen): Drawings › 🪨 Worktop designer – an L-shaped quartz worktop: a 3000 mm run along
// the back wall and a 2000 mm run round an inside corner. A butt joint takes the depth off the run that doesn't go
// through (1400), the other way round it comes off the first (2400), a mitre keeps both full. A sink (with a warning
// when it's too near the front), a tap hole and a hob; it's saved; the PDF drawing and the DXF are made; 📧 Send to a
// manufacturer picks a merchant from the list and hands over both files.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra=`store["todos/sup-wt1"]={kind:"supplier",name:"Test Stone Ltd",email:"quotes@example.com"};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 const LIBS=[['jspdf.plugin.autotable','autotablepkg/package/dist/jspdf.plugin.autotable.min.js'],['jspdf.umd','jspdfpkg/package/dist/jspdf.umd.min.js']];
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});const l=LIBS.find(([k])=>u.includes(k));if(l)return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(l[1],'utf8')});return r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='draw';window.render()});await p.waitForTimeout(500);
 ok(await p.isVisible('#dw-wtd'),'Drawings has 🪨 Worktop designer');
 await p.click('#dw-wtd');await p.waitForTimeout(400);await p.click('#wtd-new');await p.waitForTimeout(400);
 const set=async(sel,v)=>{const e=p.locator(sel);await e.fill(String(v));await e.dispatchEvent('input');await p.waitForTimeout(150);};
 const sizes=()=>p.evaluate(()=>[...document.querySelectorAll('#wtd .wtd-run-h .who')].map(e=>e.textContent));
 await set('#wtd-name','Test Kitchen');await set('#wtd [data-m=colour]','Test White');await set('#wtd [data-m=make]','Test Quartz Co');
 await set('#wtd [data-r="0"][data-f=len]','3000');
 await p.click('#wtd-radd');await p.waitForTimeout(400);
 await set('#wtd [data-r="1"][data-f=len]','2000');
 let s=await sizes();
 ok(/3000 × 600/.test(s[0])&&/1400 × 600/.test(s[1]),'L shape, butt joint, Run 1 goes through: Run 1 3000 × 600, Run 2 1400 × 600 ('+s.join(' | ')+')');
 await p.selectOption('#wtd [data-r="1"][data-f=thr]','this');await p.waitForTimeout(400);
 s=await sizes();
 ok(/2400 × 600/.test(s[0])&&/2000 × 600/.test(s[1]),'Run 2 going through instead: 2400 and 2000 ('+s.join(' | ')+')');
 await p.selectOption('#wtd [data-r="1"][data-f=jt]','mitre');await p.waitForTimeout(400);
 s=await sizes();
 ok(/3000 × 600/.test(s[0])&&/2000 × 600/.test(s[1])&&await p.locator('#wtd [data-r="1"][data-f=thr]').count()===0,'a mitre keeps both full length ('+s.join(' | ')+')');
 await p.selectOption('#wtd [data-r="1"][data-f=jt]','butt');await p.waitForTimeout(400);await p.selectOption('#wtd [data-r="1"][data-f=thr]','prev');await p.waitForTimeout(400);
 /* cut-outs */
 await p.click('#wtd .wtd-cadd[data-r="0"][data-t=sink]');await p.waitForTimeout(400);
 await p.click('#wtd .wtd-cadd[data-r="0"][data-t=tap]');await p.waitForTimeout(400);
 await p.click('#wtd .wtd-cadd[data-r="1"][data-t=hob]');await p.waitForTimeout(400);
 await set('#wtd [data-r="0"][data-c="0"][data-cf=at]','1200');await set('#wtd [data-r="0"][data-c="1"][data-cf=at]','1200');
 await set('#wtd [data-r="0"][data-c="0"][data-cf=model]','Test Sink 1.5 bowl');
 await set('#wtd [data-r="1"][data-c="0"][data-cf=at]','1300');
 ok(await p.locator('#wtd-plan polygon.wtd-cut').count()===2&&await p.locator('#wtd-plan circle.wtd-cut').count()===1&&await p.locator('#wtd-plan .wtd-joint').count()===1,'the plan shows the sink, hob, tap hole and the joint');
 ok(!(await p.locator('#wtd-warns .notice').count()),'nothing to warn about');
 await set('#wtd [data-r="0"][data-c="0"][data-cf=fb]','20');
 ok(/less than 50 mm/.test(await p.innerText('#wtd-warns'))&&await p.locator('#wtd-plan .wtd-warn').count()===1,'a sink 20 mm from the front edge is flagged');
 await set('#wtd [data-r="0"][data-c="0"][data-cf=fb]','75');
 await p.waitForTimeout(1200);
 const rec=await p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>/^todos\/wtd-/.test(k)).map(([k,v])=>v));
 ok(rec.length===1&&rec[0].kind==='worktop'&&rec[0].name==='Test Kitchen'&&rec[0].runs.length===2&&rec[0].runs[0].cuts.length===2,'saved as it goes (todos/wtd-…, kind worktop)');
 await p.locator('#wtd-plan').screenshot({path:'h726-plan.png'});
 /* the PDF and the DXF */
 await p.click('#wtd-pdf');await p.waitForTimeout(2500);
 const pdf=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];if(!r)return null;const ab=await r.data.arrayBuffer();let s='';new Uint8Array(ab).forEach(c=>s+=String.fromCharCode(c));return {name:r.filename,b64:btoa(s)}});
 ok(pdf&&/Test Kitchen – worktops\.pdf$/.test(pdf.name)&&pdf.b64.length>3000,'📄 PDF drawing made: '+(pdf&&pdf.name));
 if(pdf)fs.writeFileSync('h726.pdf',Buffer.from(pdf.b64,'base64'));
 await p.evaluate(()=>document.getElementById('wtd-dxf').click());await p.waitForTimeout(600);
 const dxf=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];return r?{name:r.filename,t:await r.data.text()}:null});
 ok(dxf&&/\.dxf$/.test(dxf.name)&&/\nCIRCLE\r?\n/.test(dxf.t)&&/CUTOUTS/.test(dxf.t)&&/Sink 500x400/.test(dxf.t)&&/Run 2 1400x600/.test(dxf.t),'📐 DXF made: pieces, cut-outs and labels in mm');

 /* send */
 const n0=await p.evaluate(()=>(window.__dl||[]).length);
 await p.evaluate(()=>document.getElementById('wtd-send').click());await p.waitForTimeout(300);
 ok(await p.locator('#wtd-sup option[value="quotes@example.com"]').count()===1,'📧 Send lists the merchants with an email');
 await p.selectOption('#wtd-sup','quotes@example.com');
 ok(await p.inputValue('#wtd-to')==='quotes@example.com','picking one fills in their email');
 await p.evaluate(()=>document.getElementById('wtd-sgo').click());await p.waitForTimeout(3000);
 const sent=await p.evaluate(n=>(window.__dl||[]).slice(n).map(r=>r.filename),n0);
 ok(sent.length===2&&sent.some(x=>/\.pdf$/.test(x))&&sent.some(x=>/\.dxf$/.test(x)),'without a share sheet both files are saved to attach ('+sent.join(', ')+')');
 /* a U shape and an island */
 await p.evaluate(()=>document.getElementById('wtd-radd').click());await p.waitForTimeout(400);
 await set('#wtd [data-r="2"][data-f=len]','2000');
 await p.evaluate(()=>document.getElementById('wtd-radd').click());await p.waitForTimeout(400);
 await p.selectOption('#wtd [data-r="3"][data-f=join]','sep');await p.waitForTimeout(400);
 await p.selectOption('#wtd [data-r="3"][data-f=back]','fin');await p.waitForTimeout(400);
 await p.selectOption('#wtd [data-r="3"][data-f=sEnd]','fin');await p.waitForTimeout(400);
 await p.selectOption('#wtd [data-r="3"][data-f=eEnd]','fin');await p.waitForTimeout(400);
 await set('#wtd [data-r="3"][data-f=len]','1800');await set('#wtd [data-r="3"][data-f=dep]','900');
 s=await sizes();
 const box=await p.evaluate(()=>{const ps=[...document.querySelectorAll('#wtd-plan polygon.wtd-pc')].map(e=>e.getAttribute('points').split(' ').map(q=>q.split(',').map(Number)));return ps.map(pp=>({x0:Math.min(...pp.map(q=>q[0])),x1:Math.max(...pp.map(q=>q[0])),y0:Math.min(...pp.map(q=>q[1])),y1:Math.max(...pp.map(q=>q[1]))}))});
 const over2=(a,b)=>a.x0<b.x1-1&&b.x0<a.x1-1&&a.y0<b.y1-1&&b.y0<a.y1-1;
 ok(/1400 × 600/.test(s[2])&&/1800 × 900/.test(s[3])&&!over2(box[0],box[2])&&!over2(box[1],box[2])&&!over2(box[3],box[0])&&!over2(box[3],box[1])&&!over2(box[3],box[2]),'a U shape (third run round the next corner: 1400) and an island 1800 × 900 – no pieces overlapping ('+s.join(' | ')+')');
 await p.locator('#wtd-plan').screenshot({path:'h726-u.png'});
 /* James (Nov 2026): "circles and other shapes … backsplashes and upstands with the details … and window boards" */
 await p.selectOption('#wtd [data-r="3"][data-f=cornerK]','round');await p.waitForTimeout(400);
 await set('#wtd [data-r="3"][data-f=cornerR]','100');
 const pts=await p.evaluate(()=>document.querySelectorAll('#wtd-plan polygon.wtd-pc')[3].getAttribute('points').split(' ').length);
 ok(pts>20,'the island\'s finished corners are rounded (100 mm radius)');
 await p.evaluate(()=>document.getElementById('wtd-radd').click());await p.waitForTimeout(400);
 await p.selectOption('#wtd [data-r="4"][data-f=join]','sep');await p.waitForTimeout(400);
 await p.selectOption('#wtd [data-r="4"][data-f=shape]','circle');await p.waitForTimeout(400);
 await set('#wtd [data-r="4"][data-f=len]','1100');
 s=await sizes();
 ok(/1100 × 1100/.test(s[4])&&(await p.evaluate(()=>document.querySelectorAll('#wtd-plan polygon.wtd-pc')[4].getAttribute('points').split(' ').length))>=40,'a round table 1100 across');
 await p.click('#wtd .wtd-cadd[data-r="0"][data-t=hole]');await p.waitForTimeout(400);
 await set('#wtd [data-r="0"][data-c="2"][data-cf=at]','1450');await set('#wtd [data-r="0"][data-c="2"][data-cf=note]','Soap dispenser');
 await p.selectOption('#wtd [data-r="0"][data-c="0"][data-cf=sh]','round');await p.waitForTimeout(400);
 await set('#wtd [data-r="0"][data-c="0"][data-cf=w]','450');
 ok(await p.locator('#wtd-plan circle.wtd-cut').count()===3,'a round sink and another hole (soap dispenser)');
 await p.click('#wtd [data-r="0"][data-f=up]');await p.waitForTimeout(400);await p.click('#wtd [data-r="0"][data-f=upEnds]');await p.waitForTimeout(400);
 await p.click('#wtd .wtd-sadd[data-r="1"]');await p.waitForTimeout(400);
 await set('#wtd [data-r="1"][data-s="0"][data-sf=at]','1300');await set('#wtd [data-r="1"][data-s="0"][data-sf=note]','Behind the hob');
 await p.click('#wtd [data-r="1"][data-f=up]');await p.waitForTimeout(400);
 ok(await p.locator('#wtd-plan .wtd-spl').count()===1&&await p.locator('#wtd-plan .wtd-up').count()>=3,'upstands along the back and up the end wall, and a splashback behind the hob');
 await p.evaluate(()=>document.getElementById('wtd-wadd').click());await p.waitForTimeout(400);
 const wi=await p.evaluate(()=>window.__S&&[...document.querySelectorAll('#wtd .wtd-run')].length-1);
 await set(`#wtd [data-r="${wi}"][data-f=len]`,'1000');
 s=await sizes();
 ok(/1060 × 250/.test(s[wi]),'a window board: 1000 reveal plus 30 mm horns each side = 1060 × 250 ('+s[wi]+')');
 await p.selectOption('#wtd [data-r="3"][data-f=front]','Mitred apron (deeper edge)');await p.waitForTimeout(400);
 await p.selectOption('#wtd [data-r="4"][data-f=front]','Full bullnose');await p.waitForTimeout(400);
 await p.evaluate(()=>document.getElementById('wtd-uph').scrollIntoView());
 await p.locator('#wtd-plan').screenshot({path:'h726-shapes.png'});
 await p.waitForTimeout(1000);
 await p.evaluate(()=>document.getElementById('wtd-pdf').click());await p.waitForTimeout(2500);
 const pdf2=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];const ab=await r.data.arrayBuffer();let s='';new Uint8Array(ab).forEach(c=>s+=String.fromCharCode(c));return btoa(s)});
 fs.writeFileSync('h726-all.pdf',Buffer.from(pdf2,'base64'));
 const ptxt=Buffer.from(pdf2,'base64').toString('latin1');
 ok(/Window boards/.test(ptxt)&&/Upstands and splashbacks/.test(ptxt)&&/Edge details/.test(ptxt)&&/Soap dispenser/.test(ptxt)&&/apron 60 mm deep/.test(ptxt)&&/Full bullnose/.test(ptxt),'the PDF has the window boards, upstands and splashbacks, the edge drawings and every hole');
 const dxf2=await p.evaluate(async()=>{document.getElementById('wtd-dxf').click();await new Promise(r=>setTimeout(r,500));return await (window.__dl||[]).slice(-1)[0].data.text()});
 ok(/SPLASHBACKS/.test(dxf2)&&/Splashback 600x750/.test(dxf2)&&/1100 dia/.test(dxf2),'the DXF has the splashback and the round table');
 /* to the client: just the PDF, to approve */
 const n1=await p.evaluate(()=>(window.__dl||[]).length);
 await p.evaluate(()=>document.getElementById('wtd-send').click());await p.waitForTimeout(300);
 await p.click('#wtd-who button[data-v=cli]');
 ok(await p.isHidden('#wtd-supw')&&/check and approve/.test(await p.innerText('#wtd-swhat')),'📧 Send › Client: the drawing to check and approve');
 await p.fill('#wtd-to','client@example.com');
 await p.evaluate(()=>document.getElementById('wtd-sgo').click());await p.waitForTimeout(3000);
 const sent2=await p.evaluate(n=>(window.__dl||[]).slice(n).map(r=>r.filename),n1);
 ok(sent2.length===1&&/\.pdf$/.test(sent2[0]),'the client gets the PDF only');
 /* iPad, upright */
 await p.setViewportSize({width:820,height:1180});await p.waitForTimeout(400);
 const over=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 ok(over<=1,'fits an iPad upright – nothing runs off the side ('+over+'px)');
 await p.screenshot({path:'h726-ipad.png'});
 await p.evaluate(()=>document.getElementById('wtd-back').click());await p.waitForTimeout(500);
 ok(/Test Kitchen/.test(await p.innerText('#viewer-body'))&&await p.locator('.wtd-open').count()===1,'the list shows the saved design');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h726: '+bad+' FAILED':'h726: all passed');
 await b.close();process.exit(bad?1:0)})();
