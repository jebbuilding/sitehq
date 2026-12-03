// A scaffold design from the new client form (made-up client Robin Testclient): Clients › Address book › new client has
// 🪟 Door & window survey and 🏗️ Scaffold design; Scaffold design saves the client, then opens a new design tied to them
// (their name and address filled in), kept with the client.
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
 await p.evaluate(()=>document.querySelector('#tabs .tab[data-t=clients]').click());await p.waitForTimeout(500);
 await p.click('.cl-tab[data-v=book]');await p.waitForTimeout(400);
 await p.click('#cl-new');await p.waitForTimeout(500);
 ok(await p.isVisible('#cf-ws')&&await p.isVisible('#cf-scf'),'the new client form has 🪟 Door & window survey and 🏗️ Scaffold design');
 await p.fill('#cf-main .cfm-f','Robin');await p.fill('#cf-main .cfm-l','Testclient');await p.fill('#cf-ano','7');await p.fill('#cf-astreet','Example Road');await p.fill('#cf-atown','Exmouth');await p.fill('#cf-phone','07700 900123');
 await p.locator('#cf-scf').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'ncl-scf.png'});
 await p.click('#cf-scf');await D.locator('#job').waitFor();await p.waitForTimeout(1200);
 const cl=Object.entries(await p.evaluate(()=>window.__st)).find(([k,v])=>v&&v.kind==='client'&&v.name==='Robin Testclient');
 ok(!!cl,'the client is saved');
 ok(/Robin Testclient/.test(await val('job'))&&/Robin Testclient/.test(await val('client'))&&/7 Example Road/.test(await val('site')),'the scaffold design opens with their name and address');
 const rec=Object.entries(await p.evaluate(()=>window.__st)).find(([k,v])=>/^scaffold\/est-/.test(k));
 ok(rec&&cl&&rec[1].clientId===cl[0].replace('todos/',''),'and it is kept with the client');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h711: '+bad+' FAILED':'h711: all passed');
 await b.close();process.exit(bad?1:0)})();
