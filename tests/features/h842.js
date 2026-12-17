// 📦 Delivery notes (made-up people, sites and merchants). James, Dec 2026: "where they upload receipts allow them to upload a
// material/delivery note that stores it somewhere else but they have to state the job it was to." Trades: Receipts › 📦 Add a
// delivery note (photo and job needed); it isn't a receipt. James: the job's page › 📦 Delivery notes, ✔ Checked. Writes h842*.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const DD='function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}';
const OLD='const smvIsOld = () => /(^|\\.)claude(usercontent)?\\.(ai|com)$/i.test(location.hostname || "");';
let page_src=fs.readFileSync('timesheets.html','utf8');
ok(page_src.includes('const S = {\n  db: null')&&page_src.includes(DD)&&page_src.split(OLD).length===2,'test hooks found');
page_src=page_src.replace(OLD,'const smvIsOld = () => window.__old === true;').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
const pad=n=>String(n).padStart(2,'0');const fmt=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const lastDay=(()=>{const d=new Date();d.setDate(d.getDate()-1);while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()-1);return fmt(d)})();
const before=(()=>{const d=new Date(lastDay+'T12:00');d.setDate(d.getDate()-1);while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()-1);return fmt(d)})();
const page=async(ctx,owner,old)=>{const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+(old?'<script>window.__old=true</script>':'')+fake(owner)+(owner?page_src:page_src.replace(DD,'function detailsDone(d){return true}'))+'</body></html>');await p.waitForTimeout(2300);await p.keyboard.press('Escape');return p;};
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAFElEQVR4nGP8z8DAwMDAxMDAwMAAAB0ABwV6s2sAAAAASUVORK5CYII=','base64');
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.abort());
 const t=await page(ctx,false,false);
 const site=await t.evaluate(()=>window.__S.sites[0].name);
 await t.evaluate(()=>{const S=window.__S;S.tab='receipts';window.render()});await t.waitForTimeout(500);
 ok(await t.isVisible('#newDn')&&await t.isVisible('#newRc'),'Receipts: 📦 Add a delivery note next to + Add a receipt');
 await t.click('#newDn');await t.waitForTimeout(400);
 ok(/Add a delivery note/.test(await t.innerText('#sheettitle')),'the delivery note form');
 await t.click('#f-save');await t.waitForTimeout(300);
 ok(/photo of the delivery note/i.test(await t.innerText('#sheet')),'needs the photo');
 await t.setInputFiles('#dnt-file',{name:'delivery.png',mimeType:'image/png',buffer:PNG});
 await t.evaluate(()=>{const s=document.getElementById('dnt-site');if(s.tagName==='SELECT'){const o=document.createElement('option');o.value='';s.prepend(o);}s.value='';});
 await t.click('#f-save');await t.waitForTimeout(300);
 ok(/which job/i.test(await t.innerText('#sheet')),'and which job it was delivered to – it won\'t save without it');
 await t.evaluate(s=>{const e=document.getElementById('dnt-site');e.value=s;},site);
 if(!(await t.evaluate(()=>document.getElementById('dnt-site').value)))await t.selectOption('#dnt-site',{index:1});
 await t.fill('#dnt-sup','Test Merchants');await t.fill('#dnt-notes','2 bags of cement short');
 await t.screenshot({path:'h842-form.png'});
 await t.click('#f-save');await t.waitForTimeout(1500);
 const recs=await t.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>/^sheets\/emp1\/invoices\/dn-/.test(k)).map(([k,v])=>v));
 const dn=recs[0];
 ok(recs.length===1&&dn.kind==='delnote'&&dn.site&&dn.supplier==='Test Merchants'&&dn.fileId,'saved as a delivery note with the photo, the job and who from');
 const main=await t.innerText('#main');
 ok(/Delivery notes you've sent/.test(main)&&/Test Merchants/.test(main)&&/2 bags of cement short/.test(main),'shows under "📦 Delivery notes you\'ve sent"');
 ok(!(await t.evaluate(()=>[...document.querySelectorAll('#main .rc')].some(r=>/Test Merchants/.test(r.innerText)))),'and not as a receipt');
 await t.screenshot({path:'h842-trade.png'});
 const dsite=dn.site,dcopy=dn;
 await t.close();
 /* James: on the job's page */
 const p=await page(ctx,true,false);
 /* each test page has its own made-up database: put Sam's note in James's */
 await p.evaluate(async d=>{await window.__S.db.doc('sheets/emp1/invoices/dn-t1').set(d)},dcopy);await p.waitForTimeout(500);
 await p.evaluate(()=>{const S=window.__S;S.otab='receipts';window.render()});await p.waitForTimeout(400);
 ok(!/Test Merchants/.test(await p.innerText('#main')),'James\'s receipts list doesn\'t include it');
 await p.evaluate(s=>{const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjSite=s;S.f.pjtab='delnotes';S.f.range='all';window.render()},dsite);await p.waitForTimeout(700);
 let m=await p.innerText('#main');
 ok(/Delivery notes for this job/.test(m)&&/Test Merchants/.test(m)&&/Sam Test/.test(m)&&/2 bags of cement short/.test(m),'the job\'s page › 📦 Delivery notes: from Sam, Test Merchants, 2 bags short');
 await p.check('.dnt-chk');await p.waitForTimeout(500);
 ok(await p.evaluate(()=>Object.entries(window.__st).find(([k])=>/^sheets\/emp1\/invoices\/dn-/.test(k))[1].checked===true),'✔ Checked is saved');
 await p.locator('.dnt-row').first().screenshot({path:'h842-owner.png'});
 ok(await p.locator('.dnt-open').count()===1,'Open delivery note button');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h842: ${bad} failed`:'h842: all passed');await b.close();process.exit(bad?1:0);
})();
