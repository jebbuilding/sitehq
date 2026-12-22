// 📍 Each job's own sign-in log (James, Dec 2026, made-up people: "for each job I need to see the sign in logs"). Clock
// fixed at 15 Dec 2026. Sam checked in today and still there; a day last week never signed out; a day whose hours were
// typed in; a visitor; a sign-in that also wrote its hours shows once; Lee, who has left, still shows; another job's
// sign-ins don't. Dates, one person, the register PDF, and changing one. Writes h857-log.png, h857-phone.png, h857.pdf.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra="";
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
const clock='<script>(()=>{const R=Date,off=new R(2026,11,15,10,0,0)-R.now();window.Date=class extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+off)}static now(){return R.now()+off}};})()</'+'script>';
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1150,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','1')}catch(e){}});
 await ctx.route(/^https?:\/\//,r=>r.request().url().includes('jspdf')?r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')}):r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:'<!doctype html><html><head><meta charset=utf8>'+clock+'</head><body>'+fake(true)+page_src+'</body></html>'}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 const w=n=>p.waitForTimeout(n);const SITE='12 Marine Way, Exmouth';const txt=()=>p.innerText('.slg');
 try{await p.goto('https://sitehq.test/');await w(2000);await p.keyboard.press('Escape');
 await p.evaluate(async SITE=>{const S=window.__S,db=S.db;const e=(id,d,x)=>db.doc('sheets/emp1/entries/'+id).set(Object.assign({type:'hours',date:d,job:SITE,start:'08:00',finish:'16:30',breakMin:30,hours:8,created:1},x));
  for(const x of S.data.entries.emp1||[])await db.doc('sheets/emp1/entries/'+x.id).delete();
  for(const x of S.data.signins.emp1||[])await db.doc('sheets/emp1/signins/'+x.id).delete();
  await e('a','2026-12-15',{checkIn:true,actualIn:'07:52',finish:'',open:true,hours:0});
  await e('b','2026-12-08',{checkIn:true,actualIn:'08:03',finish:'',open:true,hours:0});
  await e('c','2026-12-07',{});
  await e('d','2026-12-04',{checkIn:true,actualIn:'08:00',actualOut:'16:00',fromSignIn:'s1'});
  await db.doc('sheets/emp1/signins/s1').set({date:'2026-12-04',site:SITE,in:'08:00',out:'16:00',open:false});
  await e('z','2026-12-03',{job:'4 Beacon Road, Exmouth',checkIn:true,actualIn:'08:00'});
  await db.doc('sheets/emp9').set({name:'Lee Gone',left:true,role:'employee'});
  await db.doc('sheets/emp9/signins/s2').set({date:'2026-10-05',site:SITE,in:'09:00',out:'12:00',open:false,away:3900});
  await db.doc('sheets/'+S.me+'/signins/g1').set({date:'2026-12-08',site:SITE,in:'10:15',out:'11:00',open:false,guest:{name:'Tom Baker',company:'Building control',phone:'01395 000000'}});
 },SITE);await w(700);
 await p.evaluate(s=>{const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},SITE);await w(700);
 const tile=await p.innerText('.pjtile[data-t=signins]');ok(/1 on site now/.test(tile),'the Sign-ins tile on the job: 1 on site now');
 await p.click('.pjtst-b[data-t=signins]');await w(500);
 let t=await txt();
 ok(/On site now: Sam Test \(since 07:52\)/.test(t),'who is there now');
 ok(/Never signed out/.test(t),'a day never signed out is flagged');
 ok((t.match(/Hours typed in, no sign-in/g)||[]).length===1,'typed-in hours say so');
 ok(/Tom Baker/.test(t)&&/Building control/.test(t)&&/Visitor/.test(t),'visitors are in it');
 ok(/Lee Gone/.test(t)&&/2\.4 miles away/.test(t),'someone who has left still shows, with how far away they were');
 const d4=await p.innerText('.slg-d[data-d="2026-12-04"]');ok((d4.match(/Sam Test/g)||[]).length===1&&/8 h/.test(d4),'a sign-in that also wrote the hours shows once');
 ok(await p.locator('.slg-d[data-d="2026-12-03"]').count()===0,'the other job is not in it');
 ok(/3 people · 5 days/.test(t),'3 people over 5 days');
 ok(!(await p.isVisible('#pj-range')),'the page\'s own Period buttons are out of the way');
 await p.screenshot({path:'h857-log.png',fullPage:true});
 await p.click('#slg-pdf');await w(2500);
 const pdf=await p.evaluate(async()=>{const x=(window.__dl||[]).find(x=>/^Sign-in register 2026-10-05 to 2026-12-15/.test(x.filename));return x?[...new Uint8Array(await x.data.arrayBuffer())]:null});if(pdf)fs.writeFileSync('h857.pdf',Buffer.from(pdf));ok(!!pdf,'📄 the register for all of it');
 await p.selectOption('#slg-who',{label:'Tom Baker'});await w(400);ok(await p.locator('.slg-d').count()===1,'one person');
 await p.click('#slg-clear');await w(300);await p.fill('#slg-from','2026-12-07');await w(400);ok(await p.locator('.slg-d').count()===3&&!/Lee Gone/.test(await p.innerText('.slg .day')),'from a date');
 await p.click('.slg-d[data-d="2026-12-08"] .slg-ed >> nth=1');await w(600);ok(await p.inputValue('#form input[value="Tom Baker"]').catch(()=>'')==='Tom Baker','✎ opens that sign-in to change');
 await p.click('#f-cancel');await w(500);
 await p.click('#slg-add');await w(500);await p.selectOption('#sa-who','emp1');ok(/Marine Way/.test(await p.evaluate(()=>document.getElementById('sa-site').value||document.getElementById('form').innerText)),'+ Sign someone in is ready on this job');await p.click('#f-cancel');await w(500);
 await p.setViewportSize({width:390,height:844});await w(500);ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'fits a phone');await p.screenshot({path:'h857-phone.png',fullPage:true});
 }catch(e){console.log('FAIL',e.message);bad++;await p.screenshot({path:'h857-fail.png'}).catch(()=>{});}
 console.log(bad?`h857: ${bad} failed`:'h857: all passed');await b.close();process.exit(bad?1:0);
})();
