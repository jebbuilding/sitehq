// ◧ Two screens (made-up data) – James (Dec 2026): "can you do dual screens for for everything incase i need to see 2
// things at once". ◧ Two screens at the top opens a second, whole SiteHQ on the right half: the same data, any page,
// worked on its own (here Estimating on the right while Today stays on the left); what's saved on one side is there on
// the other. The second screen has no ◧ of its own. ✕ closes it and ◧ brings it back where it was. The side panel's
// list offers it too, alongside the enquiries. On a phone it sits along the bottom.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1366,height:900}});ctx.setDefaultTimeout(10000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='today';window.render()});await p.waitForTimeout(500);
 ok(await p.isVisible('#dual-btn'),'◧ Two screens is at the top');
 await p.click('#dual-btn');await p.waitForTimeout(500);
 ok(await p.isVisible('#sbs .dual-frame')&&(await p.inputValue('#sbs-pick'))==='__app','it opens a second screen in the side panel');
 const pb=await p.locator('#sbs').boundingBox();
 ok(pb&&Math.abs(pb.width-683)<4,'…half the width ('+(pb&&Math.round(pb.width))+' of 1366)');
 /* the copy starts */
 let fr=null;for(let i=0;i<40&&!fr;i++){await p.waitForTimeout(250);fr=p.frames().find(f=>f!==p.mainFrame());}
 await p.waitForFunction(()=>{const f=document.querySelector('#sbs .dual-frame');try{return f&&f.contentWindow.__S&&f.contentWindow.__S.db&&f.contentDocument.querySelector('#main').textContent.length>50}catch(e){return false}},null,{timeout:20000}).catch(()=>{});
 ok(fr&&await fr.evaluate(()=>!!(window.__S&&window.__S.owner&&document.documentElement.classList.contains('dual-copy'))),'the second screen is the whole app, signed in as you');
 ok(fr&&!(await fr.locator('#dual-btn').count()),'…without a ◧ of its own');
 /* a different page on each side */
 await fr.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='estim';window.render()});await p.waitForTimeout(600);
 ok(await fr.isVisible('#csh-new')&&(await p.evaluate(()=>window.__S.otab))==='today','Estimating on the right, Today still on the left');
 /* the same data */
 await fr.click('#csh-new');await p.waitForTimeout(600);
 await fr.fill('#csh [data-cf=name]','Test two screens sheet');await p.waitForTimeout(1500);
 ok(await p.evaluate(()=>Object.values(window.__st).some(v=>v&&v.kind==='costsheet'&&v.name==='Test two screens sheet')),'what\'s saved on the right is saved for the left too');
 await p.screenshot({path:'h750-two.png'});
 /* close and back */
 await p.click('#sbs-x');await p.waitForTimeout(300);
 ok(!(await p.isVisible('#sbs'))&&!(await p.evaluate(()=>document.body.classList.contains('sbs-on'))),'✕ closes it');
 await p.click('#dual-btn');await p.waitForTimeout(400);
 ok(await fr.isVisible('#csh')&&(await fr.inputValue('#csh [data-cf=name]'))==='Test two screens sheet','◧ brings it back where it was');
 /* the list offers enquiries too */
 const opts=await p.$$eval('#sbs-pick option',o=>o.map(x=>x.value));
 ok(opts[0]==='__app','the panel\'s list has the second screen first');
 /* phone */
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(400);
 const pb2=await p.locator('#sbs').boundingBox();
 ok(pb2&&pb2.y>350&&pb2.width>380,'on a phone it sits along the bottom');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h750: '+bad+' FAILED':'h750: all passed');
 await b.close();process.exit(bad?1:0)})();
