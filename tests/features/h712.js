// U-value calculator (Calculator › U-value): the cavity wall it starts on (102 brick, 100 mineral wool, 100 lightweight
// block, 13 plaster) is about 0.27 – over the 0.18 target for an extension, about 65 mm more insulation needed; the flat
// roof warm deck with 150 mm PIR is 0.14 and meets 0.15; at 100 mm it is 0.20 and needs about 40 mm more; a layer can be
// "something else" with its own λ.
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
 const ctx=await b.newContext({viewport:{width:1100,height:1100},deviceScaleFactor:1.5});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='calc';window.render()});await p.waitForTimeout(400);
 ok(await p.isVisible('.calcmodes button[data-m=uval]'),'the Calculator has U-value');
 await p.click('.calcmodes button[data-m=uval]');await p.waitForTimeout(400);
 let t=await p.innerText('#uv-total');
 ok(/U-value\s+0\.27 W\/m²K/.test(t)&&/Over 0\.18/.test(t)&&/about 65 mm more Mineral wool slab/.test(t),'cavity wall, full fill: 0.27, over 0.18, about 65 mm more mineral wool');
 await p.locator('#uv-total').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'uv-wall.png'});
 await p.click('.uv-pre:has-text("Flat roof, warm deck")');await p.waitForTimeout(300);
 t=await p.innerText('#uv-total');
 ok(/U-value\s+0\.14/.test(t)&&/Meets 0\.15/.test(t),'flat roof warm deck, 150 mm PIR: 0.14, meets 0.15');
 await p.fill('.uv-t[data-i="0"]','100');await p.waitForTimeout(200);
 t=await p.innerText('#uv-total');
 ok(/U-value\s+0\.2 W/.test(t)&&/about 40 mm more PIR/.test(t),'at 100 mm: 0.20, about 40 mm more PIR');
 await p.selectOption('.uv-m[data-i="1"]','own');await p.waitForTimeout(200);
 await p.fill('.uv-t[data-i="1"]','18');await p.fill('.uv-l[data-i="1"]','0.13');await p.waitForTimeout(200);
 ok(/U-value\s+0\.2 W/.test(await p.innerText('#uv-total')),'a layer with its own λ (0.13 for the deck) gives the same');
 await p.locator('#uv-total').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'uv-roof.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h712: '+bad+' FAILED':'h712: all passed');
 await b.close();process.exit(bad?1:0)})();
