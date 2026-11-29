// In an emergency on each site (made-up site 4 Rolle Road with a map pin near Exmouth): the site page has 🚑 In an
// emergency – Ring 999, the nearest A&E (Royal Devon & Exeter) with Directions from the site and its number, the gas and
// power-cut numbers; ✎ Edit adds the assembly point, first aid kit and first aider, saved on the site for the trades.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+'store["sites/s2"].lat=50.62;store["sites/s2"].lon=-3.41;');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
const OUT='C:/Users/User/AppData/Local/Temp/claude/0ed65cd00fdfb1af/00cdeb7f-6da0-486e-8003-08318ed39e60/scratchpad/';
const SITE='4 Rolle Road, Exmouth';
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000},deviceScaleFactor:1.5});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(s=>{const o=document.getElementById('ohq');if(o)o.hidden=true;const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},SITE);await p.waitForTimeout(600);
 let t=await p.innerText('.emg-card');
 ok(/Ring 999 first/.test(t)&&/Royal Devon & Exeter Hospital/.test(t)&&/0800 111 999/.test(t)&&/105/.test(t),'🚑 In an emergency: 999, the nearest A&E (Royal Devon & Exeter), gas and power-cut numbers');
 const href=await p.getAttribute('.emg-card a.btn.primary','href');
 ok(/google\.com\/maps\/dir\/\?api=1&origin=50\.62%2C-3\.41&destination=Royal%20Devon/.test(href),'Directions from the site to the A&E');
 await p.click('#emg-edit');await p.waitForTimeout(300);
 await p.fill('#emg-meet','Front gate, by the skip');await p.fill('#emg-kit','In the welfare van');await p.fill('#emg-aid','Sam Test');
 await p.click('#f-save');await p.waitForTimeout(800);
 const em=await p.evaluate(()=>window.__st['sites/s2'].emerg);
 ok(em&&em.meet==='Front gate, by the skip'&&em.kit==='In the welfare van'&&em.aider==='Sam Test'&&em.hosp===null,'saved on the site: assembly point, first aid kit, first aider (nearest hospital kept)');
 t=await p.innerText('.emg-card');
 ok(/Assembly point\s+Front gate, by the skip/.test(t)&&/First aider\s+Sam Test/.test(t),'and shown on the card');
 await p.locator('.emg-card').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'emg.png'});
 await p.click('#emg-edit');await p.waitForTimeout(300);
 await p.selectOption('#emg-h','__own');await p.fill('#emg-hn','Test Minor Injuries Unit');await p.fill('#emg-ht','01234 000000');
 await p.click('#f-save');await p.waitForTimeout(800);
 ok(/Test Minor Injuries Unit/.test(await p.innerText('.emg-card')),'a different hospital can be typed for the site');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h717: '+bad+' FAILED':'h717: all passed');
 await b.close();process.exit(bad?1:0)})();
