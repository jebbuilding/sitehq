// Worktop designer: waterfall ends, LED grooves and extra pieces (made-up kitchen) – James (Dec 2026): "can I add round
// works or extra worktop that wouldn't be part of the template drawing … like a block board … with different angle and
// groove underneath for led lighting. Waterfall edge also". A run with a waterfall far end (900 drop), an LED groove
// underneath it; a round board and a piece with one end cut at 45° as extra pieces (not on the plan); all on the PDF
// and the DXF.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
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
 await p.click('#dw-wtd');await p.waitForTimeout(400);await p.click('#wtd-new');await p.waitForTimeout(400);
 const set=async(sel,v)=>{const e=p.locator(sel);await e.fill(String(v));await e.dispatchEvent('input');await p.waitForTimeout(250);};
 await set('#wtd-name','Test Island Kitchen');
 await set('#wtd [data-r="0"][data-f=len]','2400');
 /* waterfall */
 ok((await p.locator('#wtd [data-r="0"][data-f=eEnd] option[value=wf]').count())===1,'an end can be a Waterfall');
 await p.selectOption('#wtd [data-r="0"][data-f=eEnd]','wf');await p.waitForTimeout(400);
 ok(await p.inputValue('#wtd [data-r="0"][data-f=wfH]')==='900'&&await p.locator('#wtd-plan .wtd-wf').count()===1,'a waterfall far end: drop 900 to start, shown on the plan');
 await set('#wtd [data-r="0"][data-f=wfH]','880');
 /* LED */
 await p.click('#wtd [data-r="0"][data-f=led]');await p.waitForTimeout(400);
 ok(await p.inputValue('#wtd [data-r="0"][data-f=ledSb]')==='40'&&await p.inputValue('#wtd [data-r="0"][data-f=ledW]')==='12'&&await p.locator('#wtd-plan .wtd-led').count()===1,'💡 LED groove underneath: 40 back, 12 wide to start, dashed on the plan');
 await set('#wtd [data-r="0"][data-f=ledFrom]','200');await set('#wtd [data-r="0"][data-f=ledTo]','2200');
 /* extras */
 const n0=await p.locator('#wtd-plan polygon.wtd-pc').count();
 await p.click('#wtd-xadd');await p.waitForTimeout(400);
 await p.selectOption('#wtd [data-x="0"][data-xf=shape]','round');await p.waitForTimeout(400);
 await set('#wtd [data-x="0"][data-xf=len]','350');await set('#wtd [data-x="0"][data-xf=name]','Round chopping board');
 await p.click('#wtd-xadd');await p.waitForTimeout(400);
 await p.selectOption('#wtd [data-x="1"][data-xf=shape]','angle');await p.waitForTimeout(400);
 await set('#wtd [data-x="1"][data-xf=len]','900');await set('#wtd [data-x="1"][data-xf=wid]','250');await set('#wtd [data-x="1"][data-xf=qty]','2');
 await set('#wtd [data-x="1"][data-xf=name]','Shelf');
 ok(await p.locator('#wtd .wtd-xcard').count()===2&&await p.locator('#wtd .wtd-xprev svg polygon').count()===2&&await p.locator('#wtd-plan polygon.wtd-pc').count()===n0,'two extra pieces, each with its own picture – not added to the plan');
 const xp=await p.evaluate(()=>document.querySelectorAll('#wtd .wtd-xprev svg polygon')[1].getAttribute('points').split(' ').length);
 ok(xp===4,'the shelf has one end cut at 45° (4 corners)');
 await p.waitForTimeout(1200);
 const rec=await p.evaluate(()=>Object.entries(window.__st).filter(([k])=>/^todos\/wtd-/.test(k)).map(([,v])=>v)[0]);
 ok(rec&&rec.runs[0].eEnd==='wf'&&rec.runs[0].wfH===880&&rec.runs[0].led&&rec.runs[0].ledFrom===200&&rec.extras.length===2&&rec.extras[1].qty===2,'saved: the waterfall, the LED groove and both extra pieces');
 await p.locator('#wtd-plan').screenshot({path:'h730-plan.png'});
 await p.locator('#wtd .wtd-xcard').first().scrollIntoViewIfNeeded();await p.screenshot({path:'h730-extras.png'});
 /* PDF and DXF */
 await p.evaluate(()=>document.getElementById('wtd-pdf').click());await p.waitForTimeout(3000);
 const pdf=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];if(!r)return null;const ab=await r.data.arrayBuffer();let s='';new Uint8Array(ab).forEach(c=>s+=String.fromCharCode(c));return btoa(s)});
 ok(!!pdf,'📄 PDF made');
 if(pdf){fs.writeFileSync('h730.pdf',Buffer.from(pdf,'base64'));const t=Buffer.from(pdf,'base64').toString('latin1');
  ok(/Waterfall ends/.test(t)&&/880 high/.test(t)&&/WATERFALL 880/.test(t),'the PDF has the waterfall end panel (880 drop)');
  ok(/LED grooves/.test(t)&&/12 wide x 8 deep/.test(t)&&/200 to 2200/.test(t),'…the LED groove, 12 x 8, from 200 to 2200');
  ok(/Extra pieces - not part of the template/.test(t)&&/Round chopping board/.test(t)&&/350 dia/.test(t)&&/one end cut at 45/.test(t),'…and the extra pieces with their sizes and shapes');}
 const dxf=await p.evaluate(async()=>{document.getElementById('wtd-dxf').click();await new Promise(r=>setTimeout(r,500));return await (window.__dl||[]).slice(-1)[0].data.text()});
 ok(/\nEXTRAS\r?\n/.test(dxf)&&/\nLED\r?\n/.test(dxf)&&/\nWATERFALL\r?\n/.test(dxf)&&/Waterfall 880 drop/.test(dxf)&&/Shelf 900 x 250/.test(dxf),'the DXF has the extra pieces, the LED groove and the waterfall on their own layers');
 await p.setViewportSize({width:820,height:1180});await p.waitForTimeout(400);
 const over=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 ok(over<=1,'fits an iPad upright ('+over+'px)');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h730: '+bad+' FAILED':'h730: all passed');
 await b.close();process.exit(bad?1:0)})();
