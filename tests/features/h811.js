// Plasterboard: Multi-Finish and dot and dab (James, Dec 2026: "multi finish should work out 1 bag for every 3
// plasterboard, and work out dot and dab bags for solid fill and normal"; made-up room). A 4000 × 3000 mm room, 2400 high,
// one door, walls and ceiling, 2400 × 1200 boards, 10% waste: 13 + 5 = 18 boards → 6 bags of Multi-Finish (1 every 3).
// Walls by dot and dab: 13 wall boards at 1½ boards a bag → 9 bags, and the wall screws drop out; solid fill at 1 board
// a bag → 13 bags; changing boards a bag to 2 → 7. Screwed: no adhesive. ⚙ Adjust the figures (James, Dec 2026: "make it
// so i can adjust plasterboard fields"): every figure has a box – Multi-Finish at 4 boards a bag → 5 bags, wall screws
// at 12 a m²; an own board size of 3000 × 1200 → 14 boards; ↺ Back to the usual figures. Writes h811-board.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000},deviceScaleFactor:1.5});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='calc';window.render()});await p.waitForTimeout(400);
 await p.click('.calcmodes button[data-m=board]');await p.waitForTimeout(300);
 await p.click('#calc-reset');await p.waitForTimeout(300);
 const f=async(id,v)=>{await p.fill('#'+id,v);await p.dispatchEvent('#'+id,'input');await p.waitForTimeout(150);};
 await f('pb-L','4000');await f('pb-W','3000');await f('pb-H','2400');await f('pb-doors','1');await f('pb-wins','0');
 let t=await p.innerText('#pb-out');
 ok(/\b18\b[\s\S]*Boards 2400 × 1200/i.test(t)&&/\b6\s*Bags of Multi-Finish 25 kg \(1 bag every 3 boards\)/i.test(t),'18 boards → 6 bags of Multi-Finish, 1 every 3');
 ok(!/dot and dab/i.test(t),'screwed to studs: no adhesive');
 await p.selectOption('#pb-fix','dab');await p.waitForTimeout(300);
 t=await p.innerText('#pb-out');
 ok(/\b9\s*Bags of dot and dab adhesive 25 kg \(1 bag per 1.5 boards\)/i.test(t),'dot and dab: 13 wall boards → 9 bags');
 ok(/159\s*Drywall screws/i.test(t),'only the ceiling is screwed now (159 screws)');
 await p.selectOption('#pb-fix','solid');await p.waitForTimeout(300);
 t=await p.innerText('#pb-out');
 ok(/\b13\s*Bags of dot and dab adhesive 25 kg – solid fill/i.test(t),'solid fill: 13 bags');
 await p.click('.pb-adj summary');await p.waitForTimeout(200);
 await f('pb-f-solidPer','2');t=await p.innerText('#pb-out');
 ok(/\b7\s*Bags of dot and dab adhesive/i.test(t),'boards a bag changed to 2 → 7 bags');
 await p.selectOption('#pb-fix','screw');await p.waitForTimeout(300);
 ok(await p.isVisible('.pb-adj')&&await p.locator('.pb-adj input').count()===10,'⚙ Adjust the figures: a box for each of the 10 figures');
 await f('pb-f-mfPer','4');t=await p.innerText('#pb-out');
 ok(/\b5\s*Bags of Multi-Finish 25 kg \(1 bag every 4 boards\)/i.test(t),'Multi-Finish at 4 boards a bag → 5 bags');
 await f('pb-f-scrW','12');t=await p.innerText('#pb-out');
 ok(/\b577\s*Drywall screws/i.test(t),'wall screws at 12 a m² → 577 screws');
 await p.selectOption('#pb-size','own');await p.waitForTimeout(300);
 await f('pb-bl','3000');await f('pb-bw','1200');t=await p.innerText('#pb-out');
 ok(/\b14\b[\s\S]*Boards 3,000 × 1,200/i.test(t),'own board size 3000 × 1200 → 14 boards');
 await p.screenshot({path:'h811-board.png'});
 await p.click('#pb-usual');await p.waitForTimeout(300);t=await p.innerText('#pb-out');
 ok(await p.inputValue('#pb-f-mfPer')===''&&/1 bag every 3 boards/i.test(t),'↺ Back to the usual figures');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h811: ${bad} failed`:'h811: all passed');await b.close();process.exit(bad?1:0);
})();
