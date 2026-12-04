// Site page shows the enquiry (made-up client Mrs Test Siteinfo, 3 Test Lane), James Dec 2026: "on the site page of each site
// it should come up with all the information of the job job details and the information that is filled out in job site
// checklist". Her record has what she wants done, budget, timescale, who owns it, the house, job notes and three checklist
// answers; Sites › 3 Test Lane shows them all inside 📋 Job details, and the buttons open the checklist and the client.
// The trades' view of the site doesn't show it. It sits near the top, above the QR codes box (James missed it lower down).
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const J='3 Test Lane, Exmouth';
const extra=`store["sites/sx"]={name:"${J}"};
store["todos/c-si"]={kind:"client",name:"Mrs Test Siteinfo",phone:"07700 900123",site:"${J}",work:"Kitchen extension",desc:"Knock through to the dining room",budget:"£40k",timescale:"Spring",stage:"won",created:1,
 house:{own:"own",type:"semi",built:"1919",listed:"no",occ:["kids"]},
 jobNotes:{text:"Test note: dog in the back garden"},
 siteCheck:{park:{v:"Yes",note:"on the drive"},skip:{v:"On the road (permit)"},drain:{v:"",note:"manhole by the back door"}}};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let page_src=fs.readFileSync('timesheets.html','utf8');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
ok(page_src.includes('const S = {\n  db: null')&&page_src.includes('function render() {'),'test hooks found');
page_src=page_src.replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await ctx.route(/^https?:\/\//,r=>r.abort());
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.evaluate(s=>{const S=window.__S;S.otab='projects';S.f.projList=false;S.f.proj=s;S.f.pjSite=s;S.f.pjtab='overview';window.render()},J);await p.waitForTimeout(600);
 ok(await p.locator('.sei').count()===1,'the site page has 📝 From the enquiry');
 ok(await p.evaluate(()=>{const e=document.querySelector('.sei'),q=[...document.querySelectorAll('#main *')].find(x=>x.children.length<3&&/QR codes for this site/.test(x.textContent));return !!q&&e.getBoundingClientRect().top<q.getBoundingClientRect().top;}),'it is near the top of the site page, above the QR codes and emergency boxes');
 const t=await p.innerText('.sei');
 ok(/Knock through to the dining room/.test(t)&&/£40k/.test(t)&&/Spring/.test(t)&&/Kitchen extension/.test(t),'the job: what she wants done, budget, timescale, the work');
 ok(/They own it/.test(t)&&/1919–1945/.test(t)&&/Children/.test(t),'who owns it and the house');
 ok(/dog in the back garden/.test(t),'🗒️ Job notes');
 ok(/Site checklist/.test(t)&&/Parking for our vans/.test(t)&&/Yes – on the drive/.test(t)&&/On the road \(permit\)/.test(t)&&/manhole by the back door/.test(t),'📋 Site checklist answers, grouped as on the checklist');
 await p.locator('.sei').scrollIntoViewIfNeeded();await p.screenshot({path:'h774-site.png'});
 await p.click('#sei-chk');await p.waitForTimeout(500);
 ok(/Parking for our vans/.test(await p.innerText('body'))&&await p.locator('#sheet:visible, .dimask:visible, #viewer:visible').count()>0,'📋 Change the site checklist opens the checklist');
 await p.keyboard.press('Escape');await p.click('#f-cancel').catch(()=>{});await p.waitForTimeout(300);
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h774: ${bad} failed`:'h774: all passed');await b.close();process.exit(bad?1:0);
})();
