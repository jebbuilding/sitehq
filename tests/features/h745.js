// The Job Pack Estimator's new job from an enquiry (made-up client) – James (Dec 2026): "in estimating does the job and
// documents take the information from a new enquiry" – "Yes, add it". In SiteHQ the estimator's ＋ New job asks which
// enquiry to start from (enquiries first; or a blank job), shows who, where, what and how many files will come with it;
// the job gets the client, the site address and what they want, and the enquiry's plans and photos are added to its
// Job & documents. A blank job is still a blank job.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {')
 .replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1180,height:900}});ctx.setDefaultTimeout(10000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 /* a made-up enquiry with its plans (a text file) and a photo */
 await p.evaluate(async()=>{
  const png=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0));
  window.__blobs.plansA=new Blob(['Ground floor plan. Loft: 6.2 m x 4.1 m. Dormer to rear.'],{type:'text/plain'});
  window.__blobs.photoB=new Blob([png],{type:'image/png'});
  await window.__S.db.doc('todos/cl-test745').set({kind:'client',name:'Test Enquiry Person',stage:'enquiry',phone:'07000 000000',address:'5 Test Lane\nExmouth',postcode:'EX8 1AA',work:'Loft conversion',desc:'Rear dormer with an en-suite',budget:'£40,000',docs:[{assetId:'plansA',name:'Loft plans.txt',type:'text/plain'}],media:[{id:'photoB',kind:'photo'}],created:Date.now()});
  await window.__S.db.doc('todos/cl-test745b').set({kind:'client',name:'Test Lost Person',stage:'lost',work:'Old job',created:Date.now()});
 });
 await p.waitForTimeout(600);
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='estim';window.render()});await p.waitForTimeout(500);
 await p.click('#ejp-go');await p.waitForTimeout(2500);
 const frame=p.frames().find(f=>f!==p.mainFrame());
 await frame.click('#homeNew');await p.waitForTimeout(500);
 const opts=await frame.$$eval('#nj-enq option',o=>o.map(x=>x.textContent));
 ok(/^Test Enquiry Person – Loft conversion – /.test(opts[0]||''),'＋ New job asks which enquiry: the newest enquiry first ('+opts[0]+')');
 ok(opts.some(t=>t==='A blank job')&&!opts.some(t=>/Test Lost Person/.test(t)),'…or a blank job; lost enquiries aren\'t offered');
 const what=await frame.innerText('#nj-what');
 ok(/Test Enquiry Person/.test(what)&&/5 Test Lane, Exmouth, EX8 1AA/.test(what)&&/Rear dormer/.test(what)&&/Their budget: £40,000/.test(what)&&/2 drawings, photos and documents/.test(what),'it shows who, where, what they want and that 2 files come with it');
 await frame.click('#sheetForm button[type=submit]');await p.waitForTimeout(3000);
 const j=await frame.evaluate(()=>{const j=S.jobs[0];return {title:j.title,client:j.client,address:j.address,summary:j.summary,from:j.fromEnq,docs:j.docs.map(d=>d.name+':'+d.status),tab:S.tab}});
 console.log(JSON.stringify(j));
 ok(j.title==='Loft conversion'&&j.client==='Test Enquiry Person'&&j.address==='5 Test Lane, Exmouth, EX8 1AA','the new job has the client, the job and the site address');
 ok(j.summary==='Rear dormer with an en-suite'&&j.from.budget==='£40,000','…and what they want as its scope of works; their budget kept with it but off the quote');
 ok(j.from&&j.from.clientId==='cl-test745','…and remembers which enquiry it came from');
 ok(j.docs.some(d=>/^Loft plans\.txt:ready$/.test(d))&&j.docs.some(d=>/^Photo 1\.jpg:/.test(d)),'the enquiry\'s plans and photo are on its Job & documents, read');
 ok(j.tab==='docs'&&/Loft plans\.txt/.test(await frame.innerText('#tab-docs')),'it opens on Job & documents, showing them');
 await p.screenshot({path:'h745-enquiry-job.png'});
 /* a blank job is still blank */
 await frame.evaluate(()=>{setTab('home')});await p.waitForTimeout(300);
 await frame.click('#homeNew');await p.waitForTimeout(400);
 await frame.selectOption('#nj-enq','');await p.waitForTimeout(200);
 ok(/An empty job/.test(await frame.innerText('#nj-what')),'a blank job says so');
 await frame.click('#sheetForm button[type=submit]');await p.waitForTimeout(800);
 const j2=await frame.evaluate(()=>({title:S.jobs[0].title,client:S.jobs[0].client,docs:S.jobs[0].docs.length}));
 ok(j2.title==='New job'&&!j2.client&&!j2.docs,'…and starts empty, as before');
 /* the picture of the choice */
 await frame.evaluate(()=>{setTab('home')});await p.waitForTimeout(300);
 await frame.click('#homeNew');await p.waitForTimeout(500);
 await p.screenshot({path:'h745-choose.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h745: '+bad+' FAILED':'h745: all passed');
 await b.close();process.exit(bad?1:0)})();
