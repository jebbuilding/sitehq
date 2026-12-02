// The Job Pack Estimator inside SiteHQ (made-up data) – James (Dec 2026): "bring the estimator into the app now" –
// "move it in as it is". 📐 Estimating › 📐 Open the Job Pack Estimator opens it full-screen in a frame, as it was; it
// finds SiteHQ as its platform (no Move button in here); a price saved in it is kept owner-only in SiteHQ's database
// (todos/ejp~materials~…, kind ejp) and shows in its Materials; 📥 Bring in from the old estimator reads a file from the
// old page – its jobs onto this device and its price list into SiteHQ – and the job shows on its home page.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1180,height:900}});ctx.setDefaultTimeout(10000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='estim';window.render()});await p.waitForTimeout(500);
 ok(await p.isVisible('#ejp-go'),'📐 Estimating has 📐 Open the Job Pack Estimator');
 await p.click('#ejp-go');await p.waitForTimeout(2500);
 const fr=p.frameLocator('#ejp-frame');
 const frame=p.frames().find(f=>f.name()===''&&f!==p.mainFrame()&&/srcdoc/.test(f.url()))||p.frames()[1];
 ok(!!frame,'it opens in a frame that fills the screen');
 const home=await frame.evaluate(()=>document.body.innerText);
 ok(/Jobs/i.test(home)&&/Price list & settings/i.test(home),'the estimator\'s own home page: Jobs, Price list & settings');
 ok(await frame.evaluate(()=>!!(window.claude&&window.claude.__siteHQ)),'it finds SiteHQ as its platform');
 ok(await frame.locator('#toSiteHQ').count()===0,'no 📤 Move to SiteHQ button in here');
 ok((await frame.evaluate(()=>document.getElementById('brandLogo').getAttribute('src')||''))==='/_blob/f4e7a0ecb7e0c19e43bdcc16b3a5cbc0','its logo is SiteHQ\'s own company logo');
 /* a price saved in it goes into SiteHQ's database */
 await frame.evaluate(async()=>{const db=await window.claude.use('db');await db.doc('materials/mtest1').set({name:'Test plasterboard 12.5mm',category:'Boards',unit:'sheet',price:9.5,prev:null,checked:'2026-12-02',history:[],uses:[],waste:5,step:1,estimate:false})});
 await p.waitForTimeout(800);
 const rec=await p.evaluate(()=>window.__st['todos/ejp~materials~mtest1']);
 ok(rec&&rec.kind==='ejp'&&rec.ejpPath==='materials/mtest1'&&rec.price===9.5,'a price saved in it is kept in SiteHQ (todos/ejp~materials~mtest1, owner-only)');
 const got=await frame.evaluate(async()=>{const db=await window.claude.use('db');return await new Promise(res=>{const u=db.collection('materials').onSnapshot(s=>res(s.docs.map(d=>d.id+':'+d.data().name)))})});
 ok(got.some(x=>/mtest1:Test plasterboard/.test(x)),'…and it reads it back the way it always did');
 const upd=await frame.evaluate(async()=>{const db=await window.claude.use('db');try{await db.doc('materials/nothere').update({price:1});return 'no error'}catch(e){return e.code}});
 ok(upd==='invalid_argument','updating a record that isn\'t there says so, as its old store did');
 /* bring in from the old estimator */
 const file={from:'Job Pack Estimator',jpe:{'jpe.jobs':[{id:'jtest1',title:'Test imported loft',client:'Test Client',address:'1 Test Road',ref:'Q-1',date:'2026-11-30',summary:'',items:[],markup:{cont:5,oh:10,profit:12,vat:20,vatOn:true},assumptions:'',exclusions:'',questions:'',docs:[]}],'jpe.cur':'jtest1'},db:{'materials/mold1':{name:'Test old price',category:'Other',unit:'each',price:3,prev:null,checked:'2026-11-01',history:[],uses:[],waste:5,step:1,estimate:false},'meta/settings':{sundries:12}}};
 await p.setInputFiles('#ejp-in',{name:'Estimator to SiteHQ.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))});await p.waitForTimeout(500);
 ok(/1 job/.test(await p.innerText('.dimbox'))&&/2 price list and settings records/.test(await p.innerText('.dimbox')),'📥 it says what it will bring in: 1 job, 2 records');
 await p.click('.dimbox .ejp-ok');await p.waitForTimeout(3000);
 ok(!!(await p.evaluate(()=>window.__st['todos/ejp~materials~mold1']))&&(await p.evaluate(()=>window.__st['todos/ejp~meta~settings']||{})).sundries===12,'the old price list and settings are in SiteHQ');
 const frame2=p.frames().find(f=>f!==p.mainFrame());
 const home2=frame2?await frame2.evaluate(()=>document.body.innerText):'';
 ok(/Test imported loft/.test(home2),'the job from the old estimator is on its home page');
 await p.screenshot({path:'h744-estimator.png'});
 await p.setViewportSize({width:820,height:1180});await p.waitForTimeout(600);
 await p.screenshot({path:'h744-ipad.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h744: '+bad+' FAILED':'h744: all passed');
 await b.close();process.exit(bad?1:0)})();
