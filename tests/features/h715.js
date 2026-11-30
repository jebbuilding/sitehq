// Calculator › Converter and Circle & tube: 2.4 m is 7 ft 10½ in and 7.874 ft; 1 m³ is 219.97 UK gallons; four 300 mm
// post holes 900 mm deep hold 0.254 m³ (254.5 litres); a 110 mm pipe with a 3.2 mm wall, 1 m long, holds 8.43 litres.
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
 const ctx=await b.newContext({viewport:{width:1000,height:1000},deviceScaleFactor:1.5});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='calc';window.render()});await p.waitForTimeout(400);
 await p.click('.calcmodes button[data-m=conv]');await p.waitForTimeout(300);
 await p.fill('#cv-v','2.4');await p.waitForTimeout(200);
 let t=await p.innerText('#cv-out');
 ok(/feet\s+7\.874/.test(t)&&/7 ft 10½ in/.test(t)&&/millimetres\s+2,400/.test(t),'2.4 m: 2,400 mm, 7.874 ft, 7 ft 10½ in');
 await p.screenshot({path:OUT+'conv.png'});
 await p.click('.cv-k[data-k=volume]');await p.waitForTimeout(200);
 await p.fill('#cv-v','1');await p.waitForTimeout(200);
 const tv=await p.innerText('#cv-out');
 ok(/gallons \(UK\)\s+219\.97/.test(tv),'1 m³ = 219.97 UK gallons');
 await p.click('.calcmodes button[data-m=circ]');await p.waitForTimeout(300); ok(/Diameter .outside./.test(await p.locator('.ci-key').textContent())&&/Wall thickness/.test(await p.locator('.ci-key').textContent()),'a drawing shows which size is which');await p.locator('.ci-key').screenshot({path:'C:/Users/User/AppData/Local/Temp/claude/0ed65cd00fdfb1af/00cdeb7f-6da0-486e-8003-08318ed39e60/scratchpad/ci-key.png'});
 await p.fill('#ci-d','300');await p.fill('#ci-len','900');await p.fill('#ci-n','4');await p.waitForTimeout(200);
 t=await p.innerText('#ci-total');
 ok(/Volume of 4\s+0\.254 m³ · 254\.5 litres/.test(t)&&/Circumference\s+942 mm/.test(t),'four 300 mm post holes 900 deep: 0.254 m³, 254.5 litres');
 await p.fill('#ci-d','110');await p.fill('#ci-len','1000');await p.fill('#ci-n','1');await p.fill('#ci-wall','3.2');await p.waitForTimeout(200);
 t=await p.innerText('#ci-total');
 ok(/What it holds\s+8\.43 litres/.test(t)&&/Inside diameter\s+103\.6 mm/.test(t),'110 mm pipe, 3.2 mm wall, 1 m: holds 8.43 litres');
 await p.screenshot({path:OUT+'circ.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h715: '+bad+' FAILED':'h715: all passed');
 await b.close();process.exit(bad?1:0)})();
