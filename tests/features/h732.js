// Worktop designer: what's polished (made-up kitchen) – James (Dec 2026): "the template needs to state the top and edges
// are polished and which ones and the underside like where it overhangs and under the breakfast bar areas". A run
// along the wall with an undermount sink, and a breakfast bar (finished back and ends) with the underside polished
// 300 in from the back; the PDF's Polished faces table says the top, the edges polished and not, the underside strip
// and the sink cut-out edges; the plan and DXF show the strip.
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
 await set('#wtd-name','Test Bar Kitchen');
 await p.selectOption('#wtd [data-m=finish]','Polished');await p.waitForTimeout(300);
 await set('#wtd [data-r="0"][data-f=len]','2600');
 await p.click('#wtd .wtd-cadd[data-r="0"][data-t=sink]');await p.waitForTimeout(400);
 await set('#wtd [data-r="0"][data-c="0"][data-cf=at]','1200');
 /* the breakfast bar */
 await p.click('#wtd-radd');await p.waitForTimeout(400);
 await p.selectOption('#wtd [data-r="1"][data-f=join]','sep');await p.waitForTimeout(400);
 await p.selectOption('#wtd [data-r="1"][data-f=back]','fin');await p.waitForTimeout(400);
 await p.selectOption('#wtd [data-r="1"][data-f=sEnd]','fin');await p.waitForTimeout(400);
 await p.selectOption('#wtd [data-r="1"][data-f=eEnd]','fin');await p.waitForTimeout(400);
 await set('#wtd [data-r="1"][data-f=len]','1800');await set('#wtd [data-r="1"][data-f=dep]','900');
 await set('#wtd [data-r="1"][data-f=name]','Breakfast bar');
 ok(await p.locator('#wtd [data-r="1"][data-f=ovh]').count()===1,'each run has ✨ Underside polished where it overhangs');
 await p.click('#wtd [data-r="1"][data-f=ovh]');await p.waitForTimeout(400);
 ok(await p.inputValue('#wtd [data-r="1"][data-f=ovB]')==='300'&&await p.locator('#wtd-plan .wtd-ovh').count()===1,'a breakfast bar starts with 300 at the back, shaded on the plan');
 await set('#wtd [data-r="1"][data-f=ovS]','150');
 ok(await p.locator('#wtd-plan .wtd-ovh').count()===2,'…and 150 at the start end too');
 await p.waitForTimeout(1200);
 const rec=await p.evaluate(()=>Object.entries(window.__st).filter(([k])=>/^todos\/wtd-/.test(k)).map(([,v])=>v)[0]);
 ok(rec&&rec.runs[1].ovh&&rec.runs[1].ovB===300&&rec.runs[1].ovS===150,'saved');
 await p.locator('#wtd-plan').screenshot({path:'h732-plan.png'});
 await p.evaluate(()=>document.getElementById('wtd-pdf').click());await p.waitForTimeout(3000);
 const pdf=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];if(!r)return null;const ab=await r.data.arrayBuffer();let s='';new Uint8Array(ab).forEach(c=>s+=String.fromCharCode(c));return btoa(s)});
 ok(!!pdf,'📄 PDF made');
 if(pdf){fs.writeFileSync('h732.pdf',Buffer.from(pdf,'base64'));const t=Buffer.from(pdf,'base64').toString('latin1');
  ok(/Polished faces/.test(t)&&/Edges polished/.test(t)&&/Underside polished/.test(t),'the PDF has a Polished faces table');
  ok(/front, back, start end, far end/.test(t)&&/300 in from the back/.test(t),'…the breakfast bar: all four edges, and the underside 300 in from the back');
  ok(t.includes('back \\(against the wall\\)')&&/undermount sink/.test(t),'…the wall run: its back not polished, and the undermount sink\'s cut-out edges');
  ok(/underside polished 300/.test(t)&&t.includes('Finished edge \\(polished\\)'),'…and the drawing marks the strip, with the key');}
 const dxf=await p.evaluate(async()=>{document.getElementById('wtd-dxf').click();await new Promise(r=>setTimeout(r,500));return await (window.__dl||[]).slice(-1)[0].data.text()});
 ok(/\nUNDERSIDE\r?\n/.test(dxf)&&/Underside polished 300/.test(dxf),'the DXF has the underside strips on their own layer');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h732: '+bad+' FAILED':'h732: all passed');
 await b.close();process.exit(bad?1:0)})();
