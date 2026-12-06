// 📷 Photo of each van and digger, and 📍 Photo plan on a site (James, Dec 2026: "Van, digger, tool photo to go with
// report/survey" and "upload the plan of the works/property and you choose a position on it that you then take a
// picture of, so you know where it was taken and for what reason, like pipe run or cables"; made-up details).
// Setup: the van's 📷 Photo button takes a photo, kept on the van; a van check shows it at the top of the form.
// The site page: 📍 Photo plan, put up the plan, tap a spot, the photo form opens for that site asking what it is,
// the photo is saved with its spot, and shows as pin 1 on the plan with its line in the list.
// Writes h812-van.png, h812-plan.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
src=src.replace('upload:async(b)=>(window.__last=b,','upload:async(b)=>{const id="up"+Math.random().toString(36).slice(2);window.__blobs[id]=b;return {id,url:"",sizeBytes:b.size,contentType:b.type}},_x:async(b)=>(window.__last=b,');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {').replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const SITE='12 Marine Way, Exmouth';
const pic=async(p,w,h,col)=>Buffer.from((await p.evaluate(([w,h,col])=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=col;x.fillRect(0,0,w,h);x.strokeStyle='#333';x.lineWidth=8;x.strokeRect(40,40,w-80,h-80);x.beginPath();x.moveTo(w/2,40);x.lineTo(w/2,h-40);x.stroke();return c.toDataURL('image/jpeg',.8)},[w,h,col])).split(',')[1],'base64');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 /* the van's photo, in Setup */
 await p.evaluate(()=>{const S=window.__S;S.otab='setup';S.open.add('__vehicle');window.render()});await p.waitForTimeout(500);
 const vb=p.locator('.kph-btn').first();await vb.scrollIntoViewIfNeeded();
 ok(await vb.isVisible(),'Setup: each van has a 📷 Photo button');
 const eid=await vb.getAttribute('data-id');
 await vb.click();await p.waitForTimeout(300);
 ok(await p.isVisible('.kph-box'),'it opens: take or choose a photo of it');
 await p.setInputFiles('.kph-file',{name:'van.jpg',mimeType:'image/jpeg',buffer:await pic(p,1200,900,'#ddd')});await p.waitForTimeout(1500);
 const ph=await p.evaluate(id=>(window.__st['equipment/'+id]||{}).photo,eid);
 ok(!!ph&&await p.isVisible('.kph-box .kph-big'),'the photo is kept on the van and shown');
 await p.click('.kph-x');await p.waitForTimeout(300);
 ok(await p.locator('.kph-btn[data-id="'+eid+'"] img').count()===1,'the button shows a little picture of it');
 /* a van check shows it */
 const name=await p.evaluate(id=>window.__st['equipment/'+id].name,eid);
 await p.evaluate(()=>{const S=window.__S;S.otab='checks';S.f.rcat='';window.render()});await p.waitForTimeout(400);
 await p.selectOption('#rep-write','vehicle');await p.waitForTimeout(600);
 await p.evaluate(n=>{const s=document.getElementById('c-asset');if(s.tagName==='SELECT')s.value=n;else s.value=n;s.dispatchEvent(new Event('change'))},name);await p.waitForTimeout(400);
 ok(await p.locator('#c-kph img').count()===1,'the van check form shows the photo of '+name);
 await p.screenshot({path:'h812-van.png'});
 await p.click('#f-cancel');await p.waitForTimeout(400);
 /* 📍 Photo plan */
 await p.evaluate(s=>{window.__S.otab='projects';window.__S.f.proj=s;window.__S.f.projList=false;window.__S.f.pjtab='overview';window.render()},SITE);await p.waitForTimeout(600);
 ok(await p.isVisible('#pplan-open'),'the site page has 📍 Photo plan');
 await p.click('#pplan-open');await p.waitForTimeout(400);
 ok(/No plan put up yet/.test(await p.innerText('#viewer-body')),'no plan yet: it says to put one up');
 await p.setInputFiles('#pplan-file',{name:'plan.jpg',mimeType:'image/jpeg',buffer:await pic(p,1400,1000,'#f4f4ff')});await p.waitForTimeout(1500);
 const sid=await p.evaluate(s=>Object.keys(window.__st).find(k=>/^sites\/[^/]+$/.test(k)&&window.__st[k].name===s),SITE);
 ok(!!(sid&&await p.evaluate(k=>window.__st[k].pinPlan,sid))&&await p.isVisible('#pplan-plan img'),'the plan is put up and shown');
 await p.waitForFunction(()=>{const i=document.querySelector("#pplan-plan img");return i&&i.complete&&i.naturalWidth>0});const bb=await p.locator("#pplan-plan").boundingBox();
 await p.mouse.click(bb.x+bb.width*0.3,bb.y+bb.height*0.6);await p.waitForTimeout(600);
 ok(/Photo of the spot on the plan/.test(await p.innerText('#sheet'))&&/What is it/.test(await p.innerText('#sheet')),'tapping the plan opens the photo form, asking what it is');
 ok(await p.evaluate(s=>{const x=document.getElementById('p-site');return x&&x.value===s},SITE),'for this site');
 await p.setInputFiles('#p-file',{name:'pipe.jpg',mimeType:'image/jpeg',buffer:await pic(p,800,1200,'#8a6')});await p.waitForTimeout(400);
 await p.evaluate(()=>{const s=document.getElementById('p-cat');if(!s.value&&s.options.length>1)s.selectedIndex=1;const g=document.getElementById('p-geo');if(g)g.checked=false;});
 await p.click('#f-save');await p.waitForTimeout(800);
 ok(!(await p.evaluate(()=>Object.values(window.__st).some(v=>v&&v.pin)))&&await p.isVisible('#p-cap'),'it won\'t send without saying what it is');
 await p.fill('#p-cap','Pipe run to the soakaway');
 await p.click('#f-save');await p.waitForTimeout(3000);
 const saved=await p.evaluate(()=>Object.values(window.__st).find(v=>v&&v.pin&&v.caption==='Pipe run to the soakaway'));
 ok(saved&&Math.abs(saved.pin.x-0.3)<0.02&&Math.abs(saved.pin.y-0.6)<0.02&&saved.site===SITE,'the photo is saved with its spot on the plan ('+(saved&&JSON.stringify(saved.pin))+')');
 ok(await p.locator('#pplan-plan .pplan-pin:not(.pplan-new)').count()===1&&/Pipe run to the soakaway/.test(await p.innerText('#viewer-body')),'it shows as pin 1 on the plan, and in the list');
 await p.screenshot({path:'h812-plan.png'});
 await p.click('#pplan-plan .pplan-pin');await p.waitForTimeout(400);
 ok(await p.isVisible('.pplan-box .pplan-big')&&/Pipe run/.test(await p.innerText('.pplan-box')),'tapping the pin shows the photo and what it is');
 /* a trade on the same site: the button is there, the plan opens for tapping, no changing it */
 const t=await ctx.newPage();t.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await t.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(false)+page_src.replace('function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}','function detailsDone(d) {return true;}')+'</body></html>');await t.waitForTimeout(2000);await t.keyboard.press('Escape');
 await t.evaluate(s=>{const S=window.__S;const r=S.sites.find(x=>x.name===s);window.__blobs.plan1=new Blob(['x']);r.pinPlan='plan1';S.tab='plans';S.f.folder=s;S.f.stab='';window.render()},SITE);await t.waitForTimeout(500);
 ok(await t.isVisible('#pplan-open'),'a trade on the site sees 📍 Photo plan');
 await t.click('#pplan-open');await t.waitForTimeout(400);
 ok(await t.isVisible('#pplan-plan')&&!(await t.isVisible('#pplan-file')),'it opens the plan to tap on, without Change the plan');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h812: ${bad} failed`:'h812: all passed');await b.close();process.exit(bad?1:0);
})();
