// Triangles & angles (made-up sizes): Calculator › Triangles & angles – a right-angled triangle from a 3000 mm run and
// a 35° pitch (rise 2100.6, sloping 3662.3); 3-4-5 from two sides; any triangle from three sides (3, 4, 5 → 90°) and
// two sides with an angle not between them (two triangles); angle and slope (1 in 40 → 1.43°, 25 mm per metre); the
// square-check diagonal (6000 × 4000 → 7211.1). And Span chart takes a span table file (tables already read, made-up
// figures) – what works on our own hosting, where the app can't read a PDF.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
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
 await p.click('.calcmodes button[data-m=tri]');await p.waitForTimeout(400);
 const out=()=>p.innerText('#tri-out');
 const set=async(k,v)=>{const e=p.locator(`#calcbody [data-k="${k}"]:not(.tri-k)`);await e.fill(v);await e.dispatchEvent('input');await p.waitForTimeout(150);};
 await set('a','3000');await set('A','35');
 let t=await out();
 ok(/Height \/ rise\s+2,100\.6 mm/.test(t)&&/Sloping side\s+3,662\.3 mm/.test(t)&&/Angle at the top\s+55°/.test(t),'right-angled: 3000 run at 35° → rise 2100.6, sloping 3662.3, 55° at the top');
 ok(await p.locator('.tri-svg polygon').count()===1,'with a drawing');
 ok(/Base \/ run/.test(await p.locator('.tri-key').textContent())&&/Area of the triangle\s+3\.151 m²/.test(t),'a key drawing names each side and angle; the area in m² (3.151)');
 await p.screenshot({path:OUT+'tri-right.png'});
 await set('A','');await set('b','4000');
 t=await out();ok(/Sloping side\s+5,000 mm/.test(t)&&/Angle at the base\s+53\.13°/.test(t),'3000 and 4000 → 5000, 53.13°');
 await p.click('.tri-k[data-k=any]');await p.waitForTimeout(300);
 await set('sa','3');await set('sb','4');await set('sc','5');
 ok(/side a/.test(await p.locator('.tri-key').textContent()),'any triangle has its key drawing: corners A B C, sides a b c');
 t=await out();ok(/Angles A · B · C\s+36\.87° · 53\.13° · 90°/.test(t),'any triangle, three sides 3-4-5: 36.87°, 53.13°, 90°');
 await set('sc','');await set('ga','30');
 t=await out();ok(/Two triangles fit/.test(t),'two sides and an angle not between them: both triangles shown');
 await p.screenshot({path:OUT+'tri-any.png'});
 await p.click('.tri-k[data-k=slope]');await p.waitForTimeout(300);
 await set('one','40');
 t=await out();ok(/Angle\s+1\.43°/.test(t)&&/Rise per metre\s+25 mm/.test(t)&&/Slope\s+2\.5%/.test(t),'1 in 40 → 1.43°, 2.5%, 25 mm per metre');
 await p.click('.tri-k[data-k=sq]');await p.waitForTimeout(300);
 await set('w','6000');await set('h','4000');
 t=await out();ok(/Diagonal, corner to corner\s+7,211\.1 mm/.test(t)&&/Area of the rectangle\s+24 m²/.test(t),'square check: 6000 × 4000 → 7211.1 diagonal, 24 m²');
 /* span chart: a file of tables */
 await p.click('.calcmodes button[data-m=spans]');await p.waitForTimeout(600);
 const J={tables:[{title:'Rafters (test)',grade:'C24',note:'Made-up figures',loads:['Light'],spacings:[400,600],rows:[{size:'47x100',spans:[[2.1,1.8]]},{size:'47x125',spans:[[2.8,2.4]]}],source:'test sheet'}]};
 await p.setInputFiles('#spc-file',{name:'spans.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(J))});await p.waitForTimeout(800);
 ok(/1 span table found/.test(await p.innerText('#sheet'))&&/Rafters \(test\)/.test(await p.innerText('#sheet')),'a span table file: its table is shown to check');
 await p.click('#f-save');await p.waitForTimeout(800);
 const st=await p.evaluate(()=>window.__st['settings/spans']);
 ok(st&&st.tables.length===1&&st.tables[0].rows[1].size==='47×125','and saved to the span chart');
 }catch(e){console.log('FAIL',e.message);bad++;}
 await b.close();console.log(bad?'h724: '+bad+' failed':'h724: all passed');process.exit(bad?1:0);
})();
