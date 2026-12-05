// The site page order (James, Dec 2026: "from the top i want the Period, Overview rfi's, Job address front photo and
// everything in that section, Money on this job button also allow a hide button for money, Then hows the job going,
// Lastest photos, then the rest at the bottom"; made-up site). 🙈 Hide folds Money on this job to one button and takes
// the money out of how the job is going; tapping it brings it back. Writes h797-site.png and h797-hidden.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({projectSites});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1000,height:1300}});const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await ctx.route(/^https?:\/\//,r=>r.abort());
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 if(await p.isVisible('#nl-tog'))await p.evaluate(()=>document.getElementById('nl-tog').click());await p.waitForTimeout(300);
 await p.evaluate(()=>{const S=window.__S;S.otab='projects';S.f.proj=window.__T().projectSites()[0];S.f.projList=false;S.f.pjtab='overview';window.render()});await p.waitForTimeout(800);
 const order=async()=>p.evaluate(()=>{const M=document.getElementById('main');const at=sel=>{const el=M.querySelector(sel);return el?[...M.querySelectorAll('*')].indexOf(el):-1};return {period:at('#pj-range'),tabs:at('.pjtst'),addr:at('.sitesum'),money:at('.jb-msec'),going:at('.jh-card'),photos:at('.pj-latest'),stages:at('.jb-stages'),qr:at('.qrcard'),tiles:at('.pjtile')}});
 const o=await order();
 ok(o.period<o.tabs&&o.tabs<o.addr&&o.addr<o.money&&o.money<o.going&&o.going<o.photos&&o.photos<o.stages&&o.stages<o.qr&&o.qr<o.tiles,'from the top: Period, Overview and RFIs, job address and front photo, Money on this job, how the job is going, latest photos, then the rest');
 const mh=await p.evaluate(()=>document.querySelector('.jb-msec').getBoundingClientRect().height);
 ok(mh<400,'no big gap under the money ('+Math.round(mh)+'px)');
 await p.screenshot({path:'h797-site.png'});
 ok(/Money/.test(await p.innerText('.jh-card')),'how the job is going shows its money too');
 await p.click('#jb-mhide');await p.waitForTimeout(400);
 ok(await p.isVisible('#jb-mshow')&&!(await p.isVisible('.jb-money'))&&!/💷 Money/.test(await p.innerText('.jh-card')),'🙈 Hide: just a 💷 Money on this job button, and no money in how the job is going');
 await p.screenshot({path:'h797-hidden.png'});
 await p.click('#jb-mshow');await p.waitForTimeout(400);
 ok(await p.isVisible('.jb-money')&&await p.isVisible('#jb-mhide'),'tapping it shows the money again');
 console.log(bad?'h797: '+bad+' failed':'h797: all passed'); await b.close();process.exit(bad?1:0);})();