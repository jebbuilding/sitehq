// ✍️ Write a report on the office side (James, Dec 2026: "report in site only shows the reports but no way to write them
// maybe a simple drop down with a list of them all"; made-up details). Reports: a ✍️ Write a report pick list with every
// report – each check and inspection, risk assessment, accident or near miss, tip run – and picking one opens its form;
// a ladder check filled in and saved is in the list; each kind's page has + New too. Writes h808-reports.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 const home=async()=>{await p.evaluate(()=>{const S=window.__S;S.otab='checks';S.f.rcat='';window.render()});await p.waitForTimeout(400);};
 const shut=async()=>{if(await p.isVisible('#f-cancel'))await p.click('#f-cancel');else if(await p.isVisible('.viewer .vclose, #vclose'))await p.click('.viewer .vclose, #vclose');await p.keyboard.press('Escape');await p.waitForTimeout(300);};
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await home();
 ok(await p.isVisible('#rep-write'),'Reports has ✍️ Write a report');
 const opts=await p.$$eval('#rep-write option',a=>a.map(o=>[o.value,o.textContent]));
 console.log('  ',opts.map(o=>o[1]).join(' · '));
 ok(opts.some(o=>o[0]==='vehicle')&&opts.some(o=>o[0]==='ladder')&&opts.some(o=>o[0]==='ra')&&opts.some(o=>o[0]==='incidents')&&opts.some(o=>o[0]==='tip'),'every report is in it ('+(opts.length-1)+')');
 await p.screenshot({path:'h808-reports.png'});
 for(const [v,re] of [['vehicle',/vehicle/i],['ra',/risk/i],['incidents',/accident|near miss|incident/i],['tip',/tip/i],['ladder',/ladder/i]]){
  await home();await p.selectOption('#rep-write',v);await p.waitForTimeout(600);
  const t=await p.evaluate(()=>{const s=document.querySelector('#sheet:not([hidden]), .sheet.open, .viewer:not([hidden])');return s?s.innerText.slice(0,200):''});
  ok(re.test(t),v+': its form opens');
  if(v!=='ladder')await shut();
 }
 await p.fill('#c-asset','Test ladder 3');await p.click('#c-allok');await p.fill('#c-signame','James Test');
 await p.locator('#c-sig').scrollIntoViewIfNeeded();await p.waitForTimeout(100);{const bb=await p.locator('#c-sig').boundingBox();await p.mouse.move(bb.x+20,bb.y+20);await p.mouse.down();await p.mouse.move(bb.x+120,bb.y+60);await p.mouse.up();}
 const yes=p.locator('#sheet button',{hasText:/^Yes$/});if(await yes.count())await yes.first().click();
 await p.click('#f-save');await p.waitForTimeout(1500);
 const saved=await p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>k.includes('/checks/')&&v&&v.asset==='Test ladder 3').map(([k])=>k));
 ok(saved.length===1,'a ladder inspection filled in and saved from the office side ('+saved[0]+')');
 await p.evaluate(()=>{const S=window.__S;S.otab='checks';S.f.rcat='ladder';window.render()});await p.waitForTimeout(500);
 ok(/Test ladder 3/.test(await p.innerText('#main'))&&await p.isVisible('#rep-new'),'it shows on the ladder page, which has + New too');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h808: ${bad} failed`:'h808: all passed');await b.close();process.exit(bad?1:0);
})();
