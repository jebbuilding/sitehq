// Scaffold designer opens on the saved designs (made-up data) – James (Dec 2026): "scaffolder designer should first start
// with the design I have already design and then a tab for a new one like other places". 🏗️ Scaffold designer (Today,
// Estimating, Forms) opens on 📂 My designs – the newest first, the last 7 with Show all, a search, 🗑 on each – and
// ＋ New design opens a blank one. Tapping a design opens it.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
const LIBS=[['three.min','threepkg/package/build/three.min.js'],['jspdf.plugin.autotable','autotablepkg/package/dist/jspdf.plugin.autotable.min.js'],['jspdf.umd','jspdfpkg/package/dist/jspdf.umd.min.js']];
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1180,height:950}});ctx.setDefaultTimeout(10000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});const l=LIBS.find(([k])=>u.includes(k));if(l)return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(l[1],'utf8')});return r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const db=window.__S.db,t=Date.now();
  for(let i=1;i<=9;i++)await db.doc('scaffold/est-t'+i).set({name:'Test scaffold '+i,data:{blocks:[]},updated:t-(10-i)*60000});
 });
 /* Forms › 🏗️ Scaffold design */
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;const S=window.__S;S.otab='jobs';window.render()});await p.waitForTimeout(500);
 await p.click('#scf-forms');await p.waitForTimeout(1000);
 const names=()=>p.$$eval('.scf-hopen b',x=>x.map(e=>e.textContent));
 let n=await names();
 ok(await p.isVisible('.scf-home')&&n.length===7&&n[0]==='Test scaffold 9'&&n[6]==='Test scaffold 3','it opens on 📂 My designs: the last 7, newest first');
 ok(/Show all 9/.test(await p.innerText('#scf-h-more'))&&await p.isVisible('#scf-h-new'),'…with Show all 9, and ＋ New design');
 await p.screenshot({path:'h754-home.png'});
 await p.click('#scf-h-more');await p.waitForTimeout(300);
 ok((await names()).length===9,'Show all shows them all');
 await p.fill('#scf-h-q','scaffold 4');await p.waitForTimeout(300);
 ok((await names()).join()==='Test scaffold 4','search finds one');
 await p.fill('#scf-h-q','');await p.waitForTimeout(300);
 const del=p.locator('.scf-hrow').filter({hasText:'Test scaffold 9'}).locator('.scf-hdel');
 await del.click();await p.waitForTimeout(200);ok(/Tap again/.test(await del.innerText()),'🗑 asks again');
 await del.click();await p.waitForTimeout(600);
 ok(!(await names()).includes('Test scaffold 9')&&!(await p.evaluate(()=>!!window.__st['scaffold/est-t9'])),'…then it\'s deleted');
 /* open one */
 await p.locator('.scf-hopen').filter({hasText:'Test scaffold 8'}).click();await p.waitForTimeout(2500);
 const D=p.locator('#scf-host');
 ok(await D.locator('#job').count()===1&&/Test scaffold 8/.test(await D.locator('#job').inputValue()),'tapping a design opens it in the designer');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h754: '+bad+' FAILED':'h754: all passed');
 await b.close();process.exit(bad?1:0)})();
