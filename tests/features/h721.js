// RAL colours and woods in the client's Choices (made-up client Sue Jones): James adds an option straight from the RAL
// chart (🎨 + RAL colour – RAL 7016 with its colour) and one from the woods (🪵 + Wood); Sue's 🎨 Choices shows them with
// their colour swatches and a bar to look through the RAL colours and woods – without James's add or edit buttons.
const fs=require('fs');const {chromium}=require('playwright');
let src0=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra='store["todos/c1"].portalUid="u9";';
const HOOK='function ptManager(c) {';
let page_src=fs.readFileSync('timesheets.html','utf8');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
ok(page_src.split(HOOK).length===2,'test hook found once');
page_src=page_src.replace(HOOK,'window.__ptm=(id)=>ptManager((window.__S.clients||[]).find(x=>x.id===id));'+HOOK).replace('const S = {\n  db: null','const S=window.__S={db:null');
const img=fs.readFileSync('fixtures/ld1.png').toString('base64');
page_src=page_src.replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;');
function mk(mode,storeDump){let src=src0.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra+(storeDump?'Object.assign(store,'+storeDump+');':''));src=src.replace('upload:async(b)=>(window.__last=b,','upload:async(b)=>{const id="up"+Math.random().toString(36).slice(2);window.__blobs[id]=b;return {id,url:"",sizeBytes:b.size,contentType:b.type}},_x:async(b)=>(window.__last=b,');if(mode==='client')src=src.replace("id:async()=>${owner?'\"owner\"':'\"emp1\"'}",'id:async()=>"u9"');eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));return global.fake(mode==='owner');}
const picks=(pg)=>pg.evaluate(()=>Object.entries(window.__st).filter(([k])=>/^portal\/u9\/picks\//.test(k)).map(([k,v])=>Object.assign({k},v)));
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:900,height:1000}});ctx.setDefaultTimeout(8000);await ctx.route(/^https?:\/\//,r=>r.abort());
 const page=async(mode,dump)=>{const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',mode,e.message);bad++;});await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+mk(mode,dump)+page_src+'</body></html>');await p.waitForTimeout(2200);await p.keyboard.press('Escape');return p;};
 try{
 /* James asks Sue to choose */
 const p=await page('owner');
 await p.evaluate(()=>window.__ptm('c1'));await p.waitForTimeout(600);
 ok(/Choices for them to make/.test(await p.innerText('#viewer-body')),'Sue\'s portal page has a Choices section');
 await p.click('#cs-add');await p.waitForTimeout(300);
 await p.fill('#cs-title','Kitchen worktop');await p.fill('#cs-room','Kitchen');await p.fill('#cs-allow','1000');
 await p.click('#cs-addopt');await p.click('#cs-addopt');
 await p.locator('.cs-on').nth(0).fill('Laminate');await p.locator('.cs-op').nth(0).fill('800');
 await p.locator('.cs-on').nth(1).fill('Oak block');await p.locator('.cs-op').nth(1).fill('1200');
 await p.locator('.cs-fileinp').nth(1).setInputFiles('fixtures/ld1.png');await p.waitForTimeout(300);
 await p.click('#cs-ral');await p.waitForTimeout(400);await p.click('.glc-sw[data-c="7016"]');await p.waitForTimeout(300);
 await p.click('#cs-wood');await p.waitForTimeout(400);await p.click('.wds-sw[data-n="European oak"]');await p.waitForTimeout(300);await p.click('.wds-use');await p.waitForTimeout(300);
 await p.locator('.cs-op').nth(2).fill('950');await p.locator('.cs-op').nth(3).fill('1100');
 await p.click('#f-save');await p.waitForTimeout(1200);
 let P=await picks(p);console.log(JSON.stringify(P).slice(0,300));
  ok(P.length===1&&P[0].options.length===4&&P[0].options[2].name==='RAL 7016 Anthracite grey'&&/^#/.test(P[0].options[2].hex)&&P[0].options[3].name==='European oak'&&P[0].options[3].hex,'🎨 + RAL colour and 🪵 + Wood add options with their colours');
 ok(P[0].options[1].photo&&P[0].options[1].price===1200,'the oak option has its photo and price');
 /* Sue chooses */
 const q=await page('client',await p.evaluate(()=>JSON.stringify(window.__st)));
 ok(await q.isVisible('.ptabs button[data-v=choices]')&&/1/.test(await q.innerText('.ptabs button[data-v=choices]')),'Sue\'s portal has a 🎨 Choices tab with 1 to do');
 await q.click('.ptabs button[data-v=choices]');await q.waitForTimeout(400);
 const t=await q.innerText('#main');
 ok(/Your allowance: £1,000\.00/.test(t)&&/£200\.00 under your allowance/.test(t)&&/£200\.00 over your allowance/.test(t),'each option shows against her allowance');
 ok(await q.isVisible('#cs-lral')&&await q.isVisible('#cs-lwood')&&await q.locator('.cs-opt .cs-sw').count()===2,'Sue sees a bar to look through RAL colours and woods, and the colour swatches');
 await q.screenshot({path:'C:/Users/User/AppData/Local/Temp/claude/0ed65cd00fdfb1af/00cdeb7f-6da0-486e-8003-08318ed39e60/scratchpad/cs-client.png',fullPage:true});
 await q.click('#cs-lwood');await q.waitForTimeout(400);
 ok(await q.isVisible('.wds-sw')&&!(await q.isVisible('.wds-new')),'the woods open to look at, without the add-a-sample button');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h721: ${bad} failed`:'h721: all passed');await b.close();process.exit(bad?1:0);
})();
