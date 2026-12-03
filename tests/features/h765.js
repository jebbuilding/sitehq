// /// what3words, the free way (James, Dec 2026, made-up data): tapping an address shows /// what3words – the what3words map
// at the pin, or the saved 3 words; James saves a site's 3 words (checked, cleaned); they go in the location sent; the client
// form has a what3words box next to the map pin.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('upload:async(b)=>(window.__last=b,{id:"up"+(c++),','upload:async(b)=>(window.__last=b,window.__blobs["up"+c]=b,{id:"up"+(c++),');
const extra='';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;').replace('function render() {','window.render=render;window.__T=()=>({viewClient,openClientForm});function render() {');
const JSPDF=fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8');
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().includes('jspdf')?r.fulfill({status:200,contentType:'application/javascript',body:JSPDF}):r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const S=window.__S;const co=Object.assign({},(S.settings||{}).company||{},{mobile:'07700 900001',phone:'01395 000000',email:'office@example.com',website:'www.example.com',address:'1 Test Yard, Exmouth',postcode:'EX8 1AA'});await S.db.doc('settings/app').update({company:co});});await p.waitForTimeout(500);

 const st=()=>p.evaluate(()=>window.__st);
 const cli=async n=>{const e=Object.entries(await st()).find(([k,v])=>v&&v.kind==='client'&&v.name===n);return e?Object.assign({id:e[0].split('/')[1]},e[1]):null};


 await p.evaluate(()=>window.__S.db.doc('sites/s1').update({lat:50.6197,lon:-3.4135}));await p.waitForTimeout(500);
 const place=async(addr)=>{await p.evaluate(a=>{const b=document.createElement('button');b.className='maplink';b.dataset.addr=a;b.id='tst-ml';document.body.appendChild(b);b.click();b.remove()},addr);await p.waitForTimeout(900)};
 /* a site with a pin, no words yet: the what3words map at the pin */
 await place('12 Marine Way, Exmouth');
 let h=await p.getAttribute('#sheet .w3w-l','href').catch(()=>'');
 ok(h==='https://map.what3words.com/50.619700,-3.413500','tapping a site address: /// what3words opens the what3words map at its pin ('+h+')');
 ok(await p.isVisible('#w3w-in'),'James can type the site\'s 3 words');
 await p.fill('#w3w-in','two words');await p.click('#w3w-save');await p.waitForTimeout(500);
 ok(!(await p.evaluate(()=>window.__st['sites/s1'].w3w)),'not 3 words: not saved');
 await p.fill('#w3w-in','///Index Home Raft');await p.click('#w3w-save');await p.waitForTimeout(900);
 ok(await p.evaluate(()=>window.__st['sites/s1'].w3w)==='index.home.raft','"///Index Home Raft" saved as index.home.raft');
 h=await p.getAttribute('#sheet .w3w-l','href').catch(()=>'');
 ok(h==='https://what3words.com/index.home.raft'&&/\/\/\/ index\.home\.raft/.test(await p.innerText('#sheet .w3w-l')),'…and shows as /// index.home.raft');
 await p.screenshot({path:'h765-place.png'});
 const wa=await p.getAttribute('#sheet a[href^="https://wa.me/"]','href');
 ok(/what3words%3A%20%2F%2F%2Findex\.home\.raft/.test(wa),'sending the location includes the 3 words');
 await p.click('#f-cancel').catch(()=>{});await p.waitForTimeout(300);
 /* the client form */
 await p.evaluate(()=>window.__T().openClientForm(window.__S.clients.find(c=>c.id==='c1')));await p.waitForTimeout(700);
 ok(await p.$('#cf-w3w'),'the client form has /// what3words with the map pin');
 await p.evaluate(()=>{document.querySelector('.pindet').open=true});
 await p.fill('#cf-w3w','table chair');await p.click('#f-save');await p.waitForTimeout(500);
 ok(/3 words/.test(await p.innerText('#f-err').catch(()=>'')),'not 3 words: it says so');
 await p.fill('#cf-w3w','Table.Chair.Lamp');await p.click('#f-save');await p.waitForTimeout(1500);
 const c1=await p.evaluate(()=>window.__st['todos/c1']);
 ok(c1.w3w==='table.chair.lamp','saved on the client');
 /* a trade */
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h765: '+bad+' FAILED':'h765: all passed');
 await b.close();process.exit(bad?1:0)})();
