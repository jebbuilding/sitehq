// Span chart (made-up figures – not any publisher's): Calculator › Span chart starts empty; James adds a span table
// sheet (a picture here) and Claude reads its table – "Floor joists (test)", two dead loads, 400 and 600 centres – for
// him to check and save (settings/spans). For a 3.5 m span on the heavier load the chart gives 47×195 at 400 mm
// (0.1 m spare) and 47×225 at 600 mm; the whole table marks what spans it.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const TBL={tables:[{title:'Floor joists (test)',grade:'C24',note:'Made-up figures for a test',loads:['Light','Heavy'],spacings:[400,600],rows:[{size:'47x150',spans:[[3.0,2.6],[2.8,2.4]]},{size:'47 x 195 mm',spans:[[3.9,3.4],[3.6,3.1]]},{size:'47x225',spans:[[4.4,3.9],[4.1,3.6]]}]}]};
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
src=src.replace('downloads:{save:','sample:Object.assign(async()=>({text:""}),{json:async(p,o)=>{window.__asked=(window.__asked||0)+1;return '+JSON.stringify(TBL)+'}}),downloads:{save:');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
const OUT='C:/Users/User/AppData/Local/Temp/claude/0ed65cd00fdfb1af/00cdeb7f-6da0-486e-8003-08318ed39e60/scratchpad/';
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000},deviceScaleFactor:1.5});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='calc';window.render()});await p.waitForTimeout(400);
 await p.click('.calcmodes button[data-m=spans]');await p.waitForTimeout(600);
 /* James (Nov 2026: "build our own tables"): the app's own C24 tables are there from the start (calculators/span-sums.js) */
 const tabs0=await p.evaluate(()=>[...document.querySelectorAll('.spc-t')].map(b=>b.textContent));
 ok(tabs0.length===6&&/Floor joists · C24/.test(tabs0[0])&&tabs0.some(t=>/Rafters/.test(t))&&tabs0.some(t=>/Ceiling joists/.test(t))&&tabs0.some(t=>/Flat roof joists/.test(t))&&await p.locator('#spc-file').count()===1,'Span chart starts with the app’s own tables (floor, ceiling, flat roof, rafters), and 📄 Add a span table sheet: '+tabs0.join(', '));
 ok(/worked out by the app .Eurocode 5/.test(await p.innerText('#calcbody'))&&!(await p.locator('#spc-del').count()),'it says they’re the app’s own sums, and they can’t be removed');
 await p.evaluate(()=>{const i=document.getElementById('spc-span');i.value='3.6';i.dispatchEvent(new Event('change'))});await p.waitForTimeout(400);
 const own=await p.evaluate(()=>[...document.querySelectorAll('.spc-col')].map(c=>c.innerText.replace(/\s+/g,' ')));
 ok(own.length===3&&/400 mm centres 38×184 3.64 m/.test(own[0]),'a 3.6 m floor: 38×184 at 400 centres is the smallest that does it ('+own.join(' / ')+')');
 await p.screenshot({path:OUT+'spans-own.png'});
 await p.evaluate(()=>{const i=document.getElementById('spc-span');i.value='';i.dispatchEvent(new Event('change'))});await p.waitForTimeout(300);
 /* James (Nov 2026: "it's stuck on span chart and I can't move off it"): the file box covers only its button */
 const free=async()=>p.evaluate(()=>{window.scrollTo(0,0);const b=document.querySelector('.calcmodes button[data-m=sum]');const r=b.getBoundingClientRect();const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);const f=document.getElementById('spc-file').getBoundingClientRect();const lab=document.getElementById('spc-file').closest('label').getBoundingClientRect();return (e===b||b.contains(e))&&Math.abs(f.width-lab.width)<4&&Math.abs(f.height-lab.height)<4;});
 ok(await free(),'the other calculator buttons can still be tapped (the file box covers only its own button)');
 await p.setInputFiles('#spc-file','fixtures/ld1.png');await p.waitForTimeout(1500);
 ok(/1 span table found/.test(await p.innerText('#sheet'))&&/Floor joists \(test\)/.test(await p.innerText('#sheet')),'Claude reads the sheet: 1 table found, to check');
 await p.click('#f-save');await p.waitForTimeout(800);
 const st=await p.evaluate(()=>window.__st['settings/spans']);
 ok(st&&st.tables.length===1&&st.tables[0].rows[1].size==='47×195'&&st.assetId&&/Floor joists .test./.test(await p.evaluate(()=>document.querySelector('.spc-t[aria-pressed=true]').textContent)),'saved to settings/spans, with the sheet kept to open – and it opens on the table just added');
 await p.waitForTimeout(2500);await p.evaluate(()=>document.querySelector('.spc-l[data-i="1"]').click());await p.waitForTimeout(400);await p.waitForTimeout(300);
 await p.evaluate(()=>{const i=document.getElementById('spc-span');i.value='3.5';i.dispatchEvent(new Event('change'))});await p.waitForTimeout(400);
 const cols=await p.evaluate(()=>[...document.querySelectorAll('.spc-col')].map(c=>c.innerText.replace(/\s+/g,' ')));
 ok(/400 mm centres 47×195 3\.6 m · 0\.1 m spare/.test(cols[0])&&/600 mm centres 47×225 3\.6 m · 0\.1 m spare/.test(cols[1]),'3.5 m on the heavy load: 47×195 at 400, 47×225 at 600 ('+cols.join(' | ')+')');
 await p.screenshot({path:OUT+'spans.png'});
 ok(await free(),'and with tables in it, too');
 /* a span table file (the tables already read) adds them on our own hosting too */
 await p.evaluate(()=>{window.__spcFile=1});
 await p.evaluate(()=>{const i=document.getElementById('spc-span');i.value='9';i.dispatchEvent(new Event('change'))});await p.waitForTimeout(300);
 ok(/Nothing in this table spans 9 m/.test(await p.innerText('#calcbody')),'too far: it says nothing does it');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h722: '+bad+' FAILED':'h722: all passed');
 await b.close();process.exit(bad?1:0)})();
