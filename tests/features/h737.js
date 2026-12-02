// Behind the walls (made-up photos) – James (Dec 2026): "Before plastering or boarding, the trades snap the pipes,
// cables, steels and insulation. SiteHQ then builds the client a branded handover pack with those photos, the
// certificates, warranties and building control sign-off." Sam's photo form has 🧱 Behind the walls (what's in it,
// which room) and it's saved on the photo; on James's side Sue Jones's 📦 Handover pack counts the behind-the-walls
// photos on 4 Rolle Road and the PDF has a Behind the walls page, room by room; with plastering two days off and no
// such photos, Today says to take them.
const fs=require('fs');const {chromium}=require('playwright');
let src0=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const DD='function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}';
let page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({viewClient});function render() {')
 .replace('async function getFileBlob(id) {','async function getFileBlob(id) {if(window.__blobs[id])return window.__blobs[id];');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
ok(page_src.split(DD).length===2&&page_src.includes('if(window.__blobs[id])return window.__blobs[id];'),'test hooks found');
const trade_src=page_src.replace(DD,'function detailsDone(d){return true}');
let src=src0.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
src=src.replace('upload:async(b)=>(window.__last=b,','upload:async(b)=>{const id="up"+Math.random().toString(36).slice(2);window.__blobs[id]=b;return {id,url:"",sizeBytes:b.size,contentType:b.type}},_x:async(b)=>(window.__last=b,');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const SITE='4 Rolle Road, Exmouth';
(async()=>{const b=await chromium.launch();
 try{
 /* Sam takes a behind-the-walls photo */
 const tctx=await b.newContext({viewport:{width:1000,height:1000}});tctx.setDefaultTimeout(8000);
 const thtml='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(false)+trade_src+'</body></html>';
 await tctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:thtml}):r.abort());
 const t=await tctx.newPage();t.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await t.goto('https://sitehq.test/');await t.waitForTimeout(2200);await t.keyboard.press('Escape');
 await t.evaluate(()=>{window.__S.tab='photos';window.render()});await t.waitForTimeout(500);await t.click('#addP');await t.waitForTimeout(500);
 ok(await t.locator('#p-btw').count()===1&&await t.isHidden('#p-btwf'),'the photo form has 🧱 Behind the walls');
 await t.check('#p-btw');await t.waitForTimeout(200);
 ok(await t.isVisible('#p-btwk')&&await t.isVisible('#p-btwr'),'ticked: what\'s in it and which room');
 await t.setInputFiles('#p-file','fixtures/test.jpg');
 await t.evaluate(()=>{const s=document.getElementById('p-site');if(s.tagName==='SELECT'){const o=[...s.options].findIndex(x=>/Rolle/.test(x.textContent));s.selectedIndex=o>0?o:1}else s.value='4 Rolle Road, Exmouth';s.dispatchEvent(new Event('change'))});
 await t.evaluate(()=>{const s=document.getElementById('p-cat');if(!s.value&&s.options.length>1)s.selectedIndex=1;});
 await t.selectOption('#p-btwk','Cables and electrics');await t.fill('#p-btwr','Test kitchen, wall behind the hob');
 await t.locator('#p-geo').uncheck();
 await t.screenshot({path:'h737-form.png'});
 await t.click('#f-save');await t.waitForTimeout(2500);
 const rec=await t.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>/\/photos\//.test(k)&&v&&v.btw).map(([k,v])=>v));
 ok(rec.length===1&&rec[0].btw.what==='Cables and electrics'&&/behind the hob/.test(rec[0].btw.room),'saved on the photo: what and where');
 await tctx.close();
 /* James: the handover pack */
 const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 const LIBS=[['jspdf.plugin.autotable','autotablepkg/package/dist/jspdf.plugin.autotable.min.js'],['jspdf.umd','jspdfpkg/package/dist/jspdf.umd.min.js']];
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});const l=LIBS.find(([k])=>u.includes(k));if(l)return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(l[1],'utf8')});return r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 const JPG=fs.readFileSync('fixtures/test.jpg').toString('base64');
 /* two behind-the-walls photos from the trades on 4 Rolle Road */
 await p.evaluate(([b64,site])=>{const bl=new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:'image/jpeg'});window.__blobs.btw1=bl;window.__blobs.btw2=bl;const S=window.__S;S.data.photos.emp1=(S.data.photos.emp1||[]).concat([{id:'tb1',site,assetId:'btw1',date:'2026-11-20',takenAt:1,trade:'Electrician',caption:'Test cable runs',btw:{what:'Cables and electrics',room:'Test kitchen'}},{id:'tb2',site,assetId:'btw2',date:'2026-11-21',takenAt:2,trade:'Plumber',btw:{what:'Pipes (water, heating, gas)',room:'Test bathroom'}}]);},[JPG,SITE]);
 await p.evaluate(()=>window.__T().viewClient(window.__S.clients.find(c=>c.id==='c1')));await p.waitForTimeout(700);
 await p.click('#cv-hov');await p.waitForTimeout(600);
 const sh=await p.innerText('#sheet');
 ok(/Behind the walls/.test(sh)&&/2 photos/.test(sh)&&/Test kitchen/.test(sh)&&await p.isChecked('#hov-btw'),'the handover pack counts the 2 behind-the-walls photos (Test kitchen, Test bathroom), ticked to go in');
 await p.locator('#hov-btw').scrollIntoViewIfNeeded();await p.screenshot({path:'h737-pack.png'});
 await p.click('#hov-pdf');await p.waitForTimeout(3500);
 const pdf=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];if(!r)return null;const ab=await r.data.arrayBuffer();let s='';new Uint8Array(ab).forEach(c=>s+=String.fromCharCode(c));return btoa(s)});
 ok(!!pdf,'📄 the pack made');
 if(pdf){fs.writeFileSync('h737.pdf',Buffer.from(pdf,'base64'));const tx=Buffer.from(pdf,'base64').toString('latin1');
  ok(/Behind the walls/.test(tx)&&/Test kitchen/.test(tx)&&/Test bathroom/.test(tx)&&/Cables and electrics/.test(tx)&&(tx.match(/\/Subtype \/Image/g)||[]).length>=1,'the PDF has a Behind the walls page, room by room, with the photos');}
 /* Today: plastering two working days off, no photos yet on another job */
 await p.click('#f-cancel').catch(()=>{});await p.waitForTimeout(300);
 const di=await p.evaluate(()=>{const d=new Date();let k=0;while(k<2){d.setDate(d.getDate()+1);if(d.getDay()%6)k++}return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
 await p.evaluate(s=>{const o=document.getElementById('ohq');if(o)o.hidden=true;const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},'12 Marine Way, Exmouth');await p.waitForTimeout(600);
 await p.evaluate(()=>document.querySelector('.pjtile[data-t=programme]').click());await p.waitForTimeout(500);await p.evaluate(v=>{document.getElementById('pg-start').value=v},di);await p.dispatchEvent('.pg-new[data-t=""]','click');await p.waitForTimeout(1200);
 await p.fill('.pg-tbl .pg-name','Plaster');await p.dispatchEvent('.pg-tbl .pg-name','change');await p.waitForTimeout(800);await p.click('#pg-save');await p.waitForTimeout(1200);
 await p.evaluate(()=>{window.__S.otab='today';window.render()});await p.waitForTimeout(800);
 const td=await p.locator('.bcq-today').count()?await p.innerText('.bcq-today'):'';
 ok(/Behind-the-walls photos before Plaster/.test(td)&&/12 Marine Way/.test(td),'Today: plastering coming up at 12 Marine Way with no behind-the-walls photos – take them');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h737: '+bad+' FAILED':'h737: all passed');
 await b.close();process.exit(bad?1:0)})();
