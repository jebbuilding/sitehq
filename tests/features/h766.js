// 📄 Job PDF (made-up client): at the top of the client page from Job to cost onwards, one PDF with the client, the job,
// the notes, the rooms and the checklist; and the same PDF from the estimate for that client (James, Dec 2026).
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('upload:async(b)=>(window.__last=b,{id:"up"+(c++),','upload:async(b)=>(window.__last=b,window.__blobs["up"+c]=b,{id:"up"+(c++),');
const extra='';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;').replace('function render() {','window.render=render;window.__T=()=>({viewClient,sdEdit});function render() {');
const JSPDF=fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8');
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().includes('jspdf')?r.fulfill({status:200,contentType:'application/javascript',body:JSPDF}):r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 /* a made-up client at Job to see, with notes, a room and a checklist answer */
 await p.evaluate(async()=>{await window.__S.db.doc('todos/cj766').set({kind:'client',name:'Pat Jobpack',phone:'07700 900766',email:'pat.jobpack@example.com',address:'7 Test Lane, Exmouth',postcode:'EX8 7ZZ',stage:'enquiry',work:'Extension',desc:'Single-storey rear extension with roof lights',budget:'£40k',timescale:'Spring',created:Date.now(),
   jobNotes:{text:'Access:\nSide gate, narrow',at:Date.now()},rooms:[{id:'r1',name:'Kitchen',l:'4.2',w:'3.1',h:'2.4',todo:'Knock through to the garden'}],siteCheck:{park:'Yes'}});});
 await p.waitForTimeout(600);
 const view=async()=>{await p.evaluate(()=>{const c=(window.__S.clients||[]).find(x=>x.id==='cj766');window.__T().viewClient(c)});await p.waitForTimeout(900);};
 await view();
 ok(!(await p.$('#cv-jpdf')),'no Job PDF button while it is still a Job to see');
 await p.evaluate(()=>window.__S.db.doc('todos/cj766').update({stage:'visit'}));await p.waitForTimeout(500);
 await p.evaluate(()=>document.querySelector('.viewer-close, #fv-close, .vclose')&&document.querySelector('.viewer-close, #fv-close, .vclose').click());
 await view();
 ok(await p.isVisible('#cv-jpdf'),'📄 Job PDF shows at the top once it is a Job to cost');
 const top=await p.evaluate(()=>{const b=document.getElementById('cv-jpdf').getBoundingClientRect();const h=document.querySelector('.cv-acts').getBoundingClientRect();return b.top<h.top});
 ok(top,'…above the Call / Text buttons');
 await p.screenshot({path:'h766-top.png'});
 await p.click('#cv-jpdf');await p.waitForTimeout(3000);
 const dl=await p.evaluate(async()=>{const d=(window.__dl||[]).slice(-1)[0];if(!d)return null;const a=new Uint8Array(await d.data.arrayBuffer());let s='';for(let i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return {fn:d.filename,n:(window.__dl||[]).length,b64:btoa(s)}});
 ok(dl&&/^Job pack Pat Jobpack\.pdf$/.test(dl.fn),'the button makes "Job pack Pat Jobpack.pdf"');
 if(dl){fs.writeFileSync('h766-job.pdf',Buffer.from(dl.b64,'base64'));const t=Buffer.from(dl.b64,'base64').toString('latin1');
   ok(/Job pack/.test(t)&&/The job/.test(t),'…with a Job pack title and The job section');
   ok(/Single-storey rear extension/.test(t)&&/07700 900766/.test(t),'…which has what they want and their phone');
   ok(/Side gate, narrow/.test(t)&&/Kitchen/.test(t),'…then the job notes and the rooms');}
 /* from an estimate for that client */
 await p.evaluate(()=>{const v=document.getElementById('viewer');if(v)v.hidden=true;window.__T().sdEdit({type:'estimate',clientId:'cj766',client:'Pat Jobpack'})});await p.waitForTimeout(900);
 ok(await p.isVisible('#sd-jpdf'),'📄 Job PDF shows on the estimate for that client');
 await p.locator('#sd-jpdf').scrollIntoViewIfNeeded();await p.screenshot({path:'h766-est.png'});
 await p.click('#sd-jpdf');await p.waitForTimeout(3000);
 const n2=await p.evaluate(()=>{const d=(window.__dl||[]).slice(-1)[0];return {n:(window.__dl||[]).length,fn:d&&d.filename}});
 ok(n2.n===dl.n+1&&n2.fn==='Job pack Pat Jobpack.pdf','…and opens the same job pack');
 /* a new estimate with nobody picked has no button until a client is picked */
 await p.evaluate(()=>{window.__T().sdEdit({type:'estimate'})});await p.waitForTimeout(900);
 ok(!(await p.isVisible('#sd-jpdf')),'a new estimate with no client has no Job PDF button');
 await p.selectOption('#sd-cl','cj766');await p.waitForTimeout(300);
 ok(await p.isVisible('#sd-jpdf'),'…until the client is picked');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h766: '+bad+' FAILED':'h766: all passed');
 await b.close();process.exit(bad?1:0)})();
