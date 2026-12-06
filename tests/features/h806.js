// ↺ Start again on every calculator tab (James, Dec 2026: "in calculator allow a start again or clear button in red on
// each tab in calculator"; made-up sizes). On each tab a number typed into the first box goes back to blank with the red
// ↺ Start again; starting one tab again leaves the other tabs' numbers alone. Writes h806-calc.png.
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
 const first=()=>p.locator('#calcbody input[type=text]:visible, #calcbody input:not([type]):visible, #calcbody input[inputmode]:visible').first();
 const modes=await p.$$eval('.calcmodes button',a=>a.map(b=>b.dataset.m));
 for(const m of modes){
  if(m==='spans'||m==='mat')continue;
  await p.click(`.calcmodes button[data-m=${m}]`);await p.waitForTimeout(400);
  if(!(await first().count())){ok(false,m+': no box found');continue;}
  ok(await p.isVisible('#calc-reset')&&/Start again/.test(await p.innerText('#calc-reset'))&&await p.evaluate(()=>getComputedStyle(document.getElementById('calc-reset')).backgroundColor)!=='rgba(0, 0, 0, 0)','the red ↺ Start again is on '+m);
  const f=first();await f.fill('1234');await f.dispatchEvent('input');await f.dispatchEvent('change');await p.waitForTimeout(250);
  if(m==='area')await p.screenshot({path:'h806-calc.png'});
  await p.click('#calc-reset');await p.waitForTimeout(400);
  const v=await first().inputValue();
  ok(v!=='1234',m+': ↺ Start again empties it ('+JSON.stringify(v)+')');
 }
 await p.click('.calcmodes button[data-m=area]');await p.waitForTimeout(300);
 await first().fill('2400');await first().dispatchEvent('input');await p.waitForTimeout(200);
 await p.click('.calcmodes button[data-m=vol]');await p.waitForTimeout(300);
 await first().fill('999');await first().dispatchEvent('input');await p.waitForTimeout(200);
 await p.click('#calc-reset');await p.waitForTimeout(300);
 await p.click('.calcmodes button[data-m=area]');await p.waitForTimeout(300);
 ok(await first().inputValue()==='2400','starting Volume again leaves Area\'s numbers alone');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h806: ${bad} failed`:'h806: all passed');await b.close();process.exit(bad?1:0);
})();
