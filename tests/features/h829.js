// 📁 Useful documents in Policies & insurance (made-up file): the folder is there next to Company policies and Insurance;
// + Upload documents can file a document in it, and it shows inside the folder.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({sdEdit});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const S=window.__S;S.otab='policies';S.f.polf='';window.render()});await p.waitForTimeout(500);
 ok(/Useful documents/.test(await p.innerText('.folder[data-f=useful]').catch(()=>'')),'Policies & insurance has a 📁 Useful documents folder');
 await p.screenshot({path:'h829-folders.png'});
 await p.click('#pol-add');await p.waitForTimeout(400);
 ok(await p.locator('#po-cat option[value=useful]').count()===1,'uploading, Useful documents is one of the folders');
 await p.selectOption('#po-cat','useful');
 await p.setInputFiles('#po-file',{name:'Waste carrier licence.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 test')});
 await p.click('#f-save');await p.waitForTimeout(1500);
 const d=await p.evaluate(()=>Object.values(window.__st).find(v=>v&&v.cat==='useful'));
 ok(d&&/Waste carrier licence/.test(d.title||d.fileName),'filed in Useful documents');
 await p.evaluate(()=>{const S=window.__S;S.otab='policies';S.f.polf='useful';window.render()});await p.waitForTimeout(500);
 ok(/Waste carrier licence/.test(await p.innerText('#main')),'it shows inside the folder');
 await p.screenshot({path:'h829-useful.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?`h829: ${bad} failed`:'h829: all passed');await b.close();process.exit(bad?1:0);
})();
