// Tools register for the insurer (made-up tools), James Dec 2026: "i need the power tools list for insurance that show a pdf
// of the details and receipt in the pdf. i need to be able to tick all the one i want and a group of them like everything
// that van or trade had". 🔌 Power tools only hides hand tools; ☑ Tick all shown / Clear ticks; tick a whole van or a
// whole trade; the PDF of the ticked ones has their details and the receipts after the list. Writes h772.pdf.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
src=src.replace('upload:async(b)=>(window.__last=b,','upload:async(b)=>(window.__last=b,window.__blobs["up"+c]=b,');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
let page_src=fs.readFileSync('timesheets.html','utf8');
ok(page_src.includes('const S = {\n  db: null')&&page_src.includes('function render() {'),'test hooks found');
page_src=page_src.replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({TLR,uploadFile});function render() {');
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:430,height:900}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>{if(r.request().url().includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 /* made-up tools: three power tools on the van with emp1 (two with a receipt), a 110V saw with nobody, a hand tool */
 const ids=await p.evaluate(async()=>{const S=window.__S;const T=window.__T();const van=(S.equipment||[]).find(e=>e.kind==='vehicle');
  const jpg=async(col)=>{const c=document.createElement('canvas');c.width=300;c.height=400;const g=c.getContext('2d');g.fillStyle=col;g.fillRect(0,0,300,400);g.fillStyle='#000';g.fillRect(30,40,240,20);return await new Promise(r=>c.toBlob(r,'image/jpeg',0.8));};
  const r1=await T.uploadFile(await jpg('#ffe'),'receipt1.jpg');const r2=await T.uploadFile(await jpg('#eef'),'receipt2.jpg');
  const emp=Object.keys(window.__st).filter(k=>/^sheets\/emp1$/.test(k)).length?'emp1':'emp1';
  const put=(id,o)=>S.db.doc('todos/'+id).set(Object.assign({kind:'tool',status:''},o));
  await put('t1',{name:'Test combi drill',cat:'battery',make:'TestMake',serial:'SN-TEST-111',paid:'199.00',who:emp,van:van.id,receipts:[{assetId:r1.id||r1,name:'Drill receipt',type:'image/jpeg'}]});
  await put('t2',{name:'Test impact driver',cat:'battery',make:'TestMake',serial:'SN-TEST-222',paid:'149.00',who:emp,van:van.id,receipts:[{assetId:r2.id||r2,name:'Driver receipt',type:'image/jpeg'}]});
  await put('t3',{name:'Test SDS hammer',cat:'mains',serial:'SN-TEST-333',paid:'250.00',who:emp,van:van.id});
  await put('t4',{name:'Test chop saw',cat:'v110',serial:'SN-TEST-444',paid:'320.00'});
  await put('t5',{name:'Test chisel set',cat:'hand',kit:'6 chisels',paid:'40.00',who:emp,van:van.id});
  return {van:van.name};});
 await p.waitForTimeout(500);
 await p.evaluate(()=>window.__T().TLR.open({g:'van'}));await p.waitForTimeout(500);
 let v=await p.innerText('#viewer');
 ok(/Test chisel set/.test(v),'the register lists the hand tool too');
 await p.check('#tlr-pw');await p.waitForTimeout(300);v=await p.innerText('#viewer');
 ok(!/Test chisel set/.test(v)&&/Test combi drill/.test(v)&&/Test chop saw/.test(v)&&/Test SDS hammer/.test(v),'🔌 Power tools only: battery, 240V and 110V tools, no hand tools');
 await p.click('#tlr-all');await p.waitForTimeout(300);
 ok(/PDF of 4 ticked/.test(await p.innerText('#tlr-pdf'))&&/4 ticked/.test(await p.innerText('#viewer')),'☑ Tick all shown ticks the 4 power tools');
 await p.click('#tlr-none');await p.waitForTimeout(300);
 ok(/of all shown/.test(await p.innerText('#tlr-pdf')),'Clear ticks clears them');
 /* a whole van */
 const vanBtn=p.locator('.tlr-gh',{hasText:ids.van}).locator('.tlr-gsel');
 await vanBtn.click();await p.waitForTimeout(300);
 await p.screenshot({path:'h772-van.png'});ok(/PDF of 3 ticked/.test(await p.innerText('#tlr-pdf')),'ticking the van '+ids.van+' ticks its 3 power tools');
 await p.click('#tlr-none');await p.waitForTimeout(200);
 /* a whole trade */
 await p.click('.tlr-g[data-g=who]');await p.waitForTimeout(300);
 await p.locator('.tlr-gh').first().locator('.tlr-gsel').click();await p.waitForTimeout(300);
 ok(/PDF of 3 ticked/.test(await p.innerText('#tlr-pdf')),'by who has it: ticking a trade ticks the 3 power tools he has ('+(await p.locator('.tlr-gh').first().innerText()).split('\n')[0]+')');
 await p.click('#tlr-pdf');await p.waitForTimeout(300);
 ok(await p.isChecked('#tlr-wr')&&/receipts after the list \(2\)/.test(await p.innerText('.dimbox')),'it offers the 2 receipts');
 await p.screenshot({path:'h772-ask.png'});
 await p.click('#tlr-go');await p.waitForTimeout(3500);
 const dl=await p.evaluate(async()=>{const d=(window.__dl||[]).slice(-1)[0];if(!d)return null;const b=new Uint8Array(await d.data.arrayBuffer());let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return {fn:d.filename,s}});
 ok(dl&&/Tools register/.test(dl.fn),'PDF saved: '+(dl&&dl.fn));
 if(dl){fs.writeFileSync('h772.pdf',Buffer.from(dl.s,'latin1'));
  const pages=(dl.s.match(/\/Type \/Page[^s]/g)||[]).length;
  ok(/SN-TEST-111/.test(dl.s)&&/SN-TEST-222/.test(dl.s)&&/SN-TEST-333/.test(dl.s)&&!/SN-TEST-444/.test(dl.s)&&!/chisel/.test(dl.s),'the PDF has the ticked power tools\' details and only those');
  ok(pages>=3&&(dl.s.match(/\/Subtype \/Image/g)||[]).length>=2,'the receipts come after the list ('+pages+' pages)');}
 /* filters: who has it, which van (Dec 2026: "can i filter who has them and by what van carries the tool") */
 await p.keyboard.press('Escape').catch(()=>{});await p.evaluate(()=>window.__T().TLR.open({g:'cat'}));await p.waitForTimeout(400);
 await p.click('#tlr-none').catch(()=>{});await p.uncheck('#tlr-pw');await p.waitForTimeout(300);
 await p.selectOption('#tlr-fv','-');await p.waitForTimeout(300);let fv=await p.innerText('#viewer');
 ok(/Test chop saw/.test(fv)&&!/Test combi drill|Test chisel set/.test(fv),'🚐 Which van › Not on a van: only the chop saw');
 const vid=await p.evaluate(()=>(window.__S.equipment||[]).find(e=>e.kind==='vehicle').id);
 await p.selectOption('#tlr-fv',vid);await p.waitForTimeout(300);fv=await p.innerText('#viewer');
 ok(/Test combi drill/.test(fv)&&/Test chisel set/.test(fv)&&!/Test chop saw/.test(fv),'picking the van: just what that van carries');
 await p.selectOption('#tlr-fv','');await p.selectOption('#tlr-fw','emp1');await p.waitForTimeout(300);fv=await p.innerText('#viewer');
 ok(/Test SDS hammer/.test(fv)&&/Test chisel set/.test(fv)&&!/Test chop saw/.test(fv),'👷 Who has it › Sam: just his tools');
 await p.click('#tlr-all');await p.waitForTimeout(300);
 ok(/PDF of 4 ticked/.test(await p.innerText('#tlr-pdf')),'and Tick all shown ticks just his 4');
 await p.screenshot({path:'h772-filter.png'});
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h772: ${bad} failed`:'h772: all passed');await b.close();process.exit(bad?1:0);
})();
