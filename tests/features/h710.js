// Scaffold designer tied to estimating (made-up job 4 Rolle Road, client Sue Jones; Test Builders Ltd): the Costing's
// 🧾 Put this price on an estimate makes a new draft estimate with a Scaffolding section (the runs at the rate, each
// extra); a second tap offers that estimate and replaces the section rather than adding it twice. The designer opens
// from an estimate (🏗️ Scaffold design), from Estimating and from Forms.
// 7 the libraries come from SiteHQ's loaders (served offline here) – nothing else is fetched.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
/* uploads kept, so pictures saved as files can be read back (as h538) */
src=src.replace('upload:async(b)=>(window.__last=b,','upload:async(b)=>{const id="up"+Math.random().toString(36).slice(2);window.__blobs[id]=b;return {id,url:"",sizeBytes:b.size,contentType:b.type}},_x:async(b)=>(window.__last=b,');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {')
 .replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;')
 /* the tools-list entry's own function, to open it as Jobs & clients › Vans, tools and plant does */
 .replace('async function scfPick() {','window.__scfPick=scfPick;async function scfPick() {').replace('function scfBlank() {','window.__scfBlank=scfBlank;function scfBlank() {');
const SITE='4 Rolle Road, Exmouth',SITE2='9 Test Lane, Exmouth';
const LIBS=[['three.min','threepkg/package/build/three.min.js'],['jspdf.plugin.autotable','autotablepkg/package/dist/jspdf.plugin.autotable.min.js'],['jspdf.umd','jspdfpkg/package/dist/jspdf.umd.min.js'],['pdf.worker','pdfjspkg/package/build/pdf.worker.min.js'],['pdf.min','pdfjspkg/package/build/pdf.min.js']];
const fetched=[],blocked=[];
const route=ctx=>ctx.route(/^https?:\/\//,r=>{const u=r.request().url();const l=LIBS.find(([k])=>u.includes(k));if(l){fetched.push(l[0]);return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(l[1],'utf8')})}if(!/fonts\.(googleapis|gstatic)|api\.postcodes\.io|api\.open-meteo\.com/.test(u))blocked.push(u);return r.abort()});
const OUT='C:/Users/User/AppData/Local/Temp/claude/0ed65cd00fdfb1af/00cdeb7f-6da0-486e-8003-08318ed39e60/scratchpad/';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1280,height:950}});ctx.setDefaultTimeout(10000);await route(ctx);
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const S=window.__S;await S.db.doc('settings/app').update({company:{name:'Test Builders Ltd',address:'1 Test Street, Testtown TT1 1TT',phone:'01234 567890',email:'office@example.com',website:'www.example.com'}});await S.db.doc('sites/s9').set({name:'9 Test Lane, Exmouth'});
  const u=window.claude.use;window.__uses=[];window.claude.use=n=>{window.__uses.push(n);return u(n)}});
 await p.waitForTimeout(500);
 const D=p.locator('#scf-host');const val=id=>D.locator('#'+id).inputValue();
 const openJob=async(site)=>{await p.evaluate(s=>{const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},site);await p.waitForTimeout(600);await p.click('#jb-scaf');await D.locator('#job').waitFor();await p.waitForTimeout(800)};
 const close=async()=>{await p.click('#viewer-close');await p.waitForTimeout(1200)};
 await openJob(SITE);
 await D.locator('#q_go').click();await p.waitForTimeout(1500);
 await D.locator('#crate').fill('12');await D.locator('#crate').dispatchEvent('input');await p.waitForTimeout(300);
 await D.locator('#cxadd').click();await p.waitForTimeout(200);
 await D.locator('[data-ci="0"][data-cf="d"]').fill('Chimney scaffold');await D.locator('[data-ci="0"][data-cf="d"]').dispatchEvent('input');
 await D.locator('[data-ci="0"][data-cf="a"]').fill('250');await D.locator('[data-ci="0"][data-cf="a"]').dispatchEvent('input');await p.waitForTimeout(300);
 const k=await p.evaluate(()=>{const S=window.__scaf.state();const runs=S.blocks.filter(b=>b.type==='run');return runs.reduce((t,b)=>t+(+b.len||0),0)});
 ok(k>10&&await D.locator('#ctoest').isVisible(),'Costing has 🧾 Put this price on an estimate ('+k.toFixed(1)+' m of runs)');
 await D.locator('#ctoest').click();await p.waitForTimeout(1500);
 const ests=()=>p.evaluate(()=>Object.values(window.__st).filter(x=>x&&x.kind==='sale'&&x.type==='estimate'));
 let E=await ests();
 const sl=E[0]?E[0].lines.filter(l=>l.scf):[];
 ok(E.length===1&&E[0].site===SITE&&E[0].clientId==='c1'&&E[0].status==='draft'&&sl.length===3&&sl[0].h&&Math.abs(sl[1].a-Math.round(k*12*100)/100)<0.02&&/Chimney scaffold/.test(sl[2].d)&&sl[2].a===250,'a new draft estimate for Sue Jones: Scaffolding, '+(sl[1]&&sl[1].a)+' for the runs at £12/m, Chimney scaffold £250');
 ok(await p.isVisible('#sd-no'),'the estimate opens to check and send');
 await p.screenshot({path:OUT+'scf-est.png'});
 ok(await p.isVisible('#sd-scf'),'the estimate has 🏗️ Scaffold design – back to the designer');
 await p.click('#sd-scf');await D.locator('#crate').waitFor();await p.waitForTimeout(800);
 ok((await val('crate'))==='12','the design is still there, rate £12');
 /* again: offered the open estimate, and the section is replaced, not doubled */
 await D.locator('#crate').fill('15');await D.locator('#crate').dispatchEvent('input');await p.waitForTimeout(300);
 await D.locator('#ctoest').click();await p.waitForTimeout(600);
 ok(await p.isVisible('.scf-ep[data-id]:not([data-id=""])'),'the second time it offers the open estimate');
 await p.screenshot({path:OUT+'scf-est-pick.png'});
 await p.click('.scf-ep[data-id]:not([data-id=""])');await p.waitForTimeout(1500);
 E=await ests();
 const sl2=E[0].lines.filter(l=>l.scf);
 ok(E.length===1&&sl2.length===3&&Math.abs(sl2[1].a-Math.round(k*15*100)/100)<0.02,'the same estimate, the scaffolding replaced at £15/m (not added twice)');
 ok(await p.isVisible('#sd-scf'),'the estimate has 🏗️ Scaffold design');
 await p.click('#sd-scf');await p.waitForTimeout(1500);
 ok(await D.locator('#job').isVisible()&&(await val('site'))!=='','🏗️ Scaffold design on the estimate opens the job\'s design');
 await close();
 /* Estimating and Forms */
 const subs=await p.evaluate(()=>{const S=window.__S;S.otab='sec-estim';window.render();return [...document.querySelectorAll('#main [data-s]')].map(b=>b.dataset.s)});
 ok(subs.includes('scf-est'),'Estimating lists 🏗️ Scaffold designer');
 await p.evaluate(()=>{const S=window.__S;S.otab='jobs';window.render()});await p.waitForTimeout(400);
 ok(await p.isVisible('#scf-forms'),'Forms has 🏗️ Scaffold design');
 await p.click('#scf-forms');await p.waitForTimeout(1000);
 ok(await p.isVisible('.scf-home .scf-hopen'),'it opens on the saved designs');
 await p.click('#scf-h-new');await p.waitForTimeout(1500);
 ok(await D.locator('#crate').count()===1,'and ＋ New design opens the designer');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h710: '+bad+' FAILED':'h710: all passed');
 await b.close();process.exit(bad?1:0)})();
