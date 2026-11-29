// Quiet hours for the trades (made-up trade Sam with a reminder "Fill in your timesheet" from James): opening the app at
// 8pm, nothing pops up (the reminder waits in the app); at 8am the next morning it pops up as usual. James's own app
// isn't quiet.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra='store["sheets/emp1/signoffs/pq1"]={type:"prompt",form:"timesheet",status:"open",created:1,from:"owner",note:"Please send last week"};';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}','function detailsDone(d) {return true;}');
const run=async(b,hour)=>{const ctx=await b.newContext({viewport:{width:900,height:900}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 await ctx.route(/^https?:\/\//,r=>r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.clock.install({time:new Date(2026,11,2,hour,0,0)});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(false)+page_src+'</body></html>');
 await p.clock.runFor(6000);await p.waitForTimeout(500);
 const pop=await p.evaluate(()=>!document.getElementById('sheet').hidden&&/asked you to/.test(document.getElementById('sheet').innerText));
 const banner=/Fill in your timesheet/.test(await p.innerText('body'));
 await ctx.close();return {pop,banner};};
(async()=>{const b=await chromium.launch();
 try{
 const eve=await run(b,20);
 ok(!eve.pop,'8pm: James\'s reminder doesn\'t pop up for Sam');
 ok(eve.banner,'it waits in the app');
 const morn=await run(b,8);
 ok(morn.pop,'8am: it pops up as usual');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h719: '+bad+' FAILED':'h719: all passed');
 await b.close();process.exit(bad?1:0)})();
