// Roll call → times (made-up people): Sam is checked in on site today; On site now lists him with ⏱ Times, which opens
// his month of timesheets.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const pad=n=>String(n).padStart(2,'0');const d=new Date();const today=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const extra=`store["sheets/emp1/entries/rc1"]={type:"hours",date:"${today}",job:"4 Rolle Road, Exmouth",start:"07:30",open:true,created:1};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('function openRollCall() {','window.__roll=openRollCall;function openRollCall() {');
const OUT='C:/Users/User/AppData/Local/Temp/claude/0ed65cd00fdfb1af/00cdeb7f-6da0-486e-8003-08318ed39e60/scratchpad/';
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1000,height:800},deviceScaleFactor:1.5});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>window.__roll());await p.waitForTimeout(400);
 ok(/Sam Test/.test(await p.innerText('#viewer-body'))&&await p.isVisible('.rc-times[data-w=emp1]'),'On site now lists Sam with ⏱ Times');
 await p.screenshot({path:OUT+'roll-times.png'});
 await p.click('.rc-times[data-w=emp1]');await p.waitForTimeout(500);
 ok(await p.isVisible('#viewer-body .pmhead')&&/Sam Test/.test(await p.innerText('#viewer-body .pmhead')),'⏱ Times opens his month of timesheets');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h714: '+bad+' FAILED':'h714: all passed');
 await b.close();process.exit(bad?1:0)})();
